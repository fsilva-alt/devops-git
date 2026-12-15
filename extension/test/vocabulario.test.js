'use strict';
// O aluno encontra uma palavra para cada coisa, a mesma do GLOSSARY.md.
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');

function walk(dir) {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((d) => {
    const rel = `${dir}/${d.name}`;
    return d.isDirectory() ? walk(rel) : [rel];
  });
}

/** Tudo o que o aluno lê: botões, avisos, diálogos, Ajuda, comandos, slides, solução e os documentos que o curso abre. */
const STUDENT_FILES = [
  ...walk('extension/media').filter((f) => f.endsWith('.js')),
  ...walk('extension/src').filter((f) => f.endsWith('.js')),
  'extension/extension.js',
  'extension/package.json',
  ...walk('chapters').filter((f) => /\.(md|yml)$/.test(f)),
  'course.yml',
  'README.md',
  'docs/guia-do-professor.md',
  'docs/ementa.md',    // Ajuda → Cronograma
  'docs/gabarito.md',  // Ver solução
  'launcher/GitCourse.cs',
  // Developer docs: the same words for the same things.
  'docs/arquitetura.md',
  'docs/autenticacao-github.md',
];

/** Palavras que o GLOSSARY.md manda evitar, com o termo certo. */
const AVOID = [
  { re: /\bpr[áa]ticas?\b/giu, use: 'Desafio' },
  { re: /\bexerc[íi]cios?\b/giu, use: 'Desafio / pasta dos desafios' },
  { re: /\btarefas?\b/giu, use: 'Desafio' },
  { re: /\blaborat[óo]rios?\b/giu, use: 'pasta do desafio / pasta dos desafios' },
  { re: /\bli[çc](?:[ãa]o|[õo]es)\b/giu, use: 'Slides / Módulo' },
  { re: /\bcap[íi]tulos?\b/giu, use: 'Módulo / Parte' },
  { re: /\bconclu[íi]d[oa]s?\b/giu, use: 'verificado' },
  { re: /\bconclu\w*\s+(?:primeiro\s+)?os?\s+desafios?\b/giu, use: 'verificar o desafio' },
  { re: /\bm[óo]dulo\s+\d/giu, use: 'a parte pelo tema' },
  // "Aula" é só a sessão ao vivo: nunca o painel nem o conteúdo dos slides.
  { re: /\baulas\b/giu, use: 'Slides / Módulos (a aula ao vivo é uma só)' },
  { re: /\baula\s*·/giu, use: 'Slides · NN' },
  { re: /à aula\b/giu, use: 'aos slides' },
  { re: /\baula ou (?:o|ao) desafio\b/giu, use: 'os slides ou o desafio' },
  { re: /\baula\b[^.\n]{0,20}\bslides?\b/giu, use: 'os slides' },
  { re: /(['"`])Aula\1/gu, use: 'Slides' },
];

/** Usos legítimos, explicados. `text` é o trecho da linha que contém a palavra. */
const ALLOW = [
  { file: 'README.md', text: 'aula prática de Git' },  // "prática" adjetivo da aula ao vivo, como no GLOSSARY.md
  { file: 'chapters/01-abertura/01-antes-de-comecar.md', text: 'manter tarefas separadas' },  // tarefas em geral, não o desafio
  { file: 'chapters/01-abertura/01-antes-de-comecar.md', text: 'Tarefas, prazos e prioridades' },  // idem
  { file: 'extension/src/auth/browser.js', text: 'A conexão não foi concluída' },  // a conexão com o GitHub, não o desafio
];

const isComment = (file, line) => /\.(js|cs)$/.test(file) && /^\s*(\/\/|\/\*|\*)/.test(line);

test('textos para o aluno usam o vocabulário do GLOSSARY.md', () => {
  const found = [];
  const used = new Set();
  for (const file of STUDENT_FILES) {
    const lines = fs.readFileSync(path.join(ROOT, file), 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
      if (isComment(file, line)) return;
      for (const { re, use } of AVOID) {
        for (const m of line.matchAll(re)) {
          const allow = ALLOW.find((a) => {
            const at = a.file === file ? line.indexOf(a.text) : -1;
            return at >= 0 && m.index >= at && m.index + m[0].length <= at + a.text.length;
          });
          if (allow) used.add(allow);
          else found.push(`${file}:${i + 1}: "${m[0]}" → ${use}`);
        }
      }
    });
  }
  assert.deepStrictEqual(found, []);
  assert.deepStrictEqual(ALLOW.filter((a) => !used.has(a)), [], 'exceção que não é mais usada');
});

test('o painel se chama "Slides · NN" nos slides, "Desafio NN" no desafio e "Slides" num módulo sem desafio', () => {
  const os = require('os');
  const Module = require('module');
  const { Progress } = require('../src/progress');
  const orig = Module._load;
  const file = require.resolve('../src/controller');
  delete require.cache[file];
  let Controller;
  try {
    Module._load = function (id, ...args) { return id === 'vscode' ? {} : orig.call(this, id, ...args); };
    Controller = require(file).Controller;
  } finally { Module._load = orig; delete require.cache[file]; }

  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'gitcourse-titulo-'));
  const progress = new Progress(path.join(home, 'progress.json'), 'teste');
  try {
    const slides = [{ title: 'Capa' }, { title: 'O desafio', isExercise: true }];
    const course = { modules: [
      { id: 'antes-de-comecar', order: 0, exercise: null, folder: null, slides },
      { id: '03-branch', order: 1, exercise: '03', folder: null, slides },
    ] };
    const c = new Controller({ paths: { labs: home }, course, progress, session: { snapshot: () => ({ state: 'disconnected', login: null, expiresAt: null }) }, log() {} });
    let title;
    c.lesson = { visible: true, moduleSent: null, update: (_, state) => { title = state.panelTitle; } };
    const panelTitle = (id, mode) => {
      c.activeId = id;
      c.lesson.moduleSent = id;  // os slides já foram enviados: só o estado muda
      progress.update(id, { mode });
      c.pushLesson();
      return title;
    };
    assert.strictEqual(panelTitle('03-branch', 'lesson'), 'Slides · 03');
    assert.strictEqual(panelTitle('03-branch', 'exercise'), 'Desafio 03');
    assert.strictEqual(panelTitle('antes-de-comecar', 'lesson'), 'Slides');
  } finally {
    progress.save();
    fs.rmSync(home, { recursive: true, force: true });
  }
});
