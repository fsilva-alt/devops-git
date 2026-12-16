// @ts-check
'use strict';
/**
 * The VS Code side of courseTabs.js: the editor's tabs as TabInfo, pinning, revealing, saving and
 * closing them, and the notification for the message Git waits for.
 *
 * A file is pinned through its URI: the pin command finds its tab without moving the focus. A
 * course panel (webview) has no URI an extension can pass, so its group is focused and the pin
 * command pins the active editor there; the course pins panels during its own layouts, which set
 * the focus afterwards. A pinned tab stays pinned when a layout moves it to another group.
 */

const vscode = require('vscode');

const FOCUS_GROUP = [
  'workbench.action.focusFirstEditorGroup',
  'workbench.action.focusSecondEditorGroup',
  'workbench.action.focusThirdEditorGroup',
  'workbench.action.focusFourthEditorGroup',
];

/** @param {vscode.Tab} tab */
function info(tab) {
  const input = /** @type {any} */ (tab.input);
  if (input instanceof vscode.TabInputWebview) return { viewType: input.viewType.replace(/^mainThreadWebview-/, ''), pinned: tab.isPinned, tab };
  if (input instanceof vscode.TabInputText && input.uri.scheme === 'file') return { path: input.uri.fsPath, pinned: tab.isPinned, tab };
  return { pinned: tab.isPinned, tab };
}

/** @returns {import('./courseTabs').TabEditor} */
function vscodeTabs({ wait = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const all = () => vscode.window.tabGroups.all.flatMap((g) => g.tabs).map(info);
  return {
    tabs: all,
    info,
    async pin(t) {
      const { tab } = /** @type {any} */ (t);
      if (t.path) {
        await vscode.commands.executeCommand('workbench.action.pinEditor', vscode.Uri.file(t.path));
        return;
      }
      const group = tab.group;
      const focus = FOCUS_GROUP[group.viewColumn - 1];
      if (!focus || !group.activeTab || info(group.activeTab).viewType !== t.viewType) return;
      await vscode.commands.executeCommand(focus);
      await vscode.commands.executeCommand('workbench.action.pinEditor');
    },
    // A panel's tab shows up a moment after the panel itself.
    async panelTab(viewType) {
      for (let i = 0; i < 20; i++) {
        const tab = all().find((t) => t.viewType === viewType);
        if (tab) return tab;
        await wait(50);
      }
      return null;
    },
    close: (tabs) => vscode.window.tabGroups.close(tabs.map((t) => /** @type {any} */ (t).tab), true),
    async reveal(t) {
      const { tab } = /** @type {any} */ (t);
      await vscode.window.showTextDocument(vscode.Uri.file(String(t.path)), { viewColumn: tab.group.viewColumn, preview: false });
    },
    async save(t) {
      const file = String(t.path).toLowerCase();
      const doc = vscode.workspace.textDocuments.find((d) => d.uri.scheme === 'file' && d.uri.fsPath.toLowerCase() === file);
      if (doc && doc.isDirty) await doc.save();
    },
    ask: (text, button) => vscode.window.showInformationMessage(text, button),
  };
}

module.exports = { vscodeTabs };
