// @ts-check
'use strict';
/**
 * Local progress, stored as versioned JSON in %LOCALAPPDATA%\GitCourse\v<version>\progress\progress.json.
 * Written atomically (temp file + rename). Only metadata: never file contents or tokens.
 */

const fs = require('fs');
const path = require('path');

const SCHEMA = 1;

/**
 * @typedef {'not-started'|'in-progress'|'completed'} Status
 * @typedef {{ lastFile?: string|null, repoName?: string|null, currentSlide: number, mode: 'lesson'|'exercise', exerciseStatus: Status, completedAt: string|null,
 *             lastOpenedAt: string|null, checks: number, answerViewed: boolean, graph: boolean|null }} ModuleProgress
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
        currentSlide: 0, mode: 'lesson', exerciseStatus: 'not-started', completedAt: null,
        lastOpenedAt: null, checks: 0, answerViewed: false, graph: null,
      };
    }
    return this.data.modules[id];
  }

  /** @param {string} id @param {Partial<ModuleProgress>} patch */
  update(id, patch) {
    Object.assign(this.get(id), patch);
    this.scheduleSave();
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

module.exports = { Progress };
