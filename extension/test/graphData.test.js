'use strict';
// Runs real Git (the bundled Portable Git, or C:\Program Files\Git) on a temporary repo.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { resolvePaths } = require('../src/paths');
const { readGraph, readCommit, parseStatus } = require('../src/git/graphData');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-graph-'));
process.env.GITCOURSE_HOME = path.join(tmp, 'home');
process.env.GIT_CONFIG_GLOBAL = path.join(tmp, 'gitconfig');
fs.writeFileSync(process.env.GIT_CONFIG_GLOBAL, '[user]\n\tname = Teste\n\temail = teste@exemplo.com\n[init]\n\tdefaultBranch = main\n');
const paths = resolvePaths(path.resolve(__dirname, '..'));
const repo = path.join(tmp, 'repo');

function g(...args) {
  return execFileSync(paths.gitExe, args, { cwd: repo, env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1' }, encoding: 'utf8' });
}

test('parseStatus conta staging, modificados, não rastreados e conflitos', () => {
  const s = parseStatus([
    '# branch.oid abc', '# branch.head main', '# branch.upstream origin/main', '# branch.ab +2 -1',
    '1 M. N... 100644 100644 100644 a b x.md', '1 .M N... 100644 100644 100644 a b y.md',
    'u UU N... 100644 100644 100644 100644 a b c z.md', '? novo.txt',
  ].join('\n'));
  assert.deepStrictEqual([s.staged, s.modified, s.untracked, s.conflicts, s.ahead, s.behind, s.upstream], [1, 1, 1, 1, 2, 1, 'origin/main']);
  assert.deepStrictEqual(s.files.map((f) => f.path), ['x.md', 'y.md', 'z.md', 'novo.txt']);
});

test('pasta sem .git e repositório vazio', async () => {
  fs.mkdirSync(repo, { recursive: true });
  fs.writeFileSync(path.join(repo, 'a.md'), 'a\n');
  assert.strictEqual((await readGraph(paths, repo)).state, 'norepo');
  g('init', '-q', '-b', 'main');
  const empty = await readGraph(paths, repo);
  assert.strictEqual(empty.state, 'empty');
  assert.strictEqual(empty.branch, 'main');
  assert.strictEqual(empty.status.untracked, 1);
  assert.strictEqual((await readGraph(paths, path.join(tmp, 'nada'))).state, 'missing');
});

test('branch, merge, refs e HEAD de um repositório real', async () => {
  g('add', '.'); g('commit', '-q', '-m', 'C1');
  fs.writeFileSync(path.join(repo, 'b.md'), 'b\n'); g('add', '.'); g('commit', '-q', '-m', 'C2');
  g('switch', '-q', '-c', 'feature');
  fs.writeFileSync(path.join(repo, 'c.md'), 'c\n'); g('add', '.'); g('commit', '-q', '-m', 'F1');
  g('switch', '-q', 'main');
  fs.writeFileSync(path.join(repo, 'd.md'), 'd\n'); g('add', '.'); g('commit', '-q', '-m', 'C3');
  g('merge', '-q', '--no-edit', 'feature');
  g('tag', 'v1');
  fs.writeFileSync(path.join(repo, 'a.md'), 'mudou\n');

  const r = await readGraph(paths, repo);
  assert.strictEqual(r.state, 'ok');
  assert.strictEqual(r.branch, 'main');
  assert.strictEqual(r.commits.length, 5);
  assert.strictEqual(r.commits[0].p.length, 2, 'o primeiro é o merge');
  assert.strictEqual(r.commits[0].h, r.head);
  const names = (r.refs[r.head] || []).map((x) => `${x.kind}:${x.name}`).sort();
  assert.deepStrictEqual(names, ['branch:main', 'tag:v1']);
  assert.strictEqual(r.graph.width, 2);
  assert.strictEqual(r.status.modified, 1);

  const d = await readCommit(paths, repo, r.head);
  assert.strictEqual(d.parents.length, 2);
  assert.match(d.body, /Merge branch 'feature'/);
});

test('merge em andamento aparece como operação', async () => {
  g('switch', '-q', '-c', 'x');
  fs.writeFileSync(path.join(repo, 'a.md'), 'x\n'); g('commit', '-q', '-am', 'X');
  g('switch', '-q', 'main');
  fs.writeFileSync(path.join(repo, 'a.md'), 'm\n'); g('commit', '-q', '-am', 'M');
  try { g('merge', '-q', 'x'); } catch { /* conflict expected */ }
  const r = await readGraph(paths, repo);
  assert.strictEqual(r.operation, 'merge');
  assert.strictEqual(r.status.conflicts, 1);
});
