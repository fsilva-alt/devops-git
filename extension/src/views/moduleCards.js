// @ts-check
'use strict';
/**
 * "Módulos" view: the course as cards, like the course's web version. A webview view (a
 * tree view cannot be styled): light/dark switch, overall progress, GitHub connection, and
 * each part with its modules. Clicking a card opens the module; right-clicking a card with a
 * lab offers Recomeçar and the folder (webview/context menus in package.json).
 */

const vscode = require('vscode');
const { page } = require('../panels/webview');
const { buildModel } = require('./moduleModel');
const { themeKind, setThemeKind } = require('../theme');

const VIEW_ID = 'gitcourse.modules';

class ModuleCards {
  /** @param {import('../controller').Controller} controller */
  constructor(controller) {
    this.c = controller;
    /** @type {import('vscode').WebviewView | null} */
    this.view = null;
    this.ready = false;
    /** @type {NodeJS.Timeout | null} */
    this.timer = null;
  }

  /** @param {import('vscode').WebviewView} view */
  resolveWebviewView(view) {
    const c = this.c;
    this.view = view;
    this.ready = false;
    view.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(c.context.extensionUri, 'media')],
    };
    view.webview.html = page(view.webview, {
      extensionUri: c.context.extensionUri,
      title: 'Módulos',
      styles: ['theme.css', 'modules.css'],
      script: 'modules.js',
      accent: c.course.accent,
      accentDark: c.course.accentDark,
    });
    view.webview.onDidReceiveMessage((msg) => this.onMessage(msg));
    view.onDidChangeVisibility(() => { if (view.visible) this.refresh(); });
    view.onDidDispose(() => {
      this.view = null;
      this.ready = false;
    });
  }

  /** Re-renders soon (several changes in a row become one message). */
  refresh() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.push(), 30);
  }

  push() {
    this.timer = null;
    if (!this.view || !this.ready) return;
    const c = this.c;
    this.view.webview.postMessage(buildModel({
      course: c.course,
      progress: c.progress,
      activeId: c.activeId,
      waitingId: c.turn.snapshot().waiting,
      github: c.session.snapshot(),
      theme: themeKind(),
    }));
  }

  /** @param {any} msg */
  async onMessage(msg) {
    if (!msg || typeof msg.type !== 'string') return undefined;
    const c = this.c;
    switch (msg.type) {
      case 'ready':
        this.ready = true;
        this.push();
        return undefined;
      case 'open': return c.requestModule(String(msg.id || ''));
      case 'reset': return c.reset(String(msg.id || ''));
      case 'theme': return setThemeKind(msg.kind === 'light' ? 'light' : 'dark');
      case 'github':
        if (msg.action === 'disconnect') return c.disconnectGitHub();
        if (msg.action === 'cancel') return c.session.cancel();
        return c.connectGitHub();
      default: return undefined;
    }
  }

  dispose() {
    if (this.timer) clearTimeout(this.timer);
  }
}

module.exports = { ModuleCards, VIEW_ID };
