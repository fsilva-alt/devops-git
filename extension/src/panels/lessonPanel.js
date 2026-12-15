// @ts-check
'use strict';
/**
 * The lesson webview: slides in lesson mode; the exercise (instructions, Verificar,
 * Ver solução, Recomeçar) in exercise mode. What it shows is decided by desafioPanel.js
 * (through the controller); the webview renders what it receives and posts the student's
 * actions back.
 */

const vscode = require('vscode');
const { page } = require('./webview');

class LessonPanel {
  /** @param {import('../controller').Controller} controller */
  constructor(controller) {
    this.c = controller;
    /** @type {import('vscode').WebviewPanel | null} */
    this.panel = null;
    this.ready = false;
    this.queue = [];
    this.moduleSent = null;
  }

  get visible() { return !!this.panel; }

  /** @param {import('vscode').ViewColumn} column */
  show(column, preserveFocus = false) {
    if (this.panel) {
      // Always reveal: panel.viewColumn can lag behind a layout change, and revealing in the
      // same column only brings the slides to the front of their group.
      this.panel.reveal(column, preserveFocus);
      return;
    }
    const c = this.c;
    const roots = [vscode.Uri.joinPath(c.context.extensionUri, 'media'), vscode.Uri.file(c.course.root)];
    this.panel = vscode.window.createWebviewPanel('gitcourse.lesson', 'Slides', { viewColumn: column, preserveFocus }, {
      enableScripts: true,
      retainContextWhenHidden: true,
      localResourceRoots: roots,
      enableFindWidget: true,
    });
    this.panel.iconPath = vscode.Uri.joinPath(c.context.extensionUri, 'media', 'icon.svg');
    this.ready = false;
    this.moduleSent = null;
    this.panel.webview.html = page(this.panel.webview, {
      extensionUri: c.context.extensionUri,
      title: 'Slides',
      styles: ['theme.css', 'prose.css', 'lesson.css'],
      courseStyles: c.course.styles.map((s) => vscode.Uri.file(s)),
      script: ['commandButton.js', 'lesson.js'],
      accent: c.course.accent,
      accentDark: c.course.accentDark,
    });
    this.panel.webview.onDidReceiveMessage((msg) => {
      if (msg && msg.type === 'ready') {
        this.ready = true;
        this.moduleSent = null;
        this.c.pushLesson();
        return;
      }
      this.c.onLessonMessage(msg);
    });
    this.panel.onDidDispose(() => {
      this.panel = null;
      this.ready = false;
      this.c.onLessonClosed();
    });
  }

  /** Sends the module (slides HTML) once, then state updates. */
  update(moduleMessage, stateMessage) {
    if (!this.panel || !this.ready) return;
    if (moduleMessage && this.moduleSent !== moduleMessage.key) {
      this.panel.webview.postMessage(moduleMessage);
      this.moduleSent = moduleMessage.key;
    }
    this.panel.title = stateMessage.title;
    this.panel.webview.postMessage(stateMessage);
  }

  /** Images in slides: relative paths become webview URIs. */
  assetUri(file) {
    if (!this.panel) return file;
    return this.panel.webview.asWebviewUri(vscode.Uri.file(file)).toString();
  }

  dispose() {
    if (this.panel) this.panel.dispose();
  }
}

module.exports = { LessonPanel };
