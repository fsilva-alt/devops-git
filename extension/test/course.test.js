'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { loadCourse, renderSlides, splitSections, parseAnswers } = require('../src/course');
const markdown = require('../src/markdown');

const ROOT = path.resolve(__dirname, '..', '..');
const course = loadCourse(ROOT);

test('carrega todos os módulos sem problemas', () => {
  assert.deepStrictEqual(course.problems, []);
  assert.strictEqual(course.modules.length, 18, 'a abertura + os desafios 00 a 16');
  const ids = course.modules.map((m) => m.id);
  assert.strictEqual(new Set(ids).size, ids.length, 'ids repetidos');
  assert.strictEqual(course.modules[0].id, 'antes-de-comecar');
});

test('cada desafio de 00 a 16 aparece uma vez, em ordem', () => {
  const nums = course.modules.filter((m) => m.exercise).map((m) => m.exercise);
  assert.deepStrictEqual(nums, Array.from({ length: 17 }, (_, i) => String(i).padStart(2, '0')));
});

test('as pastas dos desafios batem com LAB_NOMES de scripts/lib.sh', () => {
  const lib = fs.readFileSync(path.join(ROOT, 'scripts', 'lib.sh'), 'utf8');
  const names = /LAB_NOMES=\(([\s\S]*?)\)/.exec(lib)[1].match(/"([^"]+)"/g).map((s) => s.slice(1, -1));
  for (const m of course.modules.filter((x) => x.exercise)) {
    const n = Number(m.exercise);
    if (n === 0) { assert.strictEqual(m.folder, null); continue; }
    const pasta = n === 7 ? 6 : n;  // o 07 acontece na pasta do 06 (lab_pasta)
    assert.strictEqual(m.folder, `${String(pasta).padStart(2, '0')}-${names[pasta]}`, `desafio ${m.exercise}`);
  }
});

test('todo desafio tem slide de tarefa e resposta no gabarito', () => {
  for (const m of course.modules.filter((x) => x.exercise)) {
    assert.ok(m.exerciseSlide >= 0 && m.slides[m.exerciseSlide].isExercise, `desafio ${m.exercise} sem slide de tarefa`);
    assert.ok(m.answer && m.answer.length > 20, `desafio ${m.exercise} sem resposta no gabarito`);
  }
});

test('os slides renderizam sem marcadores ::: perdidos', () => {
  for (const m of course.modules) {
    const slides = renderSlides(m, (src) => src);
    assert.ok(slides.length >= 2, `${m.id}: só ${slides.length} slide(s)`);
    for (const s of slides) {
      assert.ok(!/^\s*:::/m.test(s.html.replace(/<pre>[\s\S]*?<\/pre>/g, '')), `${m.id} › ${s.title}: container não fechado`);
      assert.ok(!/\{\.(lead|links)\}/.test(s.html), `${m.id} › ${s.title}: atributo {.x} não aplicado`);
    }
  }
});

test('as divs de cada slide estão balanceadas', () => {
  for (const m of course.modules) {
    for (const s of renderSlides(m, (src) => src)) {
      const open = (s.html.match(/<div\b/g) || []).length;
      const close = (s.html.match(/<\/div>/g) || []).length;
      assert.strictEqual(open, close, `${m.id} › ${s.title}: ${open} <div> e ${close} </div>`);
    }
  }
});

test('capa, eyebrow e título viram slides separados', () => {
  const { title, sections } = splitSections([
    '# Título', '', '{.lead}', 'Objetivo.', '', '<p class="eyebrow">Conceito</p>', '', '## Um',
    '', 'texto', '', '```console', '## não é título', '```', '', '## Dois', 'mais', '',
    ':::card X', '## dentro do card', ':::',
  ].join('\n'));
  assert.strictEqual(title, 'Título');
  assert.deepStrictEqual(sections.map((s) => s.heading || ''), ['', 'Um', 'Dois']);
  assert.strictEqual(sections[1].eyebrow, 'Conceito');
});

test('o gabarito é separado por desafio', () => {
  const a = parseAnswers('# G\n\n## Desafio 0 — A\n\nzero\n\n## Desafio 12 — B\n\ndoze\n');
  assert.deepStrictEqual(a, { '00': 'zero', 12: 'doze' });
});

test('markdown: {.lead}, cards, deflist e console com comandos', () => {
  const html = markdown.render([
    '{.lead}', 'Texto **forte**.', '', ':::card Ficha', '`tempo`', ': 5 min', ':::', '',
    '```console', '$ git status', 'On branch main', '# comentário', '```',
  ].join('\n'));
  assert.match(html, /<p class="lead">Texto <strong>forte<\/strong>\.<\/p>/);
  assert.match(html, /<div class="card"><div class="card-title">Ficha<\/div>/);
  assert.match(html, /<dt><code>tempo<\/code><\/dt>/);
  assert.doesNotMatch(html, /data-cmd|data-run|▶/);
  assert.match(html, /data-copy="git status"/);
  assert.match(html, /<span class="go">On branch main<\/span>/);
});

test('markdown: links externos e âncoras são marcados', () => {
  const html = markdown.render('[a](https://x.org) [b](#comandos) [c](../06/README.md#x)');
  assert.match(html, /href="https:\/\/x.org" data-external="1"/);
  assert.match(html, /data-anchor="comandos"/);
  assert.match(html, /data-chapter="..\/06\/README.md#x"/);
});
