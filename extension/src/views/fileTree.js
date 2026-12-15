// @ts-check
'use strict';
/**
 * "Arquivos" view: the files of the active lab folder only. Items carry resourceUri, so the
 * file icon theme and the Git decorations (M, U, A …) of the built-in Git extension apply.
 * The full Explorer stays available with Ctrl+Shift+E.
 */

const vscode = require('vscode');
const fs = require('fs');
const path = require('path');

const HIDDEN = new Set(['.git']);

class FileTree {
  constructor(onRefresh = () => {}) {
    this.onRefresh = onRefresh;
    this.emitter = new vscode.EventEmitter();
    this.onDidChangeTreeData = this.emitter.event;
    /** @type {string|null} */
    this.root = null;
    this.watcher = null;
    this.timer = null;
  }

  /** @param {string|null} root */
  setRoot(root) {
    this.root = root;
    if (this.watcher) this.watcher.dispose();
    this.watcher = null;
    const watchDir = root && fs.existsSync(root) ? root : root ? path.dirname(root) : null;
    if (watchDir) {
      this.watcher = vscode.workspace.createFileSystemWatcher(new vscode.RelativePattern(vscode.Uri.file(watchDir), '**/*'));
      const later = () => this.refreshSoon();
      this.watcher.onDidCreate(later);
      this.watcher.onDidDelete(later);
    }
    this.refresh();
  }

  refreshSoon() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.refresh(), 200);
  }

  refresh() { this.emitter.fire(undefined); this.onRefresh(); }

  getChildren(element) {
    const dir = element ? element.fsPath : this.root;
    if (!dir || !fs.existsSync(dir)) return [];
    let entries = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return [];
    }
    return entries
      .filter((e) => !HIDDEN.has(e.name))
      .sort((a, b) => (Number(b.isDirectory()) - Number(a.isDirectory())) || a.name.localeCompare(b.name, 'pt-BR'))
      .map((e) => vscode.Uri.file(path.join(dir, e.name)));
  }

  /** @param {import('vscode').Uri} uri */
  getTreeItem(uri) {
    let isDir = false;
    try { isDir = fs.statSync(uri.fsPath).isDirectory(); } catch { /* deleted */ }
    const item = new vscode.TreeItem(uri, isDir ? vscode.TreeItemCollapsibleState.Collapsed : vscode.TreeItemCollapsibleState.None);
    item.contextValue = isDir ? 'folder' : 'file';
    if (!isDir) item.command = { command: 'gitcourse.files.open', title: 'Abrir', arguments: [uri] };
    return item;
  }

  getParent(uri) {
    const parent = path.dirname(uri.fsPath);
    return this.root && parent.length > this.root.length ? vscode.Uri.file(parent) : undefined;
  }

  dispose() {
    if (this.watcher) this.watcher.dispose();
  }
}

module.exports = { FileTree };
