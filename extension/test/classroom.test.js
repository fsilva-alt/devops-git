'use strict';

const assert = require('assert');
const path = require('path');
const { loadCourse, renderSlides } = require('../src/course');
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
test('no 07, o pull request é aberto, revisado e aceito no site do GitHub', () => {
  const m = exercise('07');
  const html = renderSlides(m, (s) => s)[m.exerciseSlide].html;
  const TERMINAL = /<details class="details details-details"><summary><span>Prefere o terminal\?<\/span><\/summary>[\s\S]*?<\/details>/g;
  const terminal = (html.match(TERMINAL) || []).join('\n');
  const step = html.split('</li>').find((li) => li.includes('Prefere o terminal?')) || '';
  const form = 'https://github.com/SEU-USUARIO/REPO-DO-CURSO/compare/main...mais-um-aprendizado'
    + '?quick_pull=1&amp;title=Mais+um+aprendizado&amp;body=Acrescenta+uma+linha+%C3%A0+lista.';
  assert.ok(step.includes(`href="${form}"`), 'o link do formulário do PR, no mesmo passo do bloco recolhido');
  for (const b of ['Compare &amp; pull request', 'Create pull request', 'Files changed', 'Merge pull request', 'Confirm merge']) {
    assert.ok(step.includes(`<strong>${b}</strong>`), b);
  }
  assert.match(terminal, /gh pr create --base main --head mais-um-aprendizado --title &quot;Mais um aprendizado&quot;/);
  assert.match(terminal, /gh pr diff mais-um-aprendizado/);
  assert.match(terminal, /gh pr merge mais-um-aprendizado --merge/);
  assert.match(terminal, /conexão com o GitHub/);
  assert.doesNotMatch(html.replace(TERMINAL, ''), /gh pr /);
});
test('o push e os dois PRs usam a conta do aluno no GitHub', () => {
  const task = (num) => {
    const m = exercise(num);
    return renderSlides(m, (s) => s)[m.exerciseSlide].html;
  };
  // The step links to the GitHub page; the `gh` commands sit only in the collapsed
  // "Prefere o terminal?" block, inside the same step as the link.
  const TERMINAL = /<details class="details details-details"><summary><span>Prefere o terminal\?<\/span><\/summary>[\s\S]*?<\/details>/g;
  const terminal = (html) => (html.match(TERMINAL) || []).join('\n');
  const sameStep = (href) => new RegExp(`<li>(?:(?!</li>)[\\s\\S])*href="${href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"(?:(?!</li>)[\\s\\S])*Prefere o terminal\\?`);
  assert.match(task('06'), sameStep('https://github.com/new?owner=@me&amp;name=REPO-DO-CURSO&amp;visibility=private'));
  assert.match(terminal(task('06')), /gh repo create SEU-USUARIO\/REPO-DO-CURSO --private/);
  assert.match(terminal(task('06')), /conexão com o GitHub/);
  assert.doesNotMatch(task('06').replace(TERMINAL, ''), /gh repo create/);
  assert.match(task('07'), /gh pr merge mais-um-aprendizado --merge/);
  assert.match(task('16'), /gh pr create --repo fsilva-alt\/receitas-de-pizza/);
  assert.match(task('16'), /git clone https:\/\/github.com\/SEU-USUARIO\/receitas-de-pizza.git \./);
  for (const n of ['14', '15']) assert.match(task(n), /data-act="colleague"/);
});

test('no desafio 16, o pull request do fork abre pelo navegador e o gh pr create fica em "Prefere o terminal?"', () => {
  const m = exercise('16');
  const html = renderSlides(m, (s) => s)[m.exerciseSlide].html;
  const TERMINAL = /<details class="details details-details"><summary><span>Prefere o terminal\?<\/span><\/summary>[\s\S]*?<\/details>/g;
  // GitHub's compare page for a pull request from a fork, with the title and body filled in.
  const href = 'https://github.com/fsilva-alt/receitas-de-pizza/compare/main...SEU-USUARIO:minha-pizza?quick_pull=1&amp;title=Minha+receita+de+pizza&amp;body=Receita+da+aula+de+Git.';
  const steps = [...html.matchAll(/<li>((?:(?!<\/li>)[\s\S])*)<\/li>/g)].map((li) => li[1]);
  const n = steps.findIndex((li) => li.includes(`href="${href}"`));
  assert.strictEqual(n + 1, 7, 'o link do pull request fica no passo 7');
  const browser = steps[n].replace(TERMINAL, '');
  const terminal = (steps[n].match(TERMINAL) || []).join('\n');
  assert.match(browser, /data-copy="git diff upstream\/main\.\.\.HEAD -- pizza\.md"[\s\S]*href="/, 'confere a receita antes de abrir o pull request');
  assert.match(browser, /<strong>Create pull request<\/strong>/);
  assert.match(browser, /<strong>público<\/strong>/);
  assert.match(browser, /<strong>Compare &amp; pull request<\/strong>/);
  assert.match(browser, /push atualiza a proposta/);
  assert.match(terminal, /conexão com o GitHub/);
  assert.match(terminal, /data-copy="gh pr create --repo fsilva-alt\/receitas-de-pizza --base main --head SEU-USUARIO:minha-pizza --title &quot;Minha receita de pizza&quot; --body &quot;Receita da aula de Git.&quot;"/);
  assert.doesNotMatch(html.replace(TERMINAL, ''), /gh pr create/);
});
