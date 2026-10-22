const fs = require('fs');
const path = require('path');
const JSZip = require('jszip');
const NovelStorage = require('./novel-storage');

class EpubExporter {
  constructor(storage = new NovelStorage()) {
    this.storage = storage;
  }

  escapeXml(unsafe) {
    if (!unsafe) return '';
    return String(unsafe)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  async exportBook(bookId) {
    const manifest = this.storage.loadManifest(bookId);
    if (!manifest) {
      throw new Error(`Manifest not found for book: ${bookId}`);
    }

    const completedChapters = (manifest.chapters || [])
      .filter(c => c.status === 'completed')
      .sort((a, b) => a.index - b.index);

    if (completedChapters.length === 0) {
      throw new Error(`No completed chapters available to export for ${bookId}`);
    }

    const zip = new JSZip();

    // 1. mimetype (must be first and uncompressed)
    zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

    // 2. META-INF/container.xml
    const metaInf = zip.folder('META-INF');
    metaInf.file('container.xml', `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`);

    const oebps = zip.folder('OEBPS');

    // CSS stylesheet
    const styleCss = `
body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  line-height: 1.7;
  padding: 5% 8%;
  color: #333333;
}
h1, h2 {
  text-align: center;
  color: #111111;
  margin-bottom: 2em;
}
p {
  text-indent: 1.5em;
  margin: 0.8em 0;
  text-align: justify;
}
`;
    oebps.file('style.css', styleCss);

    // Chapter files
    const chapterEntries = [];
    for (const c of completedChapters) {
      const chapterData = this.storage.loadChapter(bookId, c.index);
      if (!chapterData) continue;

      const fileName = `chap_${String(c.index).padStart(4, '0')}.xhtml`;
      const id = `chap_${c.index}`;
      const titleEscaped = this.escapeXml(chapterData.title || `Chương ${c.index}`);

      const chapterXml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="vi" lang="vi">
<head>
  <meta charset="utf-8" />
  <title>${titleEscaped}</title>
  <link rel="stylesheet" type="text/css" href="style.css" />
</head>
<body>
  <h2>${titleEscaped}</h2>
  ${chapterData.contentHtml || ''}
</body>
</html>`;

      oebps.file(fileName, chapterXml);
      chapterEntries.push({
        id,
        fileName,
        title: chapterData.title || `Chương ${c.index}`,
        index: c.index
      });
    }

    const titleEscaped = this.escapeXml(manifest.title || 'Untitled');
    const authorEscaped = this.escapeXml(manifest.author || 'Unknown');
    const bookUuid = `urn:uuid:novel-reader-${bookId}`;

    // 3. OEBPS/toc.ncx (EPUB 2 / backward compatibility)
    let ncxPoints = '';
    chapterEntries.forEach((c, idx) => {
      ncxPoints += `    <navPoint id="navPoint-${idx + 1}" playOrder="${idx + 1}">
      <navLabel><text>${this.escapeXml(c.title)}</text></navLabel>
      <content src="${c.fileName}"/>
    </navPoint>\n`;
    });

    const tocNcx = `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head>
    <meta name="dtb:uid" content="${bookUuid}"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${titleEscaped}</text></docTitle>
  <navMap>
${ncxPoints}  </navMap>
</ncx>`;
    oebps.file('toc.ncx', tocNcx);

    // 4. OEBPS/nav.xhtml (EPUB 3 Navigation)
    let navItems = '';
    chapterEntries.forEach(c => {
      navItems += `      <li><a href="${c.fileName}">${this.escapeXml(c.title)}</a></li>\n`;
    });

    const navXhtml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="vi" lang="vi">
<head>
  <meta charset="utf-8" />
  <title>Mục lục - ${titleEscaped}</title>
  <link rel="stylesheet" type="text/css" href="style.css" />
</head>
<body>
  <nav epub:type="toc" id="toc">
    <h1>Mục lục</h1>
    <ol>
${navItems}    </ol>
  </nav>
</body>
</html>`;
    oebps.file('nav.xhtml', navXhtml);

    // 5. OEBPS/content.opf
    let manifestItems = `    <item id="style" href="style.css" media-type="text/css"/>
    <item id="toc" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>\n`;
    let spineItems = '';

    chapterEntries.forEach(c => {
      manifestItems += `    <item id="${c.id}" href="${c.fileName}" media-type="application/xhtml+xml"/>\n`;
      spineItems += `    <itemref idref="${c.id}"/>\n`;
    });

    const contentOpf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookID" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>${titleEscaped}</dc:title>
    <dc:creator>${authorEscaped}</dc:creator>
    <dc:identifier id="BookID">${bookUuid}</dc:identifier>
    <dc:language>vi</dc:language>
    <dc:source>${this.escapeXml(manifest.url || '')}</dc:source>
    <meta property="dcterms:modified">${new Date().toISOString().replace(/\.[0-9]+Z$/, 'Z')}</meta>
  </metadata>
  <manifest>
${manifestItems}  </manifest>
  <spine toc="toc">
    <itemref idref="nav"/>
${spineItems}  </spine>
</package>`;
    oebps.file('content.opf', contentOpf);

    // 6. Generate EPUB binary
    const epubBuffer = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 9 }
    });

    // 7. Save to exports folder
    const exportDir = path.join(this.storage.getNovelDir(bookId), 'exports');
    if (!fs.existsSync(exportDir)) {
      fs.mkdirSync(exportDir, { recursive: true });
    }

    const safeFileName = `${bookId}.epub`;
    const exportPath = path.join(exportDir, safeFileName);
    fs.writeFileSync(exportPath, epubBuffer);

    return {
      bookId,
      exportPath,
      sizeBytes: epubBuffer.length,
      chapterCount: chapterEntries.length
    };
  }
}

module.exports = EpubExporter;
