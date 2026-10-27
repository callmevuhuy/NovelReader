const { URL } = require('url');
const { JSDOM } = require('jsdom');
const BaseAdapter = require('../adapter-base');
const { requestText } = require('../safe-http');

class DocLNAdapter extends BaseAdapter {
  constructor() {
    super('DocLN');
    this.defaultHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'vi,en-US;q=0.9,en;q=0.8',
      'Connection': 'close',
    };
  }

  canHandle(url) {
    if (!url || typeof url !== 'string') return false;
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase();
      return host === 'docln.net' || host === 'www.docln.net' ||
             host === 'ln.hako.vn' || host === 'hako.vn' || host.endsWith('.docln.net');
    } catch (e) {
      return false;
    }
  }

  request(url, options = {}, retries = 2) {
    return requestText(url, {
      ...options,
      headers: { ...this.defaultHeaders, ...(options.headers || {}) }
    }, retries);
  }

  /**
   * Normalize DocLN URLs by removing Cloudflare turnstile query params (__cf_chl_tk)
   * and extracting series slug vs chapter slug
   */
  resolveDocLNUrls(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return null;
    try {
      const parsed = new URL(rawUrl);
      const pathname = parsed.pathname;
      const match = pathname.match(/^\/truyen\/([^\/\?#]+)(?:\/c([^\/\?#]+))?/);
      if (!match) return null;

      const seriesSlug = match[1];
      const chapterSlug = match[2] ? `c${match[2]}` : null;
      const novelUrl = `https://${parsed.hostname}/truyen/${seriesSlug}`;

      return {
        seriesSlug,
        chapterSlug,
        novelUrl,
        isChapterUrl: !!chapterSlug
      };
    } catch (e) {
      return null;
    }
  }

  resolveNovelUrl(rawUrl) {
    const resolved = this.resolveDocLNUrls(rawUrl);
    if (!resolved) {
      return {
        slug: 'docln-novel',
        novelUrl: rawUrl ? rawUrl.split('?')[0] : ''
      };
    }
    return {
      slug: `docln-${resolved.seriesSlug}`,
      novelUrl: resolved.novelUrl
    };
  }

  /**
   * Pure Node.js decryption for DocLN protected content (xor_shuffle / base64_reverse)
   */
  decryptProtectedContent(doc) {
    const prot = doc.getElementById('chapter-c-protected');
    if (!prot) {
      const contentEl = doc.querySelector('#chapter-content, .reading-content');
      return contentEl ? contentEl.innerHTML : '';
    }

    const sType = prot.getAttribute('data-s') || 'none';
    const key = prot.getAttribute('data-k') || '';
    let rawChunks = [];
    try {
      rawChunks = JSON.parse(prot.getAttribute('data-c') || '[]');
    } catch (err) {
      return '';
    }

    if (!Array.isArray(rawChunks) || rawChunks.length === 0) {
      return '';
    }

    // Sort chunks numerically based on 4-digit sequence prefix
    rawChunks.sort((a, b) => parseInt(a.substring(0, 4), 10) - parseInt(b.substring(0, 4), 10));

    const decryptedChunks = [];
    const textDecoder = new TextDecoder('utf-8');

    for (const chunk of rawChunks) {
      const payload = chunk.substring(4);
      try {
        const n = Buffer.from(payload, 'base64');
        if (sType === 'xor_shuffle') {
          const u = key.length;
          const o = new Uint8Array(n.length);
          for (let r = 0; r < n.length; r++) {
            o[r] = n[r] ^ key.charCodeAt(r % u);
          }
          decryptedChunks.push(textDecoder.decode(o));
        } else if (sType === 'base64_reverse') {
          const rev = Buffer.from(payload.split('').reverse().join(''), 'base64');
          decryptedChunks.push(textDecoder.decode(rev));
        } else {
          decryptedChunks.push(textDecoder.decode(n));
        }
      } catch (err) {
        // Skip corrupted chunk
      }
    }

    return decryptedChunks.join('');
  }

  /**
   * Clean and sanitize chapter HTML content
   */
  sanitizeContent(rawHtml) {
    if (!rawHtml) return '';
    const dom = new JSDOM(`<div>${rawHtml}</div>`);
    const doc = dom.window.document;

    // Filter out ads, Shopee banners, donation notes
    const scripts = doc.querySelectorAll('script, style, iframe');
    scripts.forEach(s => s.remove());

    // Clean paragraph text and convert to clean <p> structure
    const paragraphs = Array.from(doc.querySelectorAll('p'));
    const cleanPs = [];

    if (paragraphs.length > 0) {
      paragraphs.forEach(p => {
        const text = p.textContent.trim();
        // Skip obvious ads
        if (text.includes('Shopee') || text.includes('ủng hộ HAKO') || text.includes('MUA BẤT KỲ THỨ GÌ')) {
          return;
        }
        if (text) {
          cleanPs.push(`<p>${this.escapeHtml(text)}</p>`);
        }
      });
    } else {
      // In case text is plain linebreaks
      const lines = rawHtml.split(/<br\s*[\/]?>/i);
      lines.forEach(line => {
        const cleanLine = line.replace(/<[^>]+>/g, '').trim();
        if (cleanLine) {
          cleanPs.push(`<p>${this.escapeHtml(cleanLine)}</p>`);
        }
      });
    }

    return cleanPs.join('\n');
  }

  escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  async inspectNovel(url) {
    const resolved = this.resolveDocLNUrls(url);
    if (!resolved) {
      throw new Error(`Đường dẫn DocLN không hợp lệ: "${url}". Định dạng hợp lệ: https://docln.net/truyen/{id}-{slug}`);
    }

    const html = await this.request(resolved.novelUrl);
    const dom = new JSDOM(html);
    const doc = dom.window.document;

    const titleEl = doc.querySelector('.series-name a, .series-name, h1');
    const title = titleEl ? titleEl.textContent.trim() : 'DocLN Light Novel';

    // Author & Translator extraction
    let author = 'DocLN';
    const authorEl = Array.from(doc.querySelectorAll('.series-information .info-item')).find(item => item.textContent.includes('Tác giả'));
    if (authorEl) {
      const val = authorEl.querySelector('.info-value')?.textContent?.trim();
      if (val) author = val;
    }
    if (author === 'DocLN') {
      const owner = doc.querySelector('.series-owner .owner-name a, a[href*="/thanh-vien/"]')?.textContent?.trim();
      if (owner) author = `DocLN (Uploader: ${owner})`;
    }

    // Cover
    let cover = '';
    const coverDiv = doc.querySelector('.series-cover .img-in-ratio');
    if (coverDiv) {
      const style = coverDiv.getAttribute('style') || '';
      const m = style.match(/url\(['"]?([^'"]+)['"]?\)/);
      if (m) cover = m[1];
    }
    if (!cover) {
      cover = doc.querySelector('.series-cover img')?.getAttribute('src') || '';
    }

    // Description
    const descEl = doc.querySelector('.summary-content');
    const description = descEl ? descEl.textContent.trim() : '';

    // Inspect hierarchical Volume & Chapter list
    const volumeSections = Array.from(doc.querySelectorAll('section.volume-list'));
    const chapters = [];
    const seenUrls = new Set();

    if (volumeSections.length > 0) {
      for (const volSec of volumeSections) {
        const titleEl = volSec.querySelector('.sect-title, header span.sect-title, header span');
        let volTitle = titleEl ? titleEl.textContent.trim().replace(/\s+/g, ' ').replace(/\*$/, '').trim() : '';

        const chapterItems = Array.from(volSec.querySelectorAll('ul.list-chapters li'));
        for (const li of chapterItems) {
          const a = li.querySelector('.chapter-name a, a');
          if (!a) continue;

          let href = a.getAttribute('href') || '';
          if (!href.startsWith('http')) {
            href = new URL(href, resolved.novelUrl).href;
          }
          // Remove query params
          href = href.split('?')[0];

          if (seenUrls.has(href)) continue;
          seenUrls.add(href);

          const rawChapTitle = a.textContent.trim();
          const displayTitle = volTitle ? `[${volTitle}] ${rawChapTitle}` : rawChapTitle;

          // Extract ID from slug (e.g. c296225)
          const idMatch = href.match(/\/c(\d+)/);
          const chapId = idMatch ? `c${idMatch[1]}` : `ch-${chapters.length + 1}`;

          chapters.push({
            index: chapters.length + 1,
            id: chapId,
            title: displayTitle,
            url: href,
          });
        }
      }
    } else {
      // Flat chapter list fallback
      const allLinks = Array.from(doc.querySelectorAll('ul.list-chapters a, .chapter-name a, li a[href*="/c"]'));
      for (const a of allLinks) {
        let href = a.getAttribute('href') || '';
        if (!href.startsWith('http')) {
          href = new URL(href, resolved.novelUrl).href;
        }
        href = href.split('?')[0];
        if (seenUrls.has(href)) continue;
        seenUrls.add(href);

        const idMatch = href.match(/\/c(\d+)/);
        const chapId = idMatch ? `c${idMatch[1]}` : `ch-${chapters.length + 1}`;

        chapters.push({
          index: chapters.length + 1,
          id: chapId,
          title: a.textContent.trim(),
          url: href,
        });
      }
    }

    if (chapters.length === 0) {
      throw new Error(`Không phát hiện thấy danh sách chương nào tại truyện: ${resolved.novelUrl}`);
    }

    return {
      bookId: `docln-${resolved.seriesSlug}`,
      title,
      author,
      cover,
      description,
      totalChapters: chapters.length,
      chapters,
      url: resolved.novelUrl,
      domain: new URL(resolved.novelUrl).hostname || 'docln.net',
      adapter: 'DocLN',
    };
  }

  async fetchChapter(chapterUrl, chapterIndex = 1) {
    const cleanUrl = chapterUrl.split('?')[0];
    const html = await this.request(cleanUrl);
    const dom = new JSDOM(html);
    const doc = dom.window.document;

    const volTitle = doc.querySelector('h2.title-item')?.textContent?.trim() || '';
    const chapTitle = doc.querySelector('h4.title-item')?.textContent?.trim() || '';
    const title = volTitle ? `[${volTitle}] ${chapTitle}` : chapTitle || `Chương ${chapterIndex}`;

    // Extract chapter id from url
    const idMatch = cleanUrl.match(/\/c(\d+)/);
    const chapId = idMatch ? `c${idMatch[1]}` : `ch-${chapterIndex}`;

    // Pure Node.js decryption of protected chapter
    const rawContent = this.decryptProtectedContent(doc);
    const contentHtml = this.sanitizeContent(rawContent);

    // Compute plain character count
    const plainText = contentHtml.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

    return {
      index: chapterIndex,
      id: chapId,
      title,
      url: cleanUrl,
      contentHtml,
      charCount: plainText.length,
      fetchedAt: Date.now(),
    };
  }
}

module.exports = DocLNAdapter;
