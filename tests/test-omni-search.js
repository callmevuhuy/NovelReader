const assert = require('assert');
const { omniSearch, calcConfidence, normalizeText } = require('../src/utils/main/importer/omni-search');

async function runTests() {
  console.log('--- 1. Testing normalizeText & calcConfidence ---');
  assert.strictEqual(normalizeText('  Harry Potter! & The Order  '), 'harry potter the order');

  const exactScore = calcConfidence('Harry Potter', 'Harry Potter');
  assert.ok(exactScore >= 0.9, `Exact match score should be >= 0.9, got ${exactScore}`);

  const subScore = calcConfidence('Harry Potter and the Goblet of Fire', 'Harry Potter');
  assert.ok(subScore >= 0.8, `Substring match score should be >= 0.8, got ${subScore}`);

  const partialScore = calcConfidence('Harry in the magical world', 'Harry Potter');
  assert.ok(partialScore >= 0.4 && partialScore < 0.85, `Partial match score should be in mid range, got ${partialScore}`);

  const lowScore = calcConfidence('Tam Quoc Dien Nghia', 'Harry Potter');
  assert.ok(lowScore < 0.5, `Unrelated score should be < 0.5, got ${lowScore}`);

  console.log('PASSED: Scoring tests passed successfully.');

  console.log('\n--- 2. Testing omniSearch Waterfall (Live Keyword: "Harry Potter") ---');
  const res = await omniSearch('Harry Potter', {
    historyDomains: ['truyensac.buzz']
  });

  assert.strictEqual(res.success, true);
  assert.ok(Array.isArray(res.results), 'Results must be an array');
  assert.ok(res.results.length > 0 && res.results.length <= 5, `Expected 1-5 results, got ${res.results.length}`);

  console.log(`Found ${res.results.length} results:`);
  let lastScore = 1.0;
  for (const item of res.results) {
    console.log(` - [${(item.confidence * 10).toFixed(1)}/10] (${item.source}) ${item.title} -> ${item.url}`);
    assert.ok(item.title, 'Result must have a title');
    assert.ok(item.url, 'Result must have a url');
    assert.ok(item.source, 'Result must have a source');
    assert.ok(typeof item.confidence === 'number', 'Confidence must be a number');
    assert.ok(item.confidence <= lastScore + 0.001, 'Results must be sorted by descending confidence');
    lastScore = item.confidence;
  }

  console.log('\n--- 3. Testing Early Exit verification ---');
  // First item should have high confidence for a well known title
  assert.ok(res.results[0].confidence >= 0.8, 'Top result for "Harry Potter" should have confidence >= 0.8');

  console.log('\nALL OMNI-SEARCH TESTS PASSED 100%!');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
