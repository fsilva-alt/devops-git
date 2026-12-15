'use strict';

const assert = require('assert');
const path = require('path');
const { loadCourse } = require('../src/course');
const { terminalFolder, TerminalSlots } = require('../src/terminalSlots');
const course = loadCourse(path.resolve(__dirname, '../..'));
const exercise = (n) => course.modules.find((m) => m.exercise === n);

/** Terminals that only record what happened to them. */
function fakeTerminals() {
  const created = [];
  const slots = new TerminalSlots({
    create: (cwd) => { const t = { cwd, disposed: false }; created.push(t); return t; },
    dispose: (t) => { t.disposed = true; },
  });
  return { slots, created, live: () => created.filter((t) => !t.disposed) };
}

test('trocar de pasta esconde o terminal anterior sem encerrá-lo e voltar mostra o mesmo terminal', () => {
  const { slots, created } = fakeTerminals();
  const t08 = slots.reveal('08-commit-cirurgico', 'C:/labs/08-commit-cirurgico');
  const t03 = slots.reveal('03-branch-de-funcionalidade', 'C:/labs/03-branch-de-funcionalidade');
  assert.notStrictEqual(t03, t08);
  assert.strictEqual(t08.disposed, false);
  assert.strictEqual(slots.reveal('08-commit-cirurgico', 'C:/labs/08-commit-cirurgico'), t08);
  assert.strictEqual(slots.active.terminal, t08);
  assert.strictEqual(created.length, 2);
});

test('um terminal novo substitui só o da pasta dele', () => {
  const { slots } = fakeTerminals();
  const t03 = slots.reveal('03-branch-de-funcionalidade', 'C:/labs/03');
  const t08 = slots.reveal('08-commit-cirurgico', 'C:/labs/08');
  const fresh = slots.open('08-commit-cirurgico', 'C:/labs/08/sub');
  assert.strictEqual(t08.disposed, true);
  assert.strictEqual(t03.disposed, false);
  assert.strictEqual(slots.active.terminal, fresh);
  assert.strictEqual(slots.active.cwd, 'C:/labs/08/sub');
  assert.strictEqual(slots.reveal('08-commit-cirurgico', 'C:/labs/08'), fresh);
});

test('um terminal que o aluno fechou é recriado na pasta quando o módulo volta', () => {
  const { slots, created } = fakeTerminals();
  const closed = slots.reveal('08-commit-cirurgico', 'C:/labs/08');
  slots.reveal('', 'C:/labs');
  slots.forget(closed);
  const again = slots.reveal('08-commit-cirurgico', 'C:/labs/08');
  assert.notStrictEqual(again, closed);
  assert.strictEqual(again.cwd, 'C:/labs/08');
  assert.strictEqual(created.length, 3);
  slots.forget(again);
  assert.strictEqual(slots.active, null);
});

test('recomeçar fecha o terminal daquela pasta e o próximo é novo; os outros continuam', () => {
  const { slots, live } = fakeTerminals();
  const t06 = slots.reveal('06-primeiro-push', 'C:/labs/06');
  const t03 = slots.reveal('03-branch-de-funcionalidade', 'C:/labs/03');
  assert.strictEqual(slots.get('06-primeiro-push'), t06);
  assert.strictEqual(slots.close('06-primeiro-push'), t06);
  assert.strictEqual(slots.get('06-primeiro-push'), null);
  assert.deepStrictEqual(live(), [t03]);
  assert.strictEqual(slots.close('06-primeiro-push'), null);
  assert.notStrictEqual(slots.reveal('06-primeiro-push', 'C:/labs/06'), t06);
  slots.closeAll();
  assert.deepStrictEqual(live(), []);
  assert.strictEqual(slots.active, null);
});

test('numa aula longa os terminais escondidos não passam de um por pasta do desafio', () => {
  const { slots, live } = fakeTerminals();
  const visit = (m) => slots.reveal(terminalFolder(m), `C:/labs/${terminalFolder(m)}`);
  for (const m of course.modules) visit(m);
  for (const m of [...course.modules].reverse()) visit(m);
  visit(exercise('07'));
  // 15 pastas do desafio (07 uses 06's) + the pasta dos desafios (Antes de começar, 00)
  assert.strictEqual(live().length, 16);
});

test('06 e 07 usam o terminal da mesma pasta; módulos sem pasta usam o da pasta dos desafios', () => {
  assert.strictEqual(terminalFolder(exercise('06')), '06-primeiro-push');
  assert.strictEqual(terminalFolder(exercise('07')), '06-primeiro-push');
  assert.strictEqual(terminalFolder(exercise('08')), '08-commit-cirurgico');
  assert.strictEqual(terminalFolder(exercise('00')), '');
  assert.strictEqual(terminalFolder(course.modules[0]), '');
});
