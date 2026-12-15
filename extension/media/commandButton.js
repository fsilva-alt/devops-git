// The button next to a command in the slides and in the hints: Copiar, or Conectar GitHub
// when the command needs the GitHub connection and it is not active. Pure, so the lesson
// webview loads it as a script (window.GitCourseCommands) and the tests require() it.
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
   * @param {{ github?: boolean }} mod  only modules that publish to GitHub need the connection
   * @param {{ state: string, needsReconnect?: boolean }} session  GitHubSession.snapshot()
   * @returns {{ action: 'copy'|'connectGitHub', label: string, title?: string, disabled?: boolean } | null}
   *   null: no button (GitHub is unavailable in this course, as in the module list)
   */
  function commandButton(command, mod, session) {
    const copy = { action: 'copy', label: 'Copiar' };
    if (!mod.github || !NEEDS_GITHUB.test(String(command || ''))) return copy;
    if (session.state === 'connected' && !session.needsReconnect) return copy;
    if (session.state === 'unconfigured') return null;
    if (session.state === 'authorizing') {
      return { action: 'connectGitHub', label: 'Conectando…', title: 'Autorize o acesso no navegador e volte ao curso.', disabled: true };
    }
    return { action: 'connectGitHub', label: 'Conectar GitHub', title: 'Este comando usa o GitHub. Conecte sua conta para copiá-lo.' };
  }

  return { commandButton };
});
