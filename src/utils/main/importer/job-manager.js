const NovelStorage = require('./novel-storage');
const TruyenSacAdapter = require('./adapters/truyensac');
const AO3Adapter = require('./adapters/ao3');
const WattpadAdapter = require('./adapters/wattpad');
const DocLNAdapter = require('./adapters/docln');
const GenericNovelAdapter = require('./adapters/generic');

class NovelJobManager {
  constructor() {
    this.storage = new NovelStorage();
    this.adapters = [
      new TruyenSacAdapter(),
      new AO3Adapter(),
      new WattpadAdapter(),
      new DocLNAdapter(),
      new GenericNovelAdapter(),
    ];
    this.activeJobs = new Map(); // bookId -> { status, shouldPause, progress, currentChapter }
  }

  getAdapter(url) {
    for (const adapter of this.adapters) {
      if (adapter.canHandle(url)) {
        return adapter;
      }
    }
    return null;
  }

  async inspectNovel(url) {
    const adapter = this.getAdapter(url);
    if (!adapter) {
      throw new Error(`No adapter found for URL: ${url}. Supported: TruyenSac, AO3, Wattpad, DocLN, and generic novel sites.`);
    }

    const info = await adapter.inspectNovel(url);

    // Initialize or load existing manifest
    let manifest = this.storage.loadManifest(info.bookId);
    if (!manifest) {
      manifest = {
        version: '1.0.0',
        bookId: info.bookId,
        title: info.title,
        author: info.author,
        cover: info.cover,
        description: info.description,
        url: url,
        domain: new URL(url).hostname,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        adapterVersion: adapter.name,
        status: 'idle',
        totalChapters: info.totalChapters || info.chapters.length,
        totalDownloaded: 0,
        chapters: info.chapters.map(c => ({
          index: c.index,
          id: c.id,
          title: c.title,
          url: c.url,
          status: 'pending',
          checksum: null,
          charCount: 0
        }))
      };
      this.storage.saveManifest(info.bookId, manifest);
    } else {
      // Sync any new chapters or info
      const existingChapters = manifest.chapters || [];
      const byUrl = new Map(existingChapters.filter(c => c.url).map(c => [c.url, c]));
      const byId = new Map(existingChapters.filter(c => c.id !== undefined && c.id !== null).map(c => [String(c.id), c]));
      const byIndex = new Map(existingChapters.map(c => [Number(c.index), c]));
      const used = new Set();
      manifest.chapters = (info.chapters || []).map(infoChap => {
        const sameUrl = infoChap.url && byUrl.get(infoChap.url);
        const sameId = infoChap.id !== undefined && infoChap.id !== null && byId.get(String(infoChap.id));
        const sameIndex = byIndex.get(Number(infoChap.index));
        let previous = sameUrl || sameId || (sameIndex && (!sameIndex.url || !infoChap.url || sameIndex.url === infoChap.url) ? sameIndex : null);
        if (previous && used.has(previous)) previous = null;
        if (previous) used.add(previous);

        const contentValid = previous && Number(previous.index) === Number(infoChap.index) && previous.status === 'completed' &&
          this.storage.loadChapter(info.bookId, previous.index);
        const preserveCompleted = Boolean(contentValid);
        return {
          ...infoChap,
          status: preserveCompleted ? 'completed' : 'pending',
          checksum: preserveCompleted ? previous.checksum : null,
          charCount: preserveCompleted ? previous.charCount : 0,
          contentFile: preserveCompleted ? previous.contentFile : undefined,
          updatedAt: preserveCompleted ? previous.updatedAt : undefined
        };
      });
      manifest.totalChapters = info.totalChapters || manifest.chapters.length;
      manifest.totalDownloaded = manifest.chapters.filter(c => c.status === 'completed').length;
      manifest.title = info.title || manifest.title;
      manifest.author = info.author || manifest.author;
      manifest.cover = info.cover || manifest.cover;
      manifest.description = info.description || manifest.description;
      this.storage.saveManifest(info.bookId, manifest);
    }

    return {
      ...info,
      savedManifest: manifest
    };
  }

