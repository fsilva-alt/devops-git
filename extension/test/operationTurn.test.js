'use strict';
const assert = require('assert');
const { OperationTurn } = require('../src/operationTurn');

// ------------------------------------------------------------------ the turn alone (no VS Code)

/** Something the test ends when it wants. */
function gate() {
  let open;
  const promise = new Promise((resolve) => { open = resolve; });
  return { promise, open: (/** @type {any} */ v) => open(v) };
}
const tick = () => new Promise((resolve) => setImmediate(resolve));

/**
 * A turn over a course whose active módulo starts at `active`. Opening a módulo takes as long as
 * the test holds it (`hold(id)`); `opened` lists the módulos opened, in order, with their options.
 */
function course(active = '03') {
  const state = { active, opened: /** @type {any[]} */ ([]), clock: 0, changes: 0 };
  const holds = new Map();
  const turn = new OperationTurn({
    activeId: () => state.active,
    openModule: async (id, opts) => {
      const held = holds.get(id);
      holds.delete(id);
      if (held) await held.promise;
      state.active = id;
      state.opened.push(Object.keys(opts).length ? [id, opts] : id);
    },
    changed: () => { state.changes++; },
    now: () => state.clock,
  });
  const hold = (id) => { const g = gate(); holds.set(id, g); return g; };
  return { turn, state, hold };
}

test('pedir um módulo sem nada em andamento abre na hora, sem nada a seguir', async () => {
  const { turn, state } = course();
  assert.strictEqual(await turn.navigate('08', { mode: 'exercise' }), 'run');
  assert.deepStrictEqual(state.opened, [['08', { mode: 'exercise' }]]);
  assert.strictEqual(turn.snapshot().waiting, null);
});

test('durante uma operação o módulo pedido fica a seguir; de vários, só o último abre quando ela termina', async () => {
  const { turn, state } = course();
  const check = turn.begin('check');
  assert.strictEqual(await turn.navigate('08'), 'wait');
  assert.strictEqual(turn.snapshot().waiting, '08');
  assert.strictEqual(await turn.navigate('06', { mode: 'lesson', slide: 0 }), 'wait');
  assert.strictEqual(turn.snapshot().waiting, '06');
  assert.deepStrictEqual(state.opened, []);
  await check.end();
  assert.deepStrictEqual(state.opened, [['06', { mode: 'lesson', slide: 0 }]], 'o 08 abriria depois do 06');
  assert.deepStrictEqual(turn.snapshot(), { operation: null, waiting: null, closing: false });
});

test('pedir de novo o módulo ativo durante a operação cancela o que estava a seguir', async () => {
  const { turn, state } = course();
  const reset = turn.begin('reset');
  await turn.navigate('08');
  assert.strictEqual(await turn.navigate('03'), 'wait');
  assert.strictEqual(turn.snapshot().waiting, null);
  await reset.end();
  assert.deepStrictEqual(state.opened, []);
});

test('enquanto um módulo abre, ele é o ativo: pedi-lo cancela o que estava a seguir, e o anterior pode ficar a seguir', async () => {
  const { turn, state, hold } = course();
  const closing08 = hold('08'); // saving and closing the 03 tabs takes a while; 03 is still the active módulo
  const opening = turn.navigate('08');
  await tick();
  assert.deepStrictEqual(turn.snapshot(), { operation: 'prepare', waiting: null, closing: false }, 'o módulo que está abrindo não fica a seguir');
  await turn.navigate('06');
  assert.strictEqual(turn.snapshot().waiting, '06');
  await turn.navigate('08');
  assert.strictEqual(turn.snapshot().waiting, null);
  await turn.navigate('03');
  assert.strictEqual(turn.snapshot().waiting, '03');
  closing08.open();
  assert.strictEqual(await opening, 'run');
  assert.deepStrictEqual(state.opened, ['08', '03'], 'uma troca de cada vez');
});

test('um módulo pedido enquanto um layout é aplicado fica a seguir e abre quando o layout termina', async () => {
  const { turn, state } = course();
  const columns = gate(); // the desafio is setting up its columns
  const applying = turn.layout(() => columns.promise);
  assert.strictEqual(await turn.navigate('08'), 'wait');
  assert.strictEqual(turn.begin('check'), null, 'Verificar espera o layout terminar');
  columns.open();
  await applying;
  assert.deepStrictEqual(state.opened, ['08']);
});

