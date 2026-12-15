// @ts-check
'use strict';
/**
 * Reads what the graph shows from a repository, with read-only Git commands:
 * commits (all refs except the stash), refs, HEAD, working-tree status and any operation in
 * progress (merge, revert, rebase …).
 */

const fs = require('fs');
const path = require('path');
const { git } = require('../shell');
const { layout } = require('./lanes');

const LIMIT = 400;
const SEP = '\x1f';
const REC = '\x1e';

/**
 * @param {ReturnType<import('../paths').resolvePaths>} paths
 * @param {string|null} dir
 */
async function readGraph(paths, dir) {
  if (!dir || !fs.existsSync(dir)) return { state: 'missing', dir };
  const gitDir = path.join(dir, '.git');
  if (!fs.existsSync(gitDir)) {
    let files = 0;
    try { files = fs.readdirSync(dir).length; } catch { /* ignore */ }
    return { state: 'norepo', dir, files };
  }
  const run = (args) => git(paths, dir, args);
  const head = await run(['rev-parse', '-q', '--verify', 'HEAD']);
  const symref = await run(['symbolic-ref', '-q', '--short', 'HEAD']);
  const branch = symref.code === 0 ? symref.stdout.trim() : null;
  const status = parseStatus((await run(['status', '--porcelain=v2', '--branch', '--untracked-files=all'])).stdout);
  const operation = currentOperation(gitDir);

  if (head.code !== 0) {
    return { state: 'empty', dir, branch, status, operation };
  }
  const headOid = head.stdout.trim();

  const refsOut = (await run(['for-each-ref', `--format=%(objectname)${SEP}%(refname)${SEP}%(*objectname)${SEP}%(symref)`])).stdout;
  /** @type {Record<string, {name: string, kind: string}[]>} */
  const refs = {};
  let stash = 0;
  for (const line of refsOut.split('\n')) {
    if (!line) continue;
    const [oid, name, peeled, symrefTarget] = line.split(SEP);
    if (symrefTarget) continue;                      // refs/remotes/origin/HEAD
    if (name === 'refs/stash') { stash = 1; continue; }
    let kind = 'other';
    let short = name;
    if (name.startsWith('refs/heads/')) { kind = 'branch'; short = name.slice(11); }
    else if (name.startsWith('refs/remotes/')) { kind = 'remote'; short = name.slice(13); }
    else if (name.startsWith('refs/tags/')) { kind = 'tag'; short = name.slice(10); }
    else continue;
    const target = peeled || oid;
    (refs[target] = refs[target] || []).push({ name: short, kind });
  }
  if (stash) {
    const n = await run(['rev-list', '--walk-reflogs', '--count', 'refs/stash']);
    stash = Number(n.stdout.trim()) || 1;
  }

  const logOut = await run(['log', '--exclude=refs/stash', '--all', 'HEAD', '--date-order', `-n${LIMIT + 1}`,
    `--format=%H${SEP}%P${SEP}%an${SEP}%ae${SEP}%at${SEP}%s${REC}`]);
  const commits = [];
  for (const rec of logOut.stdout.split(REC)) {
    const r = rec.replace(/^\n/, '');
    if (!r) continue;
    const [h, p, an, ae, at, s] = r.split(SEP);
    commits.push({ h, p: p ? p.split(' ') : [], an, ae, at: Number(at), s });
  }
  const truncated = commits.length > LIMIT;
  if (truncated) commits.length = LIMIT;
  return {
    state: 'ok', dir, branch, head: headOid, refs, commits, status, operation, stash, truncated,
    graph: layout(commits),
  };
}

function currentOperation(gitDir) {
  const has = (f) => fs.existsSync(path.join(gitDir, f));
  if (has('rebase-merge') || has('rebase-apply')) return 'rebase';
  if (has('MERGE_HEAD')) return 'merge';
  if (has('REVERT_HEAD')) return 'revert';
  if (has('CHERRY_PICK_HEAD')) return 'cherry-pick';
  if (has('BISECT_LOG')) return 'bisect';
  return null;
}

/** Parses `git status --porcelain=v2 --branch`. */
function parseStatus(out) {
  const s = { staged: 0, modified: 0, untracked: 0, conflicts: 0, upstream: null, ahead: 0, behind: 0, files: [] };
  for (const line of out.split('\n')) {
    if (!line) continue;
    if (line.startsWith('# branch.upstream ')) s.upstream = line.slice(18);
    else if (line.startsWith('# branch.ab ')) {
      const m = /\+(\d+) -(\d+)/.exec(line);
      if (m) { s.ahead = Number(m[1]); s.behind = Number(m[2]); }
    } else if (line[0] === '1' || line[0] === '2') {
      const xy = line.slice(2, 4);
      const file = line[0] === '2' ? line.split(' ').slice(9).join(' ').split('\t')[0] : line.split(' ').slice(8).join(' ');
      if (xy[0] !== '.') s.staged++;
      if (xy[1] !== '.') s.modified++;
      s.files.push({ path: file, x: xy[0], y: xy[1] });
    } else if (line[0] === 'u') {
      s.conflicts++;
      s.files.push({ path: line.split(' ').slice(10).join(' '), x: 'U', y: 'U' });
    } else if (line[0] === '?') {
      s.untracked++;
      s.files.push({ path: line.slice(2), x: '?', y: '?' });
    }
  }
  if (s.files.length > 50) s.files.length = 50;
  return s;
}

/** Details of one commit, for the side panel. */
async function readCommit(paths, dir, oid) {
  if (!/^[0-9a-f]{7,64}$/i.test(oid)) return null;
  const meta = await git(paths, dir, ['show', '-s', `--format=%H${SEP}%P${SEP}%an${SEP}%ae${SEP}%aI${SEP}%B`, oid]);
  if (meta.code !== 0) return null;
  const [h, p, an, ae, ad, body] = meta.stdout.split(SEP);
  const stat = await git(paths, dir, ['show', '--format=', '--stat=80', '--stat-count=30', '-M', oid]);
  return { h, parents: p ? p.trim().split(' ').filter(Boolean) : [], an, ae, ad, body: (body || '').trim(), stat: stat.stdout.trimEnd() };
}

module.exports = { readGraph, readCommit, parseStatus };
