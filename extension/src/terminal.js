// @ts-check
'use strict';
/**
 * The course terminals: genuine Git Bash (login shell) sessions, one per pasta do desafio
 * (terminalSlots.js decides which). Switching modules shows another one and leaves the previous
 * one running, hidden. The course observes and validates; it never fakes Git operations.
 */

const vscode = require('vscode');
const fs = require('fs');
const { childEnv } = require('./env');
const { TerminalSlots } = require('./terminalSlots');

class CourseTerminal {
  /** @param {ReturnType<import('./paths').resolvePaths>} paths @param {() => Record<string,string>} extraEnv */
  constructor(paths, extraEnv) {
    this.paths = paths;
    this.extraEnv = extraEnv;
    /** @type {TerminalSlots<import('vscode').Terminal>} */
    this.slots = new TerminalSlots({ create: (cwd) => this.create(cwd), dispose: (t) => t.dispose() });
    this.disposables = [
      vscode.window.onDidCloseTerminal((t) => this.slots.forget(t)),
    ];
  }

  /** The active module's terminal, or null if it was closed. */
  get terminal() { return this.slots.active ? this.slots.active.terminal : null; }
  /** Where the active module's terminal started. */
  get cwd() { return this.slots.active ? this.slots.active.cwd : ''; }

  /** Where a terminal for `cwd` starts: `cwd`, or the pasta dos desafios while `cwd` does not exist. @param {string} cwd */
  startDir(cwd) { return fs.existsSync(cwd) ? cwd : this.paths.labs; }

  /** @param {string} cwd */
  create(cwd) {
    const dir = fs.existsSync(cwd) ? cwd : this.paths.labs;
    // The tab shows "Git Bash - <pasta atual>" (VS Code appends the working directory).
    return vscode.window.createTerminal({
      name: 'Git Bash',
      shellPath: this.paths.terminalBash,
      shellArgs: ['--login', '-i'],
      cwd: dir,
      env: childEnv(this.paths, this.extraEnv()),
      iconPath: new vscode.ThemeIcon('terminal-bash'),
      isTransient: true,
    });
  }

  /**
   * Shows the folder's terminal, opening one in `cwd` if it has none.
   * @param {string} folder @param {string} cwd
   */
  reveal(folder, cwd, preserveFocus = true) {
    const dir = this.startDir(cwd);
    // Replaced: a bash that exited with an error (it stays on screen without a close event), and one
    // that started in the pasta dos desafios because the folder did not exist yet, now that it does.
    const existing = this.slots.get(folder);
    const fellBack = this.slots.cwdOf(folder) === this.paths.labs && dir !== this.paths.labs;
    if (existing && (existing.exitStatus !== undefined || fellBack)) this.slots.close(folder);
    const t = this.slots.reveal(folder, dir);
    t.show(preserveFocus);
    return t;
  }

  /**
   * Opens a fresh terminal for the folder in `cwd`, closing only that folder's previous one.
   * @param {string} folder @param {string} cwd
   */
  open(folder, cwd, { preserveFocus = true } = {}) {
    const t = this.slots.open(folder, this.startDir(cwd));
    t.show(preserveFocus);
    return t;
  }

  /**
   * Closes the folder's terminal and waits for bash to exit, so that Windows releases the folder.
   * @param {string} folder
   */
  async closeAndWait(folder, ms = 1500) {
    const t = this.slots.get(folder);
    if (!t) return;
    const closed = new Promise((resolve) => {
      const sub = vscode.window.onDidCloseTerminal((x) => { if (x === t) { sub.dispose(); resolve(undefined); } });
    });
    this.slots.close(folder);
    await Promise.race([closed, new Promise((r) => setTimeout(r, ms))]);
    await new Promise((r) => setTimeout(r, 300));
  }

  dispose() {
    this.slots.closeAll();
    for (const d of this.disposables) d.dispose();
  }
}

module.exports = { CourseTerminal };
