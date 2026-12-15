'use strict';
// Recomeçar asks first (what happens after the student confirms is labs.test.js), and Apagar dados
// e reiniciar.
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const os = require('os');
const { requireWithStubs } = require('./stubs');

test('Recomeçar pergunta antes de mexer na pasta e avisa quando 06 e 07 recomeçam juntos; recusar não muda nada, e sem pasta do desafio ele não é oferecido', async () => {
  const { Progress } = require('../src/progress');
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-lab-'));
  const course = { modules: [
    { id: 'intro' }, { id: '00', exercise: '00' },
    ...['03', '06', '07'].map((n) => ({ id: n, exercise: n, folder: n === '03' ? '03-lab' : '06-lab' })),
  ] };
  const paths = { home, labs: path.join(home, 'labs'), backups: path.join(home, 'backups') };
  const progress = new Progress(path.join(home, 'state.json'), 'test');
  const runs = [];
  const asked = [];
  const vscode = { window: {
    showWarningMessage: async (title, opts) => { asked.push([title, opts.detail]); return undefined; }, // Esc
  } };
  const [{ Controller }] = requireWithStubs({
    vscode,
    './shell': { runScript: async (_, script, args) => { runs.push([script, ...args]); return { code: 0 }; } },
  }, ['../src/controller'], ['../src/labs']);
  try {
    const c = new Controller({ paths, course, progress, log() {} });
    c.activeId = '03';
    for (const { id } of course.modules) progress.update(id, { exerciseStatus: 'completed', currentSlide: 2 });
    fs.mkdirSync(path.join(paths.labs, '06-lab'), { recursive: true });
    fs.writeFileSync(path.join(paths.labs, '06-lab', 'notas.md'), 'receitas');

    await c.reset('07');
    await c.reset('03');
    // Without a pasta do desafio there is nothing to recreate: Recomeçar is not offered there and does nothing.
    for (const id of ['00', 'intro']) await c.reset(id);

    assert.deepStrictEqual(asked.map(([title]) => title), ['Recomeçar o desafio 07?', 'Recomeçar o desafio 03?']);
    assert.match(asked[0][1], /Os desafios 06 e 07 usam a mesma pasta\. Os dois recomeçam\./);
    assert.doesNotMatch(asked[1][1], /usam a mesma pasta/);
    assert.deepStrictEqual(runs, []);
    assert.strictEqual(fs.readFileSync(path.join(paths.labs, '06-lab', 'notas.md'), 'utf8'), 'receitas');
    assert.ok(!fs.existsSync(paths.backups));
    for (const { id } of course.modules) assert.deepStrictEqual([progress.get(id).exerciseStatus, progress.get(id).currentSlide], ['completed', 2], id);
    assert.strictEqual(c.activeId, '03');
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
      c.turn.close(); // the window closes
    } },
  };
  const [{ Controller }] = requireWithStubs({ vscode }, ['../src/controller'], ['../src/labs']);
  const session = { cancel() {}, async disconnect() { actions.push('disconnect'); } };
  const c = new Controller({ paths: { home, version: '1.1.0' }, session });
  c.resetRequest = path.join(home, '.reset-test');
  c.moduleCards = /** @type {any} */ ({ refresh() {} });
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
