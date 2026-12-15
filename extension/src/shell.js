// @ts-check
'use strict';
/**
 * Runs processes with an argument array (never a shell-interpolated command line), a
 * timeout, an output limit and Windows process-tree termination on timeout.
 */

const { spawn, execFile } = require('child_process');
const { forward } = require('./paths');
const { childEnv } = require('./env');

const MAX_OUTPUT = 4 * 1024 * 1024;

/**
 * @param {string} exe
 * @param {string[]} args
 * @param {{ cwd?: string, env?: Record<string,string>, timeoutMs?: number, input?: string }} [opts]
 * @returns {Promise<{ code: number|null, stdout: string, stderr: string, timedOut: boolean, error?: string }>}
 */
function run(exe, args, opts = {}) {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let child;
    try {
      child = spawn(exe, args, { cwd: opts.cwd, env: opts.env, windowsHide: true });
    } catch (err) {
      resolve({ code: null, stdout, stderr, timedOut, error: String(err && err.message || err) });
      return;
    }
    const timer = setTimeout(() => {
      timedOut = true;
      if (process.platform === 'win32' && child.pid) {
        execFile('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true }, () => {});
      } else {
        child.kill('SIGKILL');
      }
    }, opts.timeoutMs || 60000);
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (d) => { if (stdout.length < MAX_OUTPUT) stdout += d; });
    child.stderr.on('data', (d) => { if (stderr.length < MAX_OUTPUT) stderr += d; });
    child.on('error', (err) => {
      clearTimeout(timer);
      resolve({ code: null, stdout, stderr, timedOut, error: err.message });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, timedOut });
    });
    if (opts.input !== undefined) child.stdin.end(opts.input);
    else child.stdin.end();
  });
}

/**
 * Runs one of the course scripts (scripts/*.sh) with the bundled Git Bash.
 * @param {ReturnType<import('./paths').resolvePaths>} paths
 * @param {string} script e.g. "check.sh"
 * @param {string[]} args
 * @param {{ cwd?: string, extraEnv?: Record<string,string>, timeoutMs?: number }} [opts]
 */
function runScript(paths, script, args, opts = {}) {
  const env = childEnv(paths, opts.extraEnv || {}, { shellTools: true });
  return run(paths.bashExe, ['--noprofile', '--norc', forward(`${paths.scripts}/${script}`), ...args], {
    cwd: opts.cwd || paths.labs,
    env,
    timeoutMs: opts.timeoutMs || 120000,
  });
}

/**
 * Runs git (read-only commands for the graph and diagnostics). GIT_OPTIONAL_LOCKS=0 keeps
 * `git status` from taking index.lock while the student works in the terminal.
 * @param {ReturnType<import('./paths').resolvePaths>} paths
 * @param {string} cwd
 * @param {string[]} args
 */
function git(paths, cwd, args, timeoutMs = 15000) {
  const env = childEnv(paths, { GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C.UTF-8' });
  return run(paths.gitExe, ['-c', 'core.quotepath=off', '-c', 'color.ui=never', ...args], { cwd, env, timeoutMs });
}

/** Strips ANSI colour codes from script output. */
function stripAnsi(s) {
  // eslint-disable-next-line no-control-regex
  return String(s).replace(/\x1b\[[0-9;]*m/g, '');
}

module.exports = { run, runScript, git, stripAnsi };
