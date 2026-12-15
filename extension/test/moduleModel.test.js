'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadCourse } = require('../src/course');
const { Progress } = require('../src/progress');
const { buildModel, githubModel } = require('../src/views/moduleModel');

const course = loadCourse(path.resolve(__dirname, '..', '..'));

/** A real Progress in a temporary folder; `saved` is what an earlier version left in progress.json. */
function withProgress(fn, saved) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-cards-'));
  const file = path.join(dir, 'progress.json');
  if (saved) fs.writeFileSync(file, JSON.stringify({ schemaVersion: 1, courseVersion: 'test', activeModule: null, modules: saved }));
  const p = new Progress(file, 'test');
  try {
    return fn(p);
  } finally {
    p.save();
    fs.rmSync(dir, { recursive: true });
  }
}

/** The cards as the sidebar shows them, by module id. */
function cards(p) {
  const model = buildModel({ course, progress: p, activeId: null, github: disconnected, theme: 'dark' });
  const byId = Object.fromEntries(model.parts.flatMap((x) => x.modules).map((x) => [x.id, x]));
  return { model, byId };
}

const passed = { ok: true, falhas: [], mensagens: [], at: '2026-12-15T10:00:00Z' };
const failed = { ok: false, falhas: [{ problema: 'O conflito ainda está no arquivo', dica: 'git status' }], mensagens: [], at: '2026-12-15T10:05:00Z' };

test('cartões: passar na verificação marca o desafio como verificado', () => withProgress((p) => {
  p.recordCheck('05-resolva-o-conflito', passed);
  const { model, byId } = cards(p);
  assert.strictEqual(byId['05-resolva-o-conflito'].status, 'verified');
  assert.strictEqual(model.verified, 1);
}));

test('cartões: uma verificação que falha depois de passar não tira o ✓', () => withProgress((p) => {
  p.recordCheck('05-resolva-o-conflito', passed);
  p.recordCheck('05-resolva-o-conflito', failed);
  const { model, byId } = cards(p);
  assert.strictEqual(byId['05-resolva-o-conflito'].status, 'verified');
  assert.strictEqual(model.verified, 1);
}));

test('cartões: uma verificação que falha antes de passar deixa o desafio em andamento', () => withProgress((p) => {
  p.recordCheck('05-resolva-o-conflito', failed);
  const { model, byId } = cards(p);
  assert.strictEqual(byId['05-resolva-o-conflito'].status, 'in-progress');
  assert.strictEqual(model.verified, 0);
}));

test('cartões: recomeçar tira o ✓; o desafio aberto continua em andamento', () => withProgress((p) => {
  p.recordCheck('05-resolva-o-conflito', passed);
  p.recordCheck('08-commit-cirurgico', passed);
  p.restart('05-resolva-o-conflito');
  p.restart('08-commit-cirurgico', { open: true });
  const { model, byId } = cards(p);
  assert.strictEqual(byId['05-resolva-o-conflito'].status, 'not-started');
  assert.strictEqual(byId['08-commit-cirurgico'].status, 'in-progress');
  assert.strictEqual(model.verified, 0);
  // Passing again after starting over verifies it again.
  p.recordCheck('05-resolva-o-conflito', passed);
  assert.strictEqual(cards(p).model.verified, 1);
}));

test('cartões: um módulo sem desafio nunca fica verificado, nem com o progresso de uma versão que o marcava como visto', () => withProgress((p) => {
  const model = buildModel({ course, progress: p, activeId: 'antes-de-comecar', github: disconnected, theme: 'dark' });
  const card = model.parts[0].modules.find((x) => x.id === 'antes-de-comecar');
  assert.strictEqual(card.status, 'not-started');
  assert.strictEqual(card.statusText, '');
  assert.doesNotMatch(card.label, /visto|verificado|concluído/);
  assert.strictEqual(model.parts[0].verified, 0);
}, {
  // Earlier versions recorded when the course opened on "Antes de começar" and showed it as seen.
  'antes-de-comecar': { currentSlide: 0, mode: 'lesson', exerciseStatus: 'not-started', completedAt: null, lastOpenedAt: '2026-12-15T09:00:00Z', checks: 0, answerViewed: false, graph: null },
}));

