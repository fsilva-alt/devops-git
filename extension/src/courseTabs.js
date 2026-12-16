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
 * @typedef {{ viewType?: string, path?: string }} TabInfo a course panel's viewType, or a file's path
 * @typedef {{ labDir: string|null, gitconfig: string|null }} TabScope the active módulo's folder
 * @typedef {'lesson'|'graph'|'labFile'|'gitMessage'|'other'} TabKind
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
  if (gitconfig && file === gitconfig.toLowerCase()) return 'labFile';
  if (!labDir) return 'other';
  const rel = path.relative(labDir.toLowerCase(), file);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return 'other';
  return rel.split(path.sep)[0] === '.git' ? 'other' : 'labFile';
}

/**
 * What the course needs from the editor's tabs (src/editorTabs.js is the VS Code one; the tests use
 * a recording fake).
 * @typedef {{
 *   tabs(): (TabInfo & { pinned: boolean })[],
 *   info(tab: any): TabInfo & { pinned: boolean },
 *   pin(tab: TabInfo): Promise<void>,
 *   panelTab(viewType: string): Promise<(TabInfo & { pinned: boolean }) | null>,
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
      if (kind === 'labFile' && !tab.pinned) await this.editor.pin(tab);
      else if (kind === 'gitMessage') this.#gitWaits(tab).catch(() => {}); // best effort: the tab's × still lets Git go on
    }
  }

  /**
   * Tabs that closed. A Git message closed in its × no longer needs the notification: its button
   * does nothing, and the next message Git opens gets a notification of its own.
   * @param {any[]} closed the editor's tabs
   */
  closed(closed) {
    for (const tab of closed.map((t) => this.editor.info(t))) {
      if (tab.path && isGitMessage(tab.path)) this.#asking.delete(tab.path.toLowerCase());
    }
  }

  /**
   * Git opened a message and waits (the terminal looks stuck): the tab comes forward and a
   * notification offers "Usar esta mensagem", which saves and closes the tab so Git goes on.
   * @param {TabInfo} tab
   */
  async #gitWaits(tab) {
    const file = String(tab.path).toLowerCase();
    if (this.#asking.has(file)) return;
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
