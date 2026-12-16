// @ts-check
'use strict';
/**
 * Read-only documents of the course (the Diagnóstico): gitcourse: documents whose text the course
 * provides. The editor shows them read-only and closes them without asking to save; the text can
 * be selected and copied. Each name is one document: showing it again replaces its text, also in
 * a tab that is still open.
 */

const vscode = require('vscode');

const SCHEME = 'gitcourse';

class ReadOnlyDocs {
  constructor() {
    /** @type {Map<string, string>} */
    this.texts = new Map();
    this.changed = new vscode.EventEmitter();
    this.onDidChange = this.changed.event;
    this.registration = vscode.workspace.registerTextDocumentContentProvider(SCHEME, this);
  }

  /** @param {{ path: string }} uri */
  provideTextDocumentContent(uri) {
    return this.texts.get(uri.path) ?? '';
  }

  /**
   * Shows `text` as the document `name` (its extension gives the language, e.g. ".md").
   * @param {string} name @param {string} text
   */
  async show(name, text) {
    const uri = vscode.Uri.from({ scheme: SCHEME, path: `/${name}` });
    this.texts.set(uri.path, text);
    this.changed.fire(uri);
    await vscode.window.showTextDocument(uri, { viewColumn: vscode.ViewColumn.One, preview: false });
  }

  dispose() {
    this.registration.dispose();
    this.changed.dispose();
  }
}

module.exports = { ReadOnlyDocs };
