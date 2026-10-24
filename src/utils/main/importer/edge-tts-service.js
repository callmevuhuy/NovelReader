const WebSocket = require('ws');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const CHROMIUM_FULL_VERSION = '143.0.3650.75';
const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const WINDOWS_FILE_TIME_EPOCH = 11644473600n;

const VOICES = [
  {
    id: 'vi-VN-HoaiMyNeural',
    name: 'Hoài Mỹ (Nữ - Mặc định)',
    lang: 'vi-VN',
    gender: 'Female',
    desc: 'Truyền cảm, nhẹ nhàng, tự nhiên'
  },
  {
    id: 'vi-VN-NamMinhNeural',
    name: 'Nam Minh (Nam)',
    lang: 'vi-VN',
    gender: 'Male',
    desc: 'Trầm ấm, phong cách review truyện'
  },
  {
    id: 'en-US-JennyNeural',
    name: 'Jenny (Nữ - English US)',
    lang: 'en-US',
    gender: 'Female',
    desc: 'Tự nhiên, biểu cảm, chuẩn Mỹ'
  },
  {
    id: 'en-US-GuyNeural',
    name: 'Guy (Nam - English US)',
    lang: 'en-US',
    gender: 'Male',
    desc: 'Trầm ấm, phong thái tự tin, chuẩn Mỹ'
  }
];

const DEFAULT_VOICE = 'vi-VN-HoaiMyNeural';

function generateSecMsGecToken() {
  const ticks = BigInt(Math.floor(Date.now() / 1000) + Number(WINDOWS_FILE_TIME_EPOCH)) * 10000000n;
  const roundedTicks = ticks - (ticks % 3000000000n);
  const strToHash = `${roundedTicks}${TRUSTED_CLIENT_TOKEN}`;
  const hash = crypto.createHash('sha256');
  hash.update(strToHash, 'ascii');
  return hash.digest('hex').toUpperCase();
}

