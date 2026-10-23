const assert = require('assert');
const dns = require('dns').promises;
const { requestText } = require('../src/utils/main/importer/safe-http');

async function testTotalTimeoutIncludesDnsLookup() {
  const originalLookup = dns.lookup;
  dns.lookup = () => new Promise(() => {});
  try {
    await assert.rejects(
      requestText('https://example.com', { totalTimeout: 30 }, 0),
      /total time limit/
    );
  } finally {
    dns.lookup = originalLookup;
  }
}

testTotalTimeoutIncludesDnsLookup().then(() => {
  console.log('HTTP total timeout covers stalled DNS lookup: PASS');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
