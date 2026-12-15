'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Module = require('module');
const { ModuleRequests } = require('../src/moduleRequests');
const { Progress } = require('../src/progress');

const idle = { busy: false, activeId: '03' };
const busy = { busy: true, activeId: '03' };

test('pedir um módulo sem nada em andamento abre na hora, sem nada a seguir', () => {
  const q = new ModuleRequests();
  assert.deepStrictEqual(q.ask('08', { mode: 'exercise' }, idle), { id: '08', opts: { mode: 'exercise' } });
  assert.strictEqual(q.waiting, null);
  assert.strictEqual(q.take(), null);
});

test('durante uma operação o módulo pedido fica a seguir; de vários, só o último abre', () => {
  const q = new ModuleRequests();
  assert.strictEqual(q.ask('08', {}, busy), null);
  assert.strictEqual(q.waiting, '08');
  assert.strictEqual(q.ask('06', { mode: 'lesson', slide: 0 }, busy), null);
  assert.strictEqual(q.waiting, '06');
  assert.deepStrictEqual(q.take(), { id: '06', opts: { mode: 'lesson', slide: 0 } });
  assert.strictEqual(q.waiting, null);
  assert.strictEqual(q.take(), null, 'o 08 abriria depois do 06');
});

test('pedir de novo o módulo ativo durante a operação cancela o que estava a seguir', () => {
  const q = new ModuleRequests();
  q.ask('08', {}, busy);
  assert.strictEqual(q.ask('03', {}, busy), null);
  assert.strictEqual(q.waiting, null);
  assert.strictEqual(q.take(), null);
});

test('enquanto um módulo abre, ele é o ativo: pedi-lo cancela o que estava a seguir, e o anterior pode ficar a seguir', () => {
  const q = new ModuleRequests();
  q.opening('08'); // saindo do 03: o 03 ainda é o ativo até o 08 abrir
  assert.strictEqual(q.waiting, null, 'o módulo que está abrindo não espera por nada: não fica a seguir');
  q.ask('06', {}, busy);
  q.ask('08', {}, busy);
  assert.strictEqual(q.take(), null);
  q.ask('03', {}, busy);
  q.opened();
  assert.strictEqual(q.waiting, '03');
  assert.deepStrictEqual(q.take(), { id: '03', opts: {} });
});

// ------------------------------------------------------------------ controller and module list

/** An operation the test ends when it wants. */
function gate() {
  let open;
  const promise = new Promise((resolve) => { open = resolve; });
  return { promise, open: (/** @type {any} */ v) => open(v) };
}
const tick = () => new Promise((resolve) => setImmediate(resolve));

/**
 * The controller and the real "Módulos" list (moduleCards + moduleModel) with VS Code stubbed:
 * modules 03, 06 and 08 with a pasta do desafio; the chapters in one folder, except 08's (another
 * part). Every script (check.sh, reset.sh, colega.sh) runs until the test ends it.
 */