test('o layout aplicado dentro da abertura de um módulo não abre o que está a seguir antes da hora', async () => {
  const { turn, state, hold } = course();
  const rest = hold('08');
  const opening = turn.navigate('08');
  // 08 opens and applies its layout; meanwhile 06 is asked for.
  const columns = gate();
  const layout = turn.layout(() => columns.promise);
  await turn.navigate('06');
  columns.open();
  await layout;
  assert.deepStrictEqual([state.opened, turn.snapshot().waiting], [[], '06'], 'a abertura do 08 ainda não terminou');
  rest.open();
  await opening;
  assert.deepStrictEqual(state.opened, ['08', '06']);
});

/** Kinds of action, in the columns of MATRIX. */
const ACTIONS = ['navigation', 'operation', 'layout', 'terminal', 'panel', 'editorEvent', 'keepOpen', 'lastFile'];

/**
 * What each kind of action does while each thing runs. Rows: what runs. 'prepare' is a módulo
 * opening; 'layout', a layout being applied (e.g. the desafio setting up its columns); 'closing',
 * the window closing.
 */
const MATRIX = {
  //            navigation operation layout  terminal panel   editorEvent keepOpen lastFile
  idle:         ['run',  'run',  'run',  'run',  'run',  'run',  'run',  'run'],
  prepare:      ['wait', 'drop', 'drop', 'drop', 'drop', 'run',  'drop', 'drop'],
  layout:       ['wait', 'drop', 'drop', 'run',  'run',  'drop', 'drop', 'drop'],
  check:        ['wait', 'drop', 'drop', 'run',  'run',  'run',  'run',  'drop'],
  colleague:    ['wait', 'drop', 'drop', 'run',  'run',  'run',  'run',  'drop'],
  reset:        ['wait', 'drop', 'drop', 'drop', 'run',  'run',  'drop', 'drop'],
  factoryReset: ['drop', 'drop', 'drop', 'drop', 'drop', 'run',  'drop', 'drop'],
  closing:      ['drop', 'drop', 'drop', 'drop', 'drop', 'drop', 'drop', 'drop'],
};

test('o que cada tipo de ação faz enquanto cada coisa roda: na hora, a seguir ou ignorada', async () => {
  for (const [running, expected] of Object.entries(MATRIX)) {
    const { turn, hold } = course();
    const held = gate();
    if (running === 'prepare') {
      hold('08');
      turn.navigate('08');
    } else if (running === 'layout') {
      turn.layout(() => held.promise);
    } else if (running === 'closing') {
      turn.close();
    } else if (running !== 'idle') {
      assert.ok(turn.begin(/** @type {any} */ (running)), running);
    }
    assert.deepStrictEqual(Object.fromEntries(ACTIONS.map((a) => [a, turn.decide(/** @type {any} */ (a))])),
      Object.fromEntries(ACTIONS.map((a, i) => [a, expected[i]])), `enquanto roda: ${running}`);
  }
});

test('o que o próprio curso fecha (abas ao trocar de módulo, um layout) não volta por 2,5 s', async () => {
  const { turn, state } = course();
  turn.pauseKeepOpen(); // the course closed the tabs itself
  state.clock = 2499;
  assert.strictEqual(turn.decide('keepOpen'), 'drop');
  state.clock = 2500;
  assert.strictEqual(turn.decide('keepOpen'), 'run');

  await turn.layout(async () => { state.clock += 1000; });
  assert.strictEqual(turn.decide('keepOpen'), 'drop', 'um layout move os editores entre os grupos');
  state.clock += 1500;
  assert.deepStrictEqual(['keepOpen', 'editorEvent'].map((a) => turn.decide(/** @type {any} */ (a))), ['run', 'run']);
});

test('uma operação de cada vez; terminar de novo não faz nada; com a janela fechando, o módulo a seguir não abre', async () => {
  const { turn, state } = course();
  const check = turn.begin('check');
  assert.strictEqual(turn.snapshot().operation, 'check');
  assert.strictEqual(turn.begin('reset'), null);
  await turn.navigate('08');
  await check.end();
  const reset = turn.begin('reset');
  await turn.navigate('06');
  await check.end(); // the check had already ended: it does not end Recomeçar
  assert.deepStrictEqual([state.opened, turn.snapshot()], [['08'], { operation: 'reset', waiting: '06', closing: false }]);
  turn.close();
  await reset.end();
  assert.strictEqual(await turn.navigate('03'), 'drop');
  assert.deepStrictEqual(state.opened, ['08']);
});

