'use strict';

const assert = require('assert');
const path = require('path');
const { loadCourse, renderSlides } = require('../src/course');
const { classroomLinks } = require('../src/classroom');
const { buildModel } = require('../src/views/moduleModel');
const course = loadCourse(path.resolve(__dirname, '../..'));
const exercise = (n) => course.modules.find((m) => m.exercise === n);

test('primeiro acesso testa o terminal sem exigir repositório', () => {
  const [intro, ...lessons] = renderSlides(course.modules[0], (x) => x);
  assert.match(intro.html, /data-copy="git --version"/);
  assert.match(intro.html, /id="github-start"/);
  assert.doesNotMatch(intro.html, /Ctrl\+Alt\+J|▶|joinPicker/);
  assert.doesNotMatch(intro.html, /duration:|class="code example"/);
  assert.ok(lessons.some((s) => s.html.includes('class="code example"')));
});

test('aula em andamento oferece 00, pré-requisito de 07 sem exigir conexão', () => {
  const done = new Set();
  const progress = { get: (id) => ({ exerciseStatus: done.has(id) ? 'completed' : 'not-started' }) };
  const links = (n) => classroomLinks(course, progress, exercise(n));
  assert.strictEqual(links('00').identity, null);
  assert.strictEqual(links('04').identity, exercise('00').id);
  done.add(exercise('00').id);
  assert.strictEqual(links('04').identity, null);
  assert.strictEqual(links('07').previous.id, exercise('06').id);
  done.add(exercise('06').id);
  assert.strictEqual(links('07').previous, null);
  assert.deepStrictEqual(course.modules.filter((mod) => mod.github).map((m) => m.exercise), ['06', '07', '16']);
  const view = buildModel({ course, progress, github: { state: 'unconfigured' } });
  const cards = view.parts.flatMap((part) => part.modules);
  assert.strictEqual(view.verified, 2);
  assert.strictEqual(view.github.action, null);
  assert.deepStrictEqual(cards.filter((m) => m.optional).map((m) => m.number), ['09', '13', '15']);
  assert.deepStrictEqual(cards.filter((m) => m.internet).map((m) => m.number), ['06', '07', '16']);
  assert.doesNotMatch(exercise('16').lead, /\]\(https:/);
});

test('atalhos de aula também funcionam com foco no terminal', () => {
  const shortcuts = require('../package.json').contributes.keybindings;
  const skip = require('../settings/managed.json')['terminal.integrated.commandsToSkipShell'];
  for (const id of ['checkExercise', 'newFile', 'toggleGraph']) {
    assert.ok(shortcuts.some((k) => k.command === 'gitcourse.' + id), id);
    assert.ok(skip.includes('gitcourse.' + id), id);
  }
});

test('cada prática tem objetivo verificável, pergunta e comandos sem reset ou redirecionamentos de exemplo', () => {
  for (const m of course.modules.filter((x) => x.exercise)) {
    const task = renderSlides(m, (x) => x)[m.exerciseSlide];
    assert.match(task.html, /Clique em Verificar/, m.id);
    assert.match(task.html, /class="steps">\s*<ol>/, m.id);
    if (!m.github) assert.doesNotMatch(task.html + m.answer, /https?:\/\/|SEU-USUARIO/, m.id);
    assert.doesNotMatch(task.html + m.answer, /data-run|▶/, m.id);
    assert.match(m.question, /\?$/, m.id);
    assert.doesNotMatch(task.html, /data-copy="(?:reset\.sh|check\.sh|git commit"|[^"]*&lt;)/, m.id);
    assert.doesNotMatch(m.answer, /reset\.sh|\$USUARIO|^git commit$|^git .*<[a-z]/m, m.id);
  }
});

test('cada comando pode ser copiado separadamente, sem prompt nem saída', () => {
  for (const number of ['00', '01', '06', '07', '12', '16']) {
    const m = exercise(number);
    const html = renderSlides(m, (x) => x)[m.exerciseSlide].html;
    assert.strictEqual((html.match(/class="code-copy"/g) || []).length, (html.match(/class="line cmd"/g) || []).length, number);
    assert.doesNotMatch(html, /data-copy="\$ |data-copy="[^"]*\n/);
  }
});
test('o push e os dois PRs usam a conta do aluno no GitHub', () => {
  const task = (num) => {
    const m = exercise(num);
    return renderSlides(m, (s) => s)[m.exerciseSlide].html;
  };
  assert.match(task('06'), /gh repo create SEU-USUARIO\/REPO-DO-CURSO --private/);
  assert.match(task('07'), /gh pr merge mais-um-aprendizado --merge/);
  assert.match(task('16'), /gh pr create --repo fsilva-alt\/receitas-de-pizza/);
  assert.match(task('16'), /git clone https:\/\/github.com\/SEU-USUARIO\/receitas-de-pizza.git \./);
  for (const n of ['14', '15']) assert.match(task(n), /data-act="colleague"/);
});
