const { ipcMain, app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const NovelJobManager = require('./job-manager');
const edgeTts = require('./edge-tts-service');
const { omniSearch } = require('./omni-search');

const manager = new NovelJobManager();
let isRegistered = false;

function isBookOpenInAnyWindow(bookKey) {
  if (!bookKey || !BrowserWindow) return false;
  try {
    const windows = BrowserWindow.getAllWindows();
    for (const win of windows) {
      if (!win.isDestroyed()) {
        const url = win.webContents ? win.webContents.getURL() : '';
        if (url && (url.includes(`/${bookKey}`) || url.includes(`file=${bookKey}`))) {
          return true;
        }
      }
    }
  } catch (e) {
    // Ignore query failure
  }
  return false;
}

function getImporterConfigFile() {
  return path.join(app.getPath('userData'), 'importer-config.json');
}

function loadStoredBaseDir() {
  try {
    const cfgPath = getImporterConfigFile();
    if (fs.existsSync(cfgPath)) {
      const data = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      if (data && data.baseDir) {
        manager.storage.setBaseDir(data.baseDir);
      }
    }
  } catch (e) {
    console.error('Failed to load importer config:', e);
  }
}

function saveStoredBaseDir(dir) {
  try {
    const cfgPath = getImporterConfigFile();
    fs.writeFileSync(cfgPath, JSON.stringify({ baseDir: dir }, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to save importer config:', e);
  }
}

function registerNovelImporterIpc() {
  if (isRegistered) return;
  isRegistered = true;
  loadStoredBaseDir();
  ipcMain.handle('novel-inspect', async (event, url) => {
    try {
      return { success: true, data: await manager.inspectNovel(url) };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-fetch-chapter', async (event, { url, index }) => {
    try {
      return { success: true, data: await manager.fetchSingleChapter(url, index) };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-start-job', async (event, { bookId, startIdx, endIdx, delayMs }) => {
    try {
      return { success: true, data: await manager.startJob(bookId, startIdx, endIdx, delayMs) };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-pause-job', async (event, bookId) => {
    try {
      return { success: true, data: manager.pauseJob(bookId) };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-resume-job', async (event, { bookId, delayMs }) => {
    try {
      return { success: true, data: await manager.resumeJob(bookId, delayMs) };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-job-status', async (event, bookId) => {
    try {
      return { success: true, data: manager.getJobStatus(bookId) };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-export-epub', async (event, bookId) => {
    try {
      const EpubExporter = require('./epub-exporter');
      const exporter = new EpubExporter(manager.storage);
      return { success: true, data: await exporter.exportBook(bookId) };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-import-to-library', async (event, bookId) => {
    try {
      const manifest = manager.storage.loadManifest(bookId);
      if (!manifest) {
        return { success: false, error: `Manifest not found for book: ${bookId}` };
      }

      const completedChapters = (manifest.chapters || [])
        .filter(c => c.status === 'completed')
        .sort((a, b) => a.index - b.index);

      if (completedChapters.length === 0) {
        return { success: false, error: `No completed chapters found to import for ${manifest.title || bookId}.` };
      }

      const EpubExporter = require('./epub-exporter');
      const exporter = new EpubExporter(manager.storage);
      const exportRes = await exporter.exportBook(bookId);

      const epubBuffer = fs.readFileSync(exportRes.exportPath);
      const md5 = crypto.createHash('md5').update(epubBuffer).digest('hex');

      // Copy to application library storage
      const userDataDir = app.getPath('userData');
      const storageDir = path.join(userDataDir, 'uploads', 'data');
      const booksDir = path.join(storageDir, 'book');
      if (!fs.existsSync(booksDir)) {
        fs.mkdirSync(booksDir, { recursive: true });
      }

      // Check SQLite books.db to avoid duplicate entries
      const configDir = path.join(storageDir, 'config');
      if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir, { recursive: true });
      }
      const booksDbPath = path.join(configDir, 'books.db');
      const Database = require('better-sqlite3');
      const db = new Database(booksDbPath);

      // Check existing book by key or title
      let existing = null;
      if (manifest.libraryBookKey) {
        existing = db.prepare('SELECT * FROM books WHERE key = ?').get(manifest.libraryBookKey);
      }
      if (!existing && manifest.title) {
        existing = db.prepare('SELECT * FROM books WHERE name = ? COLLATE NOCASE').get(manifest.title);
      }

      const targetKey = existing ? existing.key : md5;
      const destBookPath = existing && existing.path ? existing.path : path.join(booksDir, `${targetKey}.epub`);
      fs.writeFileSync(destBookPath, epubBuffer);

      // Invalidate reader pre-cache if exists
      const cacheZipPath = path.join(booksDir, `cache-${targetKey}.zip`);
      if (fs.existsSync(cacheZipPath)) {
        try { fs.unlinkSync(cacheZipPath); } catch (e) { /* ignore */ }
      }

      const bookRecord = {
        key: targetKey,
        name: manifest.title,
        author: manifest.author || 'Unknown',
        description: manifest.description || `Imported web novel: ${manifest.title}`,
        md5: md5,
        cover: manifest.cover || '',
        format: 'epub',
        publisher: manifest.domain || 'Novel Reader Importer',
        size: epubBuffer.length,
        page: existing ? existing.page : 1,
        path: destBookPath,
        charset: 'utf-8'
      };

      const stmt = db.prepare(
        'INSERT OR REPLACE INTO books (key, name, author, description, md5, cover, format, publisher, size, page, path, charset) VALUES (@key, @name, @author, @description, @md5, @cover, @format, @publisher, @size, @page, @path, @charset)'
      );
      stmt.run(bookRecord);
      db.close();

      manifest.libraryBookKey = targetKey;
      manifest.lastImportedChapters = completedChapters.length;
      manager.storage.saveManifest(bookId, manifest);

      return {
        success: true,
        data: {
          bookRecord,
          epubPath: exportRes.exportPath,
          libraryPath: destBookPath,
          sizeBytes: epubBuffer.length,
          totalChapters: completedChapters.length
        }
      };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-update-library-book', async (event, bookId) => {
    try {
      const manifest = manager.storage.loadManifest(bookId);
      if (!manifest) {
        return { success: false, error: `Manifest not found for book: ${bookId}` };
      }

      const completedChapters = (manifest.chapters || [])
        .filter(c => c.status === 'completed')
        .sort((a, b) => a.index - b.index);

      if (completedChapters.length === 0) {
        return { success: false, error: `No completed chapters found to update for ${manifest.title || bookId}.` };
      }

      // Check library books.db
      const userDataDir = app.getPath('userData');
      const storageDir = path.join(userDataDir, 'uploads', 'data');
      const booksDbPath = path.join(storageDir, 'config', 'books.db');

      if (!fs.existsSync(booksDbPath)) {
        return {
          success: false,
          notInLibrary: true,
          error: `Book "${manifest.title}" is not in Library yet. Please click "Add to Library" first.`
        };
      }

      const Database = require('better-sqlite3');
      const db = new Database(booksDbPath);

      // Find existing book: first by libraryBookKey if stored, then by name
      let existingBook = null;
      if (manifest.libraryBookKey) {
        existingBook = db.prepare('SELECT * FROM books WHERE key = ?').get(manifest.libraryBookKey);
      }
      if (!existingBook && manifest.title) {
        existingBook = db.prepare('SELECT * FROM books WHERE name = ? COLLATE NOCASE').get(manifest.title);
      }
      if (!existingBook && bookId) {
        existingBook = db.prepare('SELECT * FROM books WHERE path LIKE ?').get(`%${bookId}%`);
      }

      if (!existingBook) {
        db.close();
        return {
          success: false,
          notInLibrary: true,
          error: `Book "${manifest.title}" is not in Library yet. Please click "Add to Library" first.`
        };
      }

      // Check if book is currently open in any reader window (Idea 2)
      if (isBookOpenInAnyWindow(existingBook.key)) {
        db.close();
        return {
          success: false,
          isBookOpen: true,
          error: `Book "${existingBook.name}" is currently open in the reader window. Please close the reading tab/window before updating chapters.`
        };
      }

      // Check if there are actually new chapters
      const previousChapters = manifest.lastImportedChapters || 0;
      if (previousChapters === completedChapters.length && existingBook.size > 0 && fs.existsSync(existingBook.path)) {
        db.close();
        return {
          success: true,
          data: {
            noNewChapters: true,
            bookName: existingBook.name,
            totalChapters: completedChapters.length,
            message: `All ${completedChapters.length} downloaded chapters are already up to date in Library.`
          }
        };
      }

      // Re-export EPUB
      const EpubExporter = require('./epub-exporter');
      const exporter = new EpubExporter(manager.storage);
      const exportRes = await exporter.exportBook(bookId);

      const epubBuffer = fs.readFileSync(exportRes.exportPath);
      const newMd5 = crypto.createHash('md5').update(epubBuffer).digest('hex');

      // Update destination book file
      let targetPath = existingBook.path;
      if (!targetPath || !fs.existsSync(path.dirname(targetPath))) {
        const booksDir = path.join(storageDir, 'book');
        if (!fs.existsSync(booksDir)) fs.mkdirSync(booksDir, { recursive: true });
        targetPath = path.join(booksDir, `${existingBook.key}.epub`);
      }

      // Idea 1: Atomic write with temporary file and EBUSY guard
      const tmpPath = targetPath + `.${Date.now()}.tmp`;
      try {
        fs.writeFileSync(tmpPath, epubBuffer);
        try {
          fs.renameSync(tmpPath, targetPath);
        } catch (renameErr) {
          if (renameErr.code === 'EBUSY' || renameErr.code === 'EPERM') {
            fs.copyFileSync(tmpPath, targetPath);
            fs.unlinkSync(tmpPath);
          } else {
            throw renameErr;
          }
        }
      } catch (writeErr) {
        if (fs.existsSync(tmpPath)) {
          try { fs.unlinkSync(tmpPath); } catch (e) { /* ignore */ }
        }
        db.close();
        if (writeErr.code === 'EBUSY' || writeErr.code === 'EPERM') {
          return {
            success: false,
            isLocked: true,
            error: `File is locked by another process (EBUSY). Please close the reader window and try again.`
          };
        }
        throw writeErr;
      }

      // Invalidate reader pre-cache if exists so next open reloads fresh chapters
      const cacheZipPath = path.join(storageDir, 'book', `cache-${existingBook.key}.zip`);
      if (fs.existsSync(cacheZipPath)) {
        try { fs.unlinkSync(cacheZipPath); } catch (e) { /* ignore */ }
      }

      // Update record in books.db while preserving existing key, page progress, bookmarks
      const updateStmt = db.prepare(`
        UPDATE books 
        SET md5 = @md5, size = @size, path = @path, description = @description
        WHERE key = @key
      `);
      updateStmt.run({
        md5: newMd5,
        size: epubBuffer.length,
        path: targetPath,
        description: manifest.description || existingBook.description,
        key: existingBook.key
      });
      db.close();

      // Record in manifest
      manifest.libraryBookKey = existingBook.key;
      manifest.lastImportedChapters = completedChapters.length;
      manager.storage.saveManifest(bookId, manifest);

      return {
        success: true,
        data: {
          bookName: existingBook.name,
          totalChapters: completedChapters.length,
          previousChapters,
          newChaptersAdded: completedChapters.length - previousChapters,
          sizeBytes: epubBuffer.length
        }
      };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-get-saved-jobs', async () => {
    try {
      return { success: true, data: manager.getSavedNovels() };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-get-chapter-content', async (event, { bookId, chapterIndex }) => {
    try {
      return { success: true, data: manager.storage.loadChapter(bookId, chapterIndex) };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-open-folder', async (event, bookId) => {
    try {
      const { shell } = require('electron');
      const targetDir = bookId ? manager.storage.getNovelDir(bookId) : manager.storage.baseDir;
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      await shell.openPath(targetDir);
      return { success: true, data: { path: targetDir } };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-get-storage-dir', async () => {
    try {
      return { success: true, data: { baseDir: manager.storage.baseDir } };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-set-storage-dir', async (event, newDir) => {
    try {
      if (!newDir || typeof newDir !== 'string') {
        throw new Error('Invalid directory path provided');
      }
      manager.storage.setBaseDir(newDir);
      saveStoredBaseDir(manager.storage.baseDir);
      return { success: true, data: { baseDir: manager.storage.baseDir } };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-get-audio-voices', async () => {
    return {
      success: true,
      data: edgeTts.VOICES,
      defaultVoice: edgeTts.DEFAULT_VOICE
    };
  });

  ipcMain.handle('novel-get-chapter-audio', async (event, { bookId, chapterIndex, voice }) => {
    try {
      const selectedVoice = voice || edgeTts.DEFAULT_VOICE;
      const found = manager.storage.findChapterAudio(bookId, chapterIndex, selectedVoice);
      if (!found.exists) {
        return { success: true, data: { exists: false, voice: selectedVoice } };
      }
      const buffer = fs.readFileSync(found.filePath);
      const dataUrl = `data:audio/mp3;base64,${buffer.toString('base64')}`;
      return {
        success: true,
        data: {
          exists: true,
          dataUrl,
          fileName: found.fileName,
          size: found.size,
          durationSec: found.durationSec,
          voice: selectedVoice
        }
      };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-generate-chapter-audio', async (event, { bookId, chapterIndex, voice }) => {
    try {
      const selectedVoice = voice || edgeTts.DEFAULT_VOICE;
      const chapterData = manager.storage.loadChapter(bookId, chapterIndex);
      if (!chapterData) {
        throw new Error(`Chapter ${chapterIndex} not found on disk.`);
      }

      const result = await edgeTts.synthesizeChapterAudio({
        bookId,
        chapterIndex,
        chapterData,
        voice: selectedVoice,
        storage: manager.storage
      });

      // Also generate dataUrl to return directly so UI can immediately play
      const buffer = fs.readFileSync(result.audioPath);
      const dataUrl = `data:audio/mp3;base64,${buffer.toString('base64')}`;

      return {
        success: true,
        data: {
          ...result,
          dataUrl
        }
      };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('edge-tts-synthesize', async (event, { text, voice, speed }) => {
    try {
      if (!text || typeof text !== 'string') {
        throw new Error('Empty text provided for synthesis.');
      }
      const selectedVoice = voice || edgeTts.DEFAULT_VOICE;
      const buffer = await edgeTts.synthesizeChunk(text, selectedVoice, speed || 1.0);
      const dataUrl = `data:audio/mp3;base64,${buffer.toString('base64')}`;
      return {
        success: true,
        data: {
          dataUrl,
          sizeBytes: buffer.length,
          voice: selectedVoice
        }
      };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });

  ipcMain.handle('novel-omni-search', async (event, { keyword }) => {
    try {
      if (!keyword || typeof keyword !== 'string') {
        return { success: true, results: [] };
      }
      let historyDomains = [];
      try {
        const novels = manager.storage.listNovels() || [];
        historyDomains = Array.from(new Set(
          novels.map(n => {
            if (n.domain) return n.domain;
            if (n.url) {
              try { return new URL(n.url).hostname; } catch (e) { return null; }
            }
            return null;
          }).filter(Boolean)
        ));
      } catch (e) {}

      const searchRes = await omniSearch(keyword, { historyDomains });
      return {
        success: true,
        results: searchRes.results || [],
        keyword: searchRes.keyword
      };
    } catch (err) {
      return { success: false, error: err.message, results: [] };
    }
  });
}

module.exports = {
  registerNovelImporterIpc,
  manager
};
