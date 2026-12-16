'use strict';
// What the slides and desafio panel shows of a módulo (src/panels/desafioPanel.js), at its interface:
// the módulo, its progress, the GitHub session, what runs, and the scripts' raw runs in; the view out.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadCourse } = require('../src/course');
const { Progress } = require('../src/progress');
const { DesafioPanel } = require('../src/panels/desafioPanel');

const course = loadCourse(path.resolve(__dirname, '..', '..'));
const desafio = (n) => course.modules.find((m) => m.exercise === n);

const disconnected = { state: 'disconnected', login: null, expiresAt: null, needsReconnect: false };
const connected = { state: 'connected', login: 'ana-dev', expiresAt: Date.parse('2026-12-16T10:00:00Z'), needsReconnect: false };
const expired = { state: 'expired', login: 'ana-dev', expiresAt: Date.parse('2026-12-14T10:00:00Z'), needsReconnect: false };
const rejected = { ...connected, needsReconnect: true };
const authorizing = { state: 'authorizing', login: null, expiresAt: null, needsReconnect: false };

/**
 * A panel over the real course, with its progress in a temporary file. `view(mod, now)` is what the
 * panel shows; `now` overrides the session (disconnected) and what runs (nothing).
 */
async function withPanel(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-panel-'));
  const file = path.join(dir, 'progress.json');
  const progress = new Progress(file, 'test');
  const logs = [];
  // The name of the GitHub repository of 06's pasta do desafio (labs.js), for 06 and 07.
  let repo;
  const repoName = (mod) => (mod.folder && mod.folder === desafio('06').folder ? repo : undefined);
  const panel = new DesafioPanel({ course, progress, repoName, log: (m) => logs.push(m) });
  const viewOf = (p) => (mod, now = {}) => p.view(mod, { session: disconnected, turn: { operation: null }, graphVisible: false, ...now });
  const view = viewOf(panel);
  /** The course opens: progress read from the file, nothing kept of an earlier session. */
  const open = () => viewOf(new DesafioPanel({ course, progress: new Progress(file, 'test'), repoName: () => undefined, log() {} }));
  /** The course closed and opened again. */
  const reopen = () => {
    progress.save();
    return open();
  };
  try {
    return await fn({ panel, progress, view, open, reopen, logs, file, setRepo: (/** @type {string} */ name) => { repo = name; } });
  } finally {
    progress.save();
    fs.rmSync(dir, { recursive: true });
  }
}

/** check.sh --json as it ends: its progress lines, then the JSON on the last line. */
const ran = (json, more = {}) => ({ code: json.ok ? 0 : 1, stdout: `Verificando...\n${JSON.stringify(json)}\n`, stderr: '', timedOut: false, ...more });
const passed = { ok: true, extra: '', falhas: [], mensagens: [] };
const twoProblems = {
  ok: false, extra: '', mensagens: [],
  falhas: [
    { problema: 'O conflito ainda está no arquivo', dica: 'git status' },
    { problema: 'Falta o commit do merge', dica: 'git commit' },
  ],
};

test('o painel se chama "Slides · NN" nos slides, "Desafio NN" no desafio e "Slides" num módulo sem desafio', () => withPanel(({ progress, view }) => {
  const m = desafio('03');
  assert.strictEqual(view(m).title, 'Slides · 03');
  progress.update(m.id, { mode: 'exercise' });
  assert.strictEqual(view(m).title, 'Desafio 03');
  assert.strictEqual(view(course.modules[0]).title, 'Slides');
}));

test('antes de verificar, só os passos; ao passar, a aprovação com o sinal para o professor', () => withPanel(({ panel, progress, view }) => {
  const m = desafio('00');
  assert.strictEqual(view(m).box, null);
  panel.checkEnded(m, ran({ ...passed, mensagens: ['Nome e e-mail configurados no Git do curso.'] }));
  assert.deepStrictEqual(view(m).box, {
    kind: 'approved', title: '✓ Desafio 00 verificado', signal: '00 OK', extra: false,
    messages: ['Nome e e-mail configurados no Git do curso.'], question: m.question, delivery: null,
  });
  assert.strictEqual(progress.get(m.id).exerciseStatus, 'completed');
  assert.strictEqual(view(m).verified, true);
}));

