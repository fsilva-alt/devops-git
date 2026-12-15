// @ts-check
'use strict';
/**
 * Local progress, stored as versioned JSON in %LOCALAPPDATA%\GitCourse\v<version>\progress\progress.json.
 * Written atomically (temp file + rename). Only metadata: never file contents or tokens.
 */

const fs = require('fs');
const path = require('path');

const SCHEMA = 1;

/** Desafio verificado: it passed Verificar at least once, and stays so until Recomeçar. */
function isVerified(p) {
  return p.exerciseStatus === 'completed';
}

/**
 * @typedef {'not-started'|'in-progress'|'completed'} Status
 * @typedef {{ extra: boolean, messages: string[] }} Approval the last passing check, as the approval panel shows it
 * @typedef {{ ok: boolean, error?: string, at: string, approval?: Approval|null }} CheckRecord what is kept of a
 *   Verificar: it passed, failed or could not run (error), when, and for a passing one the approval panel
 * @typedef {{ lastFile?: string|null, repoName?: string|null, currentSlide: number, mode: 'lesson'|'exercise', exerciseStatus: Status, completedAt: string|null,
 *             checks: number, graph: boolean|null, approval?: Approval|null }} ModuleProgress
 */

class Progress {
  /** @param {string} file @param {string} courseVersion */
  constructor(file, courseVersion) {
    this.file = file;
    this.timer = null;
    /** @type {{ schemaVersion: number, courseVersion: string, activeModule: string|null, modules: Record<string, ModuleProgress> }} */
    this.data = { schemaVersion: SCHEMA, courseVersion, activeModule: null, modules: {} };
    for (const candidate of [file, `${file}.bak`]) {
      try {
        const raw = JSON.parse(fs.readFileSync(candidate, 'utf8'));
        if (raw && raw.schemaVersion === SCHEMA && raw.courseVersion === courseVersion && raw.modules) {
          this.data = { ...this.data, ...raw };
          break;
        }
      } catch { /* new profile, or interrupted write: try the previous snapshot */ }
    }
  }

  /** @param {string} id @returns {ModuleProgress} */
  get(id) {
    if (!this.data.modules[id]) {
      this.data.modules[id] = {
        currentSlide: 0, mode: 'lesson', exerciseStatus: 'not-started', completedAt: null, checks: 0, graph: null,
      };
    }
    return this.data.modules[id];
  }

  /** @param {string} id @param {Partial<ModuleProgress>} patch */
  update(id, patch) {
    Object.assign(this.get(id), patch);
    this.scheduleSave();
  }

  /**
   * Passing verifies the exercise. A later failure (the student kept experimenting in the same
   * folder) does not undo that: only Recomeçar does.
   * @param {string} id @param {CheckRecord} check
   */
  recordCheck(id, check) {
    const p = this.get(id);
    const patch = { checks: (p.checks || 0) + 1 };
    if (check.ok) Object.assign(patch, { exerciseStatus: 'completed', completedAt: p.completedAt || check.at, approval: check.approval || null });
    else if (!check.error && !isVerified(p)) patch.exerciseStatus = 'in-progress';
    this.update(id, patch);
  }

  /**
   * Recomeçar: the exercise goes back to its first slide, is no longer verified and forgets its approval.
   * @param {string} id @param {{ open?: boolean }} [o] open: the student is in this exercise now, so it stays in progress
   */
  restart(id, { open = false } = {}) {
    this.update(id, {
      exerciseStatus: open ? 'in-progress' : 'not-started',
      currentSlide: 0, lastFile: null, completedAt: null, checks: 0, approval: null,
    });
  }

  get active() { return this.data.activeModule; }
  set active(id) {
    this.data.activeModule = id;
    this.scheduleSave();
  }

  scheduleSave() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.save(), 250);
  }

  save() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      const tmp = `${this.file}.tmp-${process.pid}`;
      fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
      if (fs.existsSync(this.file)) fs.copyFileSync(this.file, `${this.file}.bak`);
      fs.renameSync(tmp, this.file);
    } catch (err) {
      console.error('[gitcourse] could not save progress:', err);
    }
  }
}

module.exports = { Progress, isVerified };
