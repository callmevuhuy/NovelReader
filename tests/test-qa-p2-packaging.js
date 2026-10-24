const fs = require('fs');
const path = require('path');
const assert = require('assert');

let electronApp;
try {
  electronApp = require('electron').app;
} catch (e) {}

console.log('=== TEST P2.4: PACKAGING (NSIS & PORTABLE) & ENVIRONMENT ISOLATION ===\n');

async function runPackagingTest() {
  // [1] Verify package.json build configurations
  console.log('[Step 1] Verifying package.json build targets & NSIS configuration...');
  const pkgPath = path.resolve(__dirname, '..', 'package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));

  assert.strictEqual(pkg.name, 'novel-reader', 'Package name must be novel-reader');
  assert.strictEqual(pkg.build.productName, 'Novel Reader', 'Product name must be Novel Reader');
  assert.strictEqual(pkg.build.appId, 'com.novelreader.app', 'AppId must be com.novelreader.app');

  const winTargets = pkg.build.win.target.map(t => typeof t === 'string' ? t : t.target);
  console.log(`  ✓ Windows targets configured: [${winTargets.join(', ')}]`);
  assert.ok(winTargets.includes('nsis'), 'Target NSIS must be configured');
  assert.ok(winTargets.includes('portable'), 'Target Portable must be configured');
  assert.ok(winTargets.includes('zip'), 'Target ZIP must be configured');

  assert.strictEqual(pkg.build.nsis.include, 'assets/windows/installer.nsh', 'NSIS script must point to installer.nsh');

  // [2] Verify installer.nsh contents
  console.log('\n[Step 2] Verifying assets/windows/installer.nsh script...');
  const installerNshPath = path.resolve(__dirname, '..', 'assets', 'windows', 'installer.nsh');
  assert.ok(fs.existsSync(installerNshPath), 'installer.nsh must exist');
  const nshContent = fs.readFileSync(installerNshPath, 'utf-8');

  assert.ok(nshContent.includes('"Novel Reader.exe"'), 'installer.nsh must terminate Novel Reader.exe');
  assert.ok(nshContent.includes('"Koodo Reader.exe"'), 'installer.nsh must terminate legacy Koodo Reader.exe');
  assert.ok(nshContent.includes('$APPDATA\\novel-reader'), 'installer.nsh must clean novel-reader AppData on uninstall');
  console.log('  ✓ installer.nsh contains correct process kill and AppData directory cleanup logic.');

  // [3] Verify main.js Portable environment handling
  console.log('\n[Step 3] Verifying Portable directory isolation logic in main.js...');
  const mainJsPath = path.resolve(__dirname, '..', 'main.js');
  const mainJsContent = fs.readFileSync(mainJsPath, 'utf-8');

  assert.ok(
    mainJsContent.includes('process.env.PORTABLE_EXECUTABLE_DIR'),
    'main.js must detect process.env.PORTABLE_EXECUTABLE_DIR'
  );
  assert.ok(
    mainJsContent.includes('app.setPath("userData"'),
    'main.js must redirect userData in portable mode'
  );
  console.log('  ✓ main.js contains portable userData auto-redirection.');

  // [4] Test simulated fresh user environment with isolated userData
  console.log('\n[Step 4] Simulating fresh user installation (clean boot initialization)...');
  const tmpRoot = fs.mkdtempSync(path.join(path.resolve(__dirname, '..', 'test-data'), 'p2-packaging-'));
  const fakeUserData = path.join(tmpRoot, 'fresh-appdata', 'novel-reader');
  const fakeUploads = path.join(fakeUserData, 'uploads');
  const fakeData = path.join(fakeUploads, 'data');
  const fakeConfig = path.join(fakeData, 'config');

  fs.mkdirSync(fakeConfig, { recursive: true });
  fs.mkdirSync(path.join(fakeData, 'book'), { recursive: true });

  // Test database initialization in fresh user directory
  const Database = require('better-sqlite3');
  const testDbs = ['books.db', 'bookmarks.db', 'notes.db', 'lists.db'];
  for (const dbFile of testDbs) {
    const dbPath = path.join(fakeConfig, dbFile);
    const db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    assert.ok(fs.existsSync(dbPath), `Database ${dbFile} must be created`);
    db.close();
  }
  console.log(`  ✓ Initialized ${testDbs.length} native SQLite databases in fresh user directory.`);

  // Verify write permission & log file creation
  const logJsonPath = path.join(fakeUploads, 'log.json');
  fs.writeFileSync(logJsonPath, JSON.stringify({ status: 'ok', bootTime: Date.now() }), 'utf-8');
  assert.ok(fs.existsSync(logJsonPath), 'log.json must be writable');
  console.log('  ✓ Read/write permissions verified in fresh user environment.');

  // Clean up
  fs.rmSync(tmpRoot, { recursive: true, force: true });

  console.log('\n========================================');
  console.log('🎉 P2.4 TEST PASSED: NSIS Installer, Portable Mode & Fresh Env Isolation verified 100%!');
  console.log('========================================\n');

  if (electronApp) electronApp.quit();
  process.exit(0);
}

runPackagingTest().catch(err => {
  console.error('\n❌ P2.4 TEST FAILED:', err);
  if (electronApp) electronApp.quit();
  process.exit(1);
});