test('antes de passar, a falha mostra os pontos para ajustar, cada um com a dica; depois de passar, diz que o desafio foi verificado antes', () => withPanel(({ panel, progress, view }) => {
  const m = desafio('05');
  panel.checkEnded(m, ran({ ...twoProblems, falhas: twoProblems.falhas.slice(0, 1) }));
  assert.deepStrictEqual([view(m).box.kind, view(m).box.title, view(m).verified], ['problems', '1 ponto para ajustar', false]);
  assert.strictEqual(progress.get(m.id).exerciseStatus, 'in-progress');

  panel.checkEnded(m, ran(passed));
  panel.checkEnded(m, ran(twoProblems));
  const box = view(m).box;
  assert.strictEqual(box.title, 'Verificado antes. Agora: 2 pontos para ajustar');
  assert.deepStrictEqual(box.problems, [
    { problem: 'O conflito ainda está no arquivo', hint: 'git status', command: true },
    { problem: 'Falta o commit do merge', hint: 'git commit', command: true },
  ]);
  assert.deepStrictEqual(box.messages, []);
  assert.ok(!Number.isNaN(Date.parse(box.at)), 'a hora da verificação');
  assert.strictEqual(view(m).verified, true, 'uma falha não tira o ✓');
}));

test('sem a linha JSON, o painel mostra o que o check.sh disse: o stderr sem cores, senão a saída, senão o erro ou o código; o desafio não muda de estado', () => withPanel(({ panel, progress, view }) => {
  const m = desafio('04');
  const error = () => [view(m).box.kind, view(m).box.error];
  panel.checkEnded(m, { code: 2, stdout: 'Verificando...\n', stderr: '\x1b[31mcheck.sh: linha 3: git: comando não encontrado\x1b[0m\n', timedOut: false });
  assert.deepStrictEqual(error(), ['error', 'check.sh: linha 3: git: comando não encontrado']);
  panel.checkEnded(m, { code: 1, stdout: 'Verificando...\n{"ok": tru\n', stderr: '', timedOut: false });
  assert.deepStrictEqual(error(), ['error', 'Verificando...\n{"ok": tru']);
  panel.checkEnded(m, { code: null, stdout: '', stderr: '', timedOut: false, error: 'spawn bash.exe ENOENT' });
  assert.deepStrictEqual(error(), ['error', 'spawn bash.exe ENOENT']);
  panel.checkEnded(m, { code: 3, stdout: '', stderr: '', timedOut: false });
  assert.deepStrictEqual(error(), ['error', 'check.sh terminou com código 3']);
  assert.deepStrictEqual([progress.get(m.id).exerciseStatus, progress.get(m.id).checks], ['not-started', 4]);
}));

test('uma verificação que demorou demais mostra o erro, mesmo com uma linha JSON e num desafio verificado, que continua verificado', () => withPanel(({ panel, view }) => {
  for (const n of ['04', '05']) {
    const m = desafio(n);
    if (n === '05') panel.checkEnded(m, ran(passed));
    panel.checkEnded(m, ran(passed, { code: null, timedOut: true }));
    assert.deepStrictEqual(view(m).box, { kind: 'error', error: 'A verificação demorou demais. Tente de novo.' }, n);
    assert.strictEqual(view(m).verified, n === '05', n);
  }
}));

