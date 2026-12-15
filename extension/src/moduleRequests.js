// @ts-check
'use strict';
/**
 * Asking for a module while the course is busy. One transition at a time: a module asked for
 * during an operation (a module opening, Verificar, Recomeçar…) waits, marked "a seguir" in the
 * list, and opens when the operation ends. Pure: the controller says when it is busy.
 *
 * The rule: the last module asked for wins; asking for the active module (or the one opening)
 * cancels the one waiting. Nothing here starts an operation, so a Verificar always ends in the
 * module it started in.
 */

/** @typedef {{ id: string, opts: object }} Request */

class ModuleRequests {
  constructor() {
    /** @type {Request|null} the last module asked for during the operation */
    this.pending = null;
    /** @type {string|null} the module the running transition opens */
    this.target = null;
  }

  /**
   * The card marked "a seguir": only a module asked for during an operation. The module the
   * running transition opens waits for nothing, so it is not marked.
   */
  get waiting() { return this.pending ? this.pending.id : null; }

  /**
   * A module was asked for: a card, "Escolher módulo…" or a link between chapters.
   * @param {string} id @param {object} opts
   * @param {{ busy: boolean, activeId: string|null }} now
   * @returns {Request|null} the request to start now, or null: it waits for the operation to end
   */
  ask(id, opts, now) {
    if (!now.busy) {
      this.pending = null;
      return { id, opts };
    }
    this.pending = id === (this.target || now.activeId) ? null : { id, opts };
    return null;
  }

  /** A transition to `id` starts: until it ends, `id` counts as the active module. @param {string} id */
  opening(id) { this.target = id; }

  /** The transition ended. */
  opened() { this.target = null; }

  /** The operation ended: the module waiting, to start now. */
  take() {
    const next = this.pending;
    this.pending = null;
    return next;
  }
}

module.exports = { ModuleRequests };
