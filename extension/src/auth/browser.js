// The copy of Git Credential Manager shipped with Portable Git handles OAuth.
// Keep storage in the versioned course profile, even on shared classroom PCs.
'use strict';
const path = require('path');
const { spawn } = require('child_process');
const { childEnv } = require('../env');

function browserLogin(paths, signal, start = spawn) {
  const env = childEnv(paths, {}, { shellTools: true });
  for (const key of Object.keys(env)) {
    if (/^(GCM_|GIT_TRACE|GIT_CURL_VERBOSE|GIT_ASKPASS|GIT_TERMINAL_PROMPT)/i.test(key)) delete env[key];
  }
  Object.assign(env, {
    GCM_CREDENTIAL_STORE: 'none',
    GCM_GITHUB_AUTHMODES: 'browser',
    GCM_INTERACTIVE: 'true',
    GCM_PROVIDER: 'github',
  });
  return new Promise((resolve, reject) => {
    const child = start(path.join(paths.mingwBin, 'git-credential-manager.exe'), ['get'], {
      cwd: paths.profile, env, signal, windowsHide: true, timeout: 300000,
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    let output = '';
    const failure = () => reject(new Error(signal.aborted ? 'cancelled' :
      'A conexão não foi concluída. Confira sua internet e autorize o acesso no navegador. Você também pode continuar sem entrar.'));
    child.on('error', failure);
    child.stdin.on('error', failure);
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.on('close', (code) => {
      const match = /^password=([^\s]+)$/m.exec(output);
      output = '';
      if (signal.aborted || code !== 0 || !match) return failure();
      resolve({ access_token: match[1] });
    });
    child.stdin.end('protocol=https\nhost=github.com\n\n');
  });
}

module.exports = { browserLogin };