test('o stderr do check.sh ao lado da linha JSON não aparece no painel nem fica no progresso, que guarda só o que o painel de aprovação mostra', () => withPanel(async ({ panel, progress, view, file }) => {
  const m = desafio('06');
  const token = 'gho_16C7e42F292c6912E7710c838347Ae178B4a';
  panel.checkEnded(m, ran({ desafio: '06', titulo: 'primeiro-push', ...passed, mensagens: ['Nome e e-mail configurados no Git do curso.'] },
    { stderr: `remote: https://x-access-token:${token}@github.com/aluna/repo.git` }));
  panel.checkEnded(m, ran({ desafio: '06', titulo: 'primeiro-push', ok: false, extra: '', mensagens: [], falhas: [{ problema: 'O push não chegou ao GitHub', dica: 'git push -u origin main' }] },
    { stderr: `fatal: Authentication failed for 'https://${token}@github.com/'` }));
  assert.strictEqual(view(m).box.title, 'Verificado antes. Agora: 1 ponto para ajustar');
  assert.ok(!JSON.stringify(view(m)).includes(token));
  progress.save();
  assert.deepStrictEqual(new Progress(file, 'test').get(m.id).approval, { extra: false, messages: ['Nome e e-mail configurados no Git do curso.'] });
  const saved = fs.readFileSync(file, 'utf8');
  for (const leak of [token, 'x-access-token', 'fatal:', 'O push não chegou', '"titulo"']) assert.ok(!saved.includes(leak), leak);
}));

test('reabrir um desafio verificado depois de reiniciar o curso mostra o mesmo painel de aprovação', () => withPanel(({ panel, view, reopen }) => {
  const m = desafio('05');
  panel.checkEnded(m, ran({ ...passed, extra: 'ok' }));
  const fresh = view(m).box;
  assert.deepStrictEqual(reopen()(m).box, fresh);
  assert.deepStrictEqual([fresh.kind, fresh.title, fresh.signal, fresh.extra], ['approved', '✓ Desafio 05 verificado', '05 OK', true]);
}));

test('um desafio verificado por uma versão anterior, sem resultado guardado, abre com o painel de aprovação', () => withPanel(({ file, open }) => {
  const m = desafio('03');
  fs.writeFileSync(file, JSON.stringify({ schemaVersion: 1, courseVersion: 'test', activeModule: m.id, modules: {
    [m.id]: { currentSlide: 0, mode: 'exercise', exerciseStatus: 'completed', completedAt: '2026-12-14T15:00:00Z', lastOpenedAt: null, checks: 2, answerViewed: false, graph: null },
  } }));
  const box = open()(m).box;
  assert.deepStrictEqual([box.kind, box.title, box.signal, box.extra, box.messages], ['approved', '✓ Desafio 03 verificado', '03 OK', false, []]);
}));

test('um aviso vem antes da solução, que vem antes do resultado da verificação; Ver solução fecha o aviso, e Verificar fecha os dois e mostra "Verificando…" enquanto roda', () => withPanel(({ panel, view }) => {
  const m = desafio('03');
  const kind = (now) => view(m, now).box && view(m, now).box.kind;
  panel.checkEnded(m, ran(twoProblems));
  panel.showSolution(m);
  assert.strictEqual(kind(), 'solution');
  assert.match(view(m).box.html, /feature\/sobremesas/, 'a solução do gabarito');
  panel.say(m, 'Pasta do desafio recriada.');
  assert.deepStrictEqual(view(m).box, { kind: 'message', text: 'Pasta do desafio recriada.' });
  panel.dismiss(m);
  assert.strictEqual(kind(), 'solution');
  panel.hideSolution(m);
  assert.strictEqual(kind(), 'problems');

  panel.say(m, 'O colega publicou.');
  panel.showSolution(m);
  assert.strictEqual(kind(), 'solution');
  panel.hideSolution(m);
  assert.strictEqual(kind(), 'problems', 'o aviso já foi fechado');

  panel.showSolution(m);
  panel.say(m, 'O colega publicou.');
  panel.checkStarted(m);
  assert.strictEqual(kind({ turn: { operation: 'check' } }), 'checking');
  assert.strictEqual(kind(), 'problems');

  const intro = course.modules[0];
  panel.showSolution(intro);
  assert.strictEqual(view(intro).box, null, 'sem desafio, não há solução nem verificação');
}));