async function withController(fn) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-pending-'));
  const chapter = (id) => path.join(home, 'chapters', id === '08' ? 'outra-parte' : 'parte');
  const modules = [{ id: 'intro' }, ...['03', '06', '08'].map((n) => ({ id: n, exercise: n, generated: true, folder: `${n}-lab`, colleague: n === '06' }))]
    .map((m) => ({ part: 'Parte', title: `Módulo ${m.id}`, slides: [{}], open: [], dir: chapter(m.id), file: path.join(chapter(m.id), `${m.id}.md`), ...m }));
  const paths = { home, labs: path.join(home, 'labs'), backups: path.join(home, 'backups') };
  const progress = new Progress(path.join(home, 'state.json'), 'test');
  const scripts = [];
  let picked = null;
  const vscode = {
    ViewColumn: { One: 1, Two: 2, Three: 3 },
    ColorThemeKind: { Light: 1, Dark: 2, HighContrast: 3, HighContrastLight: 4 },
    window: {
      activeColorTheme: { kind: 2 },
      showQuickPick: async (items) => items.find((i) => i.id === picked),
      showWarningMessage: async () => 'Recomeçar',
      withProgress: (_, task) => task({ report() {} }, { onCancellationRequested() {} }),
    },
    ProgressLocation: { Notification: 15 },
    workspace: { getConfiguration: () => ({ get: () => undefined }) },
    commands: { executeCommand: async () => undefined },
  };
  const orig = Module._load;
  const files = ['../src/controller', '../src/layout', '../src/views/moduleCards', '../src/panels/webview', '../src/theme'].map((f) => require.resolve(f));
  for (const f of files) delete require.cache[f];
  let Controller, ModuleCards;
  try {
    Module._load = function (id, ...args) {
      if (id === 'vscode') return vscode;
      if (id === './settings') return { setTerminalDirectory: async () => {} };
      if (id === './shell') {
        return {
          stripAnsi: (s) => s,
          runScript: (_, script, args, opts = {}) => {
            const run = { script, args, cwd: opts.cwd, ...gate() };
            scripts.push(run);
            return run.promise;
          },
        };
      }
      return orig.call(this, id, ...args);
    };
    Controller = require(files[0]).Controller;
    ModuleCards = require(files[2]).ModuleCards;
  } finally { Module._load = orig; for (const f of files) delete require.cache[f]; }

  for (const m of modules.filter((x) => x.folder)) {
    fs.mkdirSync(path.join(paths.labs, m.folder), { recursive: true });
    fs.writeFileSync(path.join(paths.labs, m.folder, 'README.md'), 'lab');
  }
  const c = new Controller({ paths, course: { title: 'Curso', modules }, progress, log() {} });
  /** The folders whose terminal was shown, in order: one entry per module switch. */
  const opened = [];
  c.session = /** @type {any} */ ({ snapshot: () => ({ state: 'disconnected', login: null, expiresAt: null }) });
  c.lesson = /** @type {any} */ ({ show() {}, visible: false });
  c.graph = /** @type {any} */ ({ setDir() {}, show() {}, close() {}, refreshSoon() {} });
  c.fileTree = /** @type {any} */ ({ setRoot() {} });
  c.saveWork = async () => true;
  c.closeFileTabs = async () => true;
  c.terminal = /** @type {any} */ ({
    reveal: (folder) => { if (opened[opened.length - 1] !== folder) opened.push(folder); },
    open() {},
    closeAndWait: async () => {},
  });
  const posted = [];
  const cards = new ModuleCards(c);
  cards.view = /** @type {any} */ ({ webview: { postMessage: (m) => posted.push(m) } });
  cards.ready = true;
  c.moduleCards = cards;
  /** What the list shows now: the open card and the ones marked "a seguir". */
  const list = () => {
    cards.push();
    const all = posted[posted.length - 1].parts.flatMap((p) => p.modules);
    return { active: all.filter((m) => m.active).map((m) => m.id), waiting: all.filter((m) => m.waiting).map((m) => m.id) };
  };
  const passed = { code: 0, stdout: '{"ok":true,"falhas":[],"mensagens":[]}', stderr: '' };
  try {
    await fn({ c, cards, list, scripts, opened, passed, pick: (/** @type {string|null} */ id) => { picked = id; } });
  } finally {
    cards.dispose();
    progress.save();
    fs.rmSync(home, { recursive: true });
  }
}

test('um cartão clicado durante a verificação fica a seguir e abre quando ela termina; de vários, só o último', () => withController(async ({ c, cards, list, scripts, opened, passed }) => {
  await c.requestModule('03', { mode: 'exercise' });
  const checking = c.check();
  await tick();
  assert.strictEqual(scripts.length, 1);

  await cards.onMessage({ type: 'open', id: '08' });
  assert.deepStrictEqual(list(), { active: ['03'], waiting: ['08'] });
  await cards.onMessage({ type: 'open', id: '06' });
  assert.deepStrictEqual(list(), { active: ['03'], waiting: ['06'] });

  scripts[0].open(passed);
  await checking;
  // The check ran in 03's folder and counts for 03; then only the last card clicked opened.
  assert.deepStrictEqual([scripts[0].args, scripts[0].cwd], [['--json', '03'], path.join(c.paths.labs, '03-lab')]);
  assert.strictEqual(c.results.get('03').ok, true);
  assert.deepStrictEqual(opened, ['03-lab', '06-lab']);
  assert.deepStrictEqual(list(), { active: ['06'], waiting: [] });
}));

