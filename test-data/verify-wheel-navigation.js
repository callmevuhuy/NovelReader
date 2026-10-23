const assert = require("assert");
const fs = require("fs");
const vm = require("vm");
const ts = require("typescript");

const source = fs.readFileSync(
  "src/utils/reader/wheelNavigation.ts",
  "utf8"
);
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2019,
  },
}).outputText;
const moduleContext = { exports: {} };
vm.runInNewContext(compiled, moduleContext);
const {
  createWheelNavigationState,
  getWheelPageTurn,
  normalizeWheelDelta,
} = moduleContext.exports;

const state = createWheelNavigationState();
assert.strictEqual(getWheelPageTurn(state, 100, 1000), 0);
assert.strictEqual(state.triggered, false);
assert.strictEqual(getWheelPageTurn(state, 100, 1100), 1);
assert.strictEqual(getWheelPageTurn(state, 100, 1150), 0);

const resetState = createWheelNavigationState();
assert.strictEqual(getWheelPageTurn(resetState, 100, 1000), 0);
assert.strictEqual(getWheelPageTurn(resetState, 100, 1300), 0);
assert.strictEqual(getWheelPageTurn(resetState, -100, 1350), 0);
assert.strictEqual(getWheelPageTurn(resetState, -100, 1400), -1);

assert.strictEqual(normalizeWheelDelta(3, 1, 800), 120);
assert.strictEqual(normalizeWheelDelta(-1, 2, 800), -800);
console.log("Wheel navigation regression checks passed (10 assertions).");