test('Recomeçar: o que o painel mostrava dos módulos que recomeçam some, também ao reabrir o curso; depois, uma falha não diz "verificado antes" e passar mostra a aprovação', () => withPanel(({ panel, progress, view, reopen }) => {
  const [m05, m06, m07] = ['05', '06', '07'].map(desafio);
  for (const m of [m05, m06, m07]) panel.checkEnded(m, ran(passed));
  panel.showSolution(m06);
  panel.say(m07, 'O colega publicou.');
  // 06 and 07 share a pasta do desafio: recreating it restarts both (labs.js).
  for (const m of [m06, m07]) progress.restart(m.id);
  panel.restarted([m06.id, m07.id]);
  for (const m of [m06, m07]) assert.deepStrictEqual([view(m).box, view(m).verified, reopen()(m).box], [null, false, null], m.id);
  assert.strictEqual(view(m05).box.title, '✓ Desafio 05 verificado', 'os outros módulos ficam como estavam');

  panel.checkEnded(m06, ran(twoProblems));
  assert.strictEqual(view(m06).box.title, '2 pontos para ajustar');
  panel.checkEnded(m06, ran(passed));
  assert.strictEqual(view(m06).box.title, '✓ Desafio 06 verificado');
}));

test('Verificar fica desativado nos desafios 06, 07 e 16 sem a conexão com o GitHub ativa; nos outros, não depende dela', () => withPanel(({ view }) => {
  const enabled = (n, session) => view(desafio(n), { session }).buttons.check.enabled;
  for (const n of ['06', '07', '16']) {
    for (const [name, session] of Object.entries({ disconnected, expired, rejected, authorizing })) assert.strictEqual(enabled(n, session), false, `${n} ${name}`);
    assert.strictEqual(enabled(n, connected), true, n);
  }
  for (const session of [disconnected, connected]) assert.strictEqual(enabled('03', session), true);
}));

test('enquanto algo roda, os botões do painel ficam desativados, e o que roda mostra que está rodando', () => withPanel(({ view }) => {
  const m = desafio('14'); // Verificar, Ver solução, Recomeçar and Simular o colega
  const buttons = (operation) => {
    const b = view(m, { turn: { operation } }).buttons;
    return {
      enabled: [b.check.enabled, b.solution.enabled, b.reset.enabled, b.colleague.enabled, b.others],
      running: [b.check.running, b.reset.running, b.colleague.running],
    };
  };
  assert.deepStrictEqual(buttons(null), { enabled: [true, true, true, true, true], running: [false, false, false] });
  for (const operation of ['prepare', 'check', 'reset', 'colleague', 'factoryReset']) {
    assert.deepStrictEqual(buttons(operation), {
      enabled: [false, false, false, false, false],
      running: [operation === 'check', operation === 'reset', operation === 'colleague'],
    }, operation);
  }
  // Only the buttons the módulo has: 00 has no pasta do desafio to recreate; a módulo without a desafio, none.
  const b00 = view(desafio('00')).buttons;
  assert.deepStrictEqual([!!b00.check, !!b00.solution, b00.reset, b00.colleague], [true, true, null, null]);
  const intro = view(course.modules[0]).buttons;
  assert.deepStrictEqual([intro.check, intro.solution, intro.reset, intro.colleague], [null, null, null, null]);
}));

test('o cartão do GitHub acompanha a sessão em qualquer módulo: Conectar, autorizando, conectado com a conta e o prazo, ou Reconectar', () => withPanel(({ view }) => {
  const card = (session) => view(course.modules[0], { session }).github.card;
  assert.deepStrictEqual(card(disconnected), { state: 'connect', login: null, expiresAt: null });
  assert.deepStrictEqual(card(authorizing), { state: 'authorizing', login: null, expiresAt: null });
  assert.deepStrictEqual(card(connected), { state: 'connected', login: 'ana-dev', expiresAt: connected.expiresAt });
  for (const session of [expired, rejected]) assert.strictEqual(card(session).state, 'reconnect');
}));