  async fetchSingleChapter(url, customIndex = 1) {
    const adapter = this.getAdapter(url);
    if (!adapter) {
      throw new Error(`No adapter found for URL: ${url}`);
    }

    const { slug } = adapter.resolveNovelUrl(url);
    const chapterData = await adapter.fetchChapter(url);

    // Save chapter
    const saved = this.storage.saveChapter(slug, {
      index: customIndex,
      id: chapterData.id,
      title: chapterData.title,
      novelTitle: chapterData.novelTitle,
      url: url,
      nextChapterUrl: chapterData.nextChapterUrl,
      charCount: chapterData.charCount,
      paragraphCount: chapterData.paragraphCount,
      contentHtml: chapterData.contentHtml,
    });

    return {
      bookId: slug,
      savedChapter: saved
    };
  }

  async startJob(bookId, startIdx = 1, endIdx = null, delayMs = 1200) {
    const manifest = this.storage.loadManifest(bookId);
    if (!manifest) {
      throw new Error(`Novel manifest for "${bookId}" not found. Please inspect the URL first.`);
    }

    const adapter = this.getAdapter(manifest.url);
    if (!adapter) {
      throw new Error(`No adapter available for ${manifest.url}`);
    }

    const currentJob = this.activeJobs.get(bookId);
    if (currentJob && ['downloading', 'pausing'].includes(currentJob.status)) {
      return { status: 'already_running', bookId };
    }

    const maxIdx = endIdx ? Math.min(endIdx, manifest.chapters.length) : manifest.chapters.length;
    const chaptersToDownload = manifest.chapters.filter(
      c => c.index >= startIdx && c.index <= maxIdx && c.status !== 'completed'
    );

    if (chaptersToDownload.length === 0) {
      if (startIdx > manifest.chapters.length) {
        throw new Error(
          `Requested start chapter ${startIdx} is out of range. Novel currently has ${manifest.chapters.length} chapters.`
        );
      }
      const allInRange = manifest.chapters.filter(c => c.index >= startIdx && c.index <= maxIdx);
      if (allInRange.length > 0 && allInRange.every(c => c.status === 'completed')) {
        throw new Error(
          `All chapters in range ${startIdx} - ${maxIdx} are already downloaded.`
        );
      }
      throw new Error(`No pending chapters found to download in range ${startIdx} - ${maxIdx}.`);
    }

    const isStrictRateLimit = adapter.name === 'DocLN' || (manifest.domain && (manifest.domain.includes('docln') || manifest.domain.includes('hako')));
    const minDelay = isStrictRateLimit ? 1500 : 1000;

    const jobState = {
      bookId,
      status: 'downloading',
      shouldPause: false,
      total: chaptersToDownload.length,
      completed: 0,
      currentChapterIndex: startIdx,
      currentChapterTitle: '',
      error: null,
      delayMs: Math.max(delayMs, minDelay)
    };

    this.activeJobs.set(bookId, jobState);
    manifest.status = 'downloading';
    this.storage.saveManifest(bookId, manifest);

    // Asynchronous runner
    (async () => {
      try {
        for (const item of chaptersToDownload) {
          if (jobState.shouldPause) {
            jobState.status = 'paused';
            const pauseManifest = this.storage.loadManifest(bookId) || manifest;
            pauseManifest.status = 'paused';
            this.storage.saveManifest(bookId, pauseManifest);
            this.activeJobs.set(bookId, jobState);
            return;
          }

          jobState.currentChapterIndex = item.index;
          jobState.currentChapterTitle = item.title;

          try {
            let fetched = null;
            let fetchAttempts = 0;
            while (fetchAttempts < 2 && !fetched) {
              fetchAttempts++;
              try {
                fetched = await adapter.fetchChapter(item.url);
              } catch (fetchErr) {
                if (fetchAttempts < 2 && (fetchErr.message.includes('429') || fetchErr.message.includes('rate') || fetchErr.message.includes('limit'))) {
                  console.warn(`[RateLimit] Chapter ${item.index} hit rate limit. Backing off 5s before retry...`);
                  await new Promise(r => setTimeout(r, 5000));
                  jobState.delayMs = Math.max(jobState.delayMs, 2000);
                } else {
                  throw fetchErr;
                }
              }
            }

            this.storage.saveChapter(bookId, {
              index: item.index,
              id: item.id || fetched.id,
              title: fetched.title || item.title,
              novelTitle: fetched.novelTitle || manifest.title,
              url: item.url,
              nextChapterUrl: fetched.nextChapterUrl,
              charCount: fetched.charCount,
              paragraphCount: fetched.paragraphCount,
              contentHtml: fetched.contentHtml,
            });

            Object.assign(manifest, this.storage.loadManifest(bookId));

            jobState.completed += 1;
          } catch (err) {
            console.error(`Error downloading chapter ${item.index} (${item.title}):`, err.message);
            jobState.error = err.message;

            // Mark as failed in manifest
            Object.assign(manifest, this.storage.loadManifest(bookId));
            const idx = manifest.chapters.findIndex(c => c.index === item.index);
            if (idx !== -1) {
              manifest.chapters[idx].status = 'failed';
              manifest.chapters[idx].error = err.message;
              this.storage.saveManifest(bookId, manifest);
            }

            // If blocked by 403 / 429 / CAPTCHA, stop immediately
            if (err.message.includes('Blocked') || err.message.includes('403') || err.message.includes('429')) {
              jobState.status = 'blocked';
              manifest.status = 'blocked';
              this.storage.saveManifest(bookId, manifest);
              this.activeJobs.set(bookId, jobState);
              return;
            }
          }

          // Delay between requests
          await new Promise(resolve => setTimeout(resolve, jobState.delayMs));
        }

        if (jobState.shouldPause) {
          jobState.status = 'paused';
          const pauseManifest = this.storage.loadManifest(bookId) || manifest;
          pauseManifest.status = 'paused';
          this.storage.saveManifest(bookId, pauseManifest);
          this.activeJobs.set(bookId, jobState);
          return;
        }

        const finalManifest = this.storage.loadManifest(bookId) || manifest;
        const hasFailures = finalManifest.chapters.some(c =>
          c.index >= startIdx && c.index <= maxIdx && c.status === 'failed'
        );
        jobState.status = hasFailures ? 'error' : 'completed';
        finalManifest.status = jobState.status;
        this.storage.saveManifest(bookId, finalManifest);
        this.activeJobs.set(bookId, jobState);
      } catch (fatalErr) {
        jobState.status = 'error';
        jobState.error = fatalErr.message;
        const errManifest = this.storage.loadManifest(bookId) || manifest;
        errManifest.status = 'error';
        this.storage.saveManifest(bookId, errManifest);
        this.activeJobs.set(bookId, jobState);
      }
    })();

    return { status: 'started', bookId, totalToDownload: chaptersToDownload.length };
  }

