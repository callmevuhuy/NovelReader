const assert = require('assert');
const path = require('path');
const fs = require('fs');
const DocLNAdapter = require('../src/utils/main/importer/adapters/docln');
const NovelJobManager = require('../src/utils/main/importer/job-manager');
const EpubExporter = require('../src/utils/main/importer/epub-exporter');

async function runDocLNTests() {
  console.log('--- 1. Testing URL Matching & Resolution ---');
  const adapter = new DocLNAdapter();

  assert.strictEqual(adapter.canHandle('https://docln.net/truyen/22896-gal-game'), true);
  assert.strictEqual(adapter.canHandle('https://www.docln.net/truyen/26233-dung-si'), true);
  assert.strictEqual(adapter.canHandle('https://ln.hako.vn/truyen/1234-test'), true);
  assert.strictEqual(adapter.canHandle('https://wattpad.com/story/123'), false);

  const resolvedNovel = adapter.resolveDocLNUrls('https://docln.net/truyen/22896-gal-game?__cf_chl_tk=123');
  assert.strictEqual(resolvedNovel.seriesSlug, '22896-gal-game');
  assert.strictEqual(resolvedNovel.novelUrl, 'https://docln.net/truyen/22896-gal-game');
  assert.strictEqual(resolvedNovel.isChapterUrl, false);

  const resolvedChap = adapter.resolveDocLNUrls('https://docln.net/truyen/22896-gal-game/c296225-chuong-1');
  assert.strictEqual(resolvedChap.seriesSlug, '22896-gal-game');
  assert.strictEqual(resolvedChap.chapterSlug, 'c296225-chuong-1');
  assert.strictEqual(resolvedChap.novelUrl, 'https://docln.net/truyen/22896-gal-game');
  assert.strictEqual(resolvedChap.isChapterUrl, true);
  console.log('PASSED: URL matching & resolution tests.');

  console.log('\n--- 2. Testing Live Inspect Novel (Gal Game 22896) ---');
  const novelUrl = 'https://docln.net/truyen/22896-co-ve-nhu-cac-nu-chinh-trong-gal-game-sau-khi-tranh-duoc-bad-ending-da-doc-duoc-nhat-ky-cua-toi-va-phat-hien-ra-bi-mat-ma-toi-da-che-giau';
  const info = await adapter.inspectNovel(novelUrl);

  assert.ok(info.title.includes('Gal Game'), 'Title must match Gal Game series');
  assert.ok(info.chapters.length >= 40, `Expected at least 40 chapters, got ${info.chapters.length}`);
  assert.ok(info.cover && info.cover.startsWith('http'), 'Cover URL must be valid');
  assert.strictEqual(info.adapter, 'DocLN');

  console.log(`Title: "${info.title}"`);
  console.log(`Total Chapters parsed: ${info.totalChapters}`);
  console.log(`Sample Chapter 1: "${info.chapters[0].title}" -> ${info.chapters[0].url}`);
  console.log(`Sample Chapter 2: "${info.chapters[1].title}" -> ${info.chapters[1].url}`);
  console.log('PASSED: Live inspect novel.');

  console.log('\n--- 3. Testing Pure Node Decryption on Chapter 1 (Novel 22896) ---');
  const chap1Url = 'https://docln.net/truyen/22896-co-ve-nhu-cac-nu-chinh-trong-gal-game-sau-khi-tranh-duoc-bad-ending-da-doc-duoc-nhat-ky-cua-toi-va-phat-hien-ra-bi-mat-ma-toi-da-che-giau/c296225-chuong-1-toi-da-song-sot-sau-ket-cuc-bad-ending';
  const chap1 = await adapter.fetchChapter(chap1Url, 1);

  assert.strictEqual(chap1.index, 1);
  assert.ok(chap1.title.includes('Chương 1'), 'Chapter title must contain Chương 1');
  assert.ok(chap1.charCount > 10000, `Expected > 10,000 chars, got ${chap1.charCount}`);
  assert.ok(chap1.contentHtml.includes('Iriya Satoshi'), 'Decrypted content must contain Iriya Satoshi');
  assert.ok(chap1.contentHtml.includes('sống sót'), 'Decrypted content must contain sống sót');
  console.log(`Chapter 1 fetched & decrypted: ${chap1.charCount} characters.`);
  console.log('PASSED: Chapter 1 decryption.');

  console.log('\n--- 4. Testing Pure Node Decryption on Chapter 1 (Novel 26233) ---');
  const chap2Url = 'https://docln.net/truyen/26233-toi-da-nuoi-duong-dung-si-vo-lai-qua-tot/c401943-1-khoi-dau-moi';
  const chap2 = await adapter.fetchChapter(chap2Url, 1);

  assert.ok(chap2.title.includes('1. Khởi Đầu Mới'), 'Chapter title must match');
  assert.ok(chap2.charCount > 10000, `Expected > 10,000 chars, got ${chap2.charCount}`);
  assert.ok(chap2.contentHtml.includes('diệt vong'), 'Decrypted content must contain diệt vong');
  console.log(`Chapter 2 fetched & decrypted: ${chap2.charCount} characters.`);
  console.log('PASSED: Chapter 2 decryption.');

  console.log('\n--- 4b. Testing Hako.vn Domain (Novel 15056) ---');
  const hakoUrl = 'https://ln.hako.vn/truyen/15056-kisu-nante-dekinai-deshoto-chouhatsu-suru-namaikina-osananajimi-wo-wakarasete-yattara-yosou-ijou-ni-dereta';
  const hakoInfo = await adapter.inspectNovel(hakoUrl);
  assert.ok(hakoInfo.title.includes('hôn'), 'Title must match Hako novel 15056');
  assert.strictEqual(hakoInfo.domain, 'ln.hako.vn');
  assert.ok(hakoInfo.totalChapters >= 40, `Expected at least 40 chapters, got ${hakoInfo.totalChapters}`);

  const hakoChapUrl = 'https://ln.hako.vn/truyen/15056-kisu-nante-dekinai-deshoto-chouhatsu-suru-namaikina-osananajimi-wo-wakarasete-yattara-yosou-ijou-ni-dereta/c113037-chuong-01-day-mot-bai-hoc-tu-nu-hon-dau-phan-1';
  const hakoChap = await adapter.fetchChapter(hakoChapUrl, 1);
  assert.ok(hakoChap.charCount > 10000, `Expected > 10,000 chars, got ${hakoChap.charCount}`);
  assert.ok(hakoChap.contentHtml.includes('Kamishiro-san'), 'Must contain character Kamishiro-san');
  console.log(`Hako 15056 Chapter 1 fetched & decrypted: ${hakoChap.charCount} characters.`);
  console.log('PASSED: Hako.vn domain test.');

  console.log('\n--- 5. Testing NovelJobManager Integration & EPUB Export ---');
  const manager = new NovelJobManager();
  const matchedAdapter = manager.getAdapter(novelUrl);
  assert.ok(matchedAdapter instanceof DocLNAdapter, 'Manager must match DocLNAdapter');

  const inspected = await manager.inspectNovel(novelUrl);
  assert.ok(inspected.savedManifest, 'Manifest must be created in local storage');

  // Save 1 chapter into local storage
  manager.storage.saveChapter(inspected.bookId, {
    index: 1,
    id: chap1.id,
    title: chap1.title,
    url: chap1.url,
    contentHtml: chap1.contentHtml,
    charCount: chap1.charCount,
  });

  const exporter = new EpubExporter(manager.storage);
  const exportRes = await exporter.exportBook(inspected.bookId);
  assert.ok(fs.existsSync(exportRes.exportPath), 'EPUB file must be generated successfully');
  assert.ok(exportRes.sizeBytes > 2000, `EPUB file size must be > 2KB, got ${exportRes.sizeBytes}`);
  console.log(`EPUB generated at: ${exportRes.exportPath} (${exportRes.sizeBytes} bytes)`);

  // Cleanup test EPUB
  try { fs.unlinkSync(exportRes.exportPath); } catch (_) {}

  console.log('\nALL DOCLN ADAPTER TESTS PASSED 100%!');
}

runDocLNTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
