'use strict';
// The bash of each módulo (src/moduleTerminals.js), through the recording fake of the terminal
// adapter: no VS Code.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadCourse } = require('../src/course');
const { ModuleTerminals } = require('../src/moduleTerminals');
const { fakeTerminals } = require('./fakeTerminals');

const course = loadCourse(path.resolve(__dirname, '../..'));
const exercise = (n) => course.modules.find((m) => m.exercise === n);
const mod = (id, folder = null) => ({ id, exercise: id, folder });
const m03 = mod('03', '03-lab');
const m08 = mod('08', '08-lab');

/** A pasta dos desafios with `folders` in it, the module over a recording fake, and the fake. */
async function withLabs(folders, fn, opts = {}) {
  const labs = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-terminals-'));
  try {
    for (const f of folders) fs.mkdirSync(path.join(labs, f), { recursive: true });
    const fake = fakeTerminals(opts);
    const terminals = new ModuleTerminals(labs, fake.io, { settleMs: 0, ...opts.timing });
    await fn({ terminals, fake, labs, lab: (f) => path.join(labs, f) });
  } finally {
    fs.rmSync(labs, { recursive: true });
  }
}

test('cada módulo mostra o bash da sua pasta do desafio; trocar de módulo esconde o anterior sem encerrá-lo e voltar mostra o mesmo', () => withLabs(['03-lab', '08-lab'], ({ terminals, fake, lab }) => {
  terminals.show(m03);
  const bash03 = fake.screen;
  assert.strictEqual(bash03.dir, lab('03-lab'));
  terminals.show(m08);
  assert.strictEqual(fake.screen.dir, lab('08-lab'));
  assert.strictEqual(bash03.closed, false);
  terminals.show(m03);
  assert.strictEqual(fake.screen, bash03);
  assert.strictEqual(fake.bashes.length, 2);
}));

test('um bash que começou na pasta dos desafios porque a pasta do desafio não existia é trocado por um dentro dela quando ela passa a existir', () => withLabs([], ({ terminals, fake, labs, lab }) => {
  terminals.show(m08);
  const fellBack = fake.screen;
  assert.strictEqual(fellBack.dir, labs);
  terminals.show(m08);
  assert.strictEqual(fake.screen, fellBack, 'a pasta ainda não existe: continua o mesmo');
  fs.mkdirSync(lab('08-lab'));
  terminals.show(m08);
  assert.strictEqual(fake.screen.dir, lab('08-lab'));
  assert.strictEqual(fellBack.closed, true);
  assert.deepStrictEqual(fake.running(), [fake.screen]);
}));

test('um bash que terminou com erro, e ficou na tela sem fechar, é trocado ao voltar ao módulo ou pelo botão Terminal', () => withLabs(['03-lab', '08-lab'], ({ terminals, fake, lab }) => {
  terminals.show(m03);
  const dead = fake.screen;
  terminals.show(m08);
  const bash08 = fake.screen;
  fake.crash(dead);
  terminals.show(m03);
  assert.notStrictEqual(fake.screen, dead);
  assert.strictEqual(fake.screen.dir, lab('03-lab'));
  assert.strictEqual(dead.closed, true, 'o bash morto continuou na lista de terminais');
  assert.deepStrictEqual(fake.running(), [bash08, fake.screen]);
}));

test('um bash que o aluno fechou é recriado na pasta quando o módulo volta', () => withLabs(['03-lab', '08-lab'], ({ terminals, fake, lab }) => {
  terminals.show(m08);
  const closed = fake.screen;
  terminals.show(m03);
  fake.closeByStudent(closed);
  assert.strictEqual(terminals.of(m08), null);
  terminals.show(m08);
  assert.notStrictEqual(fake.screen, closed);
  assert.deepStrictEqual(terminals.of(m08), { terminal: fake.screen, dir: lab('08-lab') });
  assert.strictEqual(fake.bashes.length, 3);
}));

test('Novo terminal e Abrir terminal aqui trocam só o bash da pasta do módulo, e é ele que volta depois', () => withLabs(['03-lab', '08-lab/src'], ({ terminals, fake, lab }) => {
  terminals.show(m03);
  const bash03 = fake.screen;
  terminals.show(m08);
  const old08 = fake.screen;
  terminals.open(m08, { focus: true }); // Novo terminal
  const new08 = fake.screen;
  assert.deepStrictEqual([old08.closed, bash03.closed, new08.dir, new08.focused], [true, false, lab('08-lab'), [true]]);
  terminals.open(m08, { dir: lab('08-lab/src') }); // Arquivos → Abrir terminal aqui
  const here = fake.screen;
  assert.deepStrictEqual([new08.closed, here.dir], [true, lab('08-lab/src')]);
  terminals.show(m03);
  terminals.show(m08);
  assert.strictEqual(fake.screen, here);
  assert.deepStrictEqual(fake.running(), [bash03, here]);
}));

