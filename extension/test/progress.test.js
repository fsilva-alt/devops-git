'use strict';
const fs = require('fs');
const assert = require('assert');
const path = require('path');
const os = require('os');
const { Progress } = require('../src/progress');

test('reabre no mesmo slide, arquivo e módulo sem misturar versões', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-state-'));
  const file = path.join(dir, 'progress.json');
  const p = new Progress(file, '1.1.0');
  p.active = '07';
  p.update('06', { exerciseStatus: 'completed' });
  p.update('07', { lastFile: 'aprendizados.md', mode: 'exercise', currentSlide: 1 });
  p.save();
  const again = new Progress(file, '1.1.0');
  assert.strictEqual(again.active, '07');
  assert.strictEqual(again.get('06').exerciseStatus, 'completed');
  assert.deepStrictEqual(again.get('07'), p.get('07'));
  const other = new Progress(file, '1.2.0');
  assert.strictEqual(other.active, null);
  assert.strictEqual(other.get('06').exerciseStatus, 'not-started');
  // A truncated file can still be recovered from the previous atomic snapshot.
  again.save();
  fs.writeFileSync(file, '{');
  assert.strictEqual(new Progress(file, '1.1.0').get('07').currentSlide, 1);
  fs.rmSync(dir, { recursive: true });
});

test('o progresso não guarda se a solução foi vista nem quando o módulo foi aberto', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-state-'));
  const file = path.join(dir, 'progress.json');
  try {
    const p = new Progress(file, '1.1.0');
    p.get('antes-de-comecar');
    p.recordCheck('03-branch-de-funcionalidade', { ok: true, at: '2026-12-15T10:00:00Z' });
    p.restart('03-branch-de-funcionalidade', { open: true });
    p.save();
    const saved = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(saved, /answerViewed|lastOpenedAt/);
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
});

test('um progresso de uma versão anterior, que guardava a solução vista e a última abertura, continua abrindo', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-state-'));
  const file = path.join(dir, 'progress.json');
  fs.writeFileSync(file, JSON.stringify({
    schemaVersion: 1, courseVersion: '1.1.0', activeModule: '05-resolva-o-conflito',
    modules: {
      '05-resolva-o-conflito': {
        currentSlide: 3, mode: 'exercise', exerciseStatus: 'completed', completedAt: '2026-12-14T15:00:00Z',
        lastOpenedAt: '2026-12-14T14:50:00Z', checks: 2, answerViewed: true, graph: true, lastFile: 'receita.md',
      },
    },
  }));
  try {
    const p = new Progress(file, '1.1.0');
    assert.strictEqual(p.active, '05-resolva-o-conflito');
    const saved = p.get('05-resolva-o-conflito');
    assert.deepStrictEqual(
      [saved.mode, saved.currentSlide, saved.exerciseStatus, saved.completedAt, saved.checks, saved.graph, saved.lastFile],
      ['exercise', 3, 'completed', '2026-12-14T15:00:00Z', 2, true, 'receita.md'],
    );
    p.restart('05-resolva-o-conflito');
    assert.deepStrictEqual([saved.exerciseStatus, saved.currentSlide, saved.checks], ['not-started', 0, 0]);
    p.save();
    assert.strictEqual(new Progress(file, '1.1.0').get('05-resolva-o-conflito').exerciseStatus, 'not-started');
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
});

test('recomeçar apaga a aprovação guardada: depois de reabrir, o desafio não está verificado nem tem o que o painel de aprovação mostrava', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-state-'));
  const file = path.join(dir, 'progress.json');
  try {
    const p = new Progress(file, '1.1.0');
    // What desafioPanel.js records of a passing Verificar.
    const passed = { ok: true, at: '2026-12-15T10:00:00Z', approval: { extra: true, messages: [] } };
    p.recordCheck('05', passed);
    p.recordCheck('08', passed);
    p.restart('05', { open: true });
    p.restart('08');
    p.save();
    const again = new Progress(file, '1.1.0');
    assert.deepStrictEqual(['05', '08'].map((id) => [again.get(id).exerciseStatus, again.get(id).approval ?? null]), [['in-progress', null], ['not-started', null]]);
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
});
