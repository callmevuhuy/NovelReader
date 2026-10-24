const { URL } = require('url');
const { JSDOM } = require('jsdom');
const BaseAdapter = require('../adapter-base');
const { requestText } = require('../safe-http');

const INSPECT_TIMEOUT_MS = 60000;

class GenericNovelAdapter extends BaseAdapter {
  constructor() {
    super('GenericNovel');
    this.defaultHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'Accept-Language': 'vi,en-US;q=0.9,en;q=0.8',
      'Connection': 'close',
    };
  }

  /**
   * Universal handler for HTTP/HTTPS web novel URLs
   */
  canHandle(url) {
    if (!url || typeof url !== 'string') return false;
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (e) {
      return false;
    }
  }

  /**
   * Flexible HTTP/HTTPS request with automatic redirect resolution, timeout, and retry handling
   */
  request(url, options = {}, retries = 2) {
    return requestText(url, {
      ...options,
      headers: { ...this.defaultHeaders, ...(options.headers || {}) }
    }, retries);
  }

  /**
   * Identify slug and base novel TOC URL from either a chapter URL or novel overview URL
   */
  resolveNovelUrl(rawUrl) {
    const parsed = new URL(rawUrl);
    let pathname = parsed.pathname.replace(/\/+$/, '');
    const segments = pathname.split('/').filter(Boolean);

    const chapterPatterns = [
      /^(chuong|chapter|chap|phan|hoi|tiet|c|ep|episode)[\-_]?\d+/i,
      /^\d+$/,
    ];

    let slug = 'novel';
    let novelPath = pathname;

    if (segments.length >= 2) {
      const lastSeg = segments[segments.length - 1];
      const isChap = chapterPatterns.some(p => p.test(lastSeg));
      if (isChap) {
        segments.pop();
        novelPath = '/' + segments.join('/');
        slug = segments[segments.length - 1];
      } else {
        slug = lastSeg;
      }
    } else if (segments.length === 1) {
      slug = segments[0];
    }

    const novelUrl = `${parsed.protocol}//${parsed.host}${novelPath}/`;
    return { slug, novelUrl };
  }

  cleanText(text) {
    if (!text) return '';
    return text.replace(/\s+/g, ' ').replace(/[\r\n\t]+/g, ' ').trim();
  }

  /**
   * Extract number from chapter title or URL for sorting
   */
  extractChapterNumber(textOrUrl) {
    const match = textOrUrl.match(/(?:chương|chapter|phần|hồi|chap|c|ep)[\s\-_]*(\d+)/i) ||
                  textOrUrl.match(/[\-_](\d+)\/?$/) ||
                  textOrUrl.match(/\/(\d+)\/?$/);
    return match ? parseInt(match[1], 10) : null;
  }

  /**
   * Inspect novel from URL and return metadata & chapter list
   */
  async inspectNovel(url) {
    const { slug, novelUrl } = this.resolveNovelUrl(url);
    const deadlineAt = Date.now() + INSPECT_TIMEOUT_MS;
    const requestWithinDeadline = (requestUrl, options = {}) => {
      const remaining = deadlineAt - Date.now();
      if (remaining <= 0) return Promise.reject(new Error('Novel inspection exceeded its total time limit.'));
      return this.request(requestUrl, { ...options, totalTimeout: remaining });
    };
    const html = await requestWithinDeadline(novelUrl);
    const dom = new JSDOM(html, { url: novelUrl });
    const doc = dom.window.document;

    // 1. Title
    let title = '';
    const titleSelectors = [
      'meta[property="og:title"]',
      'h1.entry-title',
      '.post-title h1',
      '.post-title',
      '.manga-info h1',
      '.book-title',
      '.story-title',
      '.novel-title',
      'h1.title',
      'h1',
      'title'
    ];
    for (const sel of titleSelectors) {
      const el = doc.querySelector(sel);
      if (el) {
        title = el.getAttribute('content') || el.textContent;
        title = this.cleanText(title);
        title = title.replace(/\s*[-–|]\s*(Đọc truyện|Truyện|Truyencogiaothao|Full|Webnovel|Docln).*$/i, '').trim();
        if (title) break;
      }
    }
    if (!title) title = slug;

    // 2. Author
    let author = 'Unknown';
    const authorSelectors = [
      '.author-content a',
      '.author a',
      '.manga-authors a',
      'meta[name="author"]',
      'meta[property="books:author"]',
      'a[href*="/tac-gia/"]',
      'a[href*="/author/"]',
      '.info a[href*="tac-gia"]',
      '.author',
      '.byline a'
    ];
    for (const sel of authorSelectors) {
      const el = doc.querySelector(sel);
      if (el) {
        author = el.getAttribute('content') || el.textContent;
        author = this.cleanText(author);
        if (author && !author.toLowerCase().includes('updating') && !author.toLowerCase().includes('đang cập nhật')) {
          break;
        }
      }
    }

    // 3. Cover
    let cover = '';
    const coverSelectors = [
      '.summary_image img',
      '.tab-summary .summary_image img',
      '.manga-about img',
      'meta[property="og:image"]',
      '.book-info .book-img img',
      '.poster img',
      '.thumb img'
    ];
    for (const sel of coverSelectors) {
      const el = doc.querySelector(sel);
      if (el) {
        cover = el.getAttribute('data-src') || el.getAttribute('data-lazy-src') || el.getAttribute('src') || el.getAttribute('content') || '';
        if (cover) {
          if (!cover.startsWith('http')) {
            cover = new URL(cover, novelUrl).href;
          }
          break;
        }
      }
    }

    // 4. Description
    let description = '';
    const descSelectors = [
      '.description-summary .summary__content',
      '.summary__content',
      '.manga-excerpt',
      '.desc-text',
      '.story-detail-info',
      '.entry-content',
      'meta[property="og:description"]',
      'meta[name="description"]'
    ];
    for (const sel of descSelectors) {
      const el = doc.querySelector(sel);
      if (el) {
        description = el.getAttribute('content') || el.textContent;
        description = this.cleanText(description);
        if (description && description.length > 20) break;
      }
    }

    // 5. Chapters discovery
    let chapters = [];

    // Strategy A: WordPress Madara AJAX chapter endpoint
    try {
      const ajaxUrl = novelUrl.replace(/\/+$/, '') + '/ajax/chapters/';
      const ajaxHtml = await requestWithinDeadline(ajaxUrl, {
        method: 'POST',
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          'Referer': novelUrl
        }
      });

      if (ajaxHtml && ajaxHtml.includes('wp-manga-chapter')) {
        const ajaxDom = new JSDOM(ajaxHtml);
        const chapItems = Array.from(ajaxDom.window.document.querySelectorAll('li.wp-manga-chapter a'));
        const seen = new Set();
        for (const a of chapItems) {
          const href = a.getAttribute('href');
          const chapTitle = this.cleanText(a.textContent);
          if (href && !seen.has(href) && chapTitle) {
            seen.add(href);
            chapters.push({
              title: chapTitle,
              url: new URL(href, novelUrl).href
            });
          }
        }
        // Madara lists descending (latest chapter first), reverse to read sequentially
        chapters.reverse();
      }
    } catch (e) {
      // Not a Madara AJAX site or AJAX request failed
    }

    if (Date.now() >= deadlineAt) {
      throw new Error('Novel inspection exceeded its total time limit.');
    }

    // Strategy B: Static in-page chapter list selectors
    if (chapters.length === 0) {
      const chapLinks = Array.from(doc.querySelectorAll(
        '.listing-chapters a, .list-chapter a, #list-chapter a, .chapter-list a, .wp-manga-chapter a, ul.chapters a, .table-of-contents a, .list-chap a, #list-chapters a, .list-chapters a, .chapter-name a, .chapters-list a, .list-content a, .l-chapters a, .ul-list-chaps a, .list-truyen a, #dsc a, ol.chapter li a'
      ));

      const seen = new Set();
      for (const a of chapLinks) {
        const href = a.getAttribute('href');
        const chapTitle = this.cleanText(a.textContent);
        if (href && !seen.has(href) && chapTitle) {
          seen.add(href);
          chapters.push({
            title: chapTitle,
            url: new URL(href, novelUrl).href
          });
        }
      }
    }

    // Strategy C: Comprehensive DOM scan for chapter anchors
    if (chapters.length === 0) {
      const allAnchors = Array.from(doc.querySelectorAll('a[href]'));
      const seen = new Set();
      for (const a of allAnchors) {
        const href = a.getAttribute('href');
        const text = this.cleanText(a.textContent);
        if (!href || href === '#' || href.startsWith('javascript:')) continue;
        const isChapterPattern = /(chuong|chapter|chap|phan|hoi|tiet|c)[\-_]?\d+/i.test(href) ||
                                 /^(chương|chapter|phần|hồi|tiết|chap)\s*\d+/i.test(text);
        if (isChapterPattern && !seen.has(href)) {
          seen.add(href);
          chapters.push({
            title: text || `Chapter ${chapters.length + 1}`,
            url: new URL(href, novelUrl).href
          });
        }
      }
    }

    // Strategy D: Multi-page Post Pagination (e.g. WordPress <!--nextpage-->, WP-PageNavi, .page-links)
    if (chapters.length === 0) {
      const pagenaviElements = Array.from(doc.querySelectorAll(
        '.wp-pagenavi a, .wp-pagenavi span, .page-links a, .page-links span, .post-page-numbers, [class*="pagenavi"] a, [class*="pagenavi"] span, .entry-content .pagination a, .entry-content .pagination span'
      ));

      const baseStoryUrl = novelUrl.replace(/\/+$/, '') + '/';
      const pageNumbers = new Map();
      pageNumbers.set(1, baseStoryUrl);
      let maxPage = 1;

      for (const el of pagenaviElements) {
        const href = el.getAttribute ? el.getAttribute('href') : null;
        const text = this.cleanText(el.textContent);

        // Check text for page numbers or "Trang X / Y"
        const pagesMatch = text.match(/(?:\/|of|của)\s*(\d+)/i);
        if (pagesMatch) {
          const total = parseInt(pagesMatch[1], 10);
          if (total > maxPage && total <= 5000) maxPage = total;
        }

        if (/^\d+$/.test(text)) {
          const num = parseInt(text, 10);
          if (num > maxPage && num <= 5000) maxPage = num;
          if (num > 1 && href && !href.startsWith('#') && !href.startsWith('javascript:')) {
            pageNumbers.set(num, new URL(href, baseStoryUrl).href);
          }
        }

        if (href && !href.startsWith('#') && !href.startsWith('javascript:')) {
          const fullHref = new URL(href, baseStoryUrl).href;
          const subPath = fullHref.replace(baseStoryUrl, '').replace(/\/+$/, '');
          if (/^\d+$/.test(subPath)) {
            const num = parseInt(subPath, 10);
            if (num > maxPage && num <= 5000) maxPage = num;
            if (num > 1) {
              pageNumbers.set(num, fullHref);
            }
          }
        }
      }

      // Check last link specifically (a.last, a[aria-label="Last"], a[title*="cuối"])
      const lastLink = doc.querySelector('.wp-pagenavi a.last, .pagination a.last, a[aria-label*="last" i], a[title*="cuối" i]');
      if (lastLink) {
        const href = lastLink.getAttribute('href');
        const m = (href || '').match(/\/(\d+)\/?$/);
        if (m) {
          const total = parseInt(m[1], 10);
          if (total > maxPage && total <= 5000) maxPage = total;
        }
      }

      if (maxPage > 1) {
        // Detect URL pattern for intermediate/collapsed pages (default is `${baseStoryUrl}${n}/`)
        let buildSubpageUrl = (n) => n === 1 ? baseStoryUrl : `${baseStoryUrl}${n}/`;
        if (pageNumbers.has(2)) {
          const sample2 = pageNumbers.get(2);
          if (sample2.includes('?page=')) {
            buildSubpageUrl = (n) => n === 1 ? baseStoryUrl : `${baseStoryUrl}?page=${n}`;
          } else if (sample2.includes('?paged=')) {
            buildSubpageUrl = (n) => n === 1 ? baseStoryUrl : `${baseStoryUrl}?paged=${n}`;
          }
        }

        for (let n = 1; n <= maxPage; n++) {
          const chapUrl = pageNumbers.get(n) || buildSubpageUrl(n);
          chapters.push({
            title: `Chương ${n}`,
            url: chapUrl
          });
        }
      }
    }

    // Strategy E: If single chapter or one-shot URL with no TOC
    if (chapters.length === 0) {
      chapters.push({
        title: title || 'Chương 1',
        url: url
      });
    }

    // Pagination discovery for multi-page chapter lists
    if (chapters.length > 0 && chapters.length < 5000) {
      try {
        const pageLinks = Array.from(doc.querySelectorAll(
          '.pagination a, ul.pagination a, .page-nav a, a.page-numbers, .nav-links a, a[href*="page="], a[href*="/trang-"]'
        ));
        const visitedPages = new Set([novelUrl]);
        const pagesToVisit = [];
        for (const pl of pageLinks) {
          const href = pl.getAttribute('href');
          if (href && !href.startsWith('#') && !href.startsWith('javascript:')) {
            const fullUrl = new URL(href, novelUrl).href;
            if (!visitedPages.has(fullUrl)) {
              visitedPages.add(fullUrl);
              pagesToVisit.push(fullUrl);
            }
          }
        }

        const maxPages = Math.min(pagesToVisit.length, 15);
        for (let pIdx = 0; pIdx < maxPages; pIdx++) {
          if (Date.now() >= deadlineAt - 5000) break;
          const pageUrl = pagesToVisit[pIdx];
          try {
            const pageHtml = await requestWithinDeadline(pageUrl);
            const pageDoc = new JSDOM(pageHtml, { url: pageUrl }).window.document;
            const extraAnchors = Array.from(pageDoc.querySelectorAll(
              '.listing-chapters a, .list-chapter a, #list-chapter a, .chapter-list a, .wp-manga-chapter a, ul.chapters a, .table-of-contents a, .list-chap a, a[href]'
            ));
            for (const a of extraAnchors) {
              const href = a.getAttribute('href');
              const text = this.cleanText(a.textContent);
              if (!href || href === '#' || href.startsWith('javascript:')) continue;
              const isChap = /(chuong|chapter|chap|phan|hoi|tiet|c)[\-_]?\d+/i.test(href) ||
                             /^(chương|chapter|phần|hồi|tiết|chap)\s*\d+/i.test(text);
              const fullHref = new URL(href, pageUrl).href;
              if (isChap && !seen.has(fullHref)) {
                seen.add(fullHref);
                chapters.push({
                  title: text || `Chapter ${chapters.length + 1}`,
                  url: fullHref
                });
              }
            }
          } catch (pErr) {}
        }
      } catch (e) {}
    }

    // Detect if chapters are listed in descending order (e.g. Chapter 90 down to Chapter 1)
    if (chapters.length >= 2) {
      const numFirst = this.extractChapterNumber(chapters[0].title) || this.extractChapterNumber(chapters[0].url);
      const numLast = this.extractChapterNumber(chapters[chapters.length - 1].title) || this.extractChapterNumber(chapters[chapters.length - 1].url);
      if (numFirst !== null && numLast !== null && numFirst > numLast) {
        chapters.reverse();
      }
    }

    // Format indexed chapters
    const indexedChapters = chapters.map((c, i) => {
      const idMatch = c.url.match(/[\-_](\d+)\/?$/) || c.url.match(/\/(\d+)\/?$/);
      return {
        index: i + 1,
        id: idMatch ? idMatch[1] : String(i + 1),
        title: c.title,
        url: c.url
      };
    });

    return {
      bookId: slug,
      title,
      author,
      cover,
      description,
      totalChapters: indexedChapters.length,
      chapters: indexedChapters
    };
  }

  /**
   * Fetch and sanitize a single chapter's content
   */
  async fetchChapter(url) {
    const html = await this.request(url);
    const dom = new JSDOM(html, { url });
    const doc = dom.window.document;

    // Remove noise elements
    const removeSelectors = [
      'script', 'style', 'iframe', 'noscript', '.ads', '.ad-box',
      '.adsbygoogle', '.sharedaddy', '.wp-manga-nav', '.navigation',
      '.header', '.footer', '.comment-area', '#comments',
      '.wp-pagenavi', '.page-links', '.post-page-numbers'
    ];
    removeSelectors.forEach(sel => {
      doc.querySelectorAll(sel).forEach(el => el.remove());
    });

    // Extract Chapter Title
    let title = '';
    const titleTagMatch = doc.title ? doc.title.match(/(?:-\s*)(Chương\s*\d+|Phần\s*\d+)/i) : null;
    if (titleTagMatch) {
      title = titleTagMatch[1];
    }
    if (!title) {
      const titleSelectors = [
        'h1.text-center',
        'h1.entry-title',
        '#chapter-heading',
        '.breadcrumb li.active',
        '.chapter-title',
        'h1',
        'h2'
      ];
      for (const sel of titleSelectors) {
        const el = doc.querySelector(sel);
        if (el) {
          title = this.cleanText(el.textContent);
          if (title) break;
        }
      }
    }
    if (!title) {
      title = `Chương ${chapterIndex}`;
    }

    // Extract Novel Title from breadcrumb if available
    let novelTitle = '';
    const breadcrumbLinks = Array.from(doc.querySelectorAll('.breadcrumb a, .breadcrumbs a'));
    if (breadcrumbLinks.length >= 2) {
      novelTitle = this.cleanText(breadcrumbLinks[1].textContent);
    }

    // Locate Content Container
    const contentSelectors = [
      '.reading-content .text-left',
      '.reading-content',
      '#chapter-content',
      '.chapter-content',
      '#chapter-c',
      '.chapter-c',
      '#content',
      '.content',
      '.entry-content_wrap',
      '.entry-content',
      '.user-content',
      '#js-read__content',
      '#story-text',
      '.story-text',
      '.prose',
      'article',
      '.post-content',
      '#read-content',
      '.read-content',
    ];

    let contentEl = null;
    for (const sel of contentSelectors) {
      const el = doc.querySelector(sel);
      if (el && el.textContent.trim().length > 100) {
        contentEl = el;
        break;
      }
    }

    // Mozilla Readability fallback for clean content extraction on any modern web layout
    if (!contentEl) {
      try {
        const { Readability } = require('@mozilla/readability');
        const reader = new Readability(doc.cloneNode(true));
        const article = reader.parse();
        if (article && article.content) {
          const artDom = new JSDOM(article.content);
          contentEl = artDom.window.document.body;
        }
      } catch (readabilityErr) {}
    }

    // Largest text container fallback if no known selector matched
    if (!contentEl) {
      let maxLen = 0;
      doc.querySelectorAll('div, section, article, main').forEach(el => {
        if (el.matches('header, nav, footer, aside, .sidebar, .comments, .navbar')) return;
        const text = el.textContent.trim();
        if (text.length > maxLen) {
          maxLen = text.length;
          contentEl = el;
        }
      });
    }

    if (!contentEl) {
      throw new Error(`Unable to find chapter text content container on ${url}`);
    }

    // Extract cleanly formatted paragraphs without losing raw text nodes or text kicked out of broken tags
    const clone = contentEl.cloneNode(true);
    clone.querySelectorAll('br').forEach(br => br.replaceWith('\n'));
    clone.querySelectorAll('p, div, center, blockquote, h1, h2, h3, h4, h5, h6, section, article').forEach(el => {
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
      // Omit standalone repeated chapter header if it sits at the very beginning
      if (i === 0 && /^(phần|chương|chapter|hồi|chap)\s*\d+$/i.test(p)) {
        continue;
      }
      paragraphs.push(p);
    }

    const contentHtml = paragraphs.map(p => `<p>${p.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`).join('\n');
    const plainText = paragraphs.join('\n\n');

    // Next chapter link detection
    let nextChapterUrl = null;
    const nextLinks = Array.from(doc.querySelectorAll('a[rel="next"], .next-chap, .nav-next a, a.next_page, a.btn-next, .nav-links a'));
    for (const a of nextLinks) {
      const text = a.textContent.toLowerCase();
      if (a.getAttribute('rel') === 'next' || text.includes('tiếp') || text.includes('sau') || text.includes('next')) {
        const href = a.getAttribute('href');
        if (href && href !== '#' && !href.startsWith('javascript:')) {
          nextChapterUrl = new URL(href, url).href;
          break;
        }
      }
    }

    const idMatch = url.match(/[\-_](\d+)\/?$/) || url.match(/\/(\d+)\/?$/);
    const chapterId = idMatch ? idMatch[1] : 'unknown';

    return {
      id: chapterId,
      title: title || 'Chương không tên',
      novelTitle: novelTitle || '',
      contentHtml,
      plainText,
      charCount: plainText.length,
      paragraphCount: paragraphs.length,
      nextChapterUrl
    };
  }
}

module.exports = GenericNovelAdapter;