test('liberar a pasta antes de Recomeçar fecha o bash dela, mesmo escondido, e espera o bash sair; os outros continuam e o próximo é novo', () => withLabs(['03-lab', '06-lab'], async ({ terminals, fake, lab }) => {
  const m06 = mod('06', '06-lab');
  const m07 = mod('07', '06-lab');
  terminals.show(m06);
  const bash06 = fake.screen;
  terminals.show(m03);
  const bash03 = fake.screen;
  fake.log.length = 0;
  await terminals.release(m07); // 07 uses 06's folder
  fake.log.push(['released']);
  assert.deepStrictEqual(fake.log, [['close', lab('06-lab')], ['exited', lab('06-lab')], ['released']]);
  assert.deepStrictEqual(fake.running(), [bash03]);
  await terminals.release(m08); // no bash: nothing to wait for
  terminals.show(m06);
  assert.notStrictEqual(fake.screen, bash06);
  assert.strictEqual(fake.screen.dir, lab('06-lab'));
}));

test('um bash que não sai ao ser fechado não prende Recomeçar: liberar a pasta desiste de esperar depois de um tempo', () => withLabs(['03-lab'], async ({ terminals, fake }) => {
  terminals.show(m03);
  const start = Date.now();
  await terminals.release(m03);
  assert.ok(Date.now() - start < 1000, 'esperou demais');
  assert.deepStrictEqual(fake.log.map(([kind]) => kind), ['create', 'show', 'close']);
}, { exits: false, timing: { exitTimeoutMs: 20 } }));

test('o + do painel de terminais abre onde começa o bash do módulo mostrado', () => withLabs(['03-lab/src'], async ({ terminals, fake, labs, lab }) => {
  await terminals.show(mod('intro'));
  assert.strictEqual(fake.plus, labs);
  await terminals.show(m03);
  assert.strictEqual(fake.plus, lab('03-lab'));
  await terminals.open(m03, { dir: lab('03-lab/src') });
  assert.strictEqual(fake.plus, lab('03-lab'), 'Abrir terminal aqui não muda o +');
  await terminals.show(m08);
  assert.strictEqual(fake.plus, labs, 'a pasta do 08 ainda não existe');
  fs.mkdirSync(lab('08-lab'));
  await terminals.open(m08); // Recomeçar recreated it
  assert.strictEqual(fake.plus, lab('08-lab'));
}));

test('ao fechar a janela, todo bash do curso fecha', () => withLabs(['03-lab', '08-lab'], ({ terminals, fake }) => {
  terminals.show(m03);
  terminals.show(m08);
  terminals.dispose();
  assert.deepStrictEqual([fake.running(), fake.listeners.size, terminals.of(m03)], [[], 0, null]);
}));

test('06 e 07 usam o bash da mesma pasta; os módulos sem pasta do desafio, um só na pasta dos desafios', () => withLabs(['06-primeiro-push'], ({ terminals, fake, labs, lab }) => {
  terminals.show(exercise('06'));
  const bash06 = fake.screen;
  terminals.show(exercise('07'));
  assert.strictEqual(fake.screen, bash06);
  assert.strictEqual(bash06.dir, lab('06-primeiro-push'));
  terminals.show(course.modules[0]); // Antes de começar
  const outside = fake.screen;
  terminals.show(exercise('00'));
  assert.strictEqual(fake.screen, outside);
  assert.strictEqual(outside.dir, labs);
  assert.strictEqual(fake.bashes.length, 2);
}));

test('numa aula longa os bashes escondidos não passam de um por pasta do desafio', () => withLabs([], ({ terminals, fake }) => {
  for (const m of course.modules) terminals.show(m);
  for (const m of [...course.modules].reverse()) terminals.show(m);
  terminals.show(exercise('07'));
  // 15 pastas do desafio (07 uses 06's) + the pasta dos desafios (Antes de começar, 00)
  assert.strictEqual(fake.running().length, 16);
}));
