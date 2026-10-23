const assert = require('assert');
const getTextCharset = require('../src/utils/file/textCharset');

const text = `${'ASCII prefix '.repeat(5000)}Chương 1: Tiếng Việt 😀`;
const utf8 = new TextEncoder().encode(text);
assert.strictEqual(getTextCharset(utf8, 'windows-1252'), 'utf-8');

const legacy = Uint8Array.from([0x43, 0x61, 0x66, 0xe9]);
assert.strictEqual(getTextCharset(legacy, 'windows-1252'), 'windows-1252');
assert.strictEqual(getTextCharset(legacy), 'utf-8');

console.log('TXT charset detection preserves valid UTF-8 and legacy fallback: PASS');
