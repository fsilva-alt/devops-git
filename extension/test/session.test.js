'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { GitHubSession } = require('../src/auth/session');
const { Broker } = require('../src/auth/broker');

function memorySecrets() {
  const m = new Map();
  return { get: async (k) => m.get(k), store: async (k, v) => { m.set(k, v); }, delete: async (k) => { m.delete(k); }, map: m };
}

/** Fake GitHub: device code, one "pending", then a token; /user returns "aluna". */
function fakeGitHub(tokenExtra = {}) {
  let polls = 0;
  return async (url, init) => {
    const json = (status, data) => ({ ok: status < 400, status, json: async () => data });
    if (url.endsWith('/login/device/code')) return json(200, { device_code: 'dc', user_code: 'ABCD-1234', verification_uri: 'https://github.com/login/device', interval: 0, expires_in: 900 });
    if (url.endsWith('/login/oauth/access_token')) {
      polls++;
      return polls === 1 ? json(200, { error: 'authorization_pending' }) : json(200, { access_token: 'gho_teste', ...tokenExtra });
    }
    if (url.endsWith('/user')) {
      assert.strictEqual(init.headers.Authorization, 'Bearer gho_teste');
      return json(200, { login: 'aluna' });
    }
    throw new Error(`unexpected ${url}`);
  };
}

function setup(now) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-auth-'));
  const secrets = memorySecrets();
  const clock = { t: now };
  const make = () => new GitHubSession({ secrets, authDir: dir, clientId: 'Iv1.teste', scope: 'public_repo', sessionHours: 24, fetch: fakeGitHub(), now: () => clock.t, sleep: async () => {} });
  return { dir, secrets, clock, make };
}

test('device flow conecta e fixa o prazo em 24 h a partir do login', async () => {
  const { make, clock, secrets } = setup(1_000_000);
  const s = make();
  await s.init();
  let code = null;
  await s.connect({ showCode: (c) => { code = c; } });
  assert.strictEqual(code, 'ABCD-1234');
  assert.strictEqual(s.state, 'connected');
  assert.strictEqual(s.meta.expiresAt, 1_000_000 + 24 * 3600 * 1000);
  assert.strictEqual(secrets.map.get('gitcourse.github.token'), 'gho_teste');
  assert.deepStrictEqual(await s.credential(), { token: 'gho_teste' });
  s.dispose();
});

test('reiniciar não estende o prazo; depois de 24 h o token some', async () => {
  const { make, clock, secrets } = setup(5_000_000);
  const a = make();
  await a.init();
  await a.connect({ showCode() {} });
  a.dispose();

  clock.t += 23 * 3600 * 1000;           // reabre o app 23 h depois
  const b = make();
  await b.init();
  assert.strictEqual(b.state, 'connected');
  assert.strictEqual(b.meta.expiresAt, 5_000_000 + 24 * 3600 * 1000);

  clock.t += 2 * 3600 * 1000;            // 25 h depois do login
  const c = await b.credential();
  assert.ok('reason' in c && /expirou/.test(c.reason));
  assert.strictEqual(b.state, 'expired');
  assert.strictEqual(secrets.map.has('gitcourse.github.token'), false);
  b.dispose();
});

test('desconectar apaga o token e os metadados', async () => {
  const { make, dir, secrets } = setup(1);
  const s = make();
  await s.init();
  await s.connect({ showCode() {} });
  await s.disconnect();
  assert.strictEqual(s.state, 'disconnected');
  assert.strictEqual(secrets.map.size, 0);
  assert.strictEqual(fs.existsSync(path.join(dir, 'session.json')), false);
  assert.ok('reason' in (await s.credential()));
  s.dispose();
});

test('sem provedor de login, o GitHub aparece como não configurado', async () => {
  const s = new GitHubSession({ secrets: memorySecrets(), authDir: os.tmpdir(), clientId: '', scope: '', sessionHours: 24 });
  assert.strictEqual(s.state, 'unconfigured');
  const c = await s.credential();
  assert.ok('reason' in c && /configurado/.test(c.reason));
});