// ------------------------------------------------------------------ the controller and the module list

const fs = require('fs');
const os = require('os');
const path = require('path');
const { Progress } = require('../src/progress');
const { ModuleTerminals } = require('../src/moduleTerminals');
const { requireWithStubs } = require('./stubs');
const { fakeTerminals } = require('./fakeTerminals');
const { fakeTabs } = require('./fakeTabs');
const { CourseTabs } = require('../src/courseTabs');

/**
 * The controller and the real "Módulos" list (moduleCards + moduleModel) with VS Code stubbed:
 * modules 03, 06 and 08 with a pasta do desafio; the chapters in one folder, except 08's (another
 * part). Every script (check.sh, reset.sh, colega.sh) runs until the test ends it.
 */
async function withController(fn) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-turn-'));
  const chapter = (id) => path.join(home, 'chapters', id === '08' ? 'outra-parte' : 'parte');
  const modules = [{ id: 'intro' }, ...['03', '06', '08'].map((n) => ({ id: n, exercise: n, folder: `${n}-lab`, colleague: n === '06' }))]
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
  const [{ Controller }, { ModuleCards }] = requireWithStubs({
    vscode,
    './settings': { applySettings: async () => {} },
    './shell': {
      runScript: (_, script, args, opts = {}) => {
        const run = { script, args, cwd: opts.cwd, ...gate() };
        scripts.push(run);
        return run.promise;
      },
    },
  }, ['../src/controller', '../src/views/moduleCards'], ['../src/labs', '../src/layout', '../src/panels/webview', '../src/theme']);

  for (const m of modules.filter((x) => x.folder)) {
    fs.mkdirSync(path.join(paths.labs, m.folder), { recursive: true });
    fs.writeFileSync(path.join(paths.labs, m.folder, 'README.md'), 'lab');
  }
  const c = new Controller({ paths, course: { title: 'Curso', modules }, progress, log() {} });
  const terminals = fakeTerminals();
  c.terminals = new ModuleTerminals(paths.labs, terminals.io, { settleMs: 0 });
  const shown = () => terminals.log.filter(([kind]) => kind === 'show').map(([, dir]) => path.relative(paths.labs, dir));
  /** The folders whose bash was shown, in order: one entry per module switch. */
  const opened = () => shown().filter((folder, i, all) => folder !== all[i - 1]);
  /** Every bash started ('create') or shown ('show'), with its folder, since the log was emptied. */
  const shells = () => terminals.log.filter(([kind]) => kind === 'create' || kind === 'show').map(([kind, dir]) => [kind, path.relative(paths.labs, dir)]);
  c.session = /** @type {any} */ ({ snapshot: () => ({ state: 'disconnected', login: null, expiresAt: null }) });
  c.lesson = /** @type {any} */ ({ show() {}, visible: false });
  c.graph = /** @type {any} */ ({ setDir() {}, show() {}, close() {}, refreshSoon() {} });
  c.fileTree = /** @type {any} */ ({ show() {} });
  c.tabs = new CourseTabs(fakeTabs().io, () => ({ labDir: c.labPath(c.activeModule), gitconfig: null }));
  c.saveWork = async () => true;
  c.closeFileTabs = async () => true;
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
    await fn({ c, cards, list, scripts, opened, shells, terminals, passed, pick: (/** @type {string|null} */ id) => { picked = id; } });
  } finally {
    cards.dispose();
    progress.save();
    fs.rmSync(home, { recursive: true });
  }
}

