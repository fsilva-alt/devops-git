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
 * }} TabEditor
 */

class CourseTabs {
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
      if (!tab.pinned && tabKind(tab, this.scope()) === 'labFile') await this.editor.pin(tab);
    }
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
