const assert = require('assert');
const path = require('path');
const fs = require('fs');
const NovelStorage = require('../src/utils/main/importer/novel-storage');
const edgeTts = require('../src/utils/main/importer/edge-tts-service');

async function runTests() {
  console.log('--- TEST 1: Edge TTS Voice Definitions (Vietnamese & English) ---');
  assert.strictEqual(edgeTts.DEFAULT_VOICE, 'vi-VN-HoaiMyNeural', 'Default voice must be Hoai My');
  assert.strictEqual(edgeTts.VOICES.length, 4, 'Must have 4 voices (2 VN, 2 EN)');
  
  const voiceIds = edgeTts.VOICES.map(v => v.id);
  assert.ok(voiceIds.includes('vi-VN-HoaiMyNeural'), 'Must include Hoai My');
  assert.ok(voiceIds.includes('vi-VN-NamMinhNeural'), 'Must include Nam Minh');
  assert.ok(voiceIds.includes('en-US-JennyNeural'), 'Must include Jenny');
  assert.ok(voiceIds.includes('en-US-GuyNeural'), 'Must include Guy');
  console.log('PASS: Voice definitions are correct (4 voices: Hoai My, Nam Minh, Jenny, Guy).');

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

  console.log('\n--- TEST 3: Edge TTS Live Synthesis Check (VN & EN) ---');
  // Vietnamese live check
  const vnText = 'Xin chào, đây là bài kiểm tra giọng đọc Hoài Mỹ mặc định.';
  const sampleVn = await edgeTts.synthesizeChunk(vnText, 'vi-VN-HoaiMyNeural', 1.0);
  assert.ok(sampleVn && sampleVn.length > 1000, 'Sample buffer should be > 1KB');
  assert.strictEqual(sampleVn[0], 0xFF, 'First byte of MP3 must be 0xFF');
  console.log(`PASS: Synthesized Vietnamese test chunk with Hoai My (${sampleVn.length} bytes).`);

  // English Jenny live check
  const enJennyText = "Chapter 1: The Boy Who Lived. Mr. and Mrs. Dursley were proud to say that they were perfectly normal.";
  const sampleJenny = await edgeTts.synthesizeChunk(enJennyText, 'en-US-JennyNeural', 1.0);
  assert.ok(sampleJenny && sampleJenny.length > 1000, 'Jenny buffer should be > 1KB');
  assert.strictEqual(sampleJenny[0], 0xFF, 'First byte of MP3 must be 0xFF');
  console.log(`PASS: Synthesized English test chunk with Jenny (${sampleJenny.length} bytes).`);

  // English Guy live check
  const enGuyText = "They were the last people you'd expect to be involved in anything strange or mysterious.";
  const sampleGuy = await edgeTts.synthesizeChunk(enGuyText, 'en-US-GuyNeural', 1.0);
  assert.ok(sampleGuy && sampleGuy.length > 1000, 'Guy buffer should be > 1KB');
  assert.strictEqual(sampleGuy[0], 0xFF, 'First byte of MP3 must be 0xFF');
  console.log(`PASS: Synthesized English test chunk with Guy (${sampleGuy.length} bytes).`);

  console.log('\n--- TEST 4: Harry Potter Audio Artifacts Verification ---');
  const hpDir = 'D:/Ebook/Harry Potter';
  const expectedFiles = ['hp1_sample_hoaimy.mp3', 'hp1_sample_en_jenny.mp3', 'hp1_sample_en_guy.mp3'];
  for (const f of expectedFiles) {
    const p = path.join(hpDir, f);
    assert.ok(fs.existsSync(p), `Harry Potter audio sample ${f} must exist`);
    const stat = fs.statSync(p);
    assert.ok(stat.size > 50000, `${f} size should be > 50KB`);
    console.log(`PASS: Verified ${f} (${(stat.size / 1024).toFixed(1)} KB)`);
  }

  console.log('\nALL TTS FEATURE TESTS PASSED 100%!');
}

runTests().catch(err => {
  console.error('TTS Feature Test FAILED:', err);
  process.exit(1);
});
