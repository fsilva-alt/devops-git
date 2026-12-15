'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const os = require('os');
const Module = require('module');
const { TerminalSlots } = require('../src/terminalSlots');

test('o terminal que o aluno fecha é recriado, e recomeçar espera o bash daquela pasta sair', async () => {
  const listeners = new Set();
  const fire = (t) => { for (const fn of [...listeners]) fn(t); };
  const vscode = {
    ThemeIcon: class { constructor(id) { this.id = id; } },
    window: {
      createTerminal: (opts) => ({
        opts, shown: [], disposed: false,
        show(preserveFocus) { this.shown.push(preserveFocus); },
        dispose() { this.disposed = true; setTimeout(() => fire(this), 50); },
      }),
      onDidCloseTerminal: (fn) => { listeners.add(fn); return { dispose: () => listeners.delete(fn) }; },
    },
  };
  const orig = Module._load;
  const file = require.resolve('../src/terminal');
  delete require.cache[file];
  let CourseTerminal;
  try {
    Module._load = function (id, ...args) { return id === 'vscode' ? vscode : orig.call(this, id, ...args); };
    CourseTerminal = require(file).CourseTerminal;
  } finally { Module._load = orig; delete require.cache[file]; }
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-term-'));
  try {
    const lab03 = path.join(home, '03-lab');
    fs.mkdirSync(lab03);
    const term = new CourseTerminal(/** @type {any} */ ({ labs: home, profile: home, terminalBash: 'bash.exe' }), () => ({ GITCOURSE_BROKER_FILE: 'broker' }));
    const t03 = term.reveal('03-lab', lab03, false);
    assert.deepStrictEqual([t03.opts.cwd, t03.opts.env.GITCOURSE_BROKER_FILE, t03.shown], [lab03, 'broker', [false]]);
    const t08 = term.reveal('08-lab', path.join(home, '08-lab'));
    assert.strictEqual(t08.opts.cwd, home); // a pasta ainda não existe: abre na pasta dos desafios
    assert.strictEqual(t03.disposed, false);

    fire(t08); // o aluno fechou o terminal do 08
    assert.ok(term.terminal === null, 'o terminal fechado continuou registrado');
    const again = term.reveal('08-lab', home);
    assert.ok(again !== t08 && term.terminal === again, 'o 08 não ganhou um terminal novo');

    const start = Date.now();
    await term.closeAndWait('03-lab', 5000);
    assert.ok(t03.disposed && Date.now() - start < 2000, 'esperou o fechamento do terminal do 03');
    assert.strictEqual(again.disposed, false);
    assert.ok(term.reveal('03-lab', lab03) !== t03, 'o 03 reaproveitou o terminal encerrado');

    term.dispose();
    assert.strictEqual(again.disposed, true);
    assert.strictEqual(listeners.size, 0);
  } finally {
    fs.rmSync(home, { recursive: true });
  }
});

test('trocar de módulo mantém o terminal do anterior rodando e voltar mostra o mesmo terminal', async () => {
  const { Progress } = require('../src/progress');
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-switch-'));
  const course = { modules: [
    { id: 'intro', folder: null },
    ...['03', '06', '07', '08'].map((n) => ({ id: n, exercise: n, generated: true, folder: n === '07' ? '06-lab' : `${n}-lab` })),
  ].map((m) => ({ ...m, slides: [{}], open: [] })) };
  const paths = { home, labs: path.join(home, 'labs'), backups: path.join(home, 'backups') };
  const progress = new Progress(path.join(home, 'state.json'), 'test');
  const vscode = {
    ViewColumn: { One: 1, Two: 2, Three: 3 },
    window: {},
    workspace: { getConfiguration: () => ({ get: () => undefined }) },
    commands: { executeCommand: async () => undefined },
  };
  const orig = Module._load;
  const files = ['../src/controller', '../src/layout'].map((f) => require.resolve(f));
  for (const f of files) delete require.cache[f];
  let Controller;
  try {
    Module._load = function (id, ...args) {
      if (id === 'vscode') return vscode;
      if (id === './settings') return { setTerminalDirectory: async () => {} };
      return orig.call(this, id, ...args);
    };
    Controller = require(files[0]).Controller;
  } finally { Module._load = orig; for (const f of files) delete require.cache[f]; }
  try {
    for (const folder of ['03-lab', '06-lab', '08-lab']) {
      fs.mkdirSync(path.join(paths.labs, folder), { recursive: true });
      fs.writeFileSync(path.join(paths.labs, folder, 'README.md'), 'lab');
    }
    const created = [];
    const slots = new TerminalSlots({
      create: (cwd) => { const t = { cwd, disposed: false }; created.push(t); return t; },
      dispose: (t) => { t.disposed = true; },
    });
    const c = new Controller({ paths, course, progress, log() {} });
    c.moduleCards = { refresh() {} };
    c.lesson = /** @type {any} */ ({ show() {}, visible: false });
    c.graph = /** @type {any} */ ({ setDir() {}, show() {}, close() {} });
    c.fileTree = /** @type {any} */ ({ setRoot() {} });
    c.closeFileTabs = async () => true;
    c.terminal = /** @type {any} */ ({
      reveal: (folder, cwd) => slots.reveal(folder, cwd),
      open: (folder, cwd) => slots.open(folder, cwd),
      get terminal() { return slots.active && slots.active.terminal; },
    });

    await c.requestModule('03', { mode: 'exercise' });
    const t03 = c.terminal.terminal;
    await c.requestModule('08', { mode: 'exercise' });
    assert.strictEqual(t03.disposed, false);
    assert.strictEqual(c.terminal.terminal.cwd, path.join(paths.labs, '08-lab'));
    await c.requestModule('06');
    const t06 = c.terminal.terminal;
    await c.requestModule('07');
    assert.strictEqual(c.terminal.terminal, t06);
    await c.requestModule('intro');
    assert.strictEqual(c.terminal.terminal.cwd, paths.labs);
    await c.requestModule('03');
    assert.strictEqual(c.terminal.terminal, t03);
    assert.deepStrictEqual(created.map((t) => [path.relative(paths.labs, t.cwd), t.disposed]),
      [['03-lab', false], ['08-lab', false], ['06-lab', false], ['', false]]);
  } finally {
    progress.save();
    fs.rmSync(home, { recursive: true });
  }
});
