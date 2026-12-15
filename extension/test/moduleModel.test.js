'use strict';
const assert = require('assert');
const path = require('path');
const { loadCourse } = require('../src/course');
const { buildModel, formatMinutes, githubModel } = require('../src/views/moduleModel');

const course = loadCourse(path.resolve(__dirname, '..', '..'));

/** In-memory stand-in for Progress. */
function progress(map = {}) {
  const data = {};
  return {
    get(id) {
      if (!data[id]) data[id] = { exerciseStatus: 'not-started', lastOpenedAt: null, ...(map[id] || {}) };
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
  assert.strictEqual(m.done, 0);
  assert.deepStrictEqual(m.parts.map((p) => p.index), m.parts.map((_, i) => i));
  assert.strictEqual(m.theme, 'dark');
});

test('cartões: concluído, em andamento, aberto e o que falta', () => {
  const p = progress({
    'antes-de-comecar': { lastOpenedAt: '2026-12-15T10:00:00Z' },
    '03-branch-de-funcionalidade': { exerciseStatus: 'completed' },
    '04-caminhos-que-divergem': { exerciseStatus: 'in-progress' },
  });
  const m = buildModel({ course, progress: p, activeId: '04-caminhos-que-divergem', github: disconnected, theme: 'light' });
  const all = m.parts.flatMap((x) => x.modules);
  const byId = Object.fromEntries(all.map((x) => [x.id, x]));
  assert.strictEqual(byId['antes-de-comecar'].status, 'done');
  assert.strictEqual(byId['antes-de-comecar'].statusText, 'visto');
  assert.strictEqual(byId['antes-de-comecar'].number, '');
  assert.strictEqual(byId['03-branch-de-funcionalidade'].status, 'done');
  assert.strictEqual(byId['03-branch-de-funcionalidade'].number, '03');
  assert.strictEqual(byId['04-caminhos-que-divergem'].status, 'in-progress');
  assert.strictEqual(byId['04-caminhos-que-divergem'].active, true);
  assert.strictEqual(all.filter((x) => x.active).length, 1);
  assert.strictEqual(m.done, 1);
  const branches = m.parts.find((x) => x.title === 'Branches');
  assert.deepStrictEqual([branches.done, branches.total], [1, 2]);
  const left = course.modules.filter((x) => !['antes-de-comecar', '03-branch-de-funcionalidade'].includes(x.id))
    .reduce((s, x) => s + (x.duration || 0), 0);
  assert.strictEqual(m.remaining, formatMinutes(left));
});

test('cartões: menu de contexto só para laboratórios', () => {
  const m = buildModel({ course, progress: progress(), activeId: null, github: disconnected, theme: 'dark' });
  const byNum = Object.fromEntries(m.parts.flatMap((x) => x.modules).filter((x) => x.number).map((x) => [x.number, x]));
  assert.strictEqual(byNum['00'].section, 'module');
  assert.strictEqual(byNum['03'].section, 'module.lab');
  assert.ok(byNum['06'].internet);
  for (const x of Object.values(byNum)) assert.ok(x.label.includes(x.title));
});

test('cartões: Recomeçar só nos módulos com pasta do desafio', () => {
  const m = buildModel({ course, progress: progress(), activeId: null, github: disconnected, theme: 'dark' });
  const byId = Object.fromEntries(m.parts.flatMap((x) => x.modules).map((x) => [x.id, x]));
  assert.strictEqual(byId['antes-de-comecar'].canRestart, false);
  assert.strictEqual(byId['00-configure-sua-identidade'].canRestart, false);
  assert.strictEqual(byId['03-branch-de-funcionalidade'].canRestart, true);
  // 06 e 07 usam a mesma pasta do desafio: os dois podem recomeçar (e recomeçam juntos).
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

test('minutos', () => {
  assert.strictEqual(formatMinutes(98), '1 h 38 min');
  assert.strictEqual(formatMinutes(120), '2 h');
  assert.strictEqual(formatMinutes(7), '7 min');
  assert.strictEqual(formatMinutes(0), '');
});

test('cartão do GitHub em cada estado', () => {
  assert.strictEqual(githubModel({ state: 'unconfigured', login: null, expiresAt: null }).action, null);
  assert.strictEqual(githubModel(disconnected).actionLabel, 'Conectar');
  assert.strictEqual(githubModel({ state: 'authorizing', login: null, expiresAt: null }).action, 'cancel');
  const c = githubModel({ state: 'connected', login: 'aluna', expiresAt: Date.now() + 3600e3 });
  assert.deepStrictEqual([c.title, c.action], ['@aluna', 'disconnect']);
  assert.ok(c.detail.startsWith('conectado até'));
  assert.ok(githubModel({ state: 'connected', login: 'aluna', expiresAt: Date.now(), needsReconnect: true }).detail.includes('conecte de novo'));
});