test('clicar no cartão ativo durante a verificação cancela o que estava a seguir', () => withController(async ({ c, cards, list, scripts, opened, passed }) => {
  await c.requestModule('03', { mode: 'exercise' });
  const checking = c.check();
  await tick();
  await cards.onMessage({ type: 'open', id: '08' });
  await cards.onMessage({ type: 'open', id: '03' });
  assert.deepStrictEqual(list(), { active: ['03'], waiting: [] });
  scripts[0].open(passed);
  await checking;
  assert.deepStrictEqual(opened, ['03-lab']);
  assert.strictEqual(c.activeId, '03');
}));

test('enquanto um módulo abre, clicar nele de novo cancela o que estava a seguir; uma troca de cada vez', () => withController(async ({ c, cards, list, opened }) => {
  await c.requestModule('03', { mode: 'exercise' });
  const closing = gate();
  c.closeFileTabs = () => closing.promise; // saving and closing the 03 tabs takes a while
  const opening = cards.onMessage({ type: 'open', id: '08' });
  await tick();
  assert.deepStrictEqual(list(), { active: ['03'], waiting: [] });
  await cards.onMessage({ type: 'open', id: '06' });
  assert.deepStrictEqual(list(), { active: ['03'], waiting: ['06'] });
  await cards.onMessage({ type: 'open', id: '08' });
  assert.deepStrictEqual(list(), { active: ['03'], waiting: [] });
  closing.open(true);
  await opening;
  assert.deepStrictEqual(opened, ['03-lab', '08-lab']);
  assert.deepStrictEqual(list(), { active: ['08'], waiting: [] });
}));

test('"a seguir" marca só o cartão clicado durante uma operação, não o que abre enquanto a pasta do desafio é preparada', () => withController(async ({ c, cards, list, scripts, opened }) => {
  await c.requestModule('03', { mode: 'exercise' });
  const lab08 = path.join(c.paths.labs, '08-lab');
  fs.rmSync(lab08, { recursive: true });
  const opening = cards.onMessage({ type: 'open', id: '08' }); // a normal click: nothing was running
  for (let i = 0; i < 5 && !scripts.length; i++) await tick();
  assert.deepStrictEqual(scripts.map((s) => [s.script, ...s.args]), [['setup.sh', '08']]);
  assert.deepStrictEqual(list(), { active: ['03'], waiting: [] });
  await cards.onMessage({ type: 'open', id: '06' }); // clicked while setup.sh runs
  assert.deepStrictEqual(list(), { active: ['03'], waiting: ['06'] });
  fs.mkdirSync(lab08);
  scripts[0].open({ code: 0, stdout: '', stderr: '' });
  await opening;
  assert.deepStrictEqual(opened, ['03-lab', '08-lab', '06-lab']);
  assert.deepStrictEqual(list(), { active: ['06'], waiting: [] });
}));

test('um link para outro capítulo, clicado enquanto um módulo abre ou durante a verificação, fica a seguir', () => withController(async ({ c, list, scripts, opened, passed }) => {
  await c.requestModule('03', { mode: 'exercise' });
  const closing = gate();
  c.closeFileTabs = () => closing.promise;
  const opening = c.requestModule('08');
  await tick();
  await c.onLessonMessage({ type: 'openLink', href: '06.md', moduleId: '03' }); // in the 03 slides, still on screen
  assert.deepStrictEqual(list(), { active: ['03'], waiting: ['06'] });
  closing.open(true);
  await opening;
  assert.deepStrictEqual(opened, ['03-lab', '08-lab', '06-lab']);
  assert.strictEqual(c.mode, 'lesson');

  c.closeFileTabs = async () => true;
  const checking = c.check();
  await tick();
  await c.onLessonMessage({ type: 'openLink', href: '03.md', moduleId: '06' });
  assert.deepStrictEqual(list(), { active: ['06'], waiting: ['03'] });
  scripts[0].open(passed);
  await checking;
  assert.deepStrictEqual([scripts[0].args, c.activeId], [['--json', '06'], '03']);
}));