test('um cartão ou "Escolher módulo…" durante a verificação fica a seguir e abre quando ela termina; vale o último', () => withController(async ({ c, cards, list, scripts, opened, passed, pick }) => {
  await c.requestModule('03', { mode: 'exercise' });
  const checking = c.check();
  await tick();
  assert.strictEqual(scripts.length, 1);

  await cards.onMessage({ type: 'open', id: '08' });
  assert.deepStrictEqual(list(), { active: ['03'], waiting: ['08'] });
  pick('06');
  await c.chooseModule();
  assert.deepStrictEqual(list(), { active: ['03'], waiting: ['06'] });
  pick(null); // Esc: nothing changes
  await c.chooseModule();
  assert.deepStrictEqual(list(), { active: ['03'], waiting: ['06'] });

  scripts[0].open(passed);
  await checking;
  // The check ran in 03's folder and counts for 03; then only the last module asked for opened.
  assert.deepStrictEqual([scripts[0].args, scripts[0].cwd], [['--json', '03'], path.join(c.paths.labs, '03-lab')]);
  assert.strictEqual(c.panelView(c.module('03')).box.kind, 'approved');
  assert.deepStrictEqual(opened(), ['03-lab', '06-lab']);
  assert.deepStrictEqual(list(), { active: ['06'], waiting: [] });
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
  assert.deepStrictEqual(opened(), ['03-lab', '08-lab', '06-lab']);
  assert.deepStrictEqual([c.activeId, c.mode], ['06', 'exercise']);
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
  assert.deepStrictEqual(opened(), ['03-lab', '06-lab']);

  const publishing = c.colleague();
  await tick();
  await cards.onMessage({ type: 'open', id: '08' });
  assert.deepStrictEqual(list(), { active: ['06'], waiting: ['08'] });
  scripts[1].open({ code: 0, stdout: 'O colega publicou.', stderr: '' });
  await publishing;
  assert.deepStrictEqual([scripts[1].script, scripts[1].cwd], ['colega.sh', path.join(c.paths.labs, '06-lab')]);
  assert.deepStrictEqual(opened(), ['03-lab', '06-lab', '08-lab']);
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
  assert.deepStrictEqual(opened(), ['03-lab', '08-lab']);
  assert.deepStrictEqual(list(), { active: ['08'], waiting: [] });
}));

test('enquanto Recomeçar recria a pasta do desafio, nenhum terminal abre ou aparece nela: Restaurar painéis, Novo terminal e o desafio pedido são ignorados', () => withController(async ({ c, scripts, shells, terminals }) => {
  await c.requestModule('03', { mode: 'lesson' });
  const resetting = c.reset('03'); // from the card, with the slides open
  for (let i = 0; i < 5 && !scripts.length; i++) await tick();
  assert.deepStrictEqual(scripts.map((s) => [s.script, ...s.args]), [['reset.sh', '03']], 'reset.sh recria a pasta');
  assert.deepStrictEqual(terminals.running(), [], 'o bash da pasta fechou antes de reset.sh');
  terminals.log.length = 0;

  await c.resetLayout(); // "Restaurar painéis" in the Módulos title bar
  assert.deepStrictEqual(shells(), [], 'Restaurar painéis');
  await c.onLessonMessage({ type: 'layout', moduleId: '03' }); // Ajuda → Restaurar painéis
  await c.onLessonMessage({ type: 'terminal', moduleId: '03' }); // Ajuda → Novo terminal na pasta certa
  await c.onLessonMessage({ type: 'slide', index: 0, moduleId: '03' }); // the slides still work
  assert.deepStrictEqual(shells(), [], 'botões da Ajuda');
  await c.onLessonMessage({ type: 'startExercise', moduleId: '03' }); // the desafio's slide in the dots
  await c.newFile(); // Ctrl+N starts the desafio
  c.progress.update('03', { graph: true });
  await c.onGraphPositionChanged(); // the graph moves below
  assert.deepStrictEqual([shells(), c.mode], [[], 'lesson'], 'o desafio e o layout não mudam');
  c.newTerminal(); // "Novo terminal na pasta do desafio"
  c.openTerminalIn(path.join(c.paths.labs, '03-lab')); // Arquivos → Abrir terminal aqui
  c.showTerminal(); // the Terminal button
  assert.deepStrictEqual(shells(), [], 'comandos de terminal');

  scripts[0].open({ code: 0, stdout: '', stderr: '' });
  await resetting;
  // Recomeçar itself opens one bash in the recreated folder; nothing asked for meanwhile runs later.
  assert.deepStrictEqual(shells(), [['create', '03-lab'], ['show', '03-lab']]);
  c.newTerminal();
  assert.deepStrictEqual(shells().slice(2), [['create', '03-lab'], ['show', '03-lab']], 'depois de Recomeçar, Novo terminal volta a funcionar');
  assert.strictEqual(terminals.running().length, 1);
}));
