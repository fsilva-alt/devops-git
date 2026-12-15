// @ts-check
'use strict';
/**
 * The environment shared by the course terminal, the scripts (setup/check/reset/colega)
 * and the Git commands the extension runs.
 *
 * Git configuration is isolated from the computer's own Git:
 *   GIT_CONFIG_GLOBAL      the course's "global" file (git config --global writes here)
 *   GIT_CONFIG_NOSYSTEM=1  ignore Portable Git's system gitconfig (its credential
 *                          helper-selector/GCM would store GitHub logins outside the course)
 *   GIT_CONFIG_COUNT/KEY/VALUE  command-scope settings that students cannot override by accident:
 *     credential.https://github.com.helper = gitcourse   → tools/bin/git-credential-gitcourse
 *     core.autocrlf = false                      labs and checks use LF
 *     core.fscache = true, core.symlinks = false, help.format = html
 *                                                the Windows defaults from the skipped system file
 * No value is empty: PowerShell and .NET drop empty environment variables.
 */

const path = require('path');
const { forward } = require('./paths');

/** @param {ReturnType<import('./paths').resolvePaths>} paths */
function courseVariables(paths) {
  return {
    HISTFILE: forward(path.join(paths.profile, 'bash_history')),
    GITCOURSE_HOME: paths.home,
    GITCOURSE_LABS: paths.labs,
    GITCOURSE_GH_EXE: paths.ghExe,
    GITCOURSE_EDITOR_CLI: paths.editorCli,
    GITCOURSE_BROKER_FILE: paths.brokerFile,
    LABS_DIR: paths.labs,
    GIT_CONFIG_GLOBAL: paths.gitconfig,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_PAGER: 'cat', // log, diff and show return to the prompt even in a short terminal
    GIT_CONFIG_COUNT: '5',
    GIT_CONFIG_KEY_0: 'credential.https://github.com.helper',
    GIT_CONFIG_VALUE_0: 'gitcourse',
    GIT_CONFIG_KEY_1: 'core.autocrlf',
    GIT_CONFIG_VALUE_1: 'false',
    GIT_CONFIG_KEY_2: 'core.fscache',
    GIT_CONFIG_VALUE_2: 'true',
    GIT_CONFIG_KEY_3: 'core.symlinks',
    GIT_CONFIG_VALUE_3: 'false',
    GIT_CONFIG_KEY_4: 'help.format',
    GIT_CONFIG_VALUE_4: 'html',     // git <comando> --help abre a documentação no navegador
    GH_CONFIG_DIR: paths.ghConfigDir,
    GH_NO_UPDATE_NOTIFIER: '1',
    GH_PROMPT_DISABLED: '1',
    CHERE_INVOKING: '1',   // Git Bash login shells keep the working directory
  };
}

/** Directories prepended to PATH, in order. */
function pathEntries(paths) {
  return [paths.toolsBin, paths.scripts, paths.gitCmd];
}

/**
 * Full environment for a child process: process.env + course variables + PATH.
 * @param {ReturnType<import('./paths').resolvePaths>} paths
 * @param {Record<string, string>} [extra]
 * @param {{ shellTools?: boolean }} [opts] shellTools: also put mingw/usr bin first (bash scripts)
 */
function childEnv(paths, extra = {}, opts = {}) {
  /** @type {Record<string, string>} */
  const env = {};
  for (const [k, v] of Object.entries(process.env)) if (v !== undefined) env[k] = v;
  // Variables that would point Git somewhere else.
  for (const k of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GH_TOKEN', 'GITHUB_TOKEN', 'GH_HOST', 'GITCOURSE_RESET_REQUEST', 'GIT_ASKPASS', 'SSH_ASKPASS']) delete env[k];
  Object.assign(env, courseVariables(paths));
  const pathKey = Object.keys(env).find((k) => k.toUpperCase() === 'PATH') || 'PATH';
  const current = env[pathKey] || '';
  const first = opts.shellTools ? [paths.mingwBin, paths.usrBin, ...pathEntries(paths)] : pathEntries(paths);
  if (pathKey !== 'PATH') delete env[pathKey];
  env.PATH = [...first, current].filter(Boolean).join(path.delimiter);
  env.LANG = env.LANG || 'C.UTF-8';
  return Object.assign(env, extra);
}

module.exports = { courseVariables, pathEntries, childEnv };