test('cartões: a parte conta os desafios verificados e o rótulo diz "verificado"', () => withProgress((p) => {
  p.recordCheck('00-configure-sua-identidade', passed);
  const { model, byId } = cards(p);
  const card = byId['00-configure-sua-identidade'];
  assert.strictEqual(card.statusText, 'verificado');
  assert.match(card.label, /verificado/);
  assert.doesNotMatch(card.label, /concluído|visto/);
  // Abertura has "Antes de começar" and the desafio 00: verifying 00 completes the part.
  assert.deepStrictEqual([model.parts[0].title, model.parts[0].verified, model.parts[0].total], ['Abertura', 1, 1]);
}));

test('cartões: progresso de uma versão anterior, em andamento depois de ter passado, não vira verificado', () => withProgress((p) => {
  const { model, byId } = cards(p);
  assert.strictEqual(byId['05-resolva-o-conflito'].status, 'in-progress');
  assert.strictEqual(byId['03-branch-de-funcionalidade'].status, 'verified');
  assert.strictEqual(model.verified, 1);
}, {
  // Earlier versions demoted a passed desafio on a later failure and forgot when it passed.
  '05-resolva-o-conflito': { currentSlide: 0, mode: 'exercise', exerciseStatus: 'in-progress', completedAt: null, lastOpenedAt: null, checks: 4, answerViewed: false, graph: null },
  '03-branch-de-funcionalidade': { currentSlide: 0, mode: 'exercise', exerciseStatus: 'completed', completedAt: '2026-12-14T15:00:00Z', lastOpenedAt: null, checks: 2, answerViewed: false, graph: null },
}));

/** In-memory stand-in for Progress. */
function progress(map = {}) {
  const data = {};
  return {
    get(id) {
      if (!data[id]) data[id] = { exerciseStatus: 'not-started', ...(map[id] || {}) };
      return data[id];
    },
  };
}

const disconnected = { state: 'disconnected', login: null, expiresAt: null };

test('cartões: todas as partes, na ordem, com todos os módulos', () => {
  const m = buildModel({ course, progress: progress(), activeId: null, github: disconnected, theme: 'dark' });
  const ids = m.parts.flatMap((p) => p.modules.map((x) => x.id));
  assert.deepStrictEqual(ids, course.modules.map((x) => x.id));
  assert.strictEqual(m.total, 17);
  assert.strictEqual(m.verified, 0);
  assert.deepStrictEqual(m.parts.map((p) => p.index), m.parts.map((_, i) => i));
  assert.strictEqual(m.theme, 'dark');
});

test('cartões: verificado, em andamento e aberto', () => {
  const p = progress({
    '03-branch-de-funcionalidade': { exerciseStatus: 'completed' },
    '04-caminhos-que-divergem': { exerciseStatus: 'in-progress' },
  });
  const m = buildModel({ course, progress: p, activeId: '04-caminhos-que-divergem', github: disconnected, theme: 'light' });
  const all = m.parts.flatMap((x) => x.modules);
  const byId = Object.fromEntries(all.map((x) => [x.id, x]));
  assert.strictEqual(byId['antes-de-comecar'].status, 'not-started');
  assert.strictEqual(byId['antes-de-comecar'].number, '');
  assert.strictEqual(byId['03-branch-de-funcionalidade'].status, 'verified');
  assert.strictEqual(byId['03-branch-de-funcionalidade'].number, '03');
  assert.strictEqual(byId['04-caminhos-que-divergem'].status, 'in-progress');
  assert.strictEqual(byId['04-caminhos-que-divergem'].active, true);
  assert.strictEqual(all.filter((x) => x.active).length, 1);
  assert.strictEqual(m.verified, 1);
  const branches = m.parts.find((x) => x.title === 'Branches');
  assert.deepStrictEqual([branches.verified, branches.total], [1, 2]);
});

