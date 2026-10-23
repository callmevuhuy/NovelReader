const assert = require('assert');
const fs = require('fs');
const path = require('path');
const NovelStorage = require('../src/utils/main/importer/novel-storage');
const NovelJobManager = require('../src/utils/main/importer/job-manager');

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function waitForPaused(manager, bookId) {
  const deadline = Date.now() + 4000;
  while (manager.getJobStatus(bookId)?.status !== 'paused' && Date.now() < deadline) {
    await delay(20);
  }
  assert.strictEqual(manager.getJobStatus(bookId)?.status, 'paused');
}

function createManager(baseDir, fetchChapter) {
  const manager = Object.create(NovelJobManager.prototype);
  manager.storage = new NovelStorage(baseDir);
  manager.activeJobs = new Map();
  manager.adapters = [{ canHandle: () => true, fetchChapter }];
  manager.storage.saveManifest('pause-book', {
    version: '1.0.0', bookId: 'pause-book', title: 'Pause test', url: 'https://example.com/book',
    status: 'idle', chapters: [1, 2].map(index => ({
      index, title: `Chapter ${index}`, url: `https://example.com/${index}`, status: 'pending'
    }))
  });
  return manager;
}

async function testPauseWhileRequestIsPending() {
  const baseDir = fs.mkdtempSync(path.join(__dirname, '.pause-request-test-'));
  try {
    let releaseRequest;
    let announceStarted;
    const started = new Promise(resolve => { announceStarted = resolve; });
    const manager = createManager(baseDir, async () => {
      announceStarted();
      return new Promise(resolve => { releaseRequest = resolve; });
    });
    await manager.startJob('pause-book');
    await started;
    manager.pauseJob('pause-book');
    releaseRequest({ title: 'Chapter 1', contentHtml: '<p>Saved</p>', charCount: 5 });
    await waitForPaused(manager, 'pause-book');
    assert.ok(manager.storage.loadChapter('pause-book', 1));
    assert.strictEqual(manager.storage.loadChapter('pause-book', 2), null);
  } finally {
    fs.rmSync(baseDir, { recursive: true, force: true });
  }
}

async function testPauseDuringDelayBetweenRequests() {
  const baseDir = fs.mkdtempSync(path.join(__dirname, '.pause-delay-test-'));
  try {
    let fetchCount = 0;
    const manager = createManager(baseDir, async () => {
      fetchCount += 1;
      return { title: 'Chapter 1', contentHtml: '<p>Saved</p>', charCount: 5 };
    });
    await manager.startJob('pause-book');
    const deadline = Date.now() + 2000;
    while (!manager.storage.loadChapter('pause-book', 1) && Date.now() < deadline) await delay(10);
    assert.ok(manager.storage.loadChapter('pause-book', 1));
    manager.pauseJob('pause-book');
    await waitForPaused(manager, 'pause-book');
    assert.strictEqual(fetchCount, 1);
    assert.strictEqual(manager.storage.loadChapter('pause-book', 2), null);
  } finally {
    fs.rmSync(baseDir, { recursive: true, force: true });
  }
}

Promise.all([testPauseWhileRequestIsPending(), testPauseDuringDelayBetweenRequests()]).then(() => {
  console.log('Pause waits for the active request and stops before the next chapter: PASS');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
