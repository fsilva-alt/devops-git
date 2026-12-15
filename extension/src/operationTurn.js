// @ts-check
'use strict';
/**
 * The operation turn: one transition at a time.
 *
 * The course does one thing at a time to the pastas do desafio and to the window: opening a
 * módulo, Verificar, Recomeçar, Simular o colega, Apagar dados e reiniciar, or applying a layout.
 * This module owns what runs (the operation, the layouts being applied, the window closing, the
 * módulo being opened) and what waits (the módulo "a seguir"). The rest of the course says what it
 * wants to do, by kind of action, and learns whether it runs now, waits or is dropped. Starting
 * and ending operations, and opening the módulo "a seguir" when nothing runs any more, happen
 * here. Pure: the controller gives it how to open a módulo and which one is active.
 */

/**
 * What is running. 'prepare' is a módulo opening (its pasta do desafio is prepared, the views
 * follow it); the others are Verificar, Recomeçar, Simular o colega and Apagar dados e reiniciar.
 * @typedef {'prepare'|'check'|'reset'|'colleague'|'factoryReset'} OperationKind
 */
/**
 * Kinds of action:
 * - navigation: open a módulo (a card, "Escolher módulo…", the panel's links and buttons);
 * - operation: Verificar, Recomeçar, Simular o colega, Apagar dados e reiniciar;
 * - layout: a layout the student asks for (Grafo, slides ↔ desafio, Restaurar painéis, the graph's position);
 * - terminal: show or open a terminal (Terminal, Novo terminal, Abrir terminal aqui);
 * - panel: any other button of the slides panel, on the active módulo;
 * - editorEvent: the student opened or closed an editor (it moves to the editor column; the graph stays closed);
 * - keepOpen: the slides or a file of the pasta do desafio, closed by the student, come back;
 * - lastFile: the file being edited is remembered for the next time.
 * @typedef {'navigation'|'operation'|'layout'|'terminal'|'panel'|'editorEvent'|'keepOpen'|'lastFile'} Action
 */
/** @typedef {'run'|'wait'|'drop'} Decision */
/** @typedef {{ kind: OperationKind, end: () => Promise<void> }} Running */

/**
 * While these run, a pasta do desafio is created, recreated or deleted, or the active módulo
 * changes: nothing opens a terminal in it or applies a layout (which shows the terminal) meanwhile.
 * @type {OperationKind[]}
 */
const REPLACING = ['prepare', 'reset', 'factoryReset'];

class OperationTurn {
  /**
   * @param {{
   *   openModule: (id: string, opts: object) => Promise<void>,
   *   activeId: () => string|null,
   *   changed: () => void,
   *   now?: () => number,
   * }} deps `openModule` opens a módulo (it runs as the 'prepare' operation); `changed` tells the
   *   views that what runs or waits changed (an operation started or ended, a módulo waits)
   */
  constructor(deps) {
    this.#deps = deps;
    this.#now = deps.now || Date.now;
  }

  #deps;
  /** @type {() => number} */
  #now;
  /** @type {OperationKind|null} */
  #operation = null;
  /** @type {string|null} the módulo the running opening goes to: until it opens, it counts as the active one */
  #target = null;
  /** @type {{ id: string, opts: object }|null} the módulo "a seguir": the last one asked for during an operation */
  #waiting = null;
  /** layouts being applied: one may run inside another, or inside an opening */
  #layouts = 0;
  /** the window is closing: nothing runs or opens any more */
  #closing = false;
  /** until this time (ms), what closes was closed by the course itself: it does not come back */
  #keepOpenPausedUntil = 0;

