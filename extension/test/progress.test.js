'use strict';
const fs = require('fs');
const assert = require('assert');
const path = require('path');
const os = require('os');
const { Progress } = require('../src/progress');
const { checkFeedback, checkRecord } = require('../src/panels/checkFeedback');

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

/** A Progress saved to a temporary folder; `reopen()` reads it back as the next start of the course does. */
function withSavedProgress(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-state-'));
  const file = path.join(dir, 'progress.json');
  const p = new Progress(file, '1.1.0');
  const reopen = () => { p.save(); return new Progress(file, '1.1.0'); };
  try {
    return fn(p, reopen, file);
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
}

/** What check.sh --json answered, plus what the controller adds; recorded as the controller does, through checkRecord. */
const passedWithExtra = {
  desafio: '05', titulo: 'resolva-o-conflito', ok: true, extra: 'ok', falhas: [], mensagens: [],
  at: '2026-12-15T10:00:00Z', stderr: '',
};

test('reabrir um desafio verificado depois de reiniciar o curso mostra o mesmo painel de aprovação', () => withSavedProgress((p, reopen) => {
  p.recordCheck('05', checkRecord(passedWithExtra));
  const fresh = checkFeedback({ exercise: '05', progress: p.get('05'), result: passedWithExtra });
  const reopened = checkFeedback({ exercise: '05', progress: reopen().get('05'), result: null });
  assert.deepStrictEqual(reopened, fresh);
  assert.strictEqual(reopened.kind, 'approved');
  assert.strictEqual(reopened.title, '✓ Desafio 05 verificado');
  assert.strictEqual(reopened.signal, '05 OK');
  assert.strictEqual(reopened.extra, true);
}));

test('um desafio verificado por uma versão anterior, sem resultado guardado, abre com o painel de aprovação', () => withSavedProgress((p, reopen, file) => {
  fs.writeFileSync(file, JSON.stringify({ schemaVersion: 1, courseVersion: '1.1.0', activeModule: '03', modules: {
    '03': { currentSlide: 0, mode: 'exercise', exerciseStatus: 'completed', completedAt: '2026-12-14T15:00:00Z', lastOpenedAt: null, checks: 2, answerViewed: false, graph: null },
  } }));
  const feedback = checkFeedback({ exercise: '03', progress: new Progress(file, '1.1.0').get('03'), result: null });
  assert.strictEqual(feedback.kind, 'approved');
  assert.strictEqual(feedback.title, '✓ Desafio 03 verificado');
  assert.strictEqual(feedback.signal, '03 OK');
  assert.strictEqual(feedback.extra, false);
  assert.deepStrictEqual(feedback.messages, []);
}));

test('recomeçar apaga o resultado guardado: o desafio volta a mostrar só os passos', () => withSavedProgress((p, reopen) => {
  p.recordCheck('05', checkRecord(passedWithExtra));
  p.recordCheck('08', checkRecord(passedWithExtra));
  p.restart('05', { open: true });
  p.restart('08');
  const again = reopen();
  for (const id of ['05', '08']) {
    assert.strictEqual(checkFeedback({ exercise: id, progress: again.get(id), result: null }), null);
    assert.strictEqual(again.get(id).approval ?? null, null);
  }
}));

test('o resultado guardado tem só o que o painel mostra: nem token, nem saída do terminal', () => withSavedProgress((p, reopen, file) => {
  const token = 'gho_16C7e42F292c6912E7710c838347Ae178B4a';
  p.recordCheck('06', checkRecord({
    desafio: '06', titulo: 'primeiro-push', ok: true, extra: '', falhas: [], mensagens: ['Nome e e-mail configurados no Git do curso.'],
    at: '2026-12-15T10:00:00Z', stderr: `remote: https://x-access-token:${token}@github.com/aluna/repo.git`,
  }));
  p.recordCheck('06', checkRecord({
    desafio: '06', titulo: 'primeiro-push', ok: false, extra: '', falhas: [{ problema: 'O push não chegou ao GitHub', dica: 'git push -u origin main' }],
    mensagens: [], at: '2026-12-15T10:05:00Z', stderr: `fatal: Authentication failed for 'https://${token}@github.com/'`,
  }));
  assert.deepStrictEqual(reopen().get('06').approval, { extra: false, messages: ['Nome e e-mail configurados no Git do curso.'] });
  const saved = fs.readFileSync(file, 'utf8');
  for (const leak of [token, 'x-access-token', 'fatal:', 'O push não chegou', 'primeiro-push']) assert.ok(!saved.includes(leak), leak);
}));
