const { ipcMain, app } = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const NovelJobManager = require('./job-manager');

const manager = new NovelJobManager();
let isRegistered = false;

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
      const EpubExporter = require('./epub-exporter');
      const exporter = new EpubExporter(manager.storage);
      const exportRes = await exporter.exportBook(bookId);

      const manifest = manager.storage.loadManifest(bookId);
      const epubBuffer = fs.readFileSync(exportRes.exportPath);
      const md5 = crypto.createHash('md5').update(epubBuffer).digest('hex');

      // Copy to application library storage
      const userDataDir = app.getPath('userData');
      const storageDir = path.join(userDataDir, 'uploads', 'data');
      const booksDir = path.join(storageDir, 'book');
      if (!fs.existsSync(booksDir)) {
        fs.mkdirSync(booksDir, { recursive: true });
      }
      const destBookPath = path.join(booksDir, `${md5}.epub`);
      fs.writeFileSync(destBookPath, epubBuffer);

      // Save to SQLite books.db
      const configDir = path.join(storageDir, 'config');
      const booksDbPath = path.join(configDir, 'books.db');
      const Database = require('better-sqlite3');
      const db = new Database(booksDbPath);

      const bookRecord = {
        key: md5,
        name: manifest.title,
        author: manifest.author || 'Unknown',
        description: manifest.description || `Imported web novel: ${manifest.title}`,
        md5: md5,
        cover: manifest.cover || '',
        format: 'epub',
        publisher: manifest.domain || 'Novel Reader Importer',
        size: epubBuffer.length,
        page: 1,
        path: destBookPath,
        charset: 'utf-8'
      };

      const stmt = db.prepare(
        'INSERT OR REPLACE INTO books (key, name, author, description, md5, cover, format, publisher, size, page, path, charset) VALUES (@key, @name, @author, @description, @md5, @cover, @format, @publisher, @size, @page, @path, @charset)'
      );
      stmt.run(bookRecord);
      db.close();

      return {
        success: true,
        data: {
          bookRecord,
          epubPath: exportRes.exportPath,
          libraryPath: destBookPath,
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
}

module.exports = {
  registerNovelImporterIpc,
  manager
};
