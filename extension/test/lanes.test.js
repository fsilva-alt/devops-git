'use strict';
const assert = require('assert');
const { layout } = require('../src/git/lanes');

const c = (h, ...p) => ({ h, p });

test('histórico linear fica numa coluna só', () => {
  const r = layout([c('C3', 'C2'), c('C2', 'C1'), c('C1')]);
  assert.deepStrictEqual(r.rows.map((x) => x.col), [0, 0, 0]);
  assert.strictEqual(r.width, 1);
  assert.strictEqual(r.edges.length, 2);
  assert.ok(r.edges.every((e) => e.fromCol === 0 && e.toCol === 0 && !e.open));
});

test('merge de três vias: o segundo pai ganha outra coluna', () => {
  // M = merge(main C3, feature F2); F2 → F1 → C2; C3 → C2 → C1
  const r = layout([c('M', 'C3', 'F2'), c('F2', 'F1'), c('C3', 'C2'), c('F1', 'C2'), c('C2', 'C1'), c('C1')]);
  const col = Object.fromEntries(['M', 'F2', 'C3', 'F1', 'C2', 'C1'].map((h, i) => [h, r.rows[i].col]));
  assert.strictEqual(col.M, 0);
  assert.strictEqual(col.C3, 0);
  assert.strictEqual(col.F2, 1);
  assert.strictEqual(col.F1, 1);
  assert.strictEqual(col.C2, 0, 'as duas linhas convergem no ancestral comum');
  assert.strictEqual(r.width, 2);
  const merge = r.edges.find((e) => e.merge);
  assert.ok(merge && merge.fromRow === 0 && merge.toRow === 1 && merge.toCol === 1);
  const converge = r.edges.find((e) => e.fromRow === 3 && e.toRow === 4);
  assert.ok(converge && converge.lane === 1 && converge.toCol === 0);
});

test('duas pontas de branch independentes', () => {
  const r = layout([c('A2', 'A1'), c('B1', 'A1'), c('A1')]);
  assert.deepStrictEqual(r.rows.map((x) => x.col), [0, 1, 0]);
  assert.notStrictEqual(r.rows[0].color, r.rows[1].color);
});

test('pai fora da lista vira aresta aberta até o fim', () => {
  const r = layout([c('X', 'Y')]);
  assert.strictEqual(r.edges.length, 1);
  assert.ok(r.edges[0].open && r.edges[0].toRow === 1);
});

test('colunas livres são reaproveitadas', () => {
  const r = layout([c('A', 'P'), c('B', 'Q'), c('P'), c('Q'), c('Z')]);
  assert.deepStrictEqual(r.rows.map((x) => x.col), [0, 1, 0, 1, 0]);
});
