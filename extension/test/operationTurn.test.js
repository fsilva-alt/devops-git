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
