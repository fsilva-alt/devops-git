// @ts-check
'use strict';
/**
 * The bash of each módulo: which one it uses, started where, and when it is replaced.
 *
 * Every pasta do desafio has its own bash (06 and 07 share one, like the folder); the módulos
 * without a pasta do desafio share one in the pasta dos desafios. A bash starts in its pasta do
 * desafio, or in the pasta dos desafios while that folder does not exist. Switching módulos only
 * changes which one is shown: the others keep running, hidden (a `git add -p` or an open commit
 * message survives), so there are at most as many as folders. The panel's "+" opens where the
 * bash of the módulo shown starts.
 *
 * Callers pass a módulo; the folders, directories and replacements are decided here. The VS Code
 * terminal calls are the adapter in terminal.js; the tests use a recording fake
 * (test/fakeTerminals.js).
 */

const fs = require('fs');
const path = require('path');

/**
 * What the module asks of the terminals (the seam): VS Code's in terminal.js, a recording fake in
 * the tests.
 * @template T a bash on screen
 * @typedef {object} TerminalPort
 * @property {(dir: string) => T} create a Git Bash started in `dir`
 * @property {(terminal: T, focus: boolean) => void} show shows it in the panel (and gives it the focus)
 * @property {(terminal: T) => void} close asks it to close; `onClosed` follows when bash exits
 * @property {(terminal: T) => boolean} exited its bash ended (with an error, it stays on screen without closing)
 * @property {(listener: (terminal: T) => void) => { dispose(): void }} onClosed a terminal closed:
 *   closed by the course, by the student (trash icon, `exit`) or with the window
 * @property {(dir: string) => Promise<void>} pointPlus the panel's "+" opens new terminals in `dir`
 */

/** @typedef {{ folder?: string|null } | null | undefined} Modulo a módulo of the course (course.js) */

/** @template T */
class ModuleTerminals {
  /**
   * @param {string} labs the pasta dos desafios
   * @param {TerminalPort<T>} io
   * @param {{ exitTimeoutMs?: number, settleMs?: number }} [timing] how long releasing a folder
   *   waits for bash to exit, and then for Windows to let go of the folder
   */
  constructor(labs, io, { exitTimeoutMs = 1500, settleMs = 300 } = {}) {
    this.#labs = labs;
    this.#io = io;
    this.#timing = { exitTimeoutMs, settleMs };
    this.#subscription = io.onClosed((terminal) => {
      // Closed outside the course too: the folder gets a new bash the next time it is shown.
      for (const [folder, bash] of this.#bashes) if (bash.terminal === terminal) this.#bashes.delete(folder);
      const exited = this.#exits.get(terminal);
      if (exited) exited();
    });
  }

  #labs;
  /** @type {TerminalPort<T>} */
  #io;
  #timing;
  #subscription;
  /** @type {Map<string, { terminal: T, dir: string }>} each folder's bash ('' is the pasta dos desafios) and where it started */
  #bashes = new Map();
  /** @type {Map<T, () => void>} bashes being released, waiting to exit */
  #exits = new Map();

  /**
   * Where the módulo's bash starts, and where its scripts run: its pasta do desafio, or the pasta
   * dos desafios while that does not exist (or the módulo has none).
   * @param {Modulo} mod
   */
  dirFor(mod) {
    const dir = mod && mod.folder ? path.join(this.#labs, mod.folder) : null;
    return dir && fs.existsSync(dir) ? dir : this.#labs;
  }

  /**
   * The módulo's bash and where it started, or null if it has none (never opened, or closed).
   * @param {Modulo} mod @returns {{ terminal: T, dir: string } | null}
   */
  of(mod) {
    const bash = this.#bashes.get(folderOf(mod));
    return bash ? { terminal: bash.terminal, dir: bash.dir } : null;
  }

  /**
   * Shows the módulo's bash (opening a módulo, the Terminal button, a layout), starting one if
   * it has none. Replaced by a new one: a bash that exited (it stays on screen without closing),
   * and one that started in the pasta dos desafios because the pasta do desafio did not exist
   * yet, now that it does. Resolves when the panel's "+" points there too.
   * @param {Modulo} mod @param {{ focus?: boolean }} [opts]
   */
  show(mod, { focus = false } = {}) {
    const folder = folderOf(mod);
    const dir = this.dirFor(mod);
    const bash = this.#bashes.get(folder);
    const fellBack = bash && bash.dir === this.#labs && dir !== this.#labs;
    if (bash && (fellBack || this.#io.exited(bash.terminal))) this.#close(folder);
    this.#io.show((this.#bashes.get(folder) || this.#start(folder, dir)).terminal, focus);
    return this.#io.pointPlus(dir);
  }

  /**
   * A new bash for the módulo ("Novo terminal", Restaurar painéis, after Recomeçar), in `dir` if
   * given ("Abrir terminal aqui" in Arquivos; the pasta dos desafios if it does not exist). Only
   * that folder's previous bash closes. Resolves when the panel's "+" points to the módulo's.
   * @param {Modulo} mod @param {{ focus?: boolean, dir?: string }} [opts]
   */
  open(mod, { focus = false, dir } = {}) {
    const folder = folderOf(mod);
    const start = this.dirFor(mod);
    this.#close(folder);
    this.#io.show(this.#start(folder, dir === undefined ? start : fs.existsSync(dir) ? dir : this.#labs).terminal, focus);
    return this.#io.pointPlus(start);
  }

  /**
   * Releases the módulo's pasta do desafio before it is recreated (Recomeçar): closes its bash,
   * also when it is hidden, and waits for bash to exit, so that Windows lets go of the folder. A
   * bash that does not exit is given up on after a while. The next `show` or `open` starts a new one.
   * @param {Modulo} mod
   */
  async release(mod) {
    const folder = folderOf(mod);
    const bash = this.#bashes.get(folder);
    if (!bash) return;
    const exited = new Promise((resolve) => { this.#exits.set(bash.terminal, () => resolve(undefined)); });
    /** @type {any} */
    let timer;
    const timeout = new Promise((resolve) => { timer = setTimeout(resolve, this.#timing.exitTimeoutMs); });
    this.#close(folder);
    try {
      await Promise.race([exited, timeout]);
    } finally {
      clearTimeout(timer);
      this.#exits.delete(bash.terminal);
    }
    if (this.#timing.settleMs > 0) await new Promise((resolve) => setTimeout(resolve, this.#timing.settleMs));
  }

  /** The window is closing: every bash of the course closes. */
  dispose() {
    for (const folder of [...this.#bashes.keys()]) this.#close(folder);
    this.#subscription.dispose();
  }

  /** @param {string} folder @param {string} dir */
  #start(folder, dir) {
    const bash = { terminal: this.#io.create(dir), dir };
    this.#bashes.set(folder, bash);
    return bash;
  }

  /** @param {string} folder */
  #close(folder) {
    const bash = this.#bashes.get(folder);
    if (!bash) return;
    this.#bashes.delete(folder);
    this.#io.close(bash.terminal);
  }
}

/**
 * The folder whose bash a módulo uses: its pasta do desafio (06 and 07 share one), or '' for the
 * pasta dos desafios.
 * @param {Modulo} mod
 */
function folderOf(mod) {
  return (mod && mod.folder) || '';
}

module.exports = { ModuleTerminals };
