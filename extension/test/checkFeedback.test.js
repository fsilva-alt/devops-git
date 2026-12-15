'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Progress } = require('../src/progress');
const { checkFeedback, checkRecord } = require('../src/panels/checkFeedback');

/** Verificar as the controller runs it: the result is recorded, then the panel shows it. */
function withProgress(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-feedback-'));
  const p = new Progress(path.join(dir, 'progress.json'), 'test');
  const verify = (exercise, result) => {
    p.recordCheck(exercise, checkRecord(result));
    return checkFeedback({ exercise, progress: p.get(exercise), result });
  };
  try {
    return fn(verify, p);
  } finally {
    p.save();
    fs.rmSync(dir, { recursive: true });
  }
}

const passed = { ok: true, extra: '', falhas: [], mensagens: [], at: '2026-12-15T10:00:00Z' };
const twoProblems = {
  ok: false, extra: '', mensagens: [], at: '2026-12-15T10:05:00Z',
  falhas: [
    { problema: 'O conflito ainda está no arquivo', dica: 'git status' },
    { problema: 'Falta o commit do merge', dica: 'git commit' },
  ],
};

test('painel: antes de verificar, só os passos; ao passar, a aprovação com o sinal para o professor', () => withProgress((verify, p) => {
  assert.strictEqual(checkFeedback({ exercise: '00', progress: p.get('00'), result: null }), null);
  const f = verify('00', { ...passed, mensagens: ['Nome e e-mail configurados no Git do curso.'] });
  assert.deepStrictEqual(f, {
    kind: 'approved', title: '✓ Desafio 00 verificado', signal: '00 OK', extra: false,
    messages: ['Nome e e-mail configurados no Git do curso.'],
  });
}));

test('painel: uma verificação que falha num desafio verificado diz que ele foi verificado antes', () => withProgress((verify) => {
  verify('05', passed);
  const f = verify('05', twoProblems);
  assert.strictEqual(f.kind, 'problems');
  assert.strictEqual(f.title, 'Verificado antes. Agora: 2 pontos para ajustar');
  assert.deepStrictEqual(f.problems, twoProblems.falhas);
}));

test('painel: antes de passar, a falha mostra só os pontos para ajustar', () => withProgress((verify) => {
  const f = verify('05', { ...twoProblems, falhas: twoProblems.falhas.slice(0, 1) });
  assert.strictEqual(f.kind, 'problems');
  assert.strictEqual(f.title, '1 ponto para ajustar');
}));

test('painel: uma verificação que não conseguiu rodar mostra o erro, mesmo num desafio verificado', () => withProgress((verify) => {
  const timedOut = { ok: false, falhas: [], mensagens: [], error: 'A verificação demorou demais. Tente de novo.', at: '2026-12-15T10:10:00Z' };
  for (const id of ['04', '05']) {
    if (id === '05') verify(id, passed);
    const f = verify(id, timedOut);
    assert.deepStrictEqual([f.kind, f.error], ['error', 'A verificação demorou demais. Tente de novo.']);
  }
}));
