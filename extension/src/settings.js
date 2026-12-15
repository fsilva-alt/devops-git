// @ts-check
'use strict';
/**
 * Applies the course's interface settings to the user profile (which belongs to the
 * GitCourse profile directory, never to the student's own VS Code/VSCodium).
 *
 * Static settings come from settings/managed.json and are applied when that file changes
 * (a hash of it is remembered) or the student asks to restore the layout. Path-dependent settings
 * (bundled Git, Git Bash profile) are applied on every start, because the runtime
 * directory contains the version number.
 */

const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PROFILE_NAME = 'Git Bash (curso)';

function managed(extensionPath) {
  return JSON.parse(fs.readFileSync(path.join(extensionPath, 'settings', 'managed.json'), 'utf8'));
}

async function setGlobal(key, value, log) {
  const dot = key.lastIndexOf('.');
  const section = key.slice(0, dot);
  const name = key.slice(dot + 1);
  try {
    const cfg = vscode.workspace.getConfiguration(section);
    const current = cfg.inspect(name);
    if (current && JSON.stringify(current.globalValue) === JSON.stringify(value)) return;
    await cfg.update(name, value, vscode.ConfigurationTarget.Global);
  } catch (err) {
    // Unknown keys in this VSCodium version are skipped.
    log(`setting ${key} skipped: ${err && err.message}`);
  }
}

/**
 * @param {import('vscode').ExtensionContext} context
 * @param {ReturnType<import('./paths').resolvePaths>} paths
 * @param {{ force?: boolean, log: (m: string) => void }} opts
 */
async function applySettings(context, paths, opts) {
  const values = managed(context.extensionPath);
  const stamp = crypto.createHash('sha256').update(JSON.stringify(values)).digest('hex').slice(0, 16);
  const key = 'gitcourse.settingsStamp';
  if (opts.force || context.globalState.get(key) !== stamp) {
    for (const [k, v] of Object.entries(values)) await setGlobal(k, v, opts.log);
    await context.globalState.update(key, stamp);
  }
  await setGlobal('git.path', path.join(paths.gitCmd, 'git.exe'), opts.log);
  await setGlobal('terminal.integrated.profiles.windows', {
    [PROFILE_NAME]: { path: paths.terminalBash, args: ['--login', '-i'], icon: 'terminal-bash' },
  }, opts.log);
  await setGlobal('terminal.integrated.defaultProfile.windows', PROFILE_NAME, opts.log);
}

async function setTerminalDirectory(dir, log) {
  await setGlobal('terminal.integrated.cwd', dir, log);
}

module.exports = { applySettings, setTerminalDirectory, PROFILE_NAME };
