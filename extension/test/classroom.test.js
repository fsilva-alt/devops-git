'use strict';

const assert = require('assert');
const path = require('path');
const { loadCourse, renderSlides } = require('../src/course');
const { buildModel } = require('../src/views/moduleModel');
const course = loadCourse(path.resolve(__dirname, '../..'));
const exercise = (n) => course.modules.find((m) => m.exercise === n);
/** The HTML of the desafio's slide, the one with the steps. */
const taskHtml = (number) => {
  const m = exercise(number);
  return renderSlides(m, (x) => x)[m.exerciseSlide].html;
};

// In 06, 07 and 16 the step links to the GitHub page; the `gh` commands sit only in the
// collapsed "Prefere o terminal?" block, inside the same step as the link.
const TERMINAL = /<details class="details details-details"><summary><span>Prefere o terminal\?<\/span><\/summary>[\s\S]*?<\/details>/g;
/** The text of the collapsed "Prefere o terminal?" blocks in `html`. */
const terminal = (html) => (html.match(TERMINAL) || []).join('\n');
/** The number (from 1) and the HTML of the first step whose HTML contains `text`. */
const stepWith = (html, text) => {
  const steps = [...html.matchAll(/<li>((?:(?!<\/li>)[\s\S])*)<\/li>/g)].map((li) => li[1]);
  const index = steps.findIndex((li) => li.includes(text));
  return { number: index + 1, html: steps[index] || '' };
};

test('primeiro acesso testa o terminal sem exigir repositório', () => {
  const [intro, ...lessons] = renderSlides(course.modules[0], (x) => x);
  assert.match(intro.html, /data-copy="git --version"/);
  assert.match(intro.html, /id="github-start"/);
  assert.doesNotMatch(intro.html, /Ctrl\+Alt\+J|▶|joinPicker/);
  assert.doesNotMatch(intro.html, /duration:|class="code example"/);
  assert.ok(lessons.some((s) => s.html.includes('class="code example"')));
});

// The shortcuts to 00 and to 06 before 07 are the desafio panel's (desafioPanel.test.js).
test('na lista de módulos, os verificados contam; 06, 07 e 16 usam a internet e 09, 13 e 15 são opcionais', () => {
  const done = new Set([exercise('00').id, exercise('06').id]);
  const progress = { get: (id) => ({ exerciseStatus: done.has(id) ? 'completed' : 'not-started' }) };
  assert.deepStrictEqual(course.modules.filter((mod) => mod.github).map((m) => m.exercise), ['06', '07', '16']);
  const view = buildModel({ course, progress, github: { state: 'disconnected' } });
  const cards = view.parts.flatMap((part) => part.modules);
  assert.strictEqual(view.verified, 2);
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
    assert.doesNotMatch(task.html, /data-copy="(?:reset\.sh|check\.sh|[^"]*&lt;)/, m.id);
    // A bare `git commit` opens the editor: only where the desafio says what to do in that tab
    // (concluding a merge, whose message comes ready).
    if (/data-copy="git commit"/.test(task.html)) assert.match(task.html, /Usar esta mensagem/, m.id);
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

test('no 06, o repositório é criado no site do GitHub', () => {
  const html = taskHtml('06');
  // GitHub's new repository page, with the name and Private filled in.
  const step = stepWith(html, 'href="https://github.com/new?owner=@me&amp;name=REPO-DO-CURSO&amp;visibility=private"');
  assert.strictEqual(step.number, 3, 'o link do novo repositório fica no passo 3');
  assert.match(step.html, /<strong>Create repository<\/strong>/);
  assert.match(terminal(step.html), /gh repo create SEU-USUARIO\/REPO-DO-CURSO --private/);
  assert.match(terminal(step.html), /conexão com o GitHub/);
  assert.doesNotMatch(html.replace(TERMINAL, ''), /gh repo create/);
});

test('no 07, o pull request é aberto, revisado e aceito no site do GitHub', () => {
  const html = taskHtml('07');
  // GitHub's compare page for a pull request, with the title and body filled in.
  const step = stepWith(html, 'href="https://github.com/SEU-USUARIO/REPO-DO-CURSO/compare/main...mais-um-aprendizado'
    + '?quick_pull=1&amp;title=Mais+um+aprendizado&amp;body=Acrescenta+uma+linha+%C3%A0+lista."');
  assert.strictEqual(step.number, 3, 'o link do pull request fica no passo 3');
  const browser = step.html.replace(TERMINAL, '');
  for (const button of ['Create pull request', 'Files changed', 'Create a merge commit', 'Merge pull request', 'Confirm merge']) {
    assert.ok(browser.includes(`<strong>${button}</strong>`), button);
  }
  assert.match(browser, /<strong>Compare &amp; pull request<\/strong>[\s\S]*<code>Mais um aprendizado<\/code>[\s\S]*<code>Acrescenta uma linha à lista\.<\/code>/,
    'o banner abre o formulário vazio: o passo dá o título e a descrição');
  assert.match(terminal(step.html), /gh pr create --base main --head mais-um-aprendizado --title &quot;Mais um aprendizado&quot;/);
  assert.match(terminal(step.html), /gh pr diff mais-um-aprendizado/);
  assert.match(terminal(step.html), /gh pr merge mais-um-aprendizado --merge/);
  assert.match(terminal(step.html), /conexão com o GitHub/);
  assert.doesNotMatch(html.replace(TERMINAL, ''), /gh pr /);
});

test('no desafio 16, o pull request do fork abre pelo navegador e o gh pr create fica em "Prefere o terminal?"', () => {
  const html = taskHtml('16');
  // GitHub's compare page for a pull request from a fork, with the title and body filled in.
  const step = stepWith(html, 'href="https://github.com/fsilva-alt/receitas-de-pizza/compare/main...SEU-USUARIO:minha-pizza'
    + '?quick_pull=1&amp;title=Minha+receita+de+pizza&amp;body=Receita+da+aula+de+Git."');
  assert.strictEqual(step.number, 7, 'o link do pull request fica no passo 7');
  const browser = step.html.replace(TERMINAL, '');
  assert.match(browser, /data-copy="git diff upstream\/main\.\.\.HEAD -- pizza\.md"[\s\S]*href="/, 'confere a receita antes de abrir o pull request');
  assert.match(browser, /<strong>Create pull request<\/strong>/);
  assert.match(browser, /<strong>público<\/strong>/);
  assert.match(browser, /<strong>Compare &amp; pull request<\/strong>[\s\S]*<code>Minha receita de pizza<\/code>[\s\S]*<code>Receita da aula de Git\.<\/code>/,
    'o banner abre o formulário vazio: o passo dá o título e a descrição');
  assert.match(browser, /push atualiza a proposta/);
  assert.match(terminal(step.html), /conexão com o GitHub/);
  assert.match(terminal(step.html), /data-copy="gh pr create --repo fsilva-alt\/receitas-de-pizza --base main --head SEU-USUARIO:minha-pizza --title &quot;Minha receita de pizza&quot; --body &quot;Receita da aula de Git.&quot;"/);
  assert.doesNotMatch(html.replace(TERMINAL, ''), /gh pr create/);
});

test('o push e os dois PRs usam a conta do aluno no GitHub', () => {
  assert.match(taskHtml('16'), /git clone https:\/\/github.com\/SEU-USUARIO\/receitas-de-pizza.git \./);
  for (const n of ['14', '15']) assert.match(taskHtml(n), /data-act="colleague"/);
});
