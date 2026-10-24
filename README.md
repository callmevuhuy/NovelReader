# Novel Reader

**Novel Reader** is an offline desktop ebook reader and web novel importer for Windows, based on [Koodo Reader](https://github.com/koodo-reader/koodo-reader) (v2.4.6) under the GNU AGPL-3.0 license.

---

## 1. Core Features

- **Offline Reading Platform:** Full support for major ebook formats:
  - **EPUB** (`.epub`)
  - **PDF** (`.pdf`) (tested with Vietnamese books ~2–6 MB)
  - **Plain Text** (`.txt`)
  - Additional formats supported: `.mobi`, `.azw3`, `.fb2`, `.cbz`, `.cbr`, etc.
- **Reading Experience & Quick Zoom:** Table of contents navigation, continuous reading / single-page / two-page view, reading position persistence, in-book search, bookmarks, highlights, notes, and typography customization. Includes a persistent **Quick Zoom bar** (`A-`, current size, `A+` for text/EPUB; `-`, zoom %, `+` for PDF) and keyboard/mouse shortcuts: `Ctrl + Mouse Wheel`, `Ctrl + "+"` / `Ctrl + "="`, `Ctrl + "-"`, and `Ctrl + "0"` to reset.
- **Streamlined Dual-Language UI:** Refined interface supporting Tiếng Việt (default) and English. Permanently unlocked offline Pro features, completely free of telemetry, cloud polling, and paid AI paywalls. Preserves 100% full Vietnamese Unicode integrity in book contents, search, bookmarks, and metadata.
- **Edge Neural TTS:** Built-in high-fidelity Text-to-Speech powered by Direct Edge Neural WebSocket engine (Sec-MS-GEC v2) with 4 high-quality neural voices: Hoài Mỹ (Vietnamese female - default), Nam Minh (Vietnamese male), Jenny (English US female), and Guy (English US male).
- **Categorized Settings Dialog:** Streamlined settings menu organized into 7 intuitive functional tabs (General, Reading, Appearance, Shortcuts, Fonts, Text & Rules, Data & Backup) plus an About section, complete with responsive subtabs.
- **Universal Web Novel Importer:**
  - Multi-source adapter architecture: dedicated `TruyenSacAdapter`, `AO3Adapter` (Archive of Our Own), `WattpadAdapter`, alongside a robust `GenericNovelAdapter` supporting WordPress Madara themes, WP-PageNavi pagination discovery, Cloudflare DoH (1.1.1.1) DNS sinkhole bypass, and clean HTML extraction.
  - Inspect novel URLs, view cover/author/description metadata, and preview chapter listings.
  - Download chapters sequentially with customizable polite delays ($\ge 1.0$s) to respect server resources.
  - Sequential background jobs with fault tolerance and resume recovery: interrupted jobs can be resumed seamlessly without re-downloading already completed chapters.
  - Direct EPUB3 export with clean semantic formatting and single-click integration into the local Novel Reader library.

---

## 2. Windows Release Packages

The packaged Windows application binaries are located in `dist/`:

| Package Type | File Path | Description |
| :--- | :--- | :--- |
| **NSIS Installer** | `dist/Novel Reader-2.4.6-x64.exe` | Standard Windows installer with start menu shortcut and clean uninstaller. |
| **Portable App** | `dist/Novel Reader-2.4.6-x64-Portable.exe` | Standalone portable executable requiring no installation. |
| **ZIP Archive** | `dist/Novel Reader-2.4.6-x64-Win.zip` | Compressed distribution package for manual extraction. |
| **Unpacked Directory** | `dist/win-unpacked/Novel Reader.exe` | Ready-to-run unpacked application folder. |

### Installation & Execution
- **Installer:** Run `dist/Novel Reader-2.4.6-x64.exe` to install to `%LOCALAPPDATA%\Programs\novel-reader`.
- **Portable:** Double-click `dist/Novel Reader-2.4.6-x64-Portable.exe` to run anywhere.
- **Unpacked:** Launch `dist\win-unpacked\Novel Reader.exe`.

---

## 3. Data Storage, Backup, and Data Cleanup

### Default Storage Directory
All downloaded web novels, chapter files, manifests, and exported EPUBs are stored at:
```text
D:\Ebook\Novel Reader\
  <book-id>/
    manifest.json           # Versioned job metadata, URL, and chapter checksums
    chapters/
      0001.json             # Atomic chapter JSON: title, paragraphs, char count, sha256
      0002.json
    exports/
      <book-id>.epub        # Standard EPUB3 packaged book
```
*Note: If `D:\Ebook\Novel Reader\` does not exist, Novel Reader automatically creates it upon first import. The path is fully isolated and does not modify any existing files in `D:\Ebook`.*

### Application Library Storage
The reader's library database and imported book files are stored in the Electron user data directory:
- Production: `%APPDATA%\novel-reader\uploads\data\`
  - `config/books.db` (SQLite library registry)
  - `book/<md5>.epub` (Imported offline book copies)
- Development: `test-data/dev-user-data/uploads/data/`

### Backup & Restore
- **Backup Downloads:** Simply copy or archive the folder `D:\Ebook\Novel Reader\`.
- **Backup Library:** Back up `%APPDATA%\novel-reader\uploads\data\` (or export individual EPUBs from the app).
- **Data Deletion / Reset:**
  - To delete a specific novel's downloaded data: remove the corresponding folder `D:\Ebook\Novel Reader\<book-id>\`.
  - To wipe all novel storage: delete `D:\Ebook\Novel Reader\`.
  - To reset the reader library: clear `%APPDATA%\novel-reader\uploads\data\config\books.db`.

---

## 4. Development & Build Commands

Because the project path on Windows may contain spaces, **drive `X:` must be used for all command executions**:

```powershell
# Map project root to virtual drive X: (run once per Windows session / restart)
subst X: "D:\VSCode\Project\For Fun\Novel Libary"

# Navigate to X:
Set-Location X:\
```

### Development Mode
Runs the React frontend development server and launches Electron with an isolated development profile (`test-data/dev-user-data`):
```powershell
npm run dev
```

### Production Build
Compiles optimized production React bundles into `build/`:
```powershell
npm run build
```

### Packaging Windows Application
Packages the Windows release distributions into `dist/`:
```powershell
# Build NSIS, Portable, and ZIP:
Set-Location X:\
npx electron-builder --win --x64

# Or build unpacked directory only:
Set-Location X:\
npx electron-builder --win --x64 --dir
```

---

## 5. Verification & Test Suites

All automated test suites can be run from `X:\`:

- **Stage 1 Verification (Offline Reader Platform):**
  Tests SQLite database storage, Vietnamese Unicode search, reading location persistence, and sample PDF/EPUB/TXT imports:
  ```powershell
  npx cross-env ELECTRON_RUN_AS_NODE=1 electron test-data/test-stage1-acceptance.js
  ```

- **Stage 2 Verification (Data Model & Importer UI):**
  Tests web novel adapter, URL inspection, chapter fetching, manifest versioning, job recovery, and Vietnamese Unicode integrity:
  ```powershell
  node test-data/test-stage2-acceptance.js
  ```

- **Stage 3 Pilot (Polite Sequential Downloading):**
  Legacy pilot downloads chapters 2-4 and writes to configured novel storage; run only with isolated test storage and authorization for those chapter requests:
  ```powershell
  node test-data/run-stage3-pilot.js
  ```

- **Stage 4 Verification (EPUB Export & 1,000-Chapter Benchmark):**
  Tests EPUB export, application library database import, re-export, and ~1,000-chapter performance benchmark:
  ```powershell
  npx cross-env ELECTRON_RUN_AS_NODE=1 electron tests/stage4-acceptance.js
  ```

- **Stage 5 Robustness Verification (Fault Tolerance & Error Recovery):**
  Tests handling of corrupted manifests, corrupted chapter files, missing directories, atomic write safety, job resume, and partial export resilience:
  ```powershell
  npx cross-env ELECTRON_RUN_AS_NODE=1 electron test-data/test-stage5-robustness.js
  ```

- **TXT Charset Regression:**
  Verifies UTF-8 Vietnamese text wins over stale legacy charset metadata while non-UTF-8 text retains its fallback charset:
  ```powershell
  node tests/text-charset.js
  ```

- **Importer Failure & Recovery Regression:**
  Simulates a failed chapter, verifies completed chapter checksums/paths survive, resumes from a fresh manager instance without re-fetching completed chapters, and rejects tampered chapter content:
  ```powershell
  node tests/job-manager-failures.js
  ```

- **HTTP Total Timeout Regression:**
  Verifies a stalled DNS lookup is bounded by the total request deadline and Generic inspection shares one deadline across its requests:
  ```powershell
  node tests/safe-http-timeout.js
  node tests/generic-inspection-timeout.js
  ```

- **Manifest Reinspection Regression:**
  Verifies completed chapter data stays associated with the same URL/index after the source inserts, removes, or reorders chapters:
  ```powershell
  node tests/manifest-reinspection.js
  ```

- **Pause / Atomic Write Failure Regressions:**
  Checks pause while a request is active or during the inter-chapter delay, and verifies a failed manifest replacement preserves old data and cleans up the temporary file:
  ```powershell
  node tests/job-pause.js
  node tests/novel-storage-write-failure.js
  ```

- **Adapter HTML Sanitization Regression:**
  Verifies scraped markup cannot carry executable tags/attributes into saved or previewed chapter HTML:
  ```powershell
  node tests/adapter-sanitization.js
  ```

- **Reader Wheel Navigation Regression:**
  Verifies that a single ordinary wheel tick does not turn a page, accumulated input turns at most once per gesture, and line/page wheel units are normalized:
  ```powershell
  node test-data/verify-wheel-navigation.js
  ```

---

## 6. Future Roadmap & TODOs

### QA findings from 2026-10-24
The current open QA and handoff actions are consolidated in [`Given Docs/TODO/TODO_active.md`](Given%20Docs/TODO/TODO_active.md); archived QA/review evidence is under [`Given Docs/TODO/Completed/`](Given%20Docs/TODO/Completed/). The TODO index is [`Given Docs/TODO/README.md`](Given%20Docs/TODO/README.md). Stage 2 writes only under a temporary `test-data/stage2-*` directory and cleans it after the run.

### TODO: Client-Side Rendered Light Novel Adapter (`docln.net` / Hako)
*Full detailed technical specification and roadmap document:* [`Given Docs/TODO/TODO_lightnovel.md`](Given%20Docs/TODO/TODO_lightnovel.md)

- **Problem Analysis:**
  1. **DNS Sinkholing:** Vietnamese ISPs redirect `docln.net` queries to loopback (`127.0.0.1`), causing `ERR_CONNECTION_REFUSED` unless public DNS (8.8.8.8 / 1.1.1.1) or DoH is used.
  2. **Content Protection:** Chapter text is encrypted in the HTML (`id="chapter-c-protected" data-s="xor_shuffle" data-k="..."`) and dynamically decoded by client-side JavaScript.
  3. **Strict Rate Limiting:** Server enforces `x-ratelimit-limit: 60` req/min.
- **Potential Implementation Plan:**
  - Create an Electron hidden/off-screen `BrowserView` or `BrowserWindow` within the Novel Reader desktop runtime.
  - Route DNS resolution through Node's public resolver or Electron's built-in DoH settings (`app.configureHostResolver`).
  - Allow the page's original client script to decode and render the chapter text into the DOM.
  - Extract the decoded text nodes from the rendered DOM after page load.
  - Enforce polite throttled intervals ($\ge 2.0$s) between chapter navigations.

### Completed & Archived Adapters
- **Archive of Our Own (AO3) Adapter (`archiveofourown.org`):** Completed and fully operational ([`Given Docs/TODO/Completed/TODO_ao3.md`](Given%20Docs/TODO/Completed/TODO_ao3.md)). Automatically bypasses adult content gates, navigates multipart works, and extracts clean chapter content.
- **Wattpad Adapter (`wattpad.com`):** Completed and fully operational ([`Given Docs/TODO/TODO_wattpad.md`](Given%20Docs/TODO/TODO_wattpad.md)). Supports both story and chapter URLs, REST API TOC extraction, clean text stream parsing, and paid content guardrails.

---

## 7. License & Credits

- **License:** GNU Affero General Public License v3.0 ([AGPL-3.0](LICENSE)).
- **Upstream Project:** [Koodo Reader](https://github.com/koodo-reader/koodo-reader) by Troye.
- **Vietnamese Content & Testing:** Harry Potter sample translations and public web novel pilot data used solely for format verification and offline reader testing.
