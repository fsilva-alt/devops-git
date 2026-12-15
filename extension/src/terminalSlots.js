// @ts-check
'use strict';
/**
 * Which course terminal belongs to which folder. Pure: the VS Code calls live in terminal.js.
 *
 * Each pasta do desafio keeps its own terminal (06 and 07 share one, like the folder); modules
 * without a pasta do desafio use a terminal in the pasta dos desafios.
 */

/**
 * The folder whose terminal a module uses: its pasta do desafio, or '' for the pasta dos desafios.
 * @param {{ folder?: string|null } | null | undefined} mod
 */
function terminalFolder(mod) {
  return (mod && mod.folder) || '';
}

/**
 * One terminal per folder. Switching modules only changes which one is shown: the others keep
 * running (a `git add -p` or an open commit message survives), so their number is bounded by the
 * number of folders.
 * @template T
 */
class TerminalSlots {
  /** @param {{ create: (cwd: string) => T, dispose: (terminal: T) => void }} io */
  constructor(io) {
    this.io = io;
    /** @type {Map<string, { terminal: T, cwd: string }>} */
    this.slots = new Map();
    /** @type {string|null} */
    this.activeFolder = null;
  }

  /** The terminal of the active module's folder, if it is still open. */
  get active() {
    const slot = this.activeFolder === null ? undefined : this.slots.get(this.activeFolder);
    return slot ? { folder: /** @type {string} */ (this.activeFolder), ...slot } : null;
  }

  /**
   * The folder's terminal, or null.
   * @param {string} folder
   */
  get(folder) {
    const slot = this.slots.get(folder);
    return slot ? slot.terminal : null;
  }

  /**
   * Where the folder's terminal started, or null.
   * @param {string} folder
   */
  cwdOf(folder) {
    const slot = this.slots.get(folder);
    return slot ? slot.cwd : null;
  }

  /**
   * The folder's terminal, created in `cwd` if it has none; it becomes the active one.
   * @param {string} folder @param {string} cwd
   */
  reveal(folder, cwd) {
    let slot = this.slots.get(folder);
    if (!slot) {
      slot = { terminal: this.io.create(cwd), cwd };
      this.slots.set(folder, slot);
    }
    this.activeFolder = folder;
    return slot.terminal;
  }

  /**
   * A fresh terminal for the folder in `cwd`, closing only that folder's previous one.
   * @param {string} folder @param {string} cwd
   */
  open(folder, cwd) {
    this.close(folder);
    return this.reveal(folder, cwd);
  }

  /**
   * Closes the folder's terminal, if it has one, and returns it.
   * @param {string} folder
   */
  close(folder) {
    const slot = this.slots.get(folder);
    if (!slot) return null;
    this.slots.delete(folder);
    this.io.dispose(slot.terminal);
    return slot.terminal;
  }

  /** The window is closing: every course terminal goes. */
  closeAll() {
    for (const folder of [...this.slots.keys()]) this.close(folder);
  }

  /**
   * The terminal was closed outside the course (trash icon, `exit`): its folder gets a new one
   * the next time it is shown.
   * @param {T} terminal
   */
  forget(terminal) {
    for (const [folder, slot] of this.slots) {
      if (slot.terminal === terminal) this.slots.delete(folder);
    }
  }
}

module.exports = { terminalFolder, TerminalSlots };