test('acima dos passos: o atalho para o 00 antes do primeiro commit e para o 06 antes do 07, até eles serem verificados, e o cartão do GitHub nos desafios que publicam, sem conexão; nada num desafio verificado que tem o que precisa', () => withPanel(({ panel, view }) => {
  const id = (n) => desafio(n).id;
  const guide = (n, session = disconnected) => view(desafio(n), { session }).guide;
  const none = { github: false, identity: null, previous: null };
  assert.deepStrictEqual(guide('00'), none);
  assert.deepStrictEqual(view(course.modules[0]).guide, none);
  assert.deepStrictEqual(guide('04'), { ...none, identity: id('00') });
  assert.deepStrictEqual(guide('07'), { github: true, identity: id('00'), previous: { id: id('06'), number: '06' } });
  assert.strictEqual(guide('07', connected).github, false);

  panel.checkEnded(desafio('04'), ran(passed));
  assert.deepStrictEqual(guide('04'), none, 'verificado: os atalhos são só sugestões');
  for (const n of ['00', '06']) panel.checkEnded(desafio(n), ran(passed));
  assert.deepStrictEqual(guide('05'), none);
  assert.deepStrictEqual(guide('07'), { ...none, github: true });

  panel.checkEnded(desafio('07'), ran(passed));
  assert.deepStrictEqual(guide('07'), { ...none, github: true }, 'verificado, mas sem a conexão que o desafio usa');
  assert.deepStrictEqual(guide('07', connected), none);
}));

test('SEU-USUARIO vira a conta conectada nos desafios que publicam no GitHub e REPO-DO-CURSO o repositório da pasta do 06, nos slides, nas dicas e na solução', () => withPanel(({ panel, view, setRepo }) => {
  const [m03, m06, m07] = ['03', '06', '07'].map(desafio);
  setRepo('gitcurso-0123abcd');
  assert.deepStrictEqual(view(m06).placeholders, { 'REPO-DO-CURSO': 'gitcurso-0123abcd' });
  assert.deepStrictEqual(view(m07, { session: connected }).placeholders, { 'SEU-USUARIO': 'ana-dev', 'REPO-DO-CURSO': 'gitcurso-0123abcd' });
  assert.deepStrictEqual(view(m06, { session: rejected }).placeholders, { 'REPO-DO-CURSO': 'gitcurso-0123abcd' });
  assert.deepStrictEqual(view(m03, { session: connected }).placeholders, {}, 'os outros desafios não usam a conta');
  // Only a login and a name that can go into the slides' HTML as they are.
  assert.deepStrictEqual(view(m06, { session: { ...connected, login: 'ana"><img src=x>' } }).placeholders, { 'REPO-DO-CURSO': 'gitcurso-0123abcd' });
  setRepo('<b>repo</b>');
  assert.deepStrictEqual(view(m06, { session: connected }).placeholders, { 'SEU-USUARIO': 'ana-dev' });
  setRepo('gitcurso-0123abcd');

  panel.checkEnded(m06, ran({ ok: false, extra: '', mensagens: [], falhas: [
    { problema: 'O remoto origin não aponta para o seu repositório', dica: 'git remote add origin https://github.com/SEU-USUARIO/REPO-DO-CURSO.git' },
  ] }));
  // A hint with SEU-USUARIO still in it is not a command to copy.
  assert.deepStrictEqual(view(m06).box.problems[0], {
    problem: 'O remoto origin não aponta para o seu repositório', hint: 'git remote add origin https://github.com/SEU-USUARIO/gitcurso-0123abcd.git', command: false,
  });
  assert.deepStrictEqual(view(m06, { session: connected }).box.problems[0].hint, 'git remote add origin https://github.com/ana-dev/gitcurso-0123abcd.git');
  assert.strictEqual(view(m06, { session: connected }).box.problems[0].command, true);

  panel.showSolution(m06);
  const html = view(m06, { session: connected }).box.html;
  assert.match(html, /gh repo create ana-dev\/gitcurso-0123abcd --private/);
  assert.doesNotMatch(html, /SEU-USUARIO|REPO-DO-CURSO/);
  assert.match(view(m06).box.html, /SEU-USUARIO\/gitcurso-0123abcd/, 'sem conexão, só o repositório');
}));

