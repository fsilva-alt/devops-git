'use strict';
// The pastas do desafio (src/labs.js): created with setup.sh, recreated with reset.sh on Recomeçar,
// the módulos that share one, and the views that follow the active módulo's. The folders are
// real, in a temp dir; the scripts and VS Code's notifications are stubbed; the bash of each
// folder is moduleTerminals.js over the recording fake; the views are a recording fake.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Progress } = require('../src/progress');
const { ModuleTerminals } = require('../src/moduleTerminals');
const { requireWithStubs } = require('./stubs');
const { fakeTerminals } = require('./fakeTerminals');

/** intro and 00 have no pasta do desafio; 07 uses 06's; 16's stays empty until the clone. */
const modules = [
  { id: 'intro', exercise: null, folder: null },
  { id: '00', exercise: '00', folder: null },
  ...['03', '06', '07', '08', '16'].map((n) => ({ id: n, exercise: n, folder: n === '07' ? '06-lab' : `${n}-lab` })),
];
const mod = (id) => modules.find((m) => m.id === id);

/**
 * A pasta dos desafios in a temp dir and the module over it. `events` records, in order, the
 * scripts run, what happened to the bashes (fakeTerminals.js), what the views were told, the
 * notifications and the módulos invalidated. setup.sh and reset.sh create the folder with a
 * README, unless the test replaces them in `scripts`.
 */
async function withLabs(fn) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-labs-'));
  const paths = { home, labs: path.join(home, 'labs'), backups: path.join(home, 'backups') };
  fs.mkdirSync(paths.labs);
  const lab = (folder) => path.join(paths.labs, folder);
  const progress = new Progress(path.join(home, 'state.json'), 'test');
  const events = [];
  const generate = (nn) => {
    const dir = lab(modules.find((m) => m.folder && m.folder.startsWith(nn)).folder);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'README.md'), 'novo');
    return { code: 0, stdout: '', stderr: '' };
  };
  const scripts = { 'setup.sh': generate, 'reset.sh': generate };
  const vscode = {
    ProgressLocation: { Notification: 15 },
    window: {
      withProgress: (opts, task) => { events.push(['progress', opts.title]); return task(); },
      showErrorMessage: async (message) => { events.push(['error', message]); },
      showInformationMessage: async (message) => { events.push(['info', message]); },
    },
    commands: { executeCommand: async () => undefined },
  };
  const [{ Labs }] = requireWithStubs({
    vscode,
    './shell': { runScript: async (_, script, args) => { events.push([script, ...args]); return scripts[script](...args); } },
  }, ['../src/labs']);
  let active = null;
  const terminals = new ModuleTerminals(paths.labs, fakeTerminals({ log: events }).io, { settleMs: 0 });
  const labs = new Labs({
    paths, course: { modules }, progress, terminals,
    views: {
      files: (view) => events.push(['files', view]),
      graph: (dir, { recreated }) => events.push(['graph', dir, recreated]),
    },
    activeId: () => active,
    invalidated: (ids) => events.push(['invalidated', ...ids]),
    log() {},
  });
  try {
    await fn({ labs, events, scripts, progress, terminals, paths, lab, activate: (/** @type {string} */ id) => { active = id; } });
  } finally {
    progress.save();
    fs.rmSync(home, { recursive: true });
  }
}