test('um clique nos slides anteriores, depois que o próximo módulo já é o ativo mas ainda abre, fica a seguir', () => withController(async ({ c, list, opened }) => {
  await c.requestModule('03', { mode: 'lesson' });
  const files = gate();
  c.openExerciseFiles = () => files.promise; // 08 is already the active module; its columns are still being set up
  const opening = c.requestModule('08', { mode: 'exercise' });
  await tick();
  assert.strictEqual(c.activeId, '08');
  // The panel still shows the 03 slides: "Próximo: 06 →", a link to another chapter, "Abrir 06".
  await c.onLessonMessage({ type: 'openModule', id: '06', moduleId: '03' });
  assert.deepStrictEqual(list(), { active: ['08'], waiting: ['06'] });
  await c.onLessonMessage({ type: 'openLink', href: 'intro.md', moduleId: '03' }); // relative to the 03 chapter, not 08's
  assert.deepStrictEqual(list(), { active: ['08'], waiting: ['intro'] });
  await c.onLessonMessage({ type: 'join', id: '06', moduleId: '03' });
  assert.deepStrictEqual(list(), { active: ['08'], waiting: ['06'] });
  files.open(0);
  await opening;
  assert.deepStrictEqual(opened, ['03-lab', '08-lab', '06-lab']);
  assert.deepStrictEqual([c.activeId, c.mode], ['06', 'exercise']);
}));

test('"Escolher módulo…" durante a verificação deixa o módulo escolhido a seguir', () => withController(async ({ c, list, scripts, opened, passed, pick }) => {
  await c.requestModule('03', { mode: 'exercise' });
  const checking = c.check();
  await tick();
  pick('08');
  await c.chooseModule();
  assert.deepStrictEqual(list(), { active: ['03'], waiting: ['08'] });
  scripts[0].open(passed);
  await checking;
  assert.deepStrictEqual(opened, ['03-lab', '08-lab']);
  pick(null); // Esc: nothing changes
  await c.chooseModule();
  assert.deepStrictEqual(list(), { active: ['08'], waiting: [] });
}));

test('Recomeçar e Simular o colega também deixam o cartão clicado a seguir até terminarem', () => withController(async ({ c, cards, list, scripts, opened }) => {
  await c.requestModule('03', { mode: 'exercise' });
  const resetting = c.reset('03');
  for (let i = 0; i < 5 && !scripts.length; i++) await tick();
  assert.deepStrictEqual(scripts.map((s) => [s.script, ...s.args]), [['reset.sh', '03']]);
  await cards.onMessage({ type: 'open', id: '06' });
  assert.deepStrictEqual(list(), { active: ['03'], waiting: ['06'] });
  scripts[0].open({ code: 0, stdout: '', stderr: '' });
  await resetting;
  assert.deepStrictEqual(opened, ['03-lab', '06-lab']);

  const publishing = c.colleague();
  await tick();
  await cards.onMessage({ type: 'open', id: '08' });
  assert.deepStrictEqual(list(), { active: ['06'], waiting: ['08'] });
  scripts[1].open({ code: 0, stdout: 'O colega publicou.', stderr: '' });
  await publishing;
  assert.deepStrictEqual([scripts[1].script, scripts[1].cwd], ['colega.sh', path.join(c.paths.labs, '06-lab')]);
  assert.deepStrictEqual(opened, ['03-lab', '06-lab', '08-lab']);
}));

test('um cartão clicado enquanto o desafio monta as colunas fica a seguir e abre depois', () => withController(async ({ c, cards, list, opened }) => {
  await c.requestModule('03', { mode: 'lesson' });
  const files = gate();
  c.openExerciseFiles = () => files.promise;
  const starting = c.startExercise();
  await tick();
  await cards.onMessage({ type: 'open', id: '08' });
  assert.deepStrictEqual(list(), { active: ['03'], waiting: ['08'] });
  files.open(0);
  await starting;
  assert.deepStrictEqual(opened, ['03-lab', '08-lab']);
  assert.deepStrictEqual(list(), { active: ['08'], waiting: [] });
}));
