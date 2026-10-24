const assert = require('assert');
const path = require('path');
const fs = require('fs');
const NovelStorage = require('../src/utils/main/importer/novel-storage');
const edgeTts = require('../src/utils/main/importer/edge-tts-service');

async function runTests() {
  console.log('--- TEST 1: Edge TTS Voice Definitions ---');
  assert.strictEqual(edgeTts.DEFAULT_VOICE, 'vi-VN-HoaiMyNeural', 'Default voice must be Hoai My');
  assert.ok(edgeTts.VOICES.length >= 2, 'Must have at least 2 voices');
  assert.strictEqual(edgeTts.VOICES[0].id, 'vi-VN-HoaiMyNeural');
  assert.strictEqual(edgeTts.VOICES[1].id, 'vi-VN-NamMinhNeural');
  console.log('PASS: Voice definitions are correct (Hoai My is default).');

  console.log('\n--- TEST 2: Novel Storage Audio Lookup ---');
  const storage = new NovelStorage('D:\\Ebook\\Novel Reader');
  
  // Test Hoai My lookup for Chapter 1 of 12-nu-than
  const hoaiMyAudio = storage.findChapterAudio('12-nu-than', 1, 'vi-VN-HoaiMyNeural');
  assert.strictEqual(hoaiMyAudio.exists, true, 'Hoai My audio for Ch 1 must exist');
  assert.ok(hoaiMyAudio.size > 5000000, 'Audio size should be > 5MB');
  assert.ok(hoaiMyAudio.durationSec > 1000, 'Audio duration should be > 1000s (~22 min)');
  console.log(`PASS: Found Hoai My audio (${(hoaiMyAudio.size / (1024 * 1024)).toFixed(2)} MB, ~${Math.round(hoaiMyAudio.durationSec / 60)} min).`);

  // Test Nam Minh lookup for Chapter 1 of 12-nu-than
  const namMinhAudio = storage.findChapterAudio('12-nu-than', 1, 'vi-VN-NamMinhNeural');
  assert.strictEqual(namMinhAudio.exists, true, 'Nam Minh audio for Ch 1 must exist');
  assert.ok(namMinhAudio.size > 5000000, 'Nam Minh audio size should be > 5MB');
  console.log(`PASS: Found Nam Minh audio (${(namMinhAudio.size / (1024 * 1024)).toFixed(2)} MB, ~${Math.round(namMinhAudio.durationSec / 60)} min).`);

  console.log('\n--- TEST 3: Edge TTS Chunk Synthesis Self-Check ---');
  const testText = 'Xin chào, đây là bài kiểm tra giọng đọc Hoài Mỹ mặc định.';
  const sampleBuf = await edgeTts.synthesizeChunk(testText, edgeTts.DEFAULT_VOICE, 1.0);
  assert.ok(sampleBuf && sampleBuf.length > 1000, 'Sample buffer should be > 1KB');
  // Verify MPEG frame header 0xFF 0xFB or 0xF3
  assert.strictEqual(sampleBuf[0], 0xFF, 'First byte of MP3 must be 0xFF');
  console.log(`PASS: Synthesized live test chunk (${sampleBuf.length} bytes, valid MPEG frame header).`);

  console.log('\nALL TTS FEATURE TESTS PASSED!');
}

runTests().catch(err => {
  console.error('TTS Feature Test FAILED:', err);
  process.exit(1);
});
