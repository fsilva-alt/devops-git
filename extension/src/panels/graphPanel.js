// @ts-check
'use strict';
/**
 * The live Git graph of the active lab.
 *
 * Refreshes after: a command finishes in the terminal (shell integration), changes inside
 * the lab folder or its .git (HEAD, refs, index, logs …), window focus, and the course's
 * own actions (check, reset, colleague). Refreshes are debounced, and a stale result never
 * replaces a newer one.
 */

const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const { page } = require('./webview');
const { readGraph, readCommit } = require('../git/graphData');
const { graphPosition } = require('../layout');

class GraphPanel {
  /** @param {import('../controller').Controller} controller */
  constructor(controller) {
    this.c = controller;
    /** @type {import('vscode').WebviewPanel | null} */
    this.panel = null;
    this.ready = false;
    /** @type {string|null} */
    this.dir = null;
    this.watcher = null;
    this.timer = null;
    this.seq = 0;
    this.disposables = [
      vscode.window.onDidChangeWindowState((s) => { if (s.focused) this.refreshSoon(50); }),
    ];
    const end = /** @type {any} */ (vscode.window).onDidEndTerminalShellExecution;
    if (typeof end === 'function') this.disposables.push(end(() => this.refreshSoon(80)));
  }

  get visible() { return !!this.panel; }

  /** @param {import('vscode').ViewColumn} column */
  show(column) {
    if (this.panel) {
      this.panel.reveal(column, true); // even if viewColumn says so: it can lag behind a layout change
      return;
    }
    const c = this.c;
    this.panel = vscode.window.createWebviewPanel('gitcourse.graph', 'Grafo do Git', { viewColumn: column, preserveFocus: true }, {
      enableScripts: true,
      retainContextWhenHidden: true,
      localResourceRoots: [vscode.Uri.joinPath(c.context.extensionUri, 'media')],
    });
    this.panel.iconPath = new vscode.ThemeIcon('git-merge');
    this.ready = false;
    this.panel.webview.html = page(this.panel.webview, {
      extensionUri: c.context.extensionUri,
      title: 'Grafo do Git',
      styles: ['theme.css', 'graph.css'],
      script: 'graph.js',
      accent: c.course.accent,
      accentDark: c.course.accentDark,
    });
    this.panel.webview.onDidReceiveMessage(async (msg) => {
      if (!msg) return;
      if (msg.type === 'ready') { this.ready = true; this.refresh(); }
      else if (msg.type === 'resize') await c.resizeGraph();
      else if (msg.type === 'collapse') await c.toggleGraph();
      else if (msg.type === 'refresh') this.refresh();
      else if (msg.type === 'togglePosition') vscode.commands.executeCommand('gitcourse.toggleGraphPosition');
      else if (msg.type === 'details' && this.dir) {
        const d = await readCommit(c.paths, this.dir, String(msg.oid));
        if (this.panel) this.panel.webview.postMessage({ type: 'details', details: d });
      } else if (msg.type === 'copy') {
        await vscode.env.clipboard.writeText(String(msg.text || ''));
      }
    });
    this.panel.onDidDispose(() => {
      this.panel = null;
      this.ready = false;
      this.c.onGraphClosed();
    });
  }

  /**
   * Follows a pasta do desafio (null for módulos without one). `recreated`: the folder was replaced
   * (labs.js) since the graph started following it, so it is watched anew.
   * @param {string|null} dir @param {{ recreated?: boolean }} [opts]
   */
  setDir(dir, { recreated = false } = {}) {
    if (dir === this.dir && !recreated) return;
    this.dir = dir;
    if (this.watcher) this.watcher.close();
    this.watcher = null;
    if (dir) {
      // Watch the lab (files and .git); if it does not exist, watch the labs folder.
      const target = fs.existsSync(dir) ? dir : path.dirname(dir);
      try {
        this.watcher = fs.watch(target, { recursive: true }, (_event, file) => {
          const f = String(file || '');
          if (/(^|[\\/])\.git[\\/](objects|lfs)[\\/]/.test(f) || f.endsWith('.lock')) return;
          this.refreshSoon(250);
        });
        this.watcher.on('error', () => { /* folder replaced (Recomeçar): setDir with recreated follows */ });
      } catch {
        this.watcher = null;
      }
    }
    this.refresh();
  }

  refreshSoon(ms = 250) {
    if (!this.panel) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.refresh(), ms);
  }

  async refresh() {
    if (!this.panel || !this.ready) return;
    const seq = ++this.seq;
    let data;
    try {
      data = await readGraph(this.c.paths, this.dir);
    } catch (err) {
      data = { state: 'error', error: String(err && err.message || err) };
    }
    if (seq !== this.seq || !this.panel) return;
    const mod = this.c.activeModule;
    this.panel.title = mod && mod.folder ? `Grafo · ${mod.folder.replace(/^\d+-/, '')}` : 'Grafo do Git';
    this.panel.webview.postMessage({
      type: 'graph', data, folder: mod ? mod.folder : null, emphasis: mod ? mod.id : null, position: graphPosition(), expanded: this.c.graphExpanded,
    });
  }

  close() {
    if (this.panel) this.panel.dispose();
  }

  dispose() {
    this.close();
    if (this.watcher) this.watcher.close();
    for (const d of this.disposables) d.dispose();
  }
}

module.exports = { GraphPanel };
