const assert = require('assert');
const fs = require('fs');
const path = require('path');
const NovelStorage = require('../src/utils/main/importer/novel-storage');
const NovelJobManager = require('../src/utils/main/importer/job-manager');

async function testFailedChapterPreservesManifest() {
  const baseDir = fs.mkdtempSync(path.join(__dirname, '.job-test-'));
  try {
    const manager = Object.create(NovelJobManager.prototype);
    manager.storage = new NovelStorage(baseDir);
    manager.activeJobs = new Map();
    manager.adapters = [{
      canHandle: () => true,
      fetchChapter: async url => {
        if (url.endsWith('/2')) throw new Error('Simulated network timeout');
        return { title: 'Chapter 1', charCount: 14, contentHtml: '<p>Test content</p>' };
      }
    }];
    manager.storage.saveManifest('test-book', {
      version: '1.0.0', bookId: 'test-book', title: 'Test book', url: 'https://example.com/book',
      status: 'idle', chapters: [
        { index: 1, title: 'Chapter 1', url: 'https://example.com/1', status: 'pending' },
        { index: 2, title: 'Chapter 2', url: 'https://example.com/2', status: 'pending' }
      ]
    });

    const started = await manager.startJob('test-book', 1, 2, 1000);
    assert.strictEqual(started.status, 'started');
    while (['downloading', 'pausing'].includes(manager.getJobStatus('test-book')?.status)) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    const manifest = manager.storage.loadManifest('test-book');
    assert.strictEqual(manifest.status, 'error');
    assert.strictEqual(manifest.chapters[0].status, 'completed');
    assert.ok(manifest.chapters[0].checksum.startsWith('sha256:'));
    assert.strictEqual(manifest.chapters[0].contentFile, 'chapters/0001.json');
    assert.strictEqual(manifest.chapters[1].status, 'failed');
    assert.strictEqual(manager.getJobStatus('test-book').status, 'error');

    const retriedUrls = [];
    const restartedManager = Object.create(NovelJobManager.prototype);
    restartedManager.storage = new NovelStorage(baseDir);
    restartedManager.activeJobs = new Map();
    restartedManager.adapters = [{
      canHandle: () => true,
      fetchChapter: async url => {
        retriedUrls.push(url);
        return { title: 'Chapter 2', charCount: 14, contentHtml: '<p>Recovered content</p>' };
      }
    }];
    const resumed = await restartedManager.resumeJob('test-book', 1000);
    assert.strictEqual(resumed.status, 'started');
    while (restartedManager.getJobStatus('test-book')?.status === 'downloading') {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.deepStrictEqual(retriedUrls, ['https://example.com/2']);
    assert.strictEqual(restartedManager.storage.loadManifest('test-book').status, 'completed');
    const chapterPath = path.join(baseDir, 'test-book', 'chapters', '0001.json');
    const savedChapter = JSON.parse(fs.readFileSync(chapterPath, 'utf8'));
    fs.writeFileSync(chapterPath, JSON.stringify({ ...savedChapter, contentHtml: '<p>tampered</p>' }));
    assert.strictEqual(restartedManager.storage.loadChapter('test-book', 1), null);
  } finally {
    fs.rmSync(baseDir, { recursive: true, force: true });
  }
}

testFailedChapterPreservesManifest().then(() => {
  console.log('Job failure, manifest integrity, and resume after manager restart: PASS');
  process.exit(0);
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
