'use strict';
// The course's tabs (src/courseTabs.js): which ones stay pinned, without ×, and which ones the
// student closes. First the rule on its own, then the module over a recording fake of the editor.
const assert = require('assert');
const path = require('path');
const { tabKind, CourseTabs } = require('../src/courseTabs');
const { fakeTabs } = require('./fakeTabs');

const labs = path.resolve('/gitcourse-labs');
const lab = path.join(labs, '03-lab');
const gitconfig = path.resolve('/gitcourse-home/profile/gitconfig');
const scope = { labDir: lab, gitconfig };

test('slides, grafo, arquivos da pasta do desafio e o gitconfig do curso ficam fixos; a mensagem do Git e o resto, não', () => {
  const kinds = [
    [{ viewType: 'gitcourse.lesson' }, 'lesson'],
    [{ viewType: 'gitcourse.graph' }, 'graph'],
    [{ path: path.join(lab, 'receitas.md') }, 'labFile'],
    [{ path: path.join(lab, 'sobremesas', 'pudim.md') }, 'labFile'],
    [{ path: path.join(lab, 'RECEITAS.MD').toUpperCase() }, 'labFile'], // Windows ignores case
    [{ path: gitconfig }, 'labFile'],
    [{ path: path.join(lab, '.git', 'MERGE_MSG') }, 'gitMessage'],
    [{ path: path.join(lab, '.git', 'COMMIT_EDITMSG') }, 'gitMessage'],
    [{ path: path.join(lab, '.git', 'config') }, 'other'],
    [{ path: path.join(labs, '08-lab', 'receitas.md') }, 'other'],
    [{ path: path.join(labs, '03-lab-copia', 'receitas.md') }, 'other'],
    [{ viewType: 'markdown.preview' }, 'other'],
    [{}, 'other'], // the Diagnóstico, an untitled file, the settings
  ];
  for (const [tab, kind] of kinds) assert.strictEqual(tabKind(tab, scope), kind, JSON.stringify(tab));
  assert.strictEqual(tabKind({ path: path.join(lab, 'receitas.md') }, { labDir: null, gitconfig }), 'other', 'módulo sem pasta do desafio');
});

test('um arquivo da pasta do desafio fica fixo assim que abre, venha de onde vier; a mensagem do Git e as outras abas ficam com ×', async () => {
  const fake = fakeTabs();
  const tabs = new CourseTabs(fake.io, () => scope);
  // Opened by the course, by Arquivos, by Novo arquivo or by `code` in the terminal: the editor only says a tab opened.
  const readme = fake.add({ path: path.join(lab, 'README.md') });
  const config = fake.add({ path: gitconfig });
  const message = fake.add({ path: path.join(lab, '.git', 'MERGE_MSG') });
  const elsewhere = fake.add({ path: path.join(labs, '08-lab', 'receitas.md') });
  const diagnostico = fake.add({});
  await tabs.opened([readme, config, message, elsewhere, diagnostico]);
  assert.deepStrictEqual(fake.pinned(), [readme, config]);

  await tabs.opened([readme]);
  assert.strictEqual(fake.log.filter(([kind]) => kind === 'pin').length, 2, 'uma aba já fixa não é fixada de novo');
});

test('os painéis que o curso mostra (slides e grafo) ficam fixos; um painel já fixo fica como está', async () => {
  const fake = fakeTabs();
  const tabs = new CourseTabs(fake.io, () => scope);
  const slides = fake.add({ viewType: 'gitcourse.lesson' });
  fake.add({ viewType: 'markdown.preview' });
  await tabs.pinPanels(['gitcourse.lesson']);
  assert.deepStrictEqual(fake.pinned(), [slides], 'sem grafo na tela, só os slides');

  const graph = fake.add({ viewType: 'gitcourse.graph' });
  await tabs.pinPanels(['gitcourse.lesson', 'gitcourse.graph']);
  assert.deepStrictEqual(fake.pinned(), [slides, graph]);
  assert.deepStrictEqual(fake.log.map(([kind, tab]) => [kind, tab.viewType]), [['pin', 'gitcourse.lesson'], ['pin', 'gitcourse.graph']]);
});

test('ao montar o layout do zero, o curso fecha todas as abas, também as fixas (o "Fechar todos" do editor deixa as fixas abertas)', async () => {
  const fake = fakeTabs();
  const tabs = new CourseTabs(fake.io, () => scope);
  const slides = fake.add({ viewType: 'gitcourse.lesson' });
  const readme = fake.add({ path: path.join(lab, 'README.md') });
  await tabs.pinPanels(['gitcourse.lesson']);
  await tabs.opened([readme]);
  fake.add({});
  assert.strictEqual(await tabs.closeAll(), true);
  assert.deepStrictEqual(fake.open, []);
  assert.ok(fake.log.some(([kind, tab]) => kind === 'close' && tab === slides) && fake.log.some(([kind, tab]) => kind === 'close' && tab === readme));
});
