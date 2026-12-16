// @ts-check
'use strict';
/**
 * The course's tabs. The slides, the graph, the files of the pasta do desafio and the course's
 * gitconfig stay pinned, without ×: Ctrl+W and the middle click don't close them. Every other tab
 * (the message Git waits for, the Diagnóstico, the help pages, settings) shows its × and closes.
 */

const path = require('path');

/** The files Git opens in the editor and waits for (core.editor = "code --wait"). */
const GIT_MESSAGE = /[\\/]\.git[\\/](COMMIT_EDITMSG|MERGE_MSG|TAG_EDITMSG|SQUASH_MSG|rebase-merge[\\/]git-rebase-todo)$/i;

/** @param {string} file */
const isGitMessage = (file) => GIT_MESSAGE.test(file);

/** The button that accepts the message Git waits for: it saves and closes the tab. */
const USE_MESSAGE = 'Usar esta mensagem';

/** @param {string} file one of GIT_MESSAGE */
function waitingFor(file) {
  const name = path.basename(file).toUpperCase();
  if (name === 'MERGE_MSG') return 'O Git está esperando a mensagem do merge.';
  if (name === 'TAG_EDITMSG') return 'O Git está esperando a mensagem da tag.';
  if (name === 'GIT-REBASE-TODO') return 'O Git está esperando a lista do rebase.';
  return 'O Git está esperando a mensagem do commit.';
}

/**
 * @typedef {{ viewType?: string, path?: string, tab?: unknown }} TabInfo a course panel's viewType, or a
 *   file's path; 	ab is the editor's own tab, for the adapter only
 * @typedef {TabInfo & { pinned: boolean }} OpenTab a tab open in the editor
 * @typedef {{ labDir: string|null, gitconfig: string|null }} TabScope the active módulo's folder
 * @typedef {'lesson'|'graph'|'courseFile'|'gitMessage'|'other'} TabKind courseFile: a file of the pasta
 *   do desafio, or the course's gitconfig (desafio 00): the files the course keeps open
 */

/**
 * What a tab is to the course.
 * @param {TabInfo} tab @param {TabScope} scope @returns {TabKind}
 */
function tabKind(tab, { labDir, gitconfig }) {
  if (tab.viewType === 'gitcourse.lesson') return 'lesson';
  if (tab.viewType === 'gitcourse.graph') return 'graph';
  if (!tab.path) return 'other';
  if (isGitMessage(tab.path)) return 'gitMessage';
  const file = tab.path.toLowerCase();
  if (gitconfig && file === gitconfig.toLowerCase()) return 'courseFile';
  if (!labDir) return 'other';
  const rel = path.relative(labDir.toLowerCase(), file);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return 'other';
  return rel.split(path.sep)[0] === '.git' ? 'other' : 'courseFile';
}

/**
 * What the course needs from the editor's tabs (src/editorTabs.js is the VS Code one; the tests use
 * a recording fake).
 * @typedef {{
 *   tabs(): OpenTab[],
 *   info(tab: any): OpenTab,
 *   pin(tab: TabInfo): Promise<void>,
 *   panelTab(viewType: string): Promise<OpenTab | null>,
 *   close(tabs: TabInfo[]): Promise<boolean>,
 *   reveal(tab: TabInfo): Promise<void>,
 *   save(tab: TabInfo): Promise<void>,
 *   ask(text: string, button: string): Thenable<string | undefined>,
 * }} TabEditor
 */

class CourseTabs {
  /**
   * The Git messages whose notification is on screen (lower-case path → that notification). An
   * older notification for the same file, replaced or answered late, doesn't count.
   * @type {Map<string, object>}
   */
  #asking = new Map();

  /** @param {TabEditor} editor @param {() => TabScope} scope the active módulo's, read when needed */
  constructor(editor, scope) {
    this.editor = editor;
    this.scope = scope;
  }

  /** @param {any} tab one of the editor's tabs @returns {TabKind} */
  kind(tab) {
    return tabKind(this.editor.info(tab), this.scope());
  }

  /**
   * Tabs that just opened. A file of the pasta do desafio (or the course's gitconfig) is pinned,
   * whoever opened it: the course, Arquivos, Novo arquivo or `code` in the terminal.
   * @param {any[]} opened the editor's tabs
   */
  async opened(opened) {
    for (const tab of opened.map((t) => this.editor.info(t))) {
      const kind = tabKind(tab, this.scope());
      if (kind === 'courseFile' && !tab.pinned) await this.editor.pin(tab);
      else if (kind === 'gitMessage') this.#gitWaits(tab).catch(() => {}); // best effort: the tab's × still lets Git go on
    }
  }

  /**
   * Tabs that closed. A Git message closed in its × no longer needs the notification: its button
   * does nothing, and the next message Git opens gets a notification of its own. The course's
   * files among them (pinned, so closed from the tab menu) are returned: they come back.
   * @param {any[]} closed the editor's tabs
   * @returns {string[]} the paths of the course's files that closed
   */
  closed(closed) {
    const back = [];
    for (const tab of closed.map((t) => this.editor.info(t))) {
      const kind = tabKind(tab, this.scope());
      if (kind === 'gitMessage') this.#asking.delete(String(tab.path).toLowerCase());
      else if (kind === 'courseFile') back.push(String(tab.path));
    }
    return back;
  }

  /**
   * Is Git waiting for a message? Then its tab comes forward and the notification shows again (the
   * first one may be gone): Verificar asks before it runs.
   * @returns {boolean}
   */
  gitWaiting() {
    const waiting = this.editor.tabs().filter((t) => t.path && isGitMessage(t.path));
    for (const tab of waiting) this.#gitWaits(tab, { again: true }).catch(() => {});
    return waiting.length > 0;
  }

  /**
   * Git opened a message and waits (the terminal looks stuck): the tab comes forward and a
   * notification offers "Usar esta mensagem", which saves and closes the tab so Git goes on.
   * @param {TabInfo} tab @param {{ again?: boolean }} [opts] again: show it even if one is on screen
   */
  async #gitWaits(tab, { again = false } = {}) {
    const file = String(tab.path).toLowerCase();
    if (this.#asking.has(file) && !again) return;
    const notification = {};
    this.#asking.set(file, notification);
    await this.editor.reveal(tab);
    const answer = await this.editor.ask(waitingFor(String(tab.path)), USE_MESSAGE);
    if (this.#asking.get(file) !== notification) return;
    this.#asking.delete(file);
    if (answer !== USE_MESSAGE) return;
    const open = this.editor.tabs().find((t) => t.path?.toLowerCase() === file);
    if (!open) return;
    await this.editor.save(open);
    await this.editor.close([open]);
  }

  /**
   * After a layout: the course panels it shows (the slides, the graph) are pinned.
   * @param {string[]} shown their viewTypes
   */
  async pinPanels(shown) {
    for (const viewType of shown) {
      const tab = await this.editor.panelTab(viewType);
      if (tab && !tab.pinned) await this.editor.pin(tab);
    }
  }

  /**
   * Every tab, pinned ones included: the editor's "Close All" leaves pinned tabs open.
   * @returns {Promise<boolean>} false if the student kept one open (e.g. cancelled a save prompt)
   */
  closeAll() {
    return this.editor.close(this.editor.tabs());
  }
}

module.exports = { tabKind, isGitMessage, CourseTabs };