test('a aprovação traz a pergunta do desafio e, no 16, a entrega do pull request; o próximo módulo fica na aprovação e no fim dos slides', () => withPanel(({ panel, view }) => {
  const [m05, m16] = ['05', '16'].map(desafio);
  for (const m of [m05, m16]) panel.checkEnded(m, ran(passed));
  assert.deepStrictEqual([view(m16).box.question, view(m16).box.delivery], [m16.question, 'Mostre ao professor o link do pull request no GitHub.']);
  assert.deepStrictEqual([view(m05).box.question, view(m05).box.delivery], [m05.question, null]);
  assert.match(m05.question, /\?$/);

  const after05 = course.modules[m05.order + 1];
  assert.deepStrictEqual(view(m05).next, { id: after05.id, title: `${after05.exercise} · ${after05.title}` });
  assert.strictEqual(view(course.modules[course.modules.length - 1]).next, null);
}));

test('os slides: o modo, o slide em que o aluno está (o último, se o módulo encolheu) e o grafo', () => withPanel(({ progress, view }) => {
  const m = desafio('03');
  assert.deepStrictEqual([view(m).mode, view(m).slide, view(m).graphVisible], ['lesson', 0, false]);
  progress.update(m.id, { mode: 'exercise', currentSlide: 99 });
  assert.deepStrictEqual([view(m, { graphVisible: true }).mode, view(m).slide, view(m, { graphVisible: true }).graphVisible], ['exercise', m.slides.length - 1, true]);
}));

test('Simular o colega: o painel diz o que o colega.sh disse, sem cores, ou só se ele publicou; o log do curso registra cada script', () => withPanel(({ panel, view, logs }) => {
  const m = desafio('14');
  const message = () => view(m).box && view(m).box.kind === 'message' && view(m).box.text;
  panel.colleagueEnded(m, { code: 0, stdout: '\x1b[32mO colega publicou dois commits.\x1b[0m\n', stderr: '', timedOut: false });
  assert.strictEqual(message(), 'O colega publicou dois commits.');
  panel.colleagueEnded(m, { code: 1, stdout: '', stderr: 'fatal: o remoto recusou\n', timedOut: false });
  assert.strictEqual(message(), 'fatal: o remoto recusou');
  panel.colleagueEnded(m, { code: 0, stdout: '', stderr: '', timedOut: false });
  assert.strictEqual(message(), 'O colega publicou.');
  panel.colleagueEnded(m, { code: 1, stdout: '\n', stderr: '', timedOut: false });
  assert.strictEqual(message(), 'O colega não conseguiu publicar.');

  panel.checkEnded(m, ran(twoProblems));
  panel.checkEnded(m, ran(passed, { timedOut: true }));
  assert.deepStrictEqual(logs, [
    'colega.sh 14: exit 0\nO colega publicou dois commits.', 'colega.sh 14: exit 1\nfatal: o remoto recusou', 'colega.sh 14: exit 0\n', 'colega.sh 14: exit 1\n',
    'check 14: 2 falha(s)', 'check 14: 0 falha(s) (A verificação demorou demais. Tente de novo.)',
  ]);
}));

// ------------------------------------------------------------------ the controller and the panel

const { requireWithStubs } = require('./stubs');
const { ModuleTerminals } = require('../src/moduleTerminals');
const { fakeTerminals } = require('./fakeTerminals');
const { fakeTabs } = require('./fakeTabs');
const { CourseTabs } = require('../src/courseTabs');

