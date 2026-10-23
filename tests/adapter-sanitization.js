const assert = require('assert');
const BaseAdapter = require('../src/utils/main/importer/adapter-base');
const GenericNovelAdapter = require('../src/utils/main/importer/adapters/generic');

async function testAdapterSanitization() {
  const base = new BaseAdapter('test');
  const sanitized = base.sanitizeHtml('<p onclick="run()">safe<script>run()</script><img src="x" onerror="run()"></p>');
  assert.ok(sanitized.includes('safe'));
  assert.ok(!/script|onclick|onerror|<img/i.test(sanitized));

  const adapter = new GenericNovelAdapter();
  adapter.request = async () => '<h1>Chapter 1</h1><div class="reading-content"><p>Text &amp; <img src=x onerror=run()> &lt;script&gt;safe&lt;/script&gt;</p></div>';
  const chapter = await adapter.fetchChapter('https://example.com/chapter-1');
  assert.ok(chapter.contentHtml.includes('Text &amp;'));
  assert.ok(chapter.contentHtml.includes('&lt;script&gt;safe&lt;/script&gt;'));
  assert.ok(!/<img|onerror|<script/i.test(chapter.contentHtml));
}

testAdapterSanitization().then(() => {
  console.log('Adapter HTML sanitization and text escaping: PASS');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