test('a pasta do desafio é criada com setup.sh quando falta ou está vazia (a do 07 é a do 06, e os dois recomeçam); a que já existe e a do 16, vazia até o clone, ficam como estão', () => withLabs(async ({ labs, events, progress, lab }) => {
  fs.mkdirSync(lab('03-lab'));
  fs.writeFileSync(path.join(lab('03-lab'), 'notas.md'), 'receitas');
  fs.mkdirSync(lab('08-lab')); // empty
  fs.mkdirSync(lab('16-lab')); // 16: empty until the student clones the fork
  for (const { id } of modules) progress.update(id, { exerciseStatus: 'completed' });

  for (const id of ['03', '07', '08', '16', 'intro', '00']) assert.strictEqual(await labs.ensure(mod(id)), true, id);

  assert.deepStrictEqual(events, [
    ['progress', 'Preparando a pasta do desafio 07…'], ['setup.sh', '06'], ['invalidated', '06', '07'],
    ['progress', 'Preparando a pasta do desafio 08…'], ['setup.sh', '08'], ['invalidated', '08'],
  ]);
  assert.deepStrictEqual(fs.readdirSync(lab('06-lab')), ['README.md']);
  assert.strictEqual(fs.readFileSync(path.join(lab('03-lab'), 'notas.md'), 'utf8'), 'receitas');
  assert.deepStrictEqual(fs.readdirSync(lab('16-lab')), []);
  assert.deepStrictEqual(modules.map((m) => [m.id, progress.get(m.id).exerciseStatus]), [
    ['intro', 'completed'], ['00', 'completed'], ['03', 'completed'],
    ['06', 'not-started'], ['07', 'not-started'], ['08', 'not-started'], ['16', 'completed'],
  ]);
}));

test('setup.sh falhando, ou sem criar a pasta, o módulo não abre, o aluno é levado ao Diagnóstico e nada recomeça', () => withLabs(async ({ labs, events, scripts, progress }) => {
  progress.update('08', { exerciseStatus: 'completed' });
  scripts['setup.sh'] = () => ({ code: 1, stdout: '', stderr: 'sem espaço' });
  assert.strictEqual(await labs.ensure(mod('08')), false);
  scripts['setup.sh'] = () => ({ code: 0, stdout: '', stderr: '' });
  assert.strictEqual(await labs.ensure(mod('08')), false);
  const error = ['error', 'Não consegui preparar a pasta do desafio 08. Veja Diagnóstico do curso.'];
  assert.deepStrictEqual(events, [
    ['progress', 'Preparando a pasta do desafio 08…'], ['setup.sh', '08'], error,
    ['progress', 'Preparando a pasta do desafio 08…'], ['setup.sh', '08'], error,
  ]);
  assert.strictEqual(progress.get('08').exerciseStatus, 'completed');
}));

test('Recomeçar o 07 com outro módulo aberto: guarda uma cópia (ficam as 5 mais novas da pasta), fecha o bash escondido da pasta antes de reset.sh e faz 06 e 07 recomeçarem; os outros módulos e as views ficam como estavam', () => withLabs(async ({ labs, events, progress, terminals, paths, lab, activate }) => {
  fs.mkdirSync(lab('06-lab'));
  fs.writeFileSync(path.join(lab('06-lab'), 'notas.md'), 'receitas');
  fs.mkdirSync(lab('03-lab'));
  const old = ['06-lab-2026-01-01', '06-lab-2026-01-02', '06-lab-2026-01-03', '06-lab-2026-01-04', '06-lab-2026-01-05', '03-lab-2026-01-01'];
  for (const name of old) fs.mkdirSync(path.join(paths.backups, name), { recursive: true });
  for (const { id } of modules) progress.update(id, { exerciseStatus: 'completed', currentSlide: 2, mode: 'exercise', graph: true });
  progress.update('06', { repoName: 'gitcurso-0123abcd' });
  terminals.show(mod('06')); // 06's bash stays open, hidden behind 03's
  terminals.show(mod('03'));
  activate('03');
  events.length = 0;

  const r = await labs.recreate(mod('07'));

  assert.deepStrictEqual(events, [
    ['close', lab('06-lab')], ['exited', lab('06-lab')], ['reset.sh', '06'], ['invalidated', '06', '07'],
    ['info', 'Desafio 07 pronto para recomeçar.'],
  ]);
  assert.deepStrictEqual(r, { ok: true, active: false, backup: r.backup, message: `Pasta do desafio recriada. Cópia do anterior: ${r.backup}` });
  assert.strictEqual(fs.readFileSync(path.join(r.backup, 'notas.md'), 'utf8'), 'receitas');
  assert.deepStrictEqual(fs.readdirSync(paths.backups).sort(), ['03-lab-2026-01-01', ...old.slice(1, 5), path.basename(r.backup)].sort());
  assert.deepStrictEqual(fs.readdirSync(lab('06-lab')), ['README.md']);
  for (const id of ['06', '07']) {
    const p = progress.get(id);
    assert.deepStrictEqual([p.exerciseStatus, p.currentSlide, p.mode, p.graph, p.repoName || null], ['not-started', 0, 'lesson', null, null], id);
  }
  for (const id of ['03', '08']) assert.deepStrictEqual([progress.get(id).exerciseStatus, progress.get(id).currentSlide], ['completed', 2], id);
}));