/**
 * The controller with VS Code stubbed and the real panel, labs and terminals (with the fake
 * adapter): 03 (with a solution), and 06 and 07 sharing a pasta do desafio and publishing to
 * GitHub. The slides panel is visible: `shown()` is the last state it was sent. Each script
 * answers with the next run queued for it in `runs`.
 */
async function withController(fn) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-panel-c-'));
  const slides = [{ source: '# Slide', title: 'Slide' }, { source: '## O desafio', title: 'O desafio', isExercise: true }];
  const modules = [{ id: 'intro' }, ...['03', '06', '07'].map((n) => ({
    id: n, exercise: n, folder: n === '03' ? '03-lab' : '06-lab', github: n !== '03', check: 'auto', question: 'Por quê?',
    answer: n === '03' ? '```bash\ngit switch -c feature/sobremesas\n```' : null,
  }))].map((m, order) => ({ order, part: 'Parte', title: `Módulo ${m.id}`, slides, exerciseSlide: 1, open: [], dir: home, file: path.join(home, `${m.id}.md`), check: 'none', ...m }));
  const paths = { home, labs: path.join(home, 'labs'), backups: path.join(home, 'backups'), version: 'test' };
  const progress = new Progress(path.join(home, 'state.json'), 'test');
  const runs = { 'check.sh': [], 'reset.sh': [] };
  const ran = [];
  const warnings = [];
  const vscode = {
    ViewColumn: { One: 1, Two: 2, Three: 3 },
    window: {
      // Recomeçar is confirmed; any other warning is closed.
      showWarningMessage: async (message, ...rest) => { warnings.push(message); return rest.includes('Recomeçar') ? 'Recomeçar' : undefined; },
      showInformationMessage: async () => undefined,
      showErrorMessage: async () => undefined,
      withProgress: (_, task) => task({ report() {} }, { onCancellationRequested() {} }),
    },
    ProgressLocation: { Notification: 15 },
    workspace: { getConfiguration: () => ({ get: () => undefined }) },
    commands: { executeCommand: async () => undefined },
  };
  const [{ Controller }] = requireWithStubs({
    vscode,
    './settings': { applySettings: async () => {} },
    './shell': {
      runScript: async (_, script, args, opts = {}) => {
        ran.push({ script, args, env: opts.extraEnv });
        return (runs[script] || []).shift() || { code: 0, stdout: '', stderr: '', timedOut: false };
      },
    },
  }, ['../src/controller'], ['../src/labs', '../src/layout']);
  for (const folder of ['03-lab', '06-lab']) {
    fs.mkdirSync(path.join(paths.labs, folder), { recursive: true });
    fs.writeFileSync(path.join(paths.labs, folder, 'README.md'), 'lab');
  }
  const c = new Controller({ paths, course: { modules }, progress, log() {} });
  c.terminals = new ModuleTerminals(paths.labs, fakeTerminals().io, { settleMs: 0 });
  let session = disconnected;
  c.session = /** @type {any} */ ({ snapshot: () => session });
  const states = [];
  c.lesson = /** @type {any} */ ({
    visible: true, moduleSent: null, show() {}, assetUri: (f) => f,
    update(moduleMessage, state) { if (moduleMessage) this.moduleSent = moduleMessage.key; states.push(state); },
  });
  c.graph = /** @type {any} */ ({ setDir() {}, show() {}, close() {}, refreshSoon() {} });
  c.fileTree = /** @type {any} */ ({ show() {} });
  c.tabs = new CourseTabs(fakeTabs().io, () => ({ labDir: c.labPath(c.activeModule), gitconfig: null }));
  c.moduleCards = /** @type {any} */ ({ refresh() {} });
  c.saveWork = async () => true;
  c.closeFileTabs = async () => true;
  try {
    await fn({
      c, runs, ran, warnings, states,
      shown: () => states[states.length - 1],
      connect: (/** @type {any} */ s) => { session = s; c.onSessionChange(); },
    });
  } finally {
    progress.save();
    fs.rmSync(home, { recursive: true });
  }
}

