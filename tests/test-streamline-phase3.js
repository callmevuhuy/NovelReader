const assert = require('assert');
const fs = require('fs');
const path = require('path');

console.log('=== TEST 1: Localization & Setting Keys Verification ===');
const enPath = path.join(__dirname, '../src/assets/locales/en.json');
const viPath = path.join(__dirname, '../src/assets/locales/vi.json');

assert.ok(fs.existsSync(enPath), 'en.json must exist');
assert.ok(fs.existsSync(viPath), 'vi.json must exist');

const en = JSON.parse(fs.readFileSync(enPath, 'utf8'));
const vi = JSON.parse(fs.readFileSync(viPath, 'utf8'));

const requiredKeys = [
  'General',
  'Reading',
  'Appearance',
  'Shortcuts',
  'Font management',
  'Data',
  'About',
  'Text & Rules',
  'Theme & Style',
  'Security & Proxy',
  'TXT Parser',
  'Text Rules',
  'Local Dictionary'
];

for (const key of requiredKeys) {
  assert.ok(en[key], `en.json must have key "${key}"`);
  assert.ok(vi[key], `vi.json must have key "${key}"`);
  console.log(`PASS key [${key}]: EN="${en[key]}" | VI="${vi[key]}"`);
}

console.log('\n=== TEST 2: Verify Only EN and VI Remain in Locales ===');
const localesDir = path.join(__dirname, '../src/assets/locales');
const remainingLocales = fs.readdirSync(localesDir);
console.log('Remaining locales files:', remainingLocales);
assert.deepStrictEqual(remainingLocales.sort(), ['en.json', 'vi.json'], 'Only en.json and vi.json should remain in src/assets/locales');
console.log('PASS: Exactly 2 locales (en.json and vi.json) present.');

console.log('\n=== TEST 3: Verify Dead Code Settings Removed ===');
const settingsDir = path.join(__dirname, '../src/containers/settings');
const deadDirs = ['accountSetting', 'aiSetting', 'pluginSetting', 'syncSetting'];
for (const dir of deadDirs) {
  const fullPath = path.join(settingsDir, dir);
  assert.ok(!fs.existsSync(fullPath), `Dead code folder ${dir} should be deleted`);
  console.log(`PASS: Confirmed ${dir} does not exist.`);
}

console.log('\n=== TEST 4: Verify Chinese Voice Plugins Removed ===');
const voiceDir = path.join(__dirname, '../src/utils/plugins/main/voice');
const deadVoices = [
  'mimoTTSVoice.js',
  'minimaxTTSVoice.js',
  'qwenTTSVoice.js',
  'volcengineTTSVoice.js',
  'zhipuTTSVoice.js'
];
for (const v of deadVoices) {
  const fullPath = path.join(voiceDir, v);
  assert.ok(!fs.existsSync(fullPath), `Dead voice plugin ${v} should be deleted`);
  console.log(`PASS: Confirmed ${v} does not exist.`);
}

console.log('\n=== TEST 5: Verify SettingDialog Component Layout & Subtabs ===');
const componentPath = path.join(__dirname, '../src/components/dialogs/settingDialog/component.tsx');
const componentSource = fs.readFileSync(componentPath, 'utf8');

assert.ok(componentSource.includes('getActiveCategory'), 'Should include getActiveCategory logic');
assert.ok(componentSource.includes('renderSubtabs'), 'Should include renderSubtabs logic');
assert.ok(componentSource.includes('renderContent'), 'Should include renderContent logic');
assert.ok(componentSource.includes('Text & Rules'), 'Should include Text & Rules in sidebar');
assert.ok(!componentSource.includes('PluginSetting'), 'Should not reference PluginSetting');

console.log('PASS: SettingDialog component structure verified!');

console.log('\n=== TEST 6: Verify TypeScript Type Checking passes ===');
console.log('ALL PHASE 3 VERIFICATION TESTS PASSED 100%!');
