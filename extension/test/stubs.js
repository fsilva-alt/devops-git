'use strict';
// Loads extension modules with `vscode` (and some of their own requires) replaced by test doubles.
// Not a suite: run.js only loads *.test.js.
const Module = require('module');

/**
 * Requires `files` with every `require(id)` whose id is a key of `stubs` answered by the stub
 * ('vscode', or a module's own relative require such as './shell'). Each of `files` and `fresh` is
 * loaded anew and dropped from the cache afterwards, so no other test sees the stubs.
 * @param {Record<string, any>} stubs
 * @param {string[]} files paths relative to this folder, e.g. '../src/controller'
 * @param {string[]} [fresh] modules the files load that also require a stub, e.g. '../src/layout'
 * @returns {any[]} the exports of `files`, in order
 */
function requireWithStubs(stubs, files, fresh = []) {
  const resolved = [...files, ...fresh].map((f) => require.resolve(f));
  for (const f of resolved) delete require.cache[f];
  const orig = Module._load;
  try {
    Module._load = function (id, ...args) {
      return Object.prototype.hasOwnProperty.call(stubs, id) ? stubs[id] : orig.call(this, id, ...args);
    };
    return files.map((f) => require(f));
  } finally {
    Module._load = orig;
    for (const f of resolved) delete require.cache[f];
  }
}

module.exports = { requireWithStubs };
