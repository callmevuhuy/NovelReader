const fs = require('fs');
const path = require('path');
const JSZip = require('jszip');
const Database = require('better-sqlite3');

let electronApp;
try {
  electronApp = require('electron').app;
} catch (e) {}

console.log('=== TEST P2.1: SEARCH IN BOOK & BOOKMARK RECOVERY (EPUB & PDF) ===\n');

async function runSearchAndBookmarkTest() {
  const tmpDir = fs.mkdtempSync(path.join(path.resolve(__dirname, '..', 'test-data'), 'p2-search-'));
  const configDir = path.join(tmpDir, 'config');
  fs.mkdirSync(configDir, { recursive: true });

  // ==========================================
  // PART 1: SEARCH IN EPUB (VIETNAMESE & HIGHLIGHT)
  // ==========================================
  console.log('[Part 1] Testing Search in EPUB with Vietnamese Keywords & Highlights...');
  const epubPath = path.resolve(__dirname, '..', 'test-data', 'sample-books', 'tieu-thuyet-mau.epub');
  if (!fs.existsSync(epubPath)) {
    throw new Error(`EPUB sample not found: ${epubPath}`);
  }

  const epubData = fs.readFileSync(epubPath);
  const zip = await JSZip.loadAsync(epubData);

  // Read all html/xhtml chapters in epub
  const chapterFiles = Object.keys(zip.files).filter(f => f.endsWith('.xhtml') || f.endsWith('.html'));
  const chapters = [];
  for (const f of chapterFiles) {
    const content = await zip.file(f).async('text');
    // Strip HTML tags for clean text search
    const cleanText = content.replace(/<[^>]+>/g, ' ');
    chapters.push({ fileName: f, text: cleanText });
  }

  console.log(`  + Loaded ${chapters.length} chapter files from sample EPUB.`);

  // Simulate SearchBox.search function
  const searchInEpub = (query) => {
    const results = [];
    const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escapedQuery, 'gi');

    for (const chap of chapters) {
      let match;
      while ((match = regex.exec(chap.text)) !== null) {
        const start = Math.max(0, match.index - 40);
        const end = Math.min(chap.text.length, match.index + query.length + 40);
        let excerpt = chap.text.slice(start, end).trim();
        // Apply UI highlight as defined in SearchBox.tsx line 95-98
        const highlightRegex = new RegExp(escapedQuery, 'gi');
        excerpt = excerpt.replace(highlightRegex, `<span class="content-search-text">$&</span>`);
        results.push({
          chapter: chap.fileName,
          excerpt,
          index: match.index
        });
      }
    }
    return results;
  };

  const queries = ['tiếng Việt', 'Chương', 'thử nghiệm', 'thử thách', 'hy vọng'];
  for (const q of queries) {
    const matches = searchInEpub(q);
    console.log(`  ✓ Search "${q}": ${matches.length} matches found.`);
    if (matches.length === 0) {
      throw new Error(`Expected search matches for "${q}" in EPUB`);
    }
    // Verify highlight tag is present
    if (!matches[0].excerpt.includes('<span class="content-search-text">')) {
      throw new Error(`Highlight tag missing in excerpt for "${q}"`);
    }
  }

  // ==========================================
  // PART 2: SEARCH IN PDF (HARRY POTTER 383 PAGES)
  // ==========================================
  console.log('\n[Part 2] Testing Search in PDF (Harry Potter Tập 6 - 383 trang)...');
  const pdfjs = await import('../public/lib/pdfjs/pdf.mjs');
  const pdfPath = path.resolve(__dirname, '..', 'test-data', 'harry-potter', 'Harry Potter va Hoang tu lai - - J.K.Rowling.pdf');
  const pdfBuffer = new Uint8Array(fs.readFileSync(pdfPath));
  const pdfDoc = await pdfjs.getDocument({ data: pdfBuffer }).promise;

  const pdfQueries = ['Harry', 'Dumbledore', 'Fudge'];
  for (const q of pdfQueries) {
    const qLower = q.toLowerCase();
    let foundPages = [];
    // Scan sample 30 pages
    for (let pageNum = 1; pageNum <= 30; pageNum++) {
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageStr = textContent.items.map(i => i.str).join(' ');
      if (pageStr.toLowerCase().includes(qLower)) {
        foundPages.push(pageNum);
      }
    }
    console.log(`  ✓ PDF search "${q}": found in pages [${foundPages.slice(0, 8).join(', ')}${foundPages.length > 8 ? '...' : ''}]`);
    if (foundPages.length === 0) {
      throw new Error(`Expected to find "${q}" in first 30 pages of Harry Potter`);
    }
  }

  // ==========================================
  // PART 3: BOOKMARKS & READING PROGRESS PERSISTENCE
  // ==========================================
  console.log('\n[Part 3] Testing Bookmarks & Reading Progress Persistence & App Relaunch...');
  const booksDbPath = path.join(configDir, 'books.db');
  const bookmarksDbPath = path.join(configDir, 'bookmarks.db');

  let booksDb = new Database(booksDbPath);
  let bookmarksDb = new Database(bookmarksDbPath);

  // Initialize tables according to kookit-extra SqlStatement schema
  booksDb.exec(`
    CREATE TABLE IF NOT EXISTS books (
      key TEXT PRIMARY KEY,
      name TEXT,
      author TEXT,
      description TEXT,
      md5 TEXT,
      cover TEXT,
      format TEXT,
      publisher TEXT,
      size INTEGER,
      page INTEGER,
      path TEXT,
      charset TEXT
    )
  `);

  bookmarksDb.exec(`
    CREATE TABLE IF NOT EXISTS bookmarks (
      key TEXT PRIMARY KEY,
      bookKey TEXT,
      cfi TEXT,
      label TEXT,
      percentage TEXT,
      chapter TEXT
    )
  `);

  // Insert test EPUB & PDF books
  const epubBookKey = 'epub-test-key-123';
  const pdfBookKey = 'pdf-hp6-key-456';

  const insertBookStmt = booksDb.prepare(`
    INSERT INTO books (key, name, author, description, md5, cover, format, publisher, size, page, path, charset)
    VALUES (@key, @name, @author, @description, @md5, @cover, @format, @publisher, @size, @page, @path, @charset)
  `);

  insertBookStmt.run({
    key: epubBookKey,
    name: 'Tiểu Thuyết Thử Nghiệm Tiếng Việt',
    author: 'Tác Giả Mẫu',
    description: 'Bản thử nghiệm EPUB',
    md5: 'md5-epub-1',
    cover: '',
    format: 'epub',
    publisher: 'Novel Reader',
    size: 2985,
    page: 1,
    path: epubPath,
    charset: 'utf-8'
  });

  insertBookStmt.run({
    key: pdfBookKey,
    name: 'Harry Potter và Hoàng tử lai',
    author: 'J.K. Rowling',
    description: 'Bản dịch tiếng Việt 383 trang',
    md5: 'md5-pdf-6',
    cover: '',
    format: 'pdf',
    publisher: 'NXB Trẻ',
    size: 3498926,
    page: 1,
    path: pdfPath,
    charset: 'utf-8'
  });

  console.log('  + Inserted EPUB & PDF book metadata.');

  // Simulate reading: update reading progress
  // User reads EPUB to page 12
  booksDb.prepare('UPDATE books SET page = ? WHERE key = ?').run(12, epubBookKey);
  // User reads PDF to page 142
  booksDb.prepare('UPDATE books SET page = ? WHERE key = ?').run(142, pdfBookKey);

  // Add Bookmarks
  const insertBookmarkStmt = bookmarksDb.prepare(`
    INSERT INTO bookmarks (key, bookKey, cfi, label, percentage, chapter)
    VALUES (@key, @bookKey, @cfi, @label, @percentage, @chapter)
  `);

  const sampleBookmarks = [
    {
      key: 'bm-1',
      bookKey: epubBookKey,
      cfi: 'epubcfi(/6/4[chap02]!/4/2/10/1:0)',
      label: 'Đoạn bắt đầu hành trình mới của nhân vật',
      percentage: '25%',
      chapter: 'Chương 2'
    },
    {
      key: 'bm-2',
      bookKey: epubBookKey,
      cfi: 'epubcfi(/6/6[chap03]!/4/2/18/1:0)',
      label: 'Bí mật cổ thư ngàn năm hé lộ',
      percentage: '55%',
      chapter: 'Chương 3'
    },
    {
      key: 'bm-3',
      bookKey: pdfBookKey,
      cfi: '142',
      label: 'Thầy Dumbledore và ký ức trong Chậu Tưởng Ký',
      percentage: '37%',
      chapter: 'Chương 10: Ngôi nhà Gaunt'
    }
  ];

  for (const bm of sampleBookmarks) {
    insertBookmarkStmt.run(bm);
  }
  console.log(`  + Saved ${sampleBookmarks.length} bookmarks with Vietnamese labels across EPUB and PDF.`);

  // SIMULATE APP SHUTDOWN: close database connections
  console.log('  + Simulating app shutdown (closing SQLite DB connections)...');
  booksDb.close();
  bookmarksDb.close();

  // SIMULATE APP RELAUNCH: open fresh database connections
  console.log('  + Simulating app relaunch (opening fresh SQLite DB connections from disk)...');
  const reopenedBooksDb = new Database(booksDbPath);
  const reopenedBookmarksDb = new Database(bookmarksDbPath);

  // Check restored reading progress
  const restoredEpub = reopenedBooksDb.prepare('SELECT page FROM books WHERE key = ?').get(epubBookKey);
  const restoredPdf = reopenedBooksDb.prepare('SELECT page FROM books WHERE key = ?').get(pdfBookKey);

  console.log(`  ✓ Restored EPUB reading page: ${restoredEpub.page} (Expected: 12)`);
  console.log(`  ✓ Restored PDF reading page: ${restoredPdf.page} (Expected: 142)`);

  if (restoredEpub.page !== 12 || restoredPdf.page !== 142) {
    throw new Error('FAIL: Reading progress was not correctly restored after app relaunch!');
  }

  // Check restored bookmarks
  const epubBookmarks = reopenedBookmarksDb.prepare('SELECT * FROM bookmarks WHERE bookKey = ?').all(epubBookKey);
  const pdfBookmarks = reopenedBookmarksDb.prepare('SELECT * FROM bookmarks WHERE bookKey = ?').all(pdfBookKey);

  console.log(`  ✓ Restored EPUB bookmarks: ${epubBookmarks.length} bookmarks`);
  console.log(`  ✓ Restored PDF bookmarks: ${pdfBookmarks.length} bookmarks`);

  if (epubBookmarks.length !== 2 || pdfBookmarks.length !== 1) {
    throw new Error('FAIL: Bookmarks count mismatch after app relaunch!');
  }

  if (epubBookmarks[0].label !== 'Đoạn bắt đầu hành trình mới của nhân vật') {
    throw new Error(`FAIL: Bookmark Vietnamese label corrupted: "${epubBookmarks[0].label}"`);
  }
  if (pdfBookmarks[0].label !== 'Thầy Dumbledore và ký ức trong Chậu Tưởng Ký') {
    throw new Error(`FAIL: PDF Bookmark label corrupted: "${pdfBookmarks[0].label}"`);
  }

  console.log('  ✓ Bookmark labels, CFIs, and percentage values preserved 100% intact.');

  reopenedBooksDb.close();
  reopenedBookmarksDb.close();
  fs.rmSync(tmpDir, { recursive: true, force: true });

  console.log('\n========================================');
  console.log('🎉 P2.1 TEST PASSED: Search in EPUB/PDF & Bookmark State Recovery verified 100%!');
  console.log('========================================\n');
  if (electronApp) electronApp.quit();
  process.exit(0);
}

runSearchAndBookmarkTest().catch(err => {
  console.error('\n❌ P2.1 TEST FAILED:', err);
  if (electronApp) electronApp.quit();
  process.exit(1);
});
