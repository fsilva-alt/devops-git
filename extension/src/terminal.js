// @ts-check
'use strict';
/**
 * The VS Code adapter of moduleTerminals.js: the course's terminals are genuine Git Bash (login
 * shell) sessions in the integrated terminal, with the course environment. Which bash each módulo
 * uses, where it starts and when it is replaced is decided in moduleTerminals.js; here are only
 * the VS Code calls. The course observes and validates; it never fakes Git operations.
 */

const vscode = require('vscode');
const { childEnv } = require('./env');
const { setTerminalDirectory } = require('./settings');

/**
 * @param {ReturnType<import('./paths').resolvePaths>} paths
 * @param {() => Record<string,string>} extraEnv
 * @param {(m: string) => void} log
 * @returns {import('./moduleTerminals').TerminalPort<import('vscode').Terminal>}
 */
function vscodeTerminals(paths, extraEnv, log) {
  return {
    // The tab shows "Git Bash - <pasta atual>" (VS Code appends the working directory).
    create: (dir) => vscode.window.createTerminal({
      name: 'Git Bash',
      shellPath: paths.terminalBash,
      shellArgs: ['--login', '-i'],
      cwd: dir,
      env: childEnv(paths, extraEnv()),
      iconPath: new vscode.ThemeIcon('terminal-bash'),
      isTransient: true,
    }),
    show: (terminal, focus) => terminal.show(!focus),
    close: (terminal) => terminal.dispose(),
    exited: (terminal) => terminal.exitStatus !== undefined,
    onClosed: (listener) => vscode.window.onDidCloseTerminal(listener),
    // The panel's "+" (and any terminal opened without a folder) starts there.
    pointPlus: (dir) => setTerminalDirectory(dir, log),
  };
}

module.exports = { vscodeTerminals };
