const { ipcMain } = require('electron');
const NovelJobManager = require('./job-manager');

const manager = new NovelJobManager();
let isRegistered = false;

function registerNovelImporterIpc() {
  if (isRegistered) return;
  isRegistered = true;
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
}

module.exports = {
  registerNovelImporterIpc,
  manager
};
