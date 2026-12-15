// @ts-check
'use strict';
/**
 * Where everything lives. The launcher (GitCourse.exe) sets GITCOURSE_* variables; when
 * they are missing (development), the paths are derived from the extension location.
 *
 *   %LOCALAPPDATA%\GitCourse\packages\<version>  bundled binaries and course
 *   %LOCALAPPDATA%\GitCourse\v<version>         profile, progress, auth, backups, logs
 *   %USERPROFILE%\GitCourse\v<version>\labs     working repositories and remotes
 */

const fs = require('fs');
const os = require('os');
const path = require('path');

const exists = (p) => !!p && fs.existsSync(p);

/** @param {string} extensionPath */
function resolvePaths(extensionPath) {
  const env = process.env;
  const localAppData = env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const version = env.GITCOURSE_VERSION || 'dev';
  const home = env.GITCOURSE_HOME || path.join(localAppData, 'GitCourse', 'v' + version);

  // Built-in extension: <runtime>/editor/resources/app/extensions/gitcourse
  let runtime = env.GITCOURSE_RUNTIME || '';
  if (!runtime) {
    const guess = path.resolve(extensionPath, '..', '..', '..', '..', '..');
    if (exists(path.join(guess, 'tools'))) runtime = guess;
  }
  const repoRoot = path.resolve(extensionPath, '..');
  const course = env.GITCOURSE_COURSE
    || (runtime && exists(path.join(runtime, 'course', 'course.yml')) ? path.join(runtime, 'course') : repoRoot);

  let gitDir = env.GITCOURSE_GIT_DIR || (runtime ? path.join(runtime, 'tools', 'git') : '');
  if (!exists(path.join(gitDir, 'usr', 'bin', 'bash.exe'))) {
    const system = path.join(env.ProgramFiles || 'C:\\Program Files', 'Git');
    if (exists(path.join(system, 'usr', 'bin', 'bash.exe'))) gitDir = system;
  }
  const mingw = ['ucrt64', 'mingw64', 'clangarm64'].find((d) => exists(path.join(gitDir, d, 'bin', 'git.exe'))) || 'mingw64';

  const toolsBin = env.GITCOURSE_TOOLS_BIN
    || (runtime && exists(path.join(runtime, 'tools', 'bin')) ? path.join(runtime, 'tools', 'bin') : path.join(repoRoot, 'runtime', 'bin'));
  const ghExe = env.GITCOURSE_GH_EXE || (runtime ? path.join(runtime, 'tools', 'gh', 'bin', 'gh.exe') : '');
  const editorExe = env.GITCOURSE_EDITOR_EXE || process.execPath;

  return {
    home,
    runtime,
    course,
    labs: env.GITCOURSE_LABS || env.LABS_DIR || path.join(os.homedir(), 'GitCourse', 'v' + version, 'labs'),
    profile: path.join(home, 'profile'),
    gitconfig: env.GIT_CONFIG_GLOBAL || path.join(home, 'profile', 'gitconfig'),
    ghConfigDir: env.GH_CONFIG_DIR || path.join(home, 'profile', 'gh'),
    progressFile: path.join(home, 'progress', 'progress.json'),
    authDir: path.join(home, 'auth'),
    brokerFile: env.GITCOURSE_BROKER_FILE || path.join(home, 'auth', 'broker'),
    backups: path.join(home, 'backups'),
    logs: path.join(home, 'logs'),
    gitDir,
    mingwBin: path.join(gitDir, mingw, 'bin'),
    usrBin: path.join(gitDir, 'usr', 'bin'),
    gitCmd: path.join(gitDir, 'cmd'),
    gitExe: path.join(gitDir, mingw, 'bin', 'git.exe'),
    bashExe: path.join(gitDir, 'usr', 'bin', 'bash.exe'),     // scripts (non-login)
    terminalBash: path.join(gitDir, 'bin', 'bash.exe'),       // integrated terminal (login shell)
    toolsBin,
    ghExe,
    scripts: path.join(course, 'scripts'),
    editorExe,
    editorCli: path.join(path.dirname(editorExe), 'bin', 'codium'),
    version,
  };
}

/** C:\Users\x → C:/Users/x (accepted by bash and by git). */
function forward(p) {
  return p.replace(/\\/g, '/');
}

module.exports = { resolvePaths, forward, exists };