function synthesizeChunk(text, voice = DEFAULT_VOICE, speed = 1.0) {
  return new Promise((resolve, reject) => {
    const reqId = crypto.randomUUID().replace(/-/g, '');
    const token = generateSecMsGecToken();
    const url = `wss://api.msedgeservices.com/tts/cognitiveservices/websocket/v1?Ocp-Apim-Subscription-Key=${TRUSTED_CLIENT_TOKEN}&Sec-MS-GEC=${token}&Sec-MS-GEC-Version=1-${CHROMIUM_FULL_VERSION}`;

    const ws = new WebSocket(url, {
      origin: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
      headers: {
        'Pragma': 'no-cache',
        'Cache-Control': 'no-cache',
        'User-Agent': `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36 Edg/143.0.0.0`,
        'Accept-Encoding': 'gzip, deflate, br, zstd',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });

    const chunks = [];
    let finished = false;

    const timer = setTimeout(() => {
      if (!finished) {
        ws.terminate();
        reject(new Error('Edge TTS request timeout (30s)'));
      }
    }, 30000);

    ws.on('open', () => {
      const configMsg = 'Content-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n' +
        JSON.stringify({
          context: {
            synthesis: {
              audio: {
                metadataoptions: { sentenceBoundaryEnabled: 'false', wordBoundaryEnabled: 'false' },
                outputFormat: 'audio-24khz-48kbitrate-mono-mp3'
              }
            }
          }
        });
      ws.send(configMsg);

      const ratePercent = speed && speed !== 1.0 ? `${Math.round((speed - 1) * 100)}%` : '+0%';
      const escapedText = String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

      const lang = voice.startsWith('vi-') ? 'vi-VN' : 'en-US';
      const ssml = `<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='${lang}'><voice name='${voice}'><prosody pitch='+0Hz' rate='${ratePercent}'>${escapedText}</prosody></voice></speak>`;
      const ssmlMsg = `X-RequestId:${reqId}\r\nContent-Type:application/ssml+xml\r\nPath:ssml\r\n\r\n${ssml}`;
      ws.send(ssmlMsg);
    });

    ws.on('message', (data) => {
      const headerStr = data.toString('utf8', 0, Math.min(data.length, 300));
      if (headerStr.includes('Path:audio\r\n')) {
        const separator = 'Path:audio\r\n';
        const index = data.indexOf(separator) + separator.length;
        const audioData = data.subarray(index);
        if (audioData.length > 0) chunks.push(audioData);
      } else if (headerStr.includes('Path:turn.end')) {
        finished = true;
        clearTimeout(timer);
        const fullAudio = Buffer.concat(chunks);
        ws.close();
        resolve(fullAudio);
      }
    });

    ws.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

function htmlToPlainText(html) {
  if (!html) return '';
  return html
    .replace(/<br\s*[\/]?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function splitIntoChunks(text, maxChunkLen = 1800) {
  const paragraphs = text.split(/\n+/).map(p => p.trim()).filter(Boolean);
  const chunks = [];
  let current = '';

  for (const para of paragraphs) {
    if (current && (current.length + para.length + 1) > maxChunkLen) {
      chunks.push(current.trim());
      current = '';
    }
    current += (current ? '\n' : '') + para;
  }
  if (current.trim()) {
    chunks.push(current.trim());
  }
  return chunks;
}

function getAudioFileName(chapterIndex, voice = DEFAULT_VOICE) {
  const padIdx = String(chapterIndex).padStart(4, '0');
  let tag = 'hoaimy';
  if (voice.includes('NamMinh')) tag = 'namminh';
  else if (voice.includes('Jenny')) tag = 'en_jenny';
  else if (voice.includes('Guy')) tag = 'en_guy';
  return `${padIdx}_${tag}.mp3`;
}

async function synthesizeChapterAudio({ bookId, chapterIndex, chapterData, voice = DEFAULT_VOICE, speed = 1.0, storage }) {
  if (!chapterData || !chapterData.contentHtml) {
    throw new Error('Chapter content is empty or unavailable.');
  }

  const plainText = `${chapterData.title || ''}.\n\n` + htmlToPlainText(chapterData.contentHtml);
  const chunks = splitIntoChunks(plainText, 1800);
  if (chunks.length === 0) {
    throw new Error('No readable text extracted from chapter.');
  }

  const audioParts = [];
  for (let i = 0; i < chunks.length; i++) {
    const chunkBuffer = await synthesizeChunk(chunks[i], voice, speed);
    audioParts.push(chunkBuffer);
  }

  const fullAudio = Buffer.concat(audioParts);
  const novelDir = storage.getNovelDir(bookId);
  const audioDir = path.join(novelDir, 'audio');
  if (!fs.existsSync(audioDir)) {
    fs.mkdirSync(audioDir, { recursive: true });
  }

  const fileName = getAudioFileName(chapterIndex, voice);
  const finalPath = path.join(audioDir, fileName);
  const tmpPath = `${finalPath}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;

  try {
    fs.writeFileSync(tmpPath, fullAudio);
    fs.renameSync(tmpPath, finalPath);
  } catch (err) {
    try { if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath); } catch (_) {}
    throw err;
  }

  // Update manifest if available
  try {
    const manifest = storage.loadManifest(bookId);
    if (manifest && manifest.chapters) {
      const ch = manifest.chapters.find(c => c.index === chapterIndex);
      if (ch) {
        if (!ch.audioFiles) ch.audioFiles = {};
        ch.audioFiles[voice] = `audio/${fileName}`;
        // If default voice Hoai My, set primary audioFile
        if (voice === DEFAULT_VOICE) {
          ch.audioFile = `audio/${fileName}`;
        }
        storage.saveManifest(bookId, manifest);
      }
    }
  } catch (manifestErr) {
    console.error('Failed to update manifest with audio:', manifestErr);
  }

  return {
    audioPath: finalPath,
    fileName,
    sizeBytes: fullAudio.length,
    durationSec: Math.round(fullAudio.length / (48000 / 8)),
    voice
  };
}

module.exports = {
  VOICES,
  DEFAULT_VOICE,
  getAudioFileName,
  synthesizeChunk,
  synthesizeChapterAudio,
  htmlToPlainText,
  splitIntoChunks
};
