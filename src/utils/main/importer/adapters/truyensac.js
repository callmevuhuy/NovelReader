const https = require('https');
const BaseAdapter = require('../adapter-base');

class TruyenSacAdapter extends BaseAdapter {
  constructor() {
    super('TruyenSac');
    this.defaultHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'vi,en-US;q=0.9,en;q=0.8',
    };
  }

  canHandle(url) {
    if (!url || typeof url !== 'string') return false;
    try {
      const parsed = new URL(url);
      return parsed.hostname.includes('truyensac.buzz') || parsed.hostname.includes('truyensac.');
    } catch (e) {
      return false;
    }
  }

  request(url) {
    return new Promise((resolve, reject) => {
      https.get(url, { headers: this.defaultHeaders }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          let redirectUrl = res.headers.location;
          if (!redirectUrl.startsWith('http')) {
            const u = new URL(url);
            redirectUrl = `${u.protocol}//${u.host}${redirectUrl}`;
          }
          return resolve(this.request(redirectUrl));
        }

        if (res.statusCode === 403 || res.statusCode === 429) {
          return reject(new Error(`Blocked by server: HTTP ${res.statusCode}. Operation stopped.`));
        }

        if (res.statusCode !== 200) {
          return reject(new Error(`Server returned HTTP ${res.statusCode}`));
        }

        let html = '';
        res.on('data', chunk => html += chunk);
        res.on('end', () => resolve(html));
      }).on('error', (err) => {
        reject(new Error(`Network request error: ${err.message}`));
      });
    });
  }

  /**
   * Derive book slug and novel page URL from any supported TruyenSac URL
   */
  resolveNovelUrl(url) {
    const parsed = new URL(url);
    if (parsed.pathname.startsWith('/truyen/')) {
      const slug = parsed.pathname.replace('/truyen/', '').replace(/\/$/, '');
      return { slug, novelUrl: url };
    }
    if (parsed.pathname.startsWith('/doc-truyen/')) {
      const parts = parsed.pathname.replace('/doc-truyen/', '').split('-');
      // slug is part before '-chuong-'
      const chuongIdx = parsed.pathname.indexOf('-chuong-');
      let slug = '12-nu-than';
      if (chuongIdx !== -1) {
        slug = parsed.pathname.substring('/doc-truyen/'.length, chuongIdx);
      }
      return {
        slug,
        novelUrl: `https://${parsed.hostname}/truyen/${slug}`
      };
    }
    return { slug: 'novel', novelUrl: url };
  }

  async inspectNovel(url) {
    const { slug, novelUrl } = this.resolveNovelUrl(url);
    const html = await this.request(novelUrl);

    // Extract title
    let title = slug;
    const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    if (h1Match) {
      title = h1Match[1].replace(/<[^>]+>/g, '').trim();
    }

    // Extract author, description, cover from JSON-LD schema or HTML
    let author = 'Unknown';
    let description = '';
    let cover = '';
    let totalChapters = 0;

    const schemaMatches = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g);
    if (schemaMatches) {
      for (const s of schemaMatches) {
        try {
          const jsonText = s.replace(/<script[^>]*>/, '').replace(/<\/script>/, '');
          const obj = JSON.parse(jsonText);
          if (obj['@type'] === 'Article' || obj['@type'] === 'Book') {
            if (obj.author && obj.author.name) author = obj.author.name;
            if (obj.description) description = obj.description;
            if (obj.image) {
              cover = Array.isArray(obj.image) ? obj.image[0] : obj.image;
            }
            const countMatch = (obj.description || '').match(/(\d+)\s*chương/i);
            if (countMatch) totalChapters = parseInt(countMatch[1], 10);
          }
        } catch (e) {}
      }
    }

    // Extract chapter links from page
    // Prefer the full chapter list navigation to avoid latest-updates preview block
    const chapters = [];
    let chapterHtml = html;
    const navStart = html.indexOf('<nav aria-label="Danh sách chương"');
    if (navStart !== -1) {
      const navEnd = html.indexOf('</nav>', navStart);
      if (navEnd !== -1) {
        chapterHtml = html.substring(navStart, navEnd + 6);
      }
    }

    const re = /href="(\/doc-truyen\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
    let match;
    const seenUrls = new Set();
    while ((match = re.exec(chapterHtml)) !== null) {
      const chapUrl = match[1];
      const chapTitle = match[2].replace(/<[^>]+>/g, '').trim();
      if (!seenUrls.has(chapUrl) && chapTitle && !chapTitle.includes('Đọc ngay')) {
        seenUrls.add(chapUrl);
        const idMatch = chapUrl.match(/(\d+)$/);
        const chapId = idMatch ? idMatch[1] : String(chapters.length + 1);

        // Parse actual chapter number from title or URL
        const numMatch = chapTitle.match(/Chương\s+(\d+)/i) || chapUrl.match(/chuong-(\d+)/i);
        const chapterNumber = numMatch ? parseInt(numMatch[1], 10) : chapters.length + 1;

        chapters.push({
          index: chapterNumber,
          id: chapId,
          title: chapTitle,
          url: `https://truyensac.buzz${chapUrl}`
        });
      }
    }

    // Sort chapters ascending by chapter index/number
    chapters.sort((a, b) => a.index - b.index);

    // Re-index sequentially to avoid gaps if any
    chapters.forEach((c, i) => {
      c.index = i + 1;
    });

    if (totalChapters === 0) {
      totalChapters = chapters.length;
    }

    return {
      bookId: slug,
      title,
      author,
      cover,
      description,
      totalChapters,
      chapters
    };
  }

  async fetchChapter(url) {
    const html = await this.request(url);

    // Extract chapter heading
    const h1Match = html.match(/<h1[^>]*itemProp="name"[^>]*>([\s\S]*?)<\/h1>/i) || html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    let fullTitle = h1Match ? h1Match[1].replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '').trim() : '';

    let novelTitle = '';
    let chapterTitle = fullTitle;
    if (fullTitle.includes(' - ')) {
      const parts = fullTitle.split(' - ');
      novelTitle = parts[0].trim();
      chapterTitle = parts.slice(1).join(' - ').trim();
    }

    // Next chapter link
    const nextMatch = html.match(/href="(\/doc-truyen\/[^"]+)"[^>]*>\s*<button[^>]*aria-label="Chương tiếp theo"/i)
      || html.match(/<a[^>]*href="(\/doc-truyen\/[^"]+)"[^>]*>[\s\S]*?Chương sau/i);
    const nextChapterUrl = nextMatch ? `https://truyensac.buzz${nextMatch[1]}` : null;

    // Story body
    const proseMatch = html.match(/<div[^>]*class="[^"]*wrapper prose[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    let content = proseMatch ? proseMatch[1] : '';

    if (!content) {
      // Fallback
      const splitMatch = html.match(/<h1[^>]*>[\s\S]*?<\/h1>[\s\S]*?<div[^>]*min-h-\[80vh\][^>]*>[\s\S]*?<div[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i);
      if (splitMatch) content = splitMatch[1];
    }

    if (!content) {
      throw new Error('Unable to locate chapter content container');
    }

    // Sanitize
    content = this.sanitizeHtml(content);

    // Split into formatted paragraphs
    const paragraphs = content
      .split(/(?:<br\s*\/?>\s*){1,}/i)
      .map(p => p.trim())
      .filter(p => p.length > 0 && !p.includes('lucide') && !p.includes('data-rht-toaster'));

    const sanitizedHtml = paragraphs.map(p => `<p>${p}</p>`).join('\n');
    const plainText = paragraphs.join('\n\n');

    const idMatch = url.match(/(\d+)$/);
    const chapterId = idMatch ? idMatch[1] : 'unknown';

    return {
      id: chapterId,
      title: chapterTitle || 'Chương không tên',
      novelTitle: novelTitle || 'Tiểu thuyết',
      contentHtml: sanitizedHtml,
      plainText: plainText,
      charCount: plainText.length,
      paragraphCount: paragraphs.length,
      nextChapterUrl: nextChapterUrl
    };
  }
}

module.exports = TruyenSacAdapter;