const checkRun = (json) => ({ code: json.ok ? 0 : 1, stdout: `${JSON.stringify(json)}\n`, stderr: '', timedOut: false });

test('pelo controller: o painel mostra Verificar rodando e o resultado, a solução, o aviso de Recomeçar, que limpa o resto, e a aprovação depois', () => withController(async ({ c, runs, states, shown }) => {
  await c.requestModule('03', { mode: 'exercise' });
  assert.deepStrictEqual([shown().title, shown().box], ['Desafio 03', null]);

  runs['check.sh'].push(checkRun(twoProblems));
  const before = states.length;
  await c.check();
  assert.ok(states.slice(before).some((s) => s.box && s.box.kind === 'checking' && s.buttons.check.running && !s.buttons.reset.enabled), 'Verificando…');
  assert.deepStrictEqual([shown().box.kind, shown().box.title, shown().buttons.check.enabled], ['problems', '2 pontos para ajustar', true]);

  await c.onLessonMessage({ type: 'answer', moduleId: '03' });
  assert.deepStrictEqual([shown().box.kind, shown().buttons.solution.shown], ['solution', true]);
  assert.match(shown().box.html, /feature\/sobremesas/);

  await c.onLessonMessage({ type: 'reset', moduleId: '03' });
  assert.strictEqual(shown().box.kind, 'message');
  assert.match(shown().box.text, /^Pasta do desafio recriada\. Cópia do anterior: /);
  await c.onLessonMessage({ type: 'dismissMessage', moduleId: '03' });
  assert.strictEqual(shown().box, null, 'a verificação e a solução da pasta anterior somem');

  runs['check.sh'].push(checkRun(passed));
  await c.check();
  assert.strictEqual(shown().box.title, '✓ Desafio 03 verificado');
  assert.strictEqual(shown().verified, true);
}));

test('pelo controller: a solução fecha ao voltar aos slides e ao trocar de módulo', () => withController(async ({ c, shown }) => {
  await c.requestModule('03', { mode: 'exercise' });
  c.showAnswer();
  assert.strictEqual(shown().box.kind, 'solution');
  await c.backToLesson();
  await c.startExercise();
  assert.strictEqual(shown().box, null);
  c.showAnswer();
  await c.requestModule('06');
  await c.requestModule('03');
  assert.strictEqual(shown().box, null);
}));

test('pelo controller: Verificar no 06 sem o GitHub avisa e não roda o check.sh; conectado, o check.sh recebe o login e os slides, a conta e o repositório', () => withController(async ({ c, runs, ran, warnings, shown, connect }) => {
  await c.requestModule('06', { mode: 'exercise' });
  assert.deepStrictEqual([shown().buttons.check.enabled, shown().guide.github], [false, true]);
  await c.check();
  assert.deepStrictEqual(warnings, ['Conecte o GitHub para verificar este desafio.']);
  assert.ok(!ran.some((r) => r.script === 'check.sh'));

  connect({ state: 'connected', login: 'ana-dev', expiresAt: Date.now() + 3600e3, needsReconnect: false });
  assert.deepStrictEqual([shown().buttons.check.enabled, shown().guide.github], [true, false]);
  assert.strictEqual(shown().placeholders['SEU-USUARIO'], 'ana-dev');
  assert.match(shown().placeholders['REPO-DO-CURSO'], /^gitcurso-[a-f0-9]{8}$/);
  runs['check.sh'].push(checkRun(passed));
  await c.check();
  const check = ran.find((r) => r.script === 'check.sh');
  assert.deepStrictEqual([check.args, check.env.GITCOURSE_GITHUB_LOGIN], [['--json', '06'], 'ana-dev']);
  assert.strictEqual(shown().box.title, '✓ Desafio 06 verificado');
}));
