const assert = require('assert');
const fs = require('fs');
const path = require('path');
const NovelStorage = require('../src/utils/main/importer/novel-storage');
const NovelJobManager = require('../src/utils/main/importer/job-manager');

async function testChapterIdentityAcrossReinspection() {
  const baseDir = fs.mkdtempSync(path.join(__dirname, '.manifest-test-'));
  try {
    const manager = Object.create(NovelJobManager.prototype);
    manager.storage = new NovelStorage(baseDir);
    const chapters = [
      { index: 1, id: 'a', title: 'A', url: 'https://example.com/a' },
      { index: 2, id: 'b', title: 'B', url: 'https://example.com/b' },
      { index: 3, id: 'c', title: 'C', url: 'https://example.com/c' }
    ];
    manager.adapters = [{ canHandle: () => true, inspectNovel: async () => ({
      bookId: 'test-book', title: 'Test', chapters, totalChapters: chapters.length
    }) }];
    const url = 'https://example.com/book';
    await manager.inspectNovel(url);
    for (const chapter of chapters) {
      manager.storage.saveChapter('test-book', {
        ...chapter, contentHtml: `<p>${chapter.id}</p>`, charCount: 1
      });
    }

    await manager.inspectNovel(url);
    assert.deepStrictEqual(
      manager.storage.loadManifest('test-book').chapters.map(chapter => chapter.status),
      ['completed', 'completed', 'completed']
    );

    chapters.splice(0, chapters.length,
      { index: 1, id: 'c', title: 'C', url: 'https://example.com/c' },
      { index: 2, id: 'a', title: 'A', url: 'https://example.com/a' },
      { index: 3, id: 'd', title: 'D', url: 'https://example.com/d' }
    );
    await manager.inspectNovel(url);
    const updated = manager.storage.loadManifest('test-book').chapters;
    assert.deepStrictEqual(updated.map(chapter => chapter.url), chapters.map(chapter => chapter.url));
    assert.deepStrictEqual(updated.map(chapter => chapter.status), ['pending', 'pending', 'pending']);
    assert.ok(updated.every(chapter => !chapter.contentFile && !chapter.checksum));
  } finally {
    fs.rmSync(baseDir, { recursive: true, force: true });
  }
}

testChapterIdentityAcrossReinspection().then(() => {
  console.log('Manifest reinspection preserves only unchanged chapter identities: PASS');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
