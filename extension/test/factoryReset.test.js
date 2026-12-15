'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const os = require('os');
const Module = require('module');

test('recomeçar pelo cartão confirma antes de trocar arquivos e preserva a aula aberta', async () => {
  const { Progress } = require('../src/progress');
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-lab-'));
  const course = { modules: [
    { id: 'intro' }, { id: '00', exercise: '00' },
    ...['03', '06', '07'].map((n) => ({ id: n, exercise: n, folder: n === '03' ? '03-lab' : '06-lab' })),
  ] };
  const paths = { home, labs: path.join(home, 'labs'), backups: path.join(home, 'backups') };
  const progress = new Progress(path.join(home, 'state.json'), 'test');
  const runs = [];
  let choice, detail;
  const vscode = { window: {
    showWarningMessage: async (_, opts) => { detail = opts.detail; return choice; },
    showInformationMessage: () => {},
  } };
  const orig = Module._load;
  const file = require.resolve('../src/controller');
  delete require.cache[file];
  let Controller;
  try {
    Module._load = function (id, ...args) {
      if (id === 'vscode') return vscode;
      if (id === './shell') return { runScript: async (_, script, args) => { runs.push([script, ...args]); return { code: 0 }; } };
      return orig.call(this, id, ...args);
    };
    Controller = require(file).Controller;
  } finally { Module._load = orig; delete require.cache[file]; }
  try {
    const c = new Controller({ paths, course, progress, log() {} });
    c.moduleCards = { refresh() {} };
    c.activeId = '03';
    c.closeFileTabs = async () => true;
    c.terminal = /** @type {any} */ ({ closeAndWait: async () => {} });
    for (const { id } of course.modules) progress.update(id, { exerciseStatus: 'completed', currentSlide: 2 });
    fs.mkdirSync(path.join(paths.labs, '06-lab'), { recursive: true });
    fs.writeFileSync(path.join(paths.labs, '06-lab', 'notas.md'), 'receitas');
    await c.reset('07');
    assert.match(detail, /06 e 07/);
    assert.deepStrictEqual(runs, []);
    assert.strictEqual(progress.get('07').exerciseStatus, 'completed');
    choice = 'Recomeçar';
    await c.reset('07');
    assert.deepStrictEqual(runs, [['reset.sh', '06']]);
    const [backup] = fs.readdirSync(paths.backups);
    assert.strictEqual(fs.readFileSync(path.join(paths.backups, backup, 'notas.md'), 'utf8'), 'receitas');
    for (const id of ['06', '07']) assert.strictEqual(progress.get(id).exerciseStatus, 'not-started');
    // Without a pasta do desafio there is nothing to recreate: Recomeçar is not offered there and does nothing.
    detail = null;
    for (const id of ['00', 'intro']) await c.reset(id);
    assert.strictEqual(detail, null, 'sem pedir confirmação');
    assert.deepStrictEqual([progress.get('00').exerciseStatus, progress.get('00').currentSlide], ['completed', 2]);
    assert.strictEqual(progress.get('intro').currentSlide, 2);
    assert.strictEqual(progress.get('03').exerciseStatus, 'completed');
    assert.strictEqual(c.activeId, '03');
  } finally {
    progress.save();
    fs.rmSync(home, { recursive: true });
  }
});

test('recomeçar encerra o terminal daquela pasta antes de recriá-la, também quando o módulo está escondido', async () => {
  const { Progress } = require('../src/progress');
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-term-'));
  const course = { modules: ['03', '06', '07', '08'].map((n) => ({
    id: n, exercise: n, folder: n === '07' ? '06-lab' : `${n}-lab`,
  })) };
  const paths = { home, labs: path.join(home, 'labs'), backups: path.join(home, 'backups') };
  const progress = new Progress(path.join(home, 'state.json'), 'test');
  const events = [];
  const vscode = { window: {
    showWarningMessage: async () => 'Recomeçar',
    showInformationMessage: () => {},
    showErrorMessage: () => {},
  } };
  const orig = Module._load;
  const file = require.resolve('../src/controller');
  delete require.cache[file];
  let Controller;
  try {
    Module._load = function (id, ...args) {
      if (id === 'vscode') return vscode;
      if (id === './shell') return { runScript: async (_, script, args) => { events.push([script, ...args]); return { code: 0 }; } };
      if (id === './settings') return { setTerminalDirectory: async () => {} };
      return orig.call(this, id, ...args);
    };
    Controller = require(file).Controller;
  } finally { Module._load = orig; delete require.cache[file]; }
  try {
    const c = new Controller({ paths, course, progress, log() {} });
    c.moduleCards = { refresh() {} };
    c.graph = { setDir() {} };
    c.fileTree = { setRoot() {} };
    c.closeFileTabs = async () => true;
    c.terminal = /** @type {any} */ ({
      closeAndWait: async (folder) => { events.push(['fecha', folder]); },
      open: (folder, cwd) => { events.push(['abre', folder, cwd]); },
    });
    for (const n of ['03', '06']) fs.mkdirSync(path.join(paths.labs, `${n}-lab`), { recursive: true });
    c.activeId = '03';
    progress.update('03', { mode: 'lesson' });

    await c.reset('07');
    assert.deepStrictEqual(events, [['fecha', '06-lab'], ['reset.sh', '06']]);

    events.length = 0;
    await c.reset('03');
    assert.deepStrictEqual(events, [['fecha', '03-lab'], ['reset.sh', '03'], ['abre', '03-lab', path.join(paths.labs, '03-lab')]]);
  } finally {
    progress.save();
    fs.rmSync(home, { recursive: true });
  }
});

test('a restauração exige confirmação e o editor não apaga os arquivos enquanto estão abertos', async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-reset-'));
  let choice;
  const actions = [];
  const vscode = {
    window: {
      showWarningMessage: async (title, opts) => {
        assert.ok(opts.modal && title.includes('1.1.0') && opts.detail.includes('cópias de segurança'));
        return choice;
      },
      showErrorMessage: (error) => { throw new Error(error); },
    },
    commands: { executeCommand: async (cmd) => {
      actions.push(cmd);
      assert.strictEqual(fs.readFileSync(c.resetRequest, 'utf8'), '1.1.0');
      c.disposing = true;
    } },
  };
  const orig = Module._load;
  let Controller;
  try {
    Module._load = function (id, ...args) {
      return id === 'vscode' ? vscode : orig.call(this, id, ...args);
    };
    Controller = require('../src/controller').Controller;
  } finally { Module._load = orig; }
  const session = { cancel() {}, async disconnect() { actions.push('disconnect'); } };
  const c = new Controller({ paths: { home, version: '1.1.0' }, session });
  c.resetRequest = path.join(home, '.reset-test');
  c.saveWork = async () => true;
  const file = path.join(home,'rascunho');
  fs.writeFileSync(file,'bolo');
  await c.factoryReset();
  assert.deepStrictEqual(actions, []);
  assert.ok(!fs.existsSync(c.resetRequest));
  choice = 'Apagar e reiniciar';
  c.saveWork = async () => false;
  await c.factoryReset();
  assert.deepStrictEqual(actions, []);
  c.saveWork = async () => true;
  await c.factoryReset();
  assert.deepStrictEqual(actions, ['disconnect', 'workbench.action.quit']);
  assert.strictEqual(fs.readFileSync(file,'utf8'),'bolo');
  fs.rmSync(home, { recursive:true });
});