  /**
   * What an action of this kind does now.
   * @param {Action} action @returns {Decision}
   */
  decide(action) {
    if (this.#closing) return 'drop';
    const op = this.#operation;
    const layout = this.#layouts > 0;
    const replacing = op !== null && REPLACING.includes(op);
    switch (action) {
      // Apagar dados e reiniciar ends with the window closing: nothing waits for it.
      case 'navigation': return op === 'factoryReset' ? 'drop' : op || layout ? 'wait' : 'run';
      case 'operation':
      case 'layout':
      case 'lastFile': return op || layout ? 'drop' : 'run';
      case 'terminal': return replacing ? 'drop' : 'run';
      // The panel may still show the previous módulo while the next one opens.
      case 'panel': return op === 'prepare' || op === 'factoryReset' ? 'drop' : 'run';
      // During a layout, the editors that open and close are the course's own.
      case 'editorEvent': return layout ? 'drop' : 'run';
      case 'keepOpen': return replacing || layout || this.#now() < this.#keepOpenPausedUntil ? 'drop' : 'run';
      default: throw new Error(`unknown action: ${action}`);
    }
  }

  /**
   * A módulo was asked for (a card, "Escolher módulo…", the panel's links and buttons). It opens
   * now, as the 'prepare' operation, or waits "a seguir": the last one asked for wins, and asking
   * for the active módulo (or the one opening) cancels it. Resolves when the opening, and whatever
   * waited for it, ended.
   * @param {string} id @param {object} [opts] @returns {Promise<Decision>}
   */
  async navigate(id, opts = {}) {
    const decision = this.decide('navigation');
    if (decision === 'wait') {
      this.#waiting = id === (this.#target || this.#deps.activeId()) ? null : { id, opts };
      this.#deps.changed();
    }
    if (decision !== 'run') return decision;
    this.#waiting = null;
    const opening = this.#start('prepare', id);
    try {
      await this.#deps.openModule(id, opts);
    } finally {
      await opening.end();
    }
    return 'run';
  }

  /**
   * An operation on a pasta do desafio starts, or null: something else runs, and it is dropped.
   * Its `end()` (once; later calls do nothing) lets the módulo "a seguir" open.
   * @param {Exclude<OperationKind, 'prepare'>} kind @returns {Running|null}
   */
  begin(kind) {
    return this.decide('operation') === 'run' ? this.#start(kind, null) : null;
  }

  /**
   * A layout is applied while `apply` runs (the course moves its own editors). Always runs: the
   * caller decided before (an action of kind 'layout'), or it is part of something running. When
   * it ends, the módulo "a seguir" opens if nothing else runs.
   * @template T @param {() => Promise<T>} apply @returns {Promise<T>}
   */
  async layout(apply) {
    this.#layouts++;
    this.pauseKeepOpen(); // a new layout moves editors between groups
    try {
      return await apply();
    } finally {
      this.#layouts--;
      await this.#settled();
    }
  }

  /**
   * The course closes tabs itself (switching módulos, Recomeçar): for `ms`, what closes does not
   * come back ('keepOpen' is dropped).
   */
  pauseKeepOpen(ms = 2500) {
    this.#keepOpenPausedUntil = Math.max(this.#keepOpenPausedUntil, this.#now() + ms);
  }

  /** The window is closing: from now on every action is dropped. */
  close() { this.#closing = true; }

  /** What the views show: the operation running, the módulo "a seguir", and whether the window is closing. */
  snapshot() {
    return { operation: this.#operation, waiting: this.#waiting ? this.#waiting.id : null, closing: this.#closing };
  }

  /** @param {OperationKind} kind @param {string|null} target @returns {Running} */
  #start(kind, target) {
    this.#operation = kind;
    this.#target = target;
    this.#deps.changed();
    let ended = false;
    return {
      kind,
      end: async () => {
        if (ended) return;
        ended = true;
        this.#operation = null;
        this.#target = null;
        await this.#settled();
      },
    };
  }

  /** Something ended: the views show it and, if nothing runs any more, the módulo "a seguir" opens. */
  async #settled() {
    this.#deps.changed();
    const next = this.#waiting;
    if (!next || this.decide('navigation') !== 'run') return;
    this.#waiting = null;
    await this.navigate(next.id, next.opts);
  }
}

module.exports = { OperationTurn };