test('cartões: o módulo pedido durante uma operação fica "a seguir"; o aberto nunca', () => {
  const byId = (m) => Object.fromEntries(m.parts.flatMap((x) => x.modules).map((x) => [x.id, x]));
  const open = '03-branch-de-funcionalidade';
  const next = byId(buildModel({ course, progress: progress(), activeId: open, waitingId: '08-commit-cirurgico', github: disconnected, theme: 'dark' }));
  assert.strictEqual(next['08-commit-cirurgico'].waiting, true);
  assert.match(next['08-commit-cirurgico'].label, /a seguir/);
  assert.deepStrictEqual(Object.values(next).filter((x) => x.waiting).map((x) => x.id), ['08-commit-cirurgico']);
  const same = byId(buildModel({ course, progress: progress(), activeId: open, waitingId: open, github: disconnected, theme: 'dark' }));
  assert.strictEqual(same[open].waiting, false);
  assert.doesNotMatch(same[open].label, /a seguir/);
  const none = byId(buildModel({ course, progress: progress(), activeId: open, github: disconnected, theme: 'dark' }));
  assert.ok(Object.values(none).every((x) => !x.waiting));
});

test('cartões: menu de contexto só nos módulos com pasta do desafio', () => {
  const m = buildModel({ course, progress: progress(), activeId: null, github: disconnected, theme: 'dark' });
  const byNum = Object.fromEntries(m.parts.flatMap((x) => x.modules).filter((x) => x.number).map((x) => [x.number, x]));
  assert.strictEqual(byNum['00'].section, 'module');
  assert.strictEqual(byNum['03'].section, 'module.lab');
  // Every pasta do desafio, the 16 included, is prepared by the course: all of them can be opened.
  for (const mod of course.modules) {
    const card = m.parts.flatMap((x) => x.modules).find((x) => x.id === mod.id);
    assert.strictEqual(card.section, mod.folder ? 'module.lab' : 'module', mod.id);
  }
  assert.ok(byNum['06'].internet);
  for (const x of Object.values(byNum)) assert.ok(x.label.includes(x.title));
});

test('cartões: Recomeçar só nos módulos com pasta do desafio', () => {
  const m = buildModel({ course, progress: progress(), activeId: null, github: disconnected, theme: 'dark' });
  const byId = Object.fromEntries(m.parts.flatMap((x) => x.modules).map((x) => [x.id, x]));
  assert.strictEqual(byId['antes-de-comecar'].canRestart, false);
  assert.strictEqual(byId['00-configure-sua-identidade'].canRestart, false);
  assert.strictEqual(byId['03-branch-de-funcionalidade'].canRestart, true);
  // 06 and 07 share a pasta do desafio: both can be restarted (and they restart together).
  assert.strictEqual(byId['06-primeiro-push'].canRestart, true);
  assert.strictEqual(byId['07-pull-request'].canRestart, true);
});

test('cabeçalhos das partes: só o tema, na ordem do curso', () => {
  const m = buildModel({ course, progress: progress(), activeId: null, github: disconnected, theme: 'dark' });
  const temas = ['Abertura', 'Fundamentos', 'Registrando mudanças', 'Branches', 'Conflitos', 'Pull requests',
    'Staging seletivo', 'Histórico', 'Desfazendo', 'Stash', 'Remotos'];
  assert.deepStrictEqual(m.parts.map((p) => p.title), temas);
  assert.deepStrictEqual(m.parts.map((p) => p.name), temas, 'a dica do cabeçalho');
});

test('seção do GitHub: cada estado da conexão tem título, detalhe e um botão', () => {
  const shown = (s) => { const g = githubModel(s); return [g.title, g.detail, g.action, g.actionLabel]; };
  assert.deepStrictEqual(shown(disconnected), ['GitHub', 'Desafios 06, 07 e 16', 'connect', 'Conectar']);
  assert.deepStrictEqual(shown({ state: 'authorizing', login: null, expiresAt: null }),
    ['Conectando…', 'autorize o curso no navegador', 'cancel', 'Cancelar']);
  const c = githubModel({ state: 'connected', login: 'aluna', expiresAt: Date.now() + 3600e3 });
  assert.deepStrictEqual([c.title, c.action, c.actionLabel], ['@aluna', 'disconnect', 'Desconectar']);
  assert.match(c.detail, /^conectado até /);
  assert.deepStrictEqual(shown({ state: 'connected', login: 'aluna', expiresAt: Date.now(), needsReconnect: true }),
    ['@aluna', 'o GitHub recusou o acesso: conecte de novo', 'connect', 'Reconectar']);
  assert.deepStrictEqual(shown({ state: 'expired', login: 'aluna', expiresAt: Date.now() - 1000 }),
    ['Conexão expirada', 'conecte de novo para publicar', 'connect', 'Conectar']);
});
