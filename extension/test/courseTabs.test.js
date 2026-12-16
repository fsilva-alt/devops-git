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
    [{ path: path.join(lab, 'receitas.md') }, 'courseFile'],
    [{ path: path.join(lab, 'sobremesas', 'pudim.md') }, 'courseFile'],
    [{ path: path.join(lab, 'RECEITAS.MD').toUpperCase() }, 'courseFile'], // Windows ignores case
    [{ path: gitconfig }, 'courseFile'],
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

const tick = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); };

test('quando o Git abre a mensagem do merge, a aba vem para frente e o aviso oferece Usar esta mensagem, que salva e fecha a aba', async () => {
  const fake = fakeTabs();
  const tabs = new CourseTabs(fake.io, () => scope);
  const message = fake.add({ path: path.join(lab, '.git', 'MERGE_MSG') });
  await tabs.opened([message]);
  await tick();
  assert.deepStrictEqual(fake.log, [['reveal', message], ['ask', { text: 'O Git está esperando a mensagem do merge.', button: 'Usar esta mensagem' }]]);
  assert.deepStrictEqual(fake.open, [message], 'a aba continua aberta enquanto o aluno não responde');

  fake.answer('Usar esta mensagem');
  await tick();
  assert.deepStrictEqual(fake.log.slice(2), [['save', message], ['close', message]]);
  assert.deepStrictEqual(fake.open, []);
});

test('a mensagem do commit avisa uma vez; fechada no × antes do clique, o botão não faz nada, e o commit seguinte avisa de novo', async () => {
  const fake = fakeTabs();
  const tabs = new CourseTabs(fake.io, () => scope);
  const asked = () => fake.log.filter(([kind]) => kind === 'ask').map(([, a]) => a.text);
  const first = fake.add({ path: path.join(lab, '.git', 'COMMIT_EDITMSG') });
  await tabs.opened([first]);
  await tick();
  const late = fake.answer;
  await tabs.opened([first]); // the editor reports the same tab again
  await tick();
  assert.deepStrictEqual(asked(), ['O Git está esperando a mensagem do commit.']);

  fake.closeByStudent(first);
  tabs.closed([first]);
  late('Usar esta mensagem');
  await tick();
  assert.deepStrictEqual(fake.log.filter(([kind]) => kind === 'save' || kind === 'close'), [], 'nada a salvar nem a fechar');

  const next = fake.add({ path: path.join(lab, '.git', 'COMMIT_EDITMSG') });
  await tabs.opened([next]);
  await tick();
  assert.deepStrictEqual(asked(), ['O Git está esperando a mensagem do commit.', 'O Git está esperando a mensagem do commit.']);
  fake.answer('Usar esta mensagem');
  await tick();
  assert.deepStrictEqual(fake.log.filter(([kind]) => kind === 'save' || kind === 'close'), [['save', next], ['close', next]]);
});

test('o aviso de uma mensagem já fechada, substituído pelo aviso igual do commit seguinte, não tira o botão do novo', async () => {
  const fake = fakeTabs();
  const tabs = new CourseTabs(fake.io, () => scope);
  const first = fake.add({ path: path.join(lab, '.git', 'COMMIT_EDITMSG') });
  await tabs.opened([first]);
  await tick();
  fake.closeByStudent(first); // the × while the notification stays on screen
  tabs.closed([first]);

  const next = fake.add({ path: path.join(lab, '.git', 'COMMIT_EDITMSG') });
  await tabs.opened([next]); // the same text: the editor replaces the old notification
  await tick();
  fake.answer('Usar esta mensagem');
  await tick();
  assert.deepStrictEqual(fake.log.filter(([kind]) => kind === 'save' || kind === 'close'), [['save', next], ['close', next]]);
});

test('Verificar com o Git esperando: a aba da mensagem vem para frente e o mesmo aviso aparece de novo, com o botão funcionando; sem mensagem, nada', async () => {
  const fake = fakeTabs();
  const tabs = new CourseTabs(fake.io, () => scope);
  fake.add({ path: path.join(lab, 'README.md') });
  assert.strictEqual(tabs.gitWaiting(), false);
  assert.deepStrictEqual(fake.log, []);

  const message = fake.add({ path: path.join(lab, '.git', 'MERGE_MSG') });
  await tabs.opened([message]);
  await tick();
  fake.log.length = 0; // the first notification may be gone (hidden, dismissed)
  assert.strictEqual(tabs.gitWaiting(), true);
  await tick();
  assert.deepStrictEqual(fake.log, [['reveal', message], ['ask', { text: 'O Git está esperando a mensagem do merge.', button: 'Usar esta mensagem' }]]);
  fake.answer('Usar esta mensagem');
  await tick();
  assert.deepStrictEqual(fake.log.slice(2), [['save', message], ['close', message]]);
});

test('arquivos do curso fechados pelo menu da aba voltam: closed devolve os caminhos deles; a mensagem do Git, outros arquivos e os painéis, não', () => {
  const fake = fakeTabs();
  const tabs = new CourseTabs(fake.io, () => scope);
  const readme = { path: path.join(lab, 'README.md'), pinned: true };
  const config = { path: gitconfig, pinned: true };
  const message = { path: path.join(lab, '.git', 'MERGE_MSG'), pinned: false };
  const elsewhere = { path: path.join(labs, '08-lab', 'receitas.md'), pinned: false };
  const slides = { viewType: 'gitcourse.lesson', pinned: true };
  assert.deepStrictEqual(tabs.closed([readme, message, elsewhere, slides, config]), [readme.path, config.path]);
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
