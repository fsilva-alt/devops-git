'use strict';
// Read-only documents of the course (src/readOnlyDoc.js), such as the Diagnóstico, with VS Code
// stubbed: the editor asks the provider for the text of a gitcourse: document and refreshes an
// open one when the provider says it changed.
const assert = require('assert');
const { requireWithStubs } = require('./stubs');

function stubVscode() {
  const editor = { providers: {}, changed: /** @type {string[]} */ ([]), shown: /** @type {[string, any][]} */ ([]) };
  class EventEmitter {
    constructor() { this.event = () => ({ dispose() {} }); }
    fire(uri) { editor.changed.push(uri.toString()); }
    dispose() {}
  }
  const vscode = {
    EventEmitter,
    ViewColumn: { One: 1 },
    Uri: { from: ({ scheme, path }) => ({ scheme, path, toString: () => `${scheme}:${path}` }) },
    workspace: {
      registerTextDocumentContentProvider: (scheme, provider) => {
        editor.providers[scheme] = provider;
        return { dispose() {} };
      },
    },
    window: { showTextDocument: async (uri, opts) => { editor.shown.push([uri.toString(), opts]); } },
  };
  return { vscode, editor };
}

test('o Diagnóstico abre como documento somente leitura do curso, sempre o mesmo, com o texto gerado na hora', async () => {
  const { vscode, editor } = stubVscode();
  const [{ ReadOnlyDocs }] = requireWithStubs({ vscode }, ['../src/readOnlyDoc']);
  const docs = new ReadOnlyDocs();
  const read = (uri) => editor.providers.gitcourse.provideTextDocumentContent({ path: uri.slice('gitcourse:'.length) });

  await docs.show('Diagnóstico do GitCourse.md', '# Diagnóstico\nprimeiro');
  assert.deepStrictEqual(editor.shown.map(([uri]) => uri), ['gitcourse:/Diagnóstico do GitCourse.md']);
  assert.strictEqual(editor.shown[0][1].preview, false);
  assert.strictEqual(read(editor.shown[0][0]), '# Diagnóstico\nprimeiro');

  // Opened again (the tab may still be open): the same document, refreshed.
  await docs.show('Diagnóstico do GitCourse.md', '# Diagnóstico\nsegundo');
  assert.deepStrictEqual(editor.shown.map(([uri]) => uri), ['gitcourse:/Diagnóstico do GitCourse.md', 'gitcourse:/Diagnóstico do GitCourse.md']);
  assert.strictEqual(read(editor.shown[1][0]), '# Diagnóstico\nsegundo');
  assert.ok(editor.changed.includes('gitcourse:/Diagnóstico do GitCourse.md'), 'uma aba aberta mostra o texto novo');
});
