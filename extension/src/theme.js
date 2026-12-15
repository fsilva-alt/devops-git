// @ts-check
'use strict';
/**
 * Light/dark switch. It changes the editor's colour theme (in the course profile only); the
 * course webviews (slides, graph, module cards) follow it through the vscode-light /
 * vscode-dark classes, and the editor and terminal change with it.
 */

const vscode = require('vscode');

const FALLBACK = { light: 'Default Light Modern', dark: 'Default Dark Modern' };

/** @returns {'light'|'dark'} high-contrast themes count as their light/dark side */
function themeKind() {
  const k = vscode.window.activeColorTheme.kind;
  return k === vscode.ColorThemeKind.Light || k === vscode.ColorThemeKind.HighContrastLight ? 'light' : 'dark';
}

/** @param {'light'|'dark'} kind */
async function setThemeKind(kind) {
  if (kind === themeKind()) return;
  const win = vscode.workspace.getConfiguration('window');
  // With "follow the OS" on, colorTheme is ignored: choosing in the switch turns it off.
  if (win.get('autoDetectColorScheme')) await win.update('autoDetectColorScheme', false, vscode.ConfigurationTarget.Global);
  const wb = vscode.workspace.getConfiguration('workbench');
  const preferred = wb.get(kind === 'light' ? 'preferredLightColorTheme' : 'preferredDarkColorTheme');
  await wb.update('colorTheme', preferred || FALLBACK[kind], vscode.ConfigurationTarget.Global);
}

function toggleTheme() {
  return setThemeKind(themeKind() === 'dark' ? 'light' : 'dark');
}

module.exports = { themeKind, setThemeKind, toggleTheme };