test('abrir um módulo e recriar a pasta do módulo ativo apontam as views do mesmo jeito: Arquivos, o grafo e o bash da pasta; o grafo observa de novo só a pasta recriada', () => withLabs(async ({ labs, events, paths, lab, activate }) => {
  fs.mkdirSync(lab('03-lab'));
  fs.writeFileSync(path.join(lab('03-lab'), 'notas.md'), 'receitas');
  const views = (recreated) => [
    ['files', { root: lab('03-lab'), description: '03-lab', message: null }],
    ['graph', lab('03-lab'), recreated],
  ];
  activate('03');
  await labs.follow(mod('03')); // opening 03
  assert.deepStrictEqual(events, [...views(false), ['create', lab('03-lab')], ['show', lab('03-lab')]]);

  events.length = 0;
  const r = await labs.recreate(mod('03'));
  assert.deepStrictEqual(events, [
    ['close', lab('03-lab')], ['exited', lab('03-lab')], ['reset.sh', '03'], ['invalidated', '03'],
    ...views(true), ['create', lab('03-lab')], ['show', lab('03-lab')],
  ]);
  assert.deepStrictEqual([r.ok, r.active], [true, true]);

  events.length = 0;
  await labs.follow(mod('03')); // back to 03 later: the same bash, the folder already watched
  assert.deepStrictEqual(events, [...views(false), ['show', lab('03-lab')]]);

  // Without a pasta do desafio, Arquivos explains why it is empty and the bash is the pasta dos desafios'.
  events.length = 0;
  activate('00');
  await labs.follow(mod('00'));
  activate('intro');
  await labs.follow(mod('intro'));
  assert.deepStrictEqual(events, [
    ['files', { root: null, description: '', message: 'A configuração vale para todo o curso. Você vai preenchê-la pelo terminal.' }],
    ['graph', null, false], ['create', paths.labs], ['show', paths.labs],
    ['files', { root: null, description: '', message: 'Os arquivos aparecem aqui quando você abrir o primeiro repositório.' }],
    ['graph', null, false], ['show', paths.labs],
  ]);
}));

test('reset.sh falhando na pasta do módulo ativo: o aluno vê o erro com o caminho da cópia, que o painel guarda, os módulos recomeçam mesmo assim e as views seguem a pasta', () => withLabs(async ({ labs, events, scripts, progress, terminals, lab, activate }) => {
  fs.mkdirSync(lab('03-lab'));
  fs.writeFileSync(path.join(lab('03-lab'), 'notas.md'), 'receitas');
  progress.update('03', { exerciseStatus: 'completed', mode: 'exercise', currentSlide: 2 });
  activate('03');
  terminals.show(mod('03'));
  scripts['reset.sh'] = () => ({ code: 1, stdout: '', stderr: 'pasta em uso' });
  events.length = 0;

  const r = await labs.recreate(mod('03'));

  const message = `Não consegui recriar a pasta do desafio. Tente Recomeçar novamente. Cópia do anterior em ${r.backup}`;
  assert.deepStrictEqual(r, { ok: false, active: true, backup: r.backup, message });
  assert.strictEqual(fs.readFileSync(path.join(r.backup, 'notas.md'), 'utf8'), 'receitas');
  assert.deepStrictEqual(events.slice(0, 5), [
    ['close', lab('03-lab')], ['exited', lab('03-lab')], ['reset.sh', '03'], ['invalidated', '03'], ['error', message],
  ]);
  assert.deepStrictEqual(events.slice(5).map(([kind]) => kind), ['files', 'graph', 'create', 'show']);
  const p = progress.get('03');
  assert.deepStrictEqual([p.exerciseStatus, p.currentSlide, p.mode], ['in-progress', 0, 'exercise'], 'o desafio aberto continua em andamento');
}));

