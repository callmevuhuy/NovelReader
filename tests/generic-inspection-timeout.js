const assert = require('assert');
const GenericNovelAdapter = require('../src/utils/main/importer/adapters/generic');

async function testInspectSharesOneDeadlineAcrossRequests() {
  const adapter = new GenericNovelAdapter();
  const calls = [];
  adapter.request = async (url, options = {}) => {
    calls.push({ url, totalTimeout: options.totalTimeout });
    await new Promise(resolve => setTimeout(resolve, 10));
    return calls.length === 1 ? '<html><title>Test novel</title><h1>Test novel</h1></html>' : '';
  };

  await adapter.inspectNovel('https://example.com/test-novel/');
  assert.strictEqual(calls.length, 2);
  assert.ok(calls[0].totalTimeout <= 60000 && calls[0].totalTimeout > 0);
  assert.ok(calls[1].totalTimeout < calls[0].totalTimeout);
}

testInspectSharesOneDeadlineAcrossRequests().then(() => {
  console.log('Generic novel inspection shares one total deadline across requests: PASS');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
