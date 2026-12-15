// @ts-check
'use strict';
/**
 * The course terminal: a genuine Git Bash (login shell) started in the active lab folder.
 * The course observes and validates; it never fakes Git operations.
 */

const vscode = require('vscode');
const fs = require('fs');
const { childEnv } = require('./env');

class CourseTerminal {
  /** @param {ReturnType<import('./paths').resolvePaths>} paths @param {() => Record<string,string>} extraEnv */
  constructor(paths, extraEnv) {
    this.paths = paths;
    this.extraEnv = extraEnv;
    /** @type {import('vscode').Terminal | null} */
    this.terminal = null;
    this.cwd = '';
    this.disposables = [
      vscode.window.onDidCloseTerminal((t) => { if (t === this.terminal) this.terminal = null; }),
    ];
  }

  /**
   * Opens a fresh terminal in `cwd` (closing the previous course terminal).
   * @param {string} cwd @param {string} label
   */
  open(cwd, label, { show = true, preserveFocus = true } = {}) {
    this.close();
    const dir = fs.existsSync(cwd) ? cwd : this.paths.labs;
    const env = childEnv(this.paths, this.extraEnv());
    // The tab shows "Git Bash - <pasta atual>" (VS Code appends the working directory).
    this.label = label;
    this.terminal = vscode.window.createTerminal({
      name: 'Git Bash',
      shellPath: this.paths.terminalBash,
      shellArgs: ['--login', '-i'],
      cwd: dir,
      env,
      iconPath: new vscode.ThemeIcon('terminal-bash'),
      isTransient: true,
    });
    this.cwd = dir;
    if (show) this.terminal.show(preserveFocus);
    return this.terminal;
  }

  /** Shows the course terminal, opening one if needed. */
  reveal(cwd, label, preserveFocus = true) {
    if (!this.terminal) return this.open(cwd, label, { preserveFocus });
    this.terminal.show(preserveFocus);
    return this.terminal;
  }

  close() {
    if (this.terminal) {
      const t = this.terminal;
      this.terminal = null;
      t.dispose();
    }
  }

  /** Closes the terminal and waits for bash to exit, so that Windows releases the folder. */
  async closeAndWait(ms = 1500) {
    if (!this.terminal) return;
    const t = this.terminal;
    const closed = new Promise((resolve) => {
      const sub = vscode.window.onDidCloseTerminal((x) => { if (x === t) { sub.dispose(); resolve(undefined); } });
    });
    this.close();
    await Promise.race([closed, new Promise((r) => setTimeout(r, ms))]);
    await new Promise((r) => setTimeout(r, 300));
  }

  dispose() {
    this.close();
    for (const d of this.disposables) d.dispose();
  }
}

module.exports = { CourseTerminal };
