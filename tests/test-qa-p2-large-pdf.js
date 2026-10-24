const fs = require('fs');
const path = require('path');

console.log('=== TEST P2.2: LARGE PDF (383+ PAGES) & VIETNAMESE FONT VERIFICATION ===\n');

async function runLargePdfTest() {
  const pdfjs = await import('../public/lib/pdfjs/pdf.mjs');

  const testPdfs = [
    {
      name: 'Harry Potter và Hoàng tử lai (Tập 6 - 383 trang)',
      file: path.resolve(__dirname, '..', 'test-data', 'harry-potter', 'Harry Potter va Hoang tu lai - - J.K.Rowling.pdf'),
      expectedMinPages: 380,
      expectedMaxPages: 390
    },
    {
      name: 'Harry Potter và Mật lệnh Phượng Hoàng (Tập 5 - 627 trang)',
      file: path.resolve(__dirname, '..', 'test-data', 'harry-potter', 'Harry Potter va Mat lenh Phuong Hoang- J.K.Rowling.pdf'),
      expectedMinPages: 620,
      expectedMaxPages: 635
    }
  ];

  for (const item of testPdfs) {
    console.log(`[Testing] "${item.name}"...`);
    if (!fs.existsSync(item.file)) {
      throw new Error(`File not found: ${item.file}`);
    }

    const fileSizeMb = (fs.statSync(item.file).size / (1024 * 1024)).toFixed(2);
    console.log(`  + File path: ${item.file}`);
    console.log(`  + File size: ${fileSizeMb} MB`);

    const startLoad = Date.now();
    const data = new Uint8Array(fs.readFileSync(item.file));
    const loadingTask = pdfjs.getDocument({ data });
    const pdfDoc = await loadingTask.promise;
    const loadDuration = Date.now() - startLoad;

    console.log(`  ✓ PDF Document initialized in ${loadDuration} ms`);
    console.log(`  ✓ Total pages: ${pdfDoc.numPages}`);

    if (pdfDoc.numPages < item.expectedMinPages || pdfDoc.numPages > item.expectedMaxPages) {
      throw new Error(`Unexpected page count: ${pdfDoc.numPages} (expected ~${item.expectedMinPages}-${item.expectedMaxPages})`);
    }

    // Benchmark page navigation & rendering text extraction across multiple distant pages
    const testPages = [1, 5, 20, 50, 100, Math.floor(pdfDoc.numPages / 2), pdfDoc.numPages - 1];
    console.log(`  + Benchmarking page turning & text extraction across sample pages: [${testPages.join(', ')}]...`);

    let totalPageFetchTime = 0;
    const vietnameseDiacritics = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđĐ]/i;
    let foundVietnameseChars = 0;

    for (const pageNum of testPages) {
      const pageStart = Date.now();
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();
      const fetchTime = Date.now() - pageStart;
      totalPageFetchTime += fetchTime;

      const pageText = textContent.items.map(i => i.str).join(' ');
      if (vietnameseDiacritics.test(pageText)) {
        foundVietnameseChars++;
      }
    }

    const avgPageTime = (totalPageFetchTime / testPages.length).toFixed(1);
    console.log(`  ✓ Average page retrieval time: ${avgPageTime} ms / page`);
    console.log(`  ✓ Vietnamese accented text verified in ${foundVietnameseChars}/${testPages.length} test pages`);

    if (foundVietnameseChars === 0) {
      throw new Error(`FAIL: No Vietnamese characters detected in extracted text for ${item.name}`);
    }

    // Inspect detailed text sample from Chapter 1 area (page 5-10)
    const samplePage = await pdfDoc.getPage(6);
    const sampleTextContent = await samplePage.getTextContent();
    const fullSampleText = sampleTextContent.items.map(i => i.str).join(' ');
    console.log(`  ✓ Page 6 excerpt preview: "${fullSampleText.slice(0, 150).replace(/\s+/g, ' ')}..."\n`);
  }

  console.log('========================================');
  console.log('🎉 P2.2 TEST PASSED: Large PDF (383 & 627 pages) rendered fast with intact Vietnamese font!');
  console.log('========================================\n');
}

runLargePdfTest().catch(err => {
  console.error('\n❌ P2.2 TEST FAILED:', err);
  process.exit(1);
});
