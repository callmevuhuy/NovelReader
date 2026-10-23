const createDOMPurify = require('dompurify');
const { JSDOM } = require('jsdom');

const sanitizerWindow = new JSDOM('').window;
const DOMPurify = createDOMPurify(sanitizerWindow);

/**
 * Base Novel Adapter Interface
 * All site-specific scrapers must implement this interface.
 */
class BaseAdapter {
  constructor(name) {
    this.name = name;
  }

  /**
   * Check if this adapter can handle the given URL
   * @param {string} url
   * @returns {boolean}
   */
  canHandle(url) {
    throw new Error('canHandle() must be implemented');
  }

  /**
   * Inspect novel from URL and return metadata & chapter list preview
   * @param {string} url
   * @returns {Promise<{
   *   bookId: string,
   *   title: string,
   *   author: string,
   *   cover: string,
   *   description: string,
   *   totalChapters: number,
   *   chapters: Array<{ index: number, id: string, title: string, url: string }>
   * }>}
   */
  async inspectNovel(url) {
    throw new Error('inspectNovel() must be implemented');
  }

  /**
   * Fetch a single chapter content
   * @param {string} url
   * @returns {Promise<{
   *   id: string,
   *   index?: number,
   *   title: string,
   *   novelTitle: string,
   *   contentHtml: string,
   *   plainText: string,
   *   charCount: number,
   *   nextChapterUrl?: string | null
   * }>}
   */
  async fetchChapter(url) {
    throw new Error('fetchChapter() must be implemented');
  }

  /**
   * Sanitize HTML content: remove scripts, styles, dangerous tags, preserve paragraphs
   * @param {string} rawHtml
   * @returns {string}
   */
  sanitizeHtml(rawHtml) {
    if (!rawHtml) return '';
    return DOMPurify.sanitize(rawHtml, {
      ALLOWED_TAGS: ['p', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'del', 'strike', 'span', 'div', 'blockquote', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
      ALLOWED_ATTR: []
    }).trim();
  }
}

module.exports = BaseAdapter;
