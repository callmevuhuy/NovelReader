# Novel Reader

Novel Reader is an offline desktop ebook reader and web novel importer for Windows, based on [Koodo Reader](https://github.com/koodo-reader/koodo-reader) (v2.4.6) under the GNU AGPL-3.0 license.

## Core Features

- **Offline Reading Platform:** Full support for standard ebook formats:
  - **EPUB** (`.epub`)
  - **PDF** (`.pdf`) (tested with Vietnamese books ~2–6 MB)
  - **Plain Text** (`.txt`)
  - Additional formats supported by the underlying engine: `.mobi`, `.azw3`, etc.
- **Reading Experience:** Table of contents, continuous reading, reading position persistence, in-book search, bookmarks, highlights, notes, and custom appearance settings (themes, fonts, font size, line spacing).
- **Streamlined UI:** English-only interface, removed online sync/login/cloud/premium dependencies, full Unicode support for Vietnamese book content.
- **Web Novel Importer (Upcoming Stages):** Download web novel chapters sequentially with preview, resume, rate limiting, and export directly to offline EPUB.

---

## Workspace Setup

Because the project path on Windows may contain spaces, **drive `X:` must be used for all command executions**:

```powershell
# Map project root to virtual drive X: (run once per Windows session / restart)
subst X: "D:\VSCode\Project\For Fun\Novel Libary"

# Navigate to X:
Set-Location X:\
```

---

## Commands

All commands should be executed from `X:\`:

### 1. Development Mode
Runs the React frontend development server and launches Electron with an isolated development profile (`test-data/dev-user-data`):

```powershell
npm run dev
```

### 2. Build Production Web Assets
Compiles optimized production React bundles into `build/`:

```powershell
npm run build
```

### 3. Verify Offline Reader & Importer Tests
Runs automated acceptance test suites:

- **Stage 1 Verification:** SQLite database storage, Vietnamese Unicode search, reading location persistence, and sample PDF/EPUB/TXT imports:
```powershell
npx cross-env ELECTRON_RUN_AS_NODE=1 electron test-data/test-stage1-acceptance.js
```

- **Stage 2 Verification:** Web novel adapter, URL inspection, chapter fetching, manifest versioning, job recovery, and Vietnamese Unicode integrity:
```powershell
node test-data/test-stage2-acceptance.js
```

- **Stage 3 Pilot:** Sequential polite downloading of chapters 1-4 with checksum validation:
```powershell
node test-data/run-stage3-pilot.js
```

- **Stage 4 Verification:** EPUB export, application library database import, re-export, and ~1,000-chapter performance benchmark:
```powershell
npx cross-env ELECTRON_RUN_AS_NODE=1 electron test-data/test-stage4-acceptance.js
```

### 4. Package Windows Application
Builds the standalone Windows desktop installer/executable using `electron-builder`:

```powershell
npm run release
```

---

## Directory Structure

- `src/` — React frontend source code (components, containers, reader engine).
- `main.js` — Electron main process.
- `test-data/` — Isolated development user data profile, test scripts, and test book copies.
- `Given Docs/` — Project specifications, workflow tracker (`workflow.md`), handoff state (`handoff.md`), permissions (`PERMISSION.md`), and upstream records (`UPSTREAM.md`).
- `D:\Ebook\Novel Reader\` — Default external destination directory for app-generated novel downloads and exported EPUBs.

---

## License

Novel Reader is licensed under the GNU Affero General Public License v3.0 (AGPL-3.0), inheriting from Koodo Reader created by Troye.
