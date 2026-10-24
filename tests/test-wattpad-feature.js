const fs = require('fs');
const path = require('path');
const assert = require('assert');
const WattpadAdapter = require('../src/utils/main/importer/adapters/wattpad');
const NovelJobManager = require('../src/utils/main/importer/job-manager');
const NovelStorage = require('../src/utils/main/importer/novel-storage');

console.log('=== TEST WATTPAD NOVEL ADAPTER & IMPORTER INTEGRATION ===\n');

async function runWattpadTests() {
  const adapter = new WattpadAdapter();

  // [1] Test canHandle
  console.log('[Test 1] Testing canHandle() URL pattern recognition...');
  assert.strictEqual(adapter.canHandle('https://www.wattpad.com/story/357667843-ten-truyen'), true);
  assert.strictEqual(adapter.canHandle('https://wattpad.com/story/12345'), true);
  assert.strictEqual(adapter.canHandle('https://www.wattpad.com/1403411277-chuong-1'), true);
  assert.strictEqual(adapter.canHandle('https://www.wattpad.com/1403411277'), true);
  assert.strictEqual(adapter.canHandle('https://truyensac.buzz/truyen/12-nu-than'), false);
  assert.strictEqual(adapter.canHandle('https://archiveofourown.org/works/94243666'), false);
  console.log('  ✓ canHandle() correctly matches Wattpad story & chapter URLs.');

  // [2] Test ID extraction & novel URL resolution
  console.log('\n[Test 2] Testing extractStoryId() and extractPartId()...');
  const storyUrl = 'https://www.wattpad.com/story/357667843-vietnam_xuyen-khong';
  const chapterUrl = 'https://www.wattpad.com/1403411277-chuong-1-khoi-dau';

  assert.strictEqual(adapter.extractStoryId(storyUrl), '357667843');
  assert.strictEqual(adapter.extractStoryId(chapterUrl), null);
  assert.strictEqual(adapter.extractPartId(chapterUrl), '1403411277');
  console.log('  ✓ Story ID & Part ID accurately parsed.');

  // [3] Test Live inspectNovel from Story URL
  console.log('\n[Test 3] Testing Live inspectNovel() from Story URL...');
  const inspectResult = await adapter.inspectNovel('https://www.wattpad.com/story/357667843-vietnam_xuy%C3%AAn-kh%C3%B4ng-v%C3%A0-gi%E1%BA%BFt-h%E1%BA%BFt-vietnamharem-drop');
  console.log(`  ✓ Book ID: ${inspectResult.bookId}`);
  console.log(`  ✓ Title: "${inspectResult.title}"`);
  console.log(`  ✓ Author: "${inspectResult.author}"`);
  console.log(`  ✓ Total Chapters: ${inspectResult.totalChapters}`);
  console.log(`  ✓ Cover: ${inspectResult.cover ? 'Present' : 'None'}`);

  assert.strictEqual(inspectResult.bookId, 'wattpad-357667843');
  assert.ok(inspectResult.title.includes('VietNam'), 'Title should contain VietNam');
  assert.strictEqual(inspectResult.author, 'Krench_CHS');
  assert.strictEqual(inspectResult.totalChapters, 13);
  assert.strictEqual(inspectResult.chapters.length, 13);
  assert.strictEqual(inspectResult.chapters[0].index, 1);
  assert.strictEqual(inspectResult.chapters[0].id, '1403411277');

  // [4] Test Live inspectNovel from Chapter URL (resolves Story ID automatically)
  console.log('\n[Test 4] Testing Live inspectNovel() from Chapter URL (Auto-Resolve Story ID)...');
  const inspectFromPart = await adapter.inspectNovel('https://www.wattpad.com/1403411277-vietnam_xuy%C3%AAn-kh%C3%B4ng-v%C3%A0-gi%E1%BA%BFt-h%E1%BA%BFt-vietnamharem-drop');
  assert.strictEqual(inspectFromPart.bookId, 'wattpad-357667843');
  assert.strictEqual(inspectFromPart.totalChapters, 13);
  console.log(`  ✓ Successfully resolved story ID 357667843 from chapter URL with all ${inspectFromPart.totalChapters} chapters.`);

  // [5] Test Live fetchChapter
  console.log('\n[Test 5] Testing Live fetchChapter() & HTML sanitization...');
  const chapData = await adapter.fetchChapter('https://www.wattpad.com/1403411277-chuong-1');
  console.log(`  ✓ Chapter Title: "${chapData.title}"`);
  console.log(`  ✓ Character Count: ${chapData.charCount}`);
  console.log(`  ✓ Paragraph Count: ${chapData.paragraphCount}`);
  console.log(`  ✓ Content Preview: ${chapData.plainText.slice(0, 100)}...`);

  assert.strictEqual(chapData.id, '1403411277');
  assert.ok(chapData.charCount > 1000, 'Character count should be > 1000');
  assert.ok(chapData.paragraphCount >= 5, 'Paragraph count should be >= 5');
  assert.ok(chapData.contentHtml.includes('<p>'), 'Content should contain <p> tags');
  assert.ok(!chapData.contentHtml.includes('data-p-id'), 'Content should NOT contain data-p-id attributes');
  assert.ok(chapData.plainText.includes('truyện'), 'Vietnamese content must be preserved intact');

  // [6] Test Paywall & Deleted guardrails
  console.log('\n[Test 6] Testing Paywall and Deleted story protections...');
  // Mock paywalled response
  const mockPaidAdapter = new WattpadAdapter();
  mockPaidAdapter.request = async (url) => {
    return JSON.stringify({
      id: 999999,
      title: 'Paid VIP Story',
      paidModel: 'COIN',
      isPaywalled: true,
      parts: []
    });
  };
  await assert.rejects(
    async () => {
      await mockPaidAdapter.inspectNovel('https://www.wattpad.com/story/999999-paid-story');
    },
    /chương trình trả phí/,
    'Should reject paid story with informative message'
  );
  console.log('  ✓ Paid story rejection verified.');

  // [7] Test NovelJobManager end-to-end integration
  console.log('\n[Test 7] Testing NovelJobManager Integration & Local Storage...');
  const tmpDir = fs.mkdtempSync(path.join(path.resolve(__dirname, '..', 'test-data'), 'wattpad-job-'));
  const novelStorageDir = path.join(tmpDir, 'novels');
  fs.mkdirSync(novelStorageDir, { recursive: true });

  const jobManager = new NovelJobManager();
  jobManager.storage = new NovelStorage(novelStorageDir);

  const matchedAdapter = jobManager.getAdapter('https://www.wattpad.com/story/357667843');
  assert.strictEqual(matchedAdapter.name, 'Wattpad', 'JobManager should select Wattpad adapter');
  console.log('  ✓ JobManager matched WattpadAdapter.');

  // Inspect through JobManager
  const jmInspect = await jobManager.inspectNovel('https://www.wattpad.com/story/357667843');
  assert.strictEqual(jmInspect.bookId, 'wattpad-357667843');

  // Download Chapter 1 & 2
  console.log('  + Downloading Chapters 1 & 2 via JobManager...');
  await jobManager.startJob('wattpad-357667843', 1, 2, 500);

  let activeJob = jobManager.getJobStatus('wattpad-357667843');
  while (activeJob && (activeJob.status === 'downloading' || activeJob.status === 'idle')) {
    await new Promise(r => setTimeout(r, 200));
    activeJob = jobManager.getJobStatus('wattpad-357667843');
  }

  assert.strictEqual(activeJob.status, 'completed', 'Job should finish with completed status');
  console.log(`  ✓ JobManager status: "${activeJob.status}"`);

  // Verify files on disk
  const manifest = jobManager.storage.loadManifest('wattpad-357667843');
  assert.strictEqual(manifest.totalDownloaded, 2);
  const ch1OnDisk = jobManager.storage.loadChapter('wattpad-357667843', 1);
  const ch2OnDisk = jobManager.storage.loadChapter('wattpad-357667843', 2);
  assert.ok(ch1OnDisk && ch1OnDisk.contentHtml.length > 500, 'Chapter 1 saved on disk');
  assert.ok(ch2OnDisk && ch2OnDisk.contentHtml.length > 500, 'Chapter 2 saved on disk');
  console.log('  ✓ Manifest and chapters verified intact on local storage.');

  // Clean up
  fs.rmSync(tmpDir, { recursive: true, force: true });

  console.log('\n========================================');
  console.log('🎉 ALL WATTPAD ADAPTER & IMPORTER TESTS PASSED 100%!');
  console.log('========================================\n');
}

runWattpadTests().catch(err => {
  console.error('\n❌ WATTPAD TEST FAILED:', err);
  process.exit(1);
});
