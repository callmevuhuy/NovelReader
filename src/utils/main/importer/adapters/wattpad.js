const { URL } = require('url');
const { JSDOM } = require('jsdom');
const BaseAdapter = require('../adapter-base');
const { requestText } = require('../safe-http');

class WattpadAdapter extends BaseAdapter {
  constructor() {
    super('Wattpad');
    this.defaultHeaders = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      'Accept': 'application/json, text/html, application/xhtml+xml, */*;q=0.9',
      'Accept-Language': 'vi,en-US;q=0.9,en;q=0.8',
      'Connection': 'close',
    };
  }

  canHandle(url) {
    if (!url || typeof url !== 'string') return false;
    try {
      const parsed = new URL(url);
      const host = parsed.hostname.toLowerCase();
      return host === 'wattpad.com' || host === 'www.wattpad.com' || host.endsWith('.wattpad.com');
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

  extractStoryId(url) {
    if (!url || typeof url !== 'string') return null;
    const match = url.match(/\/story\/(\d+)/i);
    return match ? match[1] : null;
  }

  extractPartId(url) {
    if (!url || typeof url !== 'string') return null;
    try {
      const parsed = new URL(url);
      // If query param ?id=123 exists
      if (parsed.searchParams.has('id')) {
        const id = parsed.searchParams.get('id');
        if (/^\d+$/.test(id)) return id;
      }
      // Path format: /1403411277-vietnam... or /1403411277
      const pathPart = parsed.pathname.replace(/^\/+/, '');
      if (!pathPart.startsWith('story/') && !pathPart.startsWith('user/') && !pathPart.startsWith('api/')) {
        const match = pathPart.match(/^(\d+)(?:-|$)/);
        if (match) return match[1];
      }
    } catch (e) {
      const match = url.match(/(?:wattpad\.com\/|^|\/)(\d{6,})(?:-|$)/);
      if (match) return match[1];
    }
    return null;
  }

  resolveNovelUrl(url) {
    const storyId = this.extractStoryId(url);
    if (storyId) {
      return {
        slug: `wattpad-${storyId}`,
        novelUrl: `https://www.wattpad.com/story/${storyId}`
      };
    }
    const partId = this.extractPartId(url);
    if (partId) {
      return {
        slug: `wattpad-part-${partId}`,
        novelUrl: url
      };
    }
    return {
      slug: 'wattpad-novel',
      novelUrl: url
    };
  }

  async getStoryIdFromPart(partId) {
    if (!partId) return null;
    // Step 1: Use fast REST API v3 story_parts endpoint
    try {
      const partInfoJson = await this.request(`https://www.wattpad.com/api/v3/story_parts/${partId}`);
      const partInfo = JSON.parse(partInfoJson);
      if (partInfo && (partInfo.groupId || partInfo.storyId)) {
        return String(partInfo.groupId || partInfo.storyId);
      }
    } catch (err) {
      // Fallback below
    }

    // Step 2: Fallback to scraping chapter HTML page
    try {
      const html = await this.request(`https://www.wattpad.com/${partId}`);
      const storyMatch = html.match(/\/story\/(\d+)/i);
      if (storyMatch) return storyMatch[1];

      const groupMatch = html.match(/["']groupId["']\s*:\s*["']?(\d+)/i);
      if (groupMatch) return groupMatch[1];
    } catch (err) {
      // Ignore
    }

    return null;
  }

  async inspectNovel(url) {
    let storyId = this.extractStoryId(url);

    if (!storyId) {
      const partId = this.extractPartId(url);
      if (partId) {
        storyId = await this.getStoryIdFromPart(partId);
      }
    }

    if (!storyId) {
      throw new Error(`Không tìm thấy mã truyện (Story ID) từ liên kết Wattpad: ${url}. Định dạng hợp lệ: https://www.wattpad.com/story/{id} hoặc https://www.wattpad.com/{part_id}`);
    }

    // Fetch story metadata from Wattpad REST API
    const storyApiUrl = `https://www.wattpad.com/api/v3/stories/${storyId}`;
    let data;
    try {
      const res = await this.request(storyApiUrl);
      data = JSON.parse(res);
    } catch (err) {
      if (err.message && (err.message.includes('404') || err.message.includes('Not Found'))) {
        throw new Error(`Truyện Wattpad ID ${storyId} không tồn tại hoặc đã bị gỡ.`);
      }
      if (err.message && (err.message.includes('403') || err.message.includes('Forbidden'))) {
        throw new Error(`Truyện Wattpad ID ${storyId} yêu cầu quyền riêng tư hoặc tài khoản được cấp phép.`);
      }
      throw new Error(`Lỗi kết nối tới Wattpad API: ${err.message}`);
    }

    if (!data) {
      throw new Error(`Không nhận được dữ liệu hợp lệ từ Wattpad cho Story ID: ${storyId}`);
    }

    // Check if story is paid / paywalled
    if (data.paidModel || data.isPaywalled || data.paywall) {
      throw new Error(`Tác phẩm "${data.title || storyId}" thuộc chương trình trả phí (Wattpad Paid Stories). Vui lòng ủng hộ tác giả trên ứng dụng Wattpad chính thức.`);
    }

    if (data.deleted) {
      throw new Error(`Tác phẩm "${data.title || storyId}" đã bị xóa hoặc ẩn khỏi Wattpad.`);
    }

    const title = (data.title || `Wattpad Story ${storyId}`).trim();
    const author = (data.user?.name || data.user?.username || 'Wattpad Author').trim();
    const cover = data.cover || '';
    const description = (data.description || '').trim();

    // Map and sanitize parts
    const rawParts = Array.isArray(data.parts) ? data.parts : [];
    const validParts = rawParts.filter(p => !p.draft);

    const chapters = validParts.map((p, index) => {
      let chapterUrl = p.url;
      if (!chapterUrl || !chapterUrl.startsWith('http')) {
        chapterUrl = `https://www.wattpad.com/${p.id}`;
      }
      return {
        index: index + 1,
        id: String(p.id),
        title: (p.title || `Chương ${index + 1}`).trim(),
        url: chapterUrl,
        length: p.length || 0,
      };
    });

    return {
      bookId: `wattpad-${storyId}`,
      title,
      author,
      cover,
      description,
      totalChapters: chapters.length,
      chapters,
      mature: Boolean(data.mature),
      completed: Boolean(data.completed)
    };
  }

  async fetchChapter(url) {
    const partId = this.extractPartId(url);
    if (!partId) {
      throw new Error(`Không xác định được mã chương (Part ID) từ URL: ${url}`);
    }

    let rawHtml = '';
    let chapterTitle = '';

    // Method 1: Fetch clean text stream via apiv2/storytext
    try {
      rawHtml = await this.request(`https://www.wattpad.com/apiv2/storytext?id=${partId}`);
    } catch (err) {
      // If apiv2 endpoint fails (403, 404, etc.), fallback to Method 2 below
    }

    // Method 2 (Fallback): Scrape chapter page directly
    if (!rawHtml || !rawHtml.includes('<p')) {
      try {
        const pageHtml = await this.request(`https://www.wattpad.com/${partId}`);
        const dom = new JSDOM(pageHtml);
        const doc = dom.window.document;

        // Try getting chapter title
        const h1 = doc.querySelector('header h1, .story-header h1, h1');
        if (h1 && h1.textContent) {
          chapterTitle = h1.textContent.trim();
        }

        // Try getting story text containers
        const textContainer = doc.querySelector('.story-text, .panel-reading, main');
        if (textContainer) {
          const paragraphs = textContainer.querySelectorAll('p[data-p-id], p');
          if (paragraphs.length > 0) {
            rawHtml = Array.from(paragraphs).map(p => `<p>${p.innerHTML}</p>`).join('\n');
          } else {
            rawHtml = textContainer.innerHTML;
          }
        }
      } catch (scrapeErr) {
        // Fallback error handling
      }
    }

    if (!rawHtml || rawHtml.trim().length === 0) {
      throw new Error(`Không thể lấy nội dung chương ${partId} từ Wattpad. Có thể chương đang được khóa hoặc yêu cầu đăng nhập.`);
    }

    // If chapterTitle is still unknown, fetch part metadata
    if (!chapterTitle) {
      try {
        const partMeta = await this.request(`https://www.wattpad.com/api/v3/story_parts/${partId}`);
        const parsedMeta = JSON.parse(partMeta);
        if (parsedMeta && parsedMeta.title) {
          chapterTitle = parsedMeta.title.trim();
        }
      } catch (e) {
        chapterTitle = `Chương ${partId}`;
      }
    }

    // Strip data-p-id and other internal attributes from paragraphs for clean HTML/EPUB
    const normalizedHtml = rawHtml.replace(/<p\s+[^>]*>/gi, '<p>');

    // Sanitize HTML
    const contentHtml = this.sanitizeHtml(normalizedHtml);

    // Extract clean plain text
    const plainText = contentHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const charCount = plainText.length;
    const paragraphMatches = contentHtml.match(/<p[\s>]/gi);
    const paragraphCount = paragraphMatches ? paragraphMatches.length : 1;

    return {
      id: String(partId),
      title: chapterTitle || `Chương ${partId}`,
      novelTitle: 'Wattpad',
      contentHtml,
      plainText,
      charCount,
      paragraphCount,
      nextChapterUrl: null
    };
  }
}

module.exports = WattpadAdapter;
