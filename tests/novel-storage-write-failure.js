const assert = require('assert');
const fs = require('fs');
const path = require('path');
const NovelStorage = require('../src/utils/main/importer/novel-storage');

function testFailedAtomicReplacePreservesManifestAndCleansTempFile() {
  const baseDir = fs.mkdtempSync(path.join(__dirname, '.storage-write-test-'));
  const storage = new NovelStorage(baseDir);
  try {
    storage.saveManifest('test-book', { version: '1.0.0', bookId: 'test-book', title: 'Original', chapters: [] });
    const original = storage.loadManifest('test-book');
    const originalRename = fs.renameSync;
    fs.renameSync = () => { throw new Error('Simulated atomic rename failure'); };
    try {
      assert.throws(() => storage.saveManifest('test-book', {
        version: '1.0.0', bookId: 'test-book', title: 'Replacement', chapters: []
      }), /Simulated atomic rename failure/);
    } finally {
      fs.renameSync = originalRename;
    }

    assert.deepStrictEqual(storage.loadManifest('test-book'), original);
    const leftovers = fs.readdirSync(storage.getNovelDir('test-book')).filter(name => name.endsWith('.tmp'));
    assert.deepStrictEqual(leftovers, []);
  } finally {
    fs.rmSync(baseDir, { recursive: true, force: true });
  }
}

testFailedAtomicReplacePreservesManifestAndCleansTempFile();
console.log('Failed atomic replacement preserves old data and removes temp file: PASS');
