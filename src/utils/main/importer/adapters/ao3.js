const { URL } = require('url');
const { JSDOM } = require('jsdom');
const BaseAdapter = require('../adapter-base');
const { requestText } = require('../safe-http');

const INSPECT_TIMEOUT_MS = 60000;

class AO3Adapter extends BaseAdapter {
  constructor() {
    super('AO3');
    this.defaultHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9,vi;q=0.8',
      'Cookie': 'view_adult=true',
      'Connection': 'close',
    };
  }

  canHandle(url) {
    if (!url || typeof url !== 'string') return false;
    try {
      const parsed = new URL(url);
      return parsed.hostname === 'archiveofourown.org' || parsed.hostname.endsWith('.archiveofourown.org');
    } catch (e) {
      return false;
    }
  }

  extractWorkId(url) {
    const match = url.match(/\/works\/(\d+)/);
    return match ? match[1] : null;
  }

  resolveNovelUrl(url) {
    const workId = this.extractWorkId(url);
    const slug = workId ? `ao3-${workId}` : 'ao3-novel';
    const novelUrl = workId ? `https://archiveofourown.org/works/${workId}` : url;
    return { slug, novelUrl };
  }

  cleanText(text) {
    if (!text) return '';
    return text.replace(/\s+/g, ' ').replace(/[\r\n\t]+/g, ' ').trim();
  }

  request(url, options = {}, retries = 2) {
    let targetUrl = url;
    try {
      const parsed = new URL(url);
      if (!parsed.searchParams.has('view_adult')) {
        parsed.searchParams.set('view_adult', 'true');
        targetUrl = parsed.href;
      }
    } catch (e) {}

    return requestText(targetUrl, {
      ...options,
      headers: { ...this.defaultHeaders, ...(options.headers || {}) }
    }, retries);
  }

  async inspectNovel(url) {
    const workId = this.extractWorkId(url);
    if (!workId) {
      throw new Error(`Invalid AO3 URL: unable to find work ID in ${url}`);
    }

    const deadlineAt = Date.now() + INSPECT_TIMEOUT_MS;
    const requestWithinDeadline = (requestUrl, options = {}) => {
      const remaining = deadlineAt - Date.now();
      if (remaining <= 0) return Promise.reject(new Error('AO3 inspection exceeded its total time limit.'));
      return this.request(requestUrl, { ...options, totalTimeout: remaining });
    };

    // 1. Try to fetch the /navigate page first (TOC with all chapters listed)
    const navUrl = `https://archiveofourown.org/works/${workId}/navigate?view_adult=true`;
    let navDoc = null;
    try {
      const navHtml = await requestWithinDeadline(navUrl);
      navDoc = new JSDOM(navHtml, { url: navUrl }).window.document;
    } catch (e) {
      // If navigate failed, we will inspect the work page directly
    }

    let title = '';
    let author = 'Anonymous';
    let chapters = [];

    if (navDoc) {
      const titleEl = navDoc.querySelector('h2.heading a') || navDoc.querySelector('h2.heading');
      if (titleEl) title = this.cleanText(titleEl.textContent);

      const authorEl = navDoc.querySelector('h3.byline a') || navDoc.querySelector('h3.byline') || navDoc.querySelector('a[rel="author"]');
      if (authorEl) author = this.cleanText(authorEl.textContent);

      const chapLinks = Array.from(navDoc.querySelectorAll('ol.chapter li a'));
      for (let i = 0; i < chapLinks.length; i++) {
        const a = chapLinks[i];
        const href = a.getAttribute('href');
        const chapTitle = this.cleanText(a.textContent);
        if (href && chapTitle) {
          const chapIdMatch = href.match(/\/chapters\/(\d+)/);
          chapters.push({
            index: i + 1,
            id: chapIdMatch ? chapIdMatch[1] : String(i + 1),
            title: chapTitle,
            url: new URL(href, 'https://archiveofourown.org').href
          });
        }
      }
    }

    // 2. Fetch the work overview page for metadata (summary, cover if any, or if single-chapter work)
    let description = '';
    const workUrl = `https://archiveofourown.org/works/${workId}?view_adult=true`;
    try {
      const workHtml = await requestWithinDeadline(workUrl);
      const workDoc = new JSDOM(workHtml, { url: workUrl }).window.document;

      if (!title) {
        const h2Title = workDoc.querySelector('h2.title') || workDoc.querySelector('h1.title') || workDoc.querySelector('h1');
        if (h2Title) title = this.cleanText(h2Title.textContent);
      }

      if (!author || author === 'Anonymous') {
        const byline = workDoc.querySelector('h3.byline a') || workDoc.querySelector('a[rel="author"]');
        if (byline) author = this.cleanText(byline.textContent);
      }

      const summaryEl = workDoc.querySelector('.summary blockquote.userstuff') || workDoc.querySelector('.summary');
      if (summaryEl) {
        description = this.cleanText(summaryEl.textContent);
      }

      // If no chapters found from /navigate (e.g. single-chapter work or select dropdown)
      if (chapters.length === 0) {
        const selectEl = workDoc.querySelector('#selected_id');
        if (selectEl) {
          const options = Array.from(selectEl.querySelectorAll('option'));
          options.forEach((opt, idx) => {
            const chapId = opt.getAttribute('value') || String(idx + 1);
            const chapTitle = this.cleanText(opt.textContent);
            chapters.push({
              index: idx + 1,
              id: chapId,
              title: chapTitle || `Chapter ${idx + 1}`,
              url: `https://archiveofourown.org/works/${workId}/chapters/${chapId}`
            });
          });
        }
      }
    } catch (e) {
      // Work page fetch error
    }

    // 3. Fallback: single chapter work
    if (chapters.length === 0) {
      chapters.push({
        index: 1,
        id: '1',
        title: title || 'Chapter 1',
        url: workUrl
      });
    }

    if (!title) title = `AO3 Work ${workId}`;

    return {
      bookId: `ao3-${workId}`,
      title,
      author,
      cover: '',
      description,
      totalChapters: chapters.length,
      chapters
    };
  }

  async fetchChapter(url) {
    const html = await this.request(url);
    const dom = new JSDOM(html, { url });
    const doc = dom.window.document;

    // Remove noise elements
    const removeSelectors = [
      'script', 'style', 'iframe', 'noscript', '.actions', '.navigation',
      '.landmark', '.jump', '#feedback', '.comment', '#comments',
      '.kudos', '.share'
    ];
    removeSelectors.forEach(sel => {
      doc.querySelectorAll(sel).forEach(el => el.remove());
    });

    // Extract Chapter Title
    let title = '';
    const titleEl = doc.querySelector('.chapter.preface h3.title') ||
                    doc.querySelector('h3.title') ||
                    doc.querySelector('h2.title') ||
                    doc.querySelector('h1');
    if (titleEl) {
      title = this.cleanText(titleEl.textContent);
    }

    // Extract Novel Title
    let novelTitle = '';
    const novelTitleEl = doc.querySelector('h2.title') || doc.querySelector('h1.title');
    if (novelTitleEl) {
      novelTitle = this.cleanText(novelTitleEl.textContent);
    }
    if (!title) title = novelTitle || 'Chapter';

    // Locate Content Container
    const contentEl = doc.querySelector('div.userstuff[role="article"]') ||
                      doc.querySelector('#chapters .userstuff') ||
                      doc.querySelector('div.userstuff') ||
                      doc.querySelector('#chapters');

    if (!contentEl) {
      throw new Error(`Unable to find chapter text content container on ${url}`);
    }

    // Extract cleanly formatted paragraphs
    const clone = contentEl.cloneNode(true);
    clone.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
    clone.querySelectorAll('p, div, blockquote, h1, h2, h3, h4, h5, h6, section, article').forEach(el => {
      el.prepend('\n');
      el.append('\n');
    });

    const rawText = clone.textContent;
    const rawParagraphs = rawText.split('\n')
      .map(p => this.cleanText(p))
      .filter(p => p.length > 0);

    const paragraphs = [];
    for (let i = 0; i < rawParagraphs.length; i++) {
      const p = rawParagraphs[i];
      if (p.length > 0) {
        paragraphs.push(p);
      }
    }

    const contentHtml = this.sanitizeHtml(
      paragraphs.map(p => `<p>${p}</p>`).join('\n')
    );
    const plainText = paragraphs.join('\n\n');

    const match = url.match(/\/chapters\/(\d+)/);
    const chapterId = match ? match[1] : '1';

    return {
      id: chapterId,
      title,
      novelTitle: novelTitle || title,
      contentHtml,
      plainText,
      charCount: plainText.length,
      paragraphCount: paragraphs.length
    };
  }
}

module.exports = AO3Adapter;
