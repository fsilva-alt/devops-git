// The button next to a command in the slides and in the hints: Copiar, or Conectar GitHub
// when the command needs the GitHub connection and the desafio has none it can use. Pure, so the
// lesson webview loads it as a script (window.GitCourseCommands) and the tests require() it.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GitCourseCommands = api;
})(typeof self !== 'undefined' ? self : this, () => {
  'use strict';

  // Talks to GitHub, or needs the student's login in place of SEU-USUARIO.
  const NEEDS_GITHUB = /SEU-USUARIO|^gh |^git (push|pull|fetch|clone|remote add)\b/m;

  /**
   * @param {string} command  the command as copied (data-copy)
   * @param {{ missing: boolean, card: { state: string } }} github  the panel's view.github
   *   (src/panels/desafioPanel.js): `missing` when the desafio publishes to GitHub and the
   *   connection is not usable; `card.state` 'authorizing' while the student authorizes
   * @returns {{ action: 'copy'|'connectGitHub', label: string, title?: string, disabled?: boolean }}
   */
  function commandButton(command, github) {
    const copy = { action: 'copy', label: 'Copiar' };
    if (!github.missing || !NEEDS_GITHUB.test(String(command || ''))) return copy;
    if (github.card.state === 'authorizing') {
      return { action: 'connectGitHub', label: 'Conectando…', title: 'Autorize o acesso no navegador e volte ao curso.', disabled: true };
    }
    return { action: 'connectGitHub', label: 'Conectar GitHub', title: 'Este comando usa o GitHub. Conecte sua conta para copiá-lo.' };
  }

  return { commandButton };
});