test('sem conseguir fazer a cópia, Recomeçar não mexe em nada: a pasta, o bash e o progresso ficam como estão', () => withLabs(async ({ labs, events, progress, terminals, paths, lab, activate }) => {
  fs.mkdirSync(lab('03-lab'));
  fs.writeFileSync(path.join(lab('03-lab'), 'notas.md'), 'receitas');
  fs.writeFileSync(paths.backups, 'um arquivo no lugar da pasta das cópias');
  progress.update('03', { exerciseStatus: 'completed' });
  activate('03');
  terminals.show(mod('03'));
  events.length = 0;

  const r = await labs.recreate(mod('03'));

  assert.deepStrictEqual(r, { ok: false, active: true, backup: null, message: null });
  assert.deepStrictEqual(events, [['error', 'Não consegui fazer a cópia. Mantive a pasta do desafio como está. Confira o espaço em disco e tente novamente.']]);
  assert.strictEqual(fs.readFileSync(path.join(lab('03-lab'), 'notas.md'), 'utf8'), 'receitas');
  assert.strictEqual(progress.get('03').exerciseStatus, 'completed');
}));

test('o nome do repositório no GitHub (REPO-DO-CURSO) é da pasta do 06: o mesmo no 06 e no 07, guardado com o 06, e outro depois que a pasta é recriada; os outros módulos não têm', () => withLabs(async ({ labs, progress, lab }) => {
  fs.mkdirSync(lab('06-lab'));
  const name = labs.repoName(mod('07'));
  assert.match(name, /^gitcurso-[a-f0-9]{8}$/);
  assert.strictEqual(labs.repoName(mod('06')), name);
  assert.strictEqual(progress.get('06').repoName, name);
  for (const id of ['intro', '00', '03', '16']) assert.strictEqual(labs.repoName(mod(id)), undefined, id);

  await labs.recreate(mod('06'));
  const next = labs.repoName(mod('06'));
  assert.match(next, /^gitcurso-[a-f0-9]{8}$/);
  assert.notStrictEqual(next, name);
}));

// ------------------------------------------------------------------ the VS Code adapter of Arquivos

test('Arquivos mostra a pasta do desafio com o nome dela; enquanto ela não existe, "Preparando a pasta do desafio…", que some quando ela aparece; sem pasta, o aviso do módulo', async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-files-'));
  const view = { description: undefined, message: undefined, disposed: false, dispose() { view.disposed = true; } };
  const created = [];
  const vscode = {
    EventEmitter: class { constructor() { this.event = () => ({ dispose() {} }); } fire() {} },
    window: { createTreeView: (id, opts) => { created.push([id, opts.treeDataProvider]); return view; } },
    workspace: { createFileSystemWatcher: () => ({ onDidCreate() {}, onDidDelete() {}, dispose() {} }) },
    RelativePattern: class {},
    Uri: { file: (fsPath) => ({ fsPath }) },
  };
  const [{ FileTree }] = requireWithStubs({ vscode }, ['../src/views/fileTree']);
  try {
    const files = new FileTree('gitcourse.files');
    assert.deepStrictEqual(created, [['gitcourse.files', files]]);
    const lab = path.join(home, '03-lab');
    files.show({ root: lab, description: '03-lab', message: null });
    assert.deepStrictEqual([view.description, view.message, files.getChildren()], ['03-lab', 'Preparando a pasta do desafio…', []]);
    fs.mkdirSync(lab);
    fs.writeFileSync(path.join(lab, 'notas.md'), 'receitas');
    files.refresh(); // the watcher saw the folder appear
    assert.deepStrictEqual([view.description, view.message, files.getChildren()], ['03-lab', undefined, [{ fsPath: path.join(lab, 'notas.md') }]]);
    files.show({ root: null, description: '', message: 'Os arquivos aparecem aqui quando você abrir o primeiro repositório.' });
    assert.deepStrictEqual([view.description, view.message, files.getChildren()], ['', 'Os arquivos aparecem aqui quando você abrir o primeiro repositório.', []]);
    files.dispose();
    assert.strictEqual(view.disposed, true);
  } finally {
    fs.rmSync(home, { recursive: true });
  }
});
