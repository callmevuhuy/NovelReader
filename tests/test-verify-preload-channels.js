const fs = require('fs');
const assert = require('assert');

const preloadContent = fs.readFileSync('preload.js', 'utf8');
const importerContent = fs.readFileSync('src/containers/importer/component.tsx', 'utf8');

const regex = /invoke\(['"]([^'"]+)['"]/g;
const channels = new Set();
let match;
while ((match = regex.exec(importerContent)) !== null) {
  channels.add(match[1]);
}

console.log('Verifying all importer IPC channels in preload.js:');
let missingCount = 0;
for (const ch of channels) {
  const isIncluded = preloadContent.includes(`"${ch}"`) || preloadContent.includes(`'${ch}'`);
  console.log(` - ${ch}: ${isIncluded ? 'OK (whitelisted)' : 'FAILED (missing!)'}`);
  if (!isIncluded) missingCount++;
}

assert.strictEqual(missingCount, 0, `There are ${missingCount} missing channels in preload.js!`);
console.log('\nAll importer channels are properly whitelisted in preload.js!');