  pauseJob(bookId) {
    const job = this.activeJobs.get(bookId);
    if (job) {
      job.shouldPause = true;
      job.status = 'pausing';
      return { status: 'pausing', bookId };
    }
    const manifest = this.storage.loadManifest(bookId);
    if (manifest) {
      manifest.status = 'paused';
      this.storage.saveManifest(bookId, manifest);
      return { status: 'paused', bookId };
    }
    return { status: 'not_found', bookId };
  }

  resumeJob(bookId, delayMs = 1200) {
    const manifest = this.storage.loadManifest(bookId);
    if (!manifest) {
      throw new Error(`Manifest not found for ${bookId}`);
    }
    // Find next uncompleted chapter
    const active = this.activeJobs.get(bookId);
    if (active && ['downloading', 'pausing'].includes(active.status)) {
      return { status: 'already_running', bookId };
    }
    const nextChapter = (manifest.chapters || []).find(c => c.status !== 'completed');
    const startIdx = nextChapter ? nextChapter.index : 1;
    return this.startJob(bookId, startIdx, manifest.chapters.length, delayMs);
  }

  getJobStatus(bookId) {
    if (this.activeJobs.has(bookId)) {
      return this.activeJobs.get(bookId);
    }
    const manifest = this.storage.loadManifest(bookId);
    if (!manifest) return null;

    const completed = (manifest.chapters || []).filter(c => c.status === 'completed').length;
    const total = (manifest.chapters || []).length;

    return {
      bookId,
      status: manifest.status === 'downloading' || manifest.status === 'pausing' ? 'interrupted' : (manifest.status || 'idle'),
      total,
      completed,
      currentChapterIndex: completed > 0 ? completed : 0,
      currentChapterTitle: '',
      error: null
    };
  }

  getSavedNovels() {
    return this.storage.listNovels();
  }
}

module.exports = NovelJobManager;
