const fs = require('fs');
const path = require('path');
const NovelStorage = require('../src/utils/main/importer/novel-storage');
const NovelJobManager = require('../src/utils/main/importer/job-manager');

console.log('=== TEST P2.3: NETWORK DISCONNECT & RESUME RECOVERY ===\n');

async function runRecoveryTest() {
  const tmpDir = fs.mkdtempSync(path.join(path.resolve(__dirname, '..', 'test-data'), 'p2-recovery-'));
  const novelStorageDir = path.join(tmpDir, 'novels');
  fs.mkdirSync(novelStorageDir, { recursive: true });

  const jobManager = new NovelJobManager();
  jobManager.storage = new NovelStorage(novelStorageDir);

  // Create a custom mock adapter for reliable network simulation
  const fetchCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let simulateNetworkDown = false;

  const mockAdapter = {
    name: 'MockRecoveryAdapter',
    canHandle: (url) => url.startsWith('https://mock-novel.com/'),
    resolveNovelUrl: (url) => ({ novelUrl: url, slug: 'test-novel' }),
    inspectNovel: async (url) => ({
      bookId: 'test-novel',
      title: 'Truyện Thử Nghiệm Phục Hồi Mạng',
      author: 'Tác Giả Kiểm Thử',
      cover: '',
      description: 'Kiểm tra ngắt kết nối mạng và tiếp tục tải từ chương bị ngắt',
      totalChapters: 5,
      chapters: [
        { index: 1, title: 'Chương 1: Khởi đầu', url: 'https://mock-novel.com/chap-1' },
        { index: 2, title: 'Chương 2: Thử thách', url: 'https://mock-novel.com/chap-2' },
        { index: 3, title: 'Chương 3: Bão táp đứt mạng', url: 'https://mock-novel.com/chap-3' },
        { index: 4, title: 'Chương 4: Kết nối lại', url: 'https://mock-novel.com/chap-4' },
        { index: 5, title: 'Chương 5: Kết thúc đại viên mãn', url: 'https://mock-novel.com/chap-5' },
      ]
    }),
    fetchChapter: async (url) => {
      const match = url.match(/chap-(\d+)/);
      const idx = match ? parseInt(match[1]) : 1;
      fetchCounts[idx] = (fetchCounts[idx] || 0) + 1;

      if (simulateNetworkDown && idx === 3) {
        throw new Error('ENOTFOUND mock-novel.com: Mất kết nối Internet giữa chừng');
      }

      return {
        id: `mock-chap-${idx}`,
        title: `Chương ${idx}`,
        novelTitle: 'Truyện Thử Nghiệm Phục Hồi Mạng',
        nextChapterUrl: idx < 5 ? `https://mock-novel.com/chap-${idx + 1}` : null,
        charCount: 200,
        paragraphCount: 4,
        contentHtml: `<p>Nội dung chương ${idx} với tiếng Việt chuẩn có dấu.</p>`
      };
    }
  };

  jobManager.adapters.unshift(mockAdapter);

  // Step 1: Inspect novel
  console.log('[Step 1] Inspecting novel...');
  const inspectRes = await jobManager.inspectNovel('https://mock-novel.com/novel-1');
  console.log(`  ✓ Novel inspected: "${inspectRes.title}", Total chapters: ${inspectRes.chapters.length}`);

  // Step 2: Start download with network failure injected at Chapter 3
  console.log('\n[Step 2] Simulating download with network disconnect at Chapter 3...');
  simulateNetworkDown = true;
  
  // Set delayMs to minimal for fast test
  await jobManager.startJob('test-novel', 1, 5, 50);

  // Wait for background job execution to finish
  let activeJob = jobManager.getJobStatus('test-novel');
  while (activeJob && (activeJob.status === 'downloading' || activeJob.status === 'idle')) {
    await new Promise(r => setTimeout(r, 100));
    activeJob = jobManager.getJobStatus('test-novel');
  }

  console.log(`  ✓ Job terminated with status: "${activeJob.status}"`);
  console.log(`  ✓ Error message recorded: "${activeJob.error}"`);

  const intermediateManifest = jobManager.storage.loadManifest('test-novel');
  console.log(`  ✓ Manifest status: "${intermediateManifest.status}"`);
  console.log(`  ✓ Total downloaded so far: ${intermediateManifest.totalDownloaded}/5`);

  // Verify chapter statuses
  const ch1 = intermediateManifest.chapters.find(c => c.index === 1);
  const ch2 = intermediateManifest.chapters.find(c => c.index === 2);
  const ch3 = intermediateManifest.chapters.find(c => c.index === 3);

  if (ch1.status !== 'completed' || ch2.status !== 'completed') {
    throw new Error(`Expected Chapter 1 & 2 to be completed, got ch1: ${ch1.status}, ch2: ${ch2.status}`);
  }
  if (ch3.status !== 'failed') {
    throw new Error(`Expected Chapter 3 to be failed, got: ${ch3.status}`);
  }
  if (!ch3.error || !ch3.error.includes('Mất kết nối Internet')) {
    throw new Error(`Expected Chapter 3 error message to be recorded in manifest, got: ${ch3.error}`);
  }
  console.log('  ✓ Chapters 1 and 2 are preserved as completed.');
  console.log(`  ✓ Chapter 3 is recorded as failed with reason: "${ch3.error}"`);

  // Step 3: Network is restored! Resume download
  console.log('\n[Step 3] Restoring network connection and resuming job...');
  simulateNetworkDown = false;

  await jobManager.startJob('test-novel', 1, 5, 50);

  activeJob = jobManager.getJobStatus('test-novel');
  while (activeJob && (activeJob.status === 'downloading' || activeJob.status === 'idle')) {
    await new Promise(r => setTimeout(r, 100));
    activeJob = jobManager.getJobStatus('test-novel');
  }

  console.log(`  ✓ Resumed job status: "${activeJob.status}"`);

  const finalManifest = jobManager.storage.loadManifest('test-novel');
  console.log(`  ✓ Final manifest status: "${finalManifest.status}"`);
  console.log(`  ✓ Final total downloaded: ${finalManifest.totalDownloaded}/${finalManifest.totalChapters}`);

  // Step 4: Verify recovery assertions
  console.log('\n[Step 4] Verifying recovery assertions:');
  console.log(`  - Fetch count for Chap 1: ${fetchCounts[1]} (Must be 1 - NOT re-downloaded)`);
  console.log(`  - Fetch count for Chap 2: ${fetchCounts[2]} (Must be 1 - NOT re-downloaded)`);
  console.log(`  - Fetch count for Chap 3: ${fetchCounts[3]} (Must be 2 - Failed first, then retried)`);
  console.log(`  - Fetch count for Chap 4: ${fetchCounts[4]} (Must be 1)`);
  console.log(`  - Fetch count for Chap 5: ${fetchCounts[5]} (Must be 1)`);

  if (fetchCounts[1] !== 1 || fetchCounts[2] !== 1) {
    throw new Error(`FAIL: Chapter 1 or 2 was unnecessarily re-downloaded! (fetchCounts: ${JSON.stringify(fetchCounts)})`);
  }
  if (fetchCounts[3] !== 2) {
    throw new Error(`FAIL: Chapter 3 was not retried!`);
  }
  if (finalManifest.totalDownloaded !== 5 || finalManifest.status !== 'completed') {
    throw new Error(`FAIL: Novel did not reach completed status!`);
  }

  // Verify all chapters exist on disk with content
  for (let idx = 1; idx <= 5; idx++) {
    const chData = jobManager.storage.loadChapter('test-novel', idx);
    if (!chData || !chData.contentHtml || !chData.contentHtml.includes('tiếng Việt')) {
      throw new Error(`Chapter ${idx} content missing or invalid on disk!`);
    }
  }
  console.log('  ✓ All 5 chapters verified on disk with intact Vietnamese content.');

  // Clean up
  fs.rmSync(tmpDir, { recursive: true, force: true });
  console.log('\n========================================');
  console.log('🎉 P2.3 TEST PASSED: Network Disconnect & Resume Recovery verified 100%!');
  console.log('========================================\n');
}

runRecoveryTest().catch(err => {
  console.error('\n❌ P2.3 TEST FAILED:', err);
  process.exit(1);
});
