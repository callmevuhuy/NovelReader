const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function atomicWriteFile(filePath, contents) {
  const tmpPath = `${filePath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  try {
    fs.writeFileSync(tmpPath, contents, { encoding: 'utf8', flag: 'wx' });
    // Rename within the same directory so the final replacement is atomic on supported filesystems.
    fs.renameSync(tmpPath, filePath);
  } catch (error) {
    try { if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath); } catch (_) {}
    throw error;
  }
}

class NovelStorage {
  constructor(baseDir = 'D:\\Ebook\\Novel Reader') {
    this.baseDir = baseDir;
    this.ensureBaseDir();
  }

  setBaseDir(newDir) {
    if (!newDir || typeof newDir !== 'string') return;
    this.baseDir = path.resolve(newDir);
    this.ensureBaseDir();
  }

  ensureBaseDir() {
    if (!fs.existsSync(this.baseDir)) {
      try {
        fs.mkdirSync(this.baseDir, { recursive: true });
      } catch (e) {
        console.error('Failed to create base novel directory:', e);
      }
    }
  }

  getNovelDir(bookId) {
    const safeBookId = bookId.replace(/[^a-zA-Z0-9_-]/g, '_');
    return path.join(this.baseDir, safeBookId);
  }

  getChaptersDir(bookId) {
    return path.join(this.getNovelDir(bookId), 'chapters');
  }

  getAudioDir(bookId) {
    return path.join(this.getNovelDir(bookId), 'audio');
  }

  findChapterAudio(bookId, chapterIndex, voice) {
    const audioDir = this.getAudioDir(bookId);
    if (!fs.existsSync(audioDir)) return { exists: false };

    const padIdx = String(chapterIndex).padStart(4, '0');
    let tag = 'hoaimy';
    if (voice && voice.includes('NamMinh')) tag = 'namminh';
    else if (voice && voice.includes('Jenny')) tag = 'en_jenny';
    else if (voice && voice.includes('Guy')) tag = 'en_guy';
    const preferredName = `${padIdx}_${tag}.mp3`;

    const candidates = [
      path.join(audioDir, preferredName),
      path.join(audioDir, `${padIdx}.mp3`),
      path.join(audioDir, `${padIdx}_hoaimy.mp3`),
      path.join(audioDir, `${padIdx}_namminh.mp3`),
      path.join(audioDir, `${padIdx}_en_jenny.mp3`),
      path.join(audioDir, `${padIdx}_en_guy.mp3`)
    ];

    for (const cand of candidates) {
      if (fs.existsSync(cand)) {
        try {
          const stat = fs.statSync(cand);
          if (stat.isFile() && stat.size > 0) {
            return {
              exists: true,
              filePath: cand,
              fileName: path.basename(cand),
              size: stat.size,
              durationSec: Math.round(stat.size / (48000 / 8))
            };
          }
        } catch (_) {}
      }
    }
    return { exists: false };
  }

  getManifestPath(bookId) {
    return path.join(this.getNovelDir(bookId), 'manifest.json');
  }

  loadManifest(bookId) {
    const manifestPath = this.getManifestPath(bookId);
    if (!fs.existsSync(manifestPath)) {
      return null;
    }
    try {
      const data = fs.readFileSync(manifestPath, 'utf8');
      return JSON.parse(data);
    } catch (e) {
      console.error(`Error loading manifest for ${bookId}:`, e);
      return null;
    }
  }

  saveManifest(bookId, manifest) {
    const novelDir = this.getNovelDir(bookId);
    if (!fs.existsSync(novelDir)) {
      fs.mkdirSync(novelDir, { recursive: true });
    }
    const manifestPath = this.getManifestPath(bookId);
    manifest.updatedAt = Date.now();
    atomicWriteFile(manifestPath, JSON.stringify(manifest, null, 2));
    return manifest;
  }

  formatChapterFileName(index) {
    return `${String(index).padStart(4, '0')}.json`;
  }

  saveChapter(bookId, chapterData) {
    const chaptersDir = this.getChaptersDir(bookId);
    if (!fs.existsSync(chaptersDir)) {
      fs.mkdirSync(chaptersDir, { recursive: true });
    }

    const fileName = this.formatChapterFileName(chapterData.index);
    const filePath = path.join(chaptersDir, fileName);
    // Compute checksum
    const sha256 = crypto.createHash('sha256').update(chapterData.contentHtml || '', 'utf8').digest('hex');
    const record = {
      ...chapterData,
      checksum: `sha256:${sha256}`,
      fetchedAt: chapterData.fetchedAt || Date.now(),
    };

    atomicWriteFile(filePath, JSON.stringify(record, null, 2));

    // Update manifest entry
    let manifest = this.loadManifest(bookId);
    if (manifest) {
      if (!manifest.chapters) manifest.chapters = [];
      const existingIdx = manifest.chapters.findIndex(c => c.index === chapterData.index);
      const entry = {
        index: chapterData.index,
        id: chapterData.id,
        title: chapterData.title,
        url: chapterData.url,
        status: 'completed',
        checksum: `sha256:${sha256}`,
        charCount: chapterData.charCount || 0,
        contentFile: `chapters/${fileName}`,
        updatedAt: Date.now()
      };

      if (existingIdx !== -1) {
        manifest.chapters[existingIdx] = entry;
      } else {
        manifest.chapters.push(entry);
      }
      manifest.totalDownloaded = manifest.chapters.filter(c => c.status === 'completed').length;
      this.saveManifest(bookId, manifest);
    }

    return record;
  }

  loadChapter(bookId, chapterIndex) {
    const fileName = this.formatChapterFileName(chapterIndex);
    const filePath = path.join(this.getChaptersDir(bookId), fileName);
    if (!fs.existsSync(filePath)) {
      return null;
    }
    try {
      const data = fs.readFileSync(filePath, 'utf8');
      const record = JSON.parse(data);
      if (record.checksum) {
        const actual = `sha256:${crypto.createHash('sha256').update(record.contentHtml || '', 'utf8').digest('hex')}`;
        if (actual !== record.checksum) throw new Error('Chapter checksum mismatch.');
      }
      return record;
    } catch (e) {
      console.error(`Error loading chapter ${chapterIndex} for ${bookId}:`, e);
      return null;
    }
  }

  listNovels() {
    this.ensureBaseDir();
    if (!fs.existsSync(this.baseDir)) return [];

    const items = fs.readdirSync(this.baseDir, { withFileTypes: true });
    const novels = [];

    for (const item of items) {
      if (item.isDirectory()) {
        const manifest = this.loadManifest(item.name);
        if (manifest) {
          novels.push(manifest);
        }
      }
    }

    return novels.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }
}

module.exports = NovelStorage;
