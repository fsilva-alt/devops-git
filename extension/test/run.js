// Minimal test runner for the extension's pure modules (no VS Code API needed).
//
// Run with the Node.js inside VSCodium (no separate Node install):
//   $env:ELECTRON_RUN_AS_NODE=1; & <VSCodium.exe> extension\test\run.js
// build\build.ps1 -Test does exactly this.
'use strict';

const fs = require('fs');
const path = require('path');

const tests = [];
global.test = (name, fn) => tests.push({ name, fn, file: currentFile });
let currentFile = '';

const dir = __dirname;
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.test.js')).sort()) {
  currentFile = f;
  require(path.join(dir, f));
}

(async () => {
  let failed = 0;
  for (const t of tests) {
    try {
      await t.fn();
      console.log(`  ok   ${t.file} › ${t.name}`);
    } catch (err) {
      failed++;
      console.log(`  FAIL ${t.file} › ${t.name}\n       ${String(err && err.stack || err).split('\n').join('\n       ')}`);
    }
  }
  console.log(`\n${tests.length - failed}/${tests.length} testes passaram.`);
  process.exit(failed ? 1 : 0);
})();
