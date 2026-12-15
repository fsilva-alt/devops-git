'use strict';
// What the student sees in menus and in the command palette (extension/package.json).
const assert = require('assert');
const manifest = require('../package.json').contributes;

const menu = (where, command) => manifest.menus[where].filter((x) => x.command === command);

/** A contributed command shows in the palette unless a commandPalette entry hides it with "false". */
const inPalette = (command) => manifest.commands.some((x) => x.command === command)
  && !menu('commandPalette', command).some((x) => x.when === 'false');

test('menu do botão direito: Recomeçar segue o cartão (só com pasta do desafio)', () => {
  const items = menu('webview/context', 'gitcourse.resetExercise');
  assert.strictEqual(items.length, 1);
  // gitcourseCanRestart is the card's canRestart, set in data-vscode-context by media/modules.js.
  assert.strictEqual(items[0].when, 'gitcourseCanRestart');
});

test('menu do botão direito: Abrir a pasta nos cartões com pasta do desafio', () => {
  // gitcourseCard is the card's section (media/modules.js): "module.lab" when it has a pasta do desafio.
  assert.deepStrictEqual(menu('webview/context', 'gitcourse.openLabFolder').map((x) => x.when), ['gitcourseCard == module.lab']);
});

test('paleta: Recomeçar só quando o módulo aberto tem pasta do desafio', () => {
  assert.deepStrictEqual(menu('commandPalette', 'gitcourse.resetExercise').map((x) => x.when), ['gitcourse.hasLab']);
});

test('Conectar GitHub fica na lista de módulos e na paleta sempre que o GitHub não está conectado', () => {
  assert.deepStrictEqual(menu('view/title', 'gitcourse.connectGitHub').map((x) => x.when),
    ['view == gitcourse.modules && gitcourse.github != connected']);
  assert.deepStrictEqual(menu('commandPalette', 'gitcourse.connectGitHub').map((x) => x.when), ['gitcourse.github != connected']);
});

test('menu ⋯ da lista de módulos: sem Apagar dados e reiniciar; a paleta continua com ele', () => {
  assert.deepStrictEqual(menu('view/title', 'gitcourse.factoryReset'), []);
  assert.ok(manifest.commands.some((x) => x.command === 'gitcourse.factoryReset'));
  assert.deepStrictEqual(menu('commandPalette', 'gitcourse.factoryReset').map((x) => x.when), ['gitcourse.canFactoryReset']);
});

test('paleta: sem próximo e anterior slide (só os botões e os pontos do painel trocam o slide)', () => {
  assert.strictEqual(inPalette('gitcourse.nextSlide'), false);
  assert.strictEqual(inPalette('gitcourse.previousSlide'), false);
  // "Voltar aos slides" (← Slides) switches the mode, not the slide.
  assert.ok(manifest.commands.every((x) => !/(próximo|anterior|seguinte).*slide|slide.*(próximo|anterior|seguinte)/i.test(x.title)));
  assert.ok(manifest.keybindings.every((x) => !/slide/i.test(x.command)));
});

test('paleta: o comando de ver a solução não se passa por dica', () => {
  // It opens the full answer (docs/gabarito.md); the hints are only in a failed check's result.
  const titles = Object.fromEntries(manifest.commands.map((x) => [x.command, x.title]));
  assert.strictEqual(titles['gitcourse.showAnswer'], 'Ver solução');
  assert.ok(manifest.commands.every((x) => !/hint/i.test(x.command) && !/dica/i.test(x.title)));
});