test('o login do navegador volta com o perfil e atende ao Git e ao gh sem senha', async () => {
  const { browserLogin } = require('../src/auth/browser');
  const { resolvePaths } = require('../src/paths');
  const { EventEmitter } = require('events');
  const { PassThrough } = require('stream');
  const { dir, secrets } = setup(100);
  const paths = resolvePaths(path.resolve(__dirname, '..'));
  paths.profile = dir;
  paths.gitconfig = path.join(dir, 'gitconfig');
  paths.brokerFile = path.join(dir, 'broker');
  const mock = (exe, args, opts) => {
    assert.match(exe, /git-credential-manager.exe$/);
    assert.deepStrictEqual(args, ['get']);
    assert.strictEqual(opts.env.GCM_CREDENTIAL_STORE, 'none');
    assert.strictEqual(opts.env.GCM_GITHUB_AUTHMODES, 'browser');
    const child = Object.assign(new EventEmitter(), { stdin: new PassThrough(), stdout: new PassThrough() });
    child.stdin.on('data', (input) => {
      assert.strictEqual(String(input), 'protocol=https\nhost=github.com\n\n');
      child.stdout.end('username=aluna\r\npassword=gho_teste\r\n\r\n');
      child.emit('close', 0);
    });
    return child;
  };
  const make = () => new GitHubSession({ secrets, authDir: dir, clientId: '', sessionHours: 24, fetch: fakeGitHub(),
    browserLogin: (signal) => browserLogin(paths, signal, mock) });
  const first = make();
  try {
    await first.init();
    await first.connect({});
    assert.strictEqual(first.snapshot().login, 'aluna');
    assert.ok(!fs.readFileSync(first.file, 'utf8').includes('gho_teste'));
  } finally { first.dispose(); }
  const next = make();
  const broker = new Broker({ file: paths.brokerFile, session: next });
  try {
    await next.init();
    assert.deepStrictEqual(await next.credential(), { token: 'gho_teste' });
    if (process.platform === 'win32' && fs.existsSync(paths.bashExe)) {
      await broker.start();
      const { run } = require('../src/shell');
      const { childEnv } = require('../src/env');
      const env = childEnv(paths, { GIT_TERMINAL_PROMPT: '0' }, { shellTools: true });
      const result = await run(paths.gitExe, ['credential', 'fill'], { cwd: dir, env, input: 'protocol=https\nhost=github.com\n\n' });
      assert.strictEqual(result.code, 0, result.stderr);
      assert.ok(result.stdout.includes('password=gho_teste'));
      const testCli = path.join(dir, 'fake-gh');
      fs.writeFileSync(testCli, '#!/bin/bash\n[[ "$GH_TOKEN" == gho_teste ]]\n');
      env.GITCOURSE_GH_EXE = testCli.replace(/\\/g, '/');
      const gh = await run(paths.bashExe, ['--noprofile', '--norc', '-c', 'gh api user'], { cwd: dir, env });
      assert.strictEqual(gh.code, 0, gh.stderr);
    }
    next.markRejected();
    assert.ok('reason' in await next.credential());
  } finally { broker.dispose(); next.dispose(); }
});

test('broker: exige o segredo e só entrega o token com sessão válida', async () => {
  const { make, dir } = setup(1);
  const s = make();
  await s.init();
  const file = path.join(dir, 'broker');
  const broker = new Broker({ file, session: s });
  await broker.start();
  const { port, token } = Object.fromEntries(fs.readFileSync(file, 'utf8').trim().split('\n').map((l) => l.split('=')));
  const get = (p, secret) => fetch(`http://127.0.0.1:${port}/${p}`, { headers: secret ? { Authorization: `Bearer ${secret}` } : {} });

  assert.strictEqual((await get('v1/git-credential')).status, 401);
  assert.strictEqual((await get('v1/git-credential', 'errado')).status, 401);
  const before = await get('v1/git-credential', token);
  assert.strictEqual(before.status, 403);
  assert.match(await before.text(), /Conectar GitHub/);

  await s.connect({ showCode() {} });
  const after = await get('v1/git-credential', token);
  assert.strictEqual(after.status, 200);
  assert.strictEqual(await after.text(), 'username=x-access-token\npassword=gho_teste');
  assert.strictEqual(await (await get('v1/gh-token', token)).text(), 'gho_teste');

  broker.dispose();
  assert.strictEqual(fs.existsSync(file), false);
  s.dispose();
});
