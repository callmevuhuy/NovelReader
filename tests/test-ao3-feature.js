const { app } = require('electron');
const NovelJobManager = require('../src/utils/main/importer/job-manager');
const assert = require('assert');

app.whenReady().then(async () => {
  app.configureHostResolver({
    secureDnsMode: 'secure',
    secureDnsServers: [
      'https://cloudflare-dns.com/dns-query',
      'https://dns.google/dns-query'
    ]
  });

  const manager = new NovelJobManager();
  const url = 'https://archiveofourown.org/works/94243666/chapters/251533321';

  console.log('--- TEST 1: Inspect AO3 Work ---');
  const manifest = await manager.inspectNovel(url);
  console.log('Book ID:', manifest.bookId);
  console.log('Title:', manifest.title);
  console.log('Author:', manifest.author);
  console.log('Total Chapters:', manifest.totalChapters);

  assert.strictEqual(manifest.bookId, 'ao3-94243666');
  assert.strictEqual(manifest.totalChapters, 19, `Expected 19 chapters, got ${manifest.totalChapters}`);
  assert.strictEqual(manifest.chapters.length, 19);
  assert.strictEqual(manifest.chapters[0].title, '1. Making No Noise');
  assert.strictEqual(manifest.chapters[18].title, '19. The Sign of the Cross');
  console.log('PASS: Inspect found all 19 chapters with correct titles!');

  console.log('\n--- TEST 2: Fetch Single Chapter ---');
  const chap1Url = manifest.chapters[0].url;
  const result = await manager.fetchSingleChapter(chap1Url, 1);
  const chapterData = result.savedChapter;
  console.log('Chapter 1 Title:', chapterData.title);
  console.log('Char Count:', chapterData.charCount);
  assert.ok(chapterData.charCount > 10000, `Expected >10000 chars, got ${chapterData.charCount}`);
  assert.ok(chapterData.contentHtml.includes('<p>'), 'HTML should contain formatted paragraphs');
  console.log('PASS: Chapter 1 fetched with clean text and HTML!');

  console.log('\nALL AO3 FEATURE TESTS PASSED 100%!');
  app.quit();
});
