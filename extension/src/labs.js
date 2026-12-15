// @ts-check
'use strict';
/**
 * The pastas do desafio: where each one is, creating it when a módulo opens (setup.sh), recreating
 * it on Recomeçar (reset.sh), and the views that follow the active módulo's.
 *
 * A pasta do desafio belongs to every módulo that uses it (06 and 07 share one): when it is created
 * or recreated, all of them start over. The views of the active módulo (Arquivos, the graph, its
 * bash) follow its pasta do desafio in one step, `follow`, both when a módulo opens and when the
 * active módulo's folder is recreated. Callers pass a módulo; the folders, the scripts, the módulos
 * that share a folder and what the views are told are decided here.
 *
 * The scripts run through ./shell. The views are a port: the graph panel and Arquivos in the
 * controller, a recording fake in the tests. The bash of each folder is moduleTerminals.js.
 */

const vscode = require('vscode');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { runScript } = require('./shell');

/** @typedef {{ id: string, exercise: string|null, folder: string|null }} Modulo a módulo of the course (course.js) */
/**
 * What follows the active módulo's pasta do desafio (the seam): the graph panel and Arquivos in the
 * controller, a recording fake in the tests.
 * @typedef {object} LabViews
 * @property {(view: { root: string|null, description: string, message: string|null }) => void} files
 *   Arquivos shows the folder `root` (its name as `description`), or `message` for a módulo without one
 * @property {(dir: string|null, opts: { recreated: boolean }) => void} graph the graph shows the
 *   repository in `dir`; `recreated`: the folder was replaced since, so it is watched anew even if
 *   the graph already showed it
 */

class Labs {
  /**
   * @param {{
   *   paths: { labs: string, backups: string },
   *   course: { modules: Modulo[] },
   *   progress: import('./progress').Progress,
   *   terminals: Pick<import('./moduleTerminals').ModuleTerminals<any>, 'show'|'release'>,
   *   views: LabViews,
   *   activeId: () => string|null,
   *   invalidated: (ids: string[]) => void,
   *   log: (m: string) => void,
   * }} deps `invalidated`: these módulos started over (their pasta do desafio was created or
   *   recreated): what the desafio panel showed of them goes, and the list shows their progress
   */
  constructor(deps) {
    this.#deps = deps;
  }

  #deps;
  /** @type {Set<string>} folders created or recreated since the views last followed them */
  #replaced = new Set();

  /** Absolute path of the módulo's pasta do desafio, or null if it has none. @param {Modulo|null|undefined} mod */
  dir(mod) {
    return mod && mod.folder ? path.join(this.#deps.paths.labs, mod.folder) : null;
  }

  /** @param {Modulo|null|undefined} mod */
  exists(mod) {
    const dir = this.dir(mod);
    return !!dir && fs.existsSync(dir);
  }

  /**
   * The módulos that use the módulo's pasta do desafio, in course order (06 and 07 share one);
   * just the módulo if it has none.
   * @param {Modulo} mod
   */
  sharing(mod) {
    return mod.folder ? this.#deps.course.modules.filter((m) => m.folder === mod.folder) : [mod];
  }

  /**
   * The name of the GitHub repository the student creates from the pasta do desafio 06 (06 and 07
   * use it; REPO-DO-CURSO in the slides): generated the first time, kept with the first módulo
   * that uses the folder, and forgotten when the folder is created or recreated. Undefined for
   * the other módulos.
   * @param {Modulo} mod @returns {string|undefined}
   */
  repoName(mod) {
    if (!mod.folder || number(mod.folder) !== '06') return undefined;
    const { progress } = this.#deps;
    const [first] = this.sharing(mod);
    let name = progress.get(first.id).repoName;
    if (!name) {
      name = `gitcurso-${crypto.randomBytes(4).toString('hex')}`;
      progress.update(first.id, { repoName: name });
    }
    return name;
  }

  /**
   * Opening a módulo: its pasta do desafio is generated with setup.sh if it does not exist or is
   * empty (16's stays empty until the student clones the fork), and the módulos that use it start
   * over. False if it could not be generated (the student is told to look at Diagnóstico).
   * @param {Modulo} mod @returns {Promise<boolean>}
   */
  async ensure(mod) {
    const dir = this.dir(mod);
    if (!mod.folder || !dir) return true;
    const nn = number(mod.folder);
    if (fs.existsSync(dir) && (nn === '16' || fs.readdirSync(dir).length > 0)) return true;
    return vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: `Preparando a pasta do desafio ${mod.exercise}…` },
      async () => {
        const r = await runScript(/** @type {any} */ (this.#deps.paths), 'setup.sh', [nn]);
        this.#deps.log(`setup.sh ${nn}: exit ${r.code}${r.stderr ? `\n${r.stderr}` : ''}`);
        if (r.code !== 0 || !fs.existsSync(dir)) {
          vscode.window.showErrorMessage(`Não consegui preparar a pasta do desafio ${mod.exercise}. Veja Diagnóstico do curso.`, 'Diagnóstico')
            .then((x) => { if (x) vscode.commands.executeCommand('gitcourse.diagnostics'); });
          return false;
        }
        this.#replaced.add(mod.folder);
        this.invalidate(mod);
        return true;
      },
    );
  }

  /**
   * The views follow the módulo's pasta do desafio (it opened, or its folder was recreated):
   * Arquivos, the graph and the folder's bash. Each folder keeps its bash: the previous módulo's
   * stays open, hidden, and the panel's "+" follows the módulo.
   * @param {Modulo} mod
   */
  async follow(mod) {
    const dir = this.dir(mod);
    const { views } = this.#deps;
    views.files({ root: dir, description: mod.folder || '', message: dir ? null : emptyFiles(mod) });
    views.graph(dir, { recreated: !!mod.folder && this.#replaced.delete(mod.folder) });
    await this.#deps.terminals.show(mod);
  }

  /**
   * Recomeçar: a copy of the pasta do desafio is kept (the 5 most recent per folder), its bash is
   * closed, also when hidden, and waited for (Windows lets go of the folder), reset.sh recreates
   * it, and the módulos that use it start over. Without a copy nothing changes. The caller has
   * closed the folder's tabs.
   * @param {Modulo} mod
   * @returns {Promise<{ ok: boolean, active: boolean, backup: string|null, message: string|null }>}
   *   `active`: the folder is the active módulo's; `message`: what the desafio panel says (null if
   *   nothing changed)
   */
  async recreate(mod) {
    const activeId = this.#deps.activeId();
    const active = this.sharing(mod).some((m) => m.id === activeId);
    if (!mod.folder) return { ok: false, active, backup: null, message: null };
    let backup;
    try {
      backup = this.#backup(mod.folder);
    } catch (err) {
      this.#deps.log(`backup: ${err && err.message}`);
      vscode.window.showErrorMessage('Não consegui fazer a cópia. Mantive a pasta do desafio como está. Confira o espaço em disco e tente novamente.');
      return { ok: false, active, backup: null, message: null };
    }
    await this.#deps.terminals.release(mod);
    const nn = number(mod.folder);
    const r = await runScript(/** @type {any} */ (this.#deps.paths), 'reset.sh', [nn], { cwd: this.#deps.paths.labs });
    this.#deps.log(`reset.sh ${nn}: exit ${r.code}${r.stderr ? `\n${r.stderr}` : ''}`);
    this.#replaced.add(mod.folder);
    this.invalidate(mod);
    const ok = r.code === 0;
    const message = ok
      ? `Pasta do desafio recriada.${backup ? ` Cópia do anterior: ${backup}` : ''}`
      : `Não consegui recriar a pasta do desafio. Tente Recomeçar novamente.${backup ? ` Cópia do anterior em ${backup}` : ''}`;
    if (!ok) vscode.window.showErrorMessage(message);
    else if (!active) vscode.window.showInformationMessage(`Desafio ${mod.exercise} pronto para recomeçar.`);
    // The active módulo's views follow the new folder (a new bash in it, since the old one closed).
    const shown = active && this.#deps.course.modules.find((m) => m.id === activeId);
    if (shown) await this.follow(shown);
    return { ok, active, backup, message };
  }

  /**
   * Copies the pasta do desafio before Recomeçar and keeps the 5 most recent copies of it.
   * Null if there is nothing to copy (missing or empty).
   * @param {string} folder
   */
  #backup(folder) {
    const { paths } = this.#deps;
    const dir = path.join(paths.labs, folder);
    if (!fs.existsSync(dir) || fs.readdirSync(dir).length === 0) return null;
    const stamp = new Date().toISOString().replace(/[:T]/g, '-');
    const target = path.join(paths.backups, `${folder}-${stamp}`);
    fs.mkdirSync(paths.backups, { recursive: true });
    fs.cpSync(dir, target, { recursive: true, errorOnExist: true, force: false });
    try {
      const old = fs.readdirSync(paths.backups).filter((n) => n.startsWith(`${folder}-`)).sort();
      for (const n of old.slice(0, Math.max(0, old.length - 5))) fs.rmSync(path.join(paths.backups, n), { recursive: true, force: true });
    } catch (err) {
      this.#deps.log(`old backups: ${err && err.message}`);
    }
    return target;
  }

  /**
   * The módulos that use the módulo's pasta do desafio start over (it was created or recreated):
   * back to the first slide, not verified, the folder's GitHub repository name forgotten. The
   * active one keeps its mode (in the desafio, it stays in progress); the others go back to the
   * slides, with the graph as the módulo asks.
   * @param {Modulo} mod
   */
  invalidate(mod) {
    const { progress } = this.#deps;
    const activeId = this.#deps.activeId();
    const mode = activeId ? progress.get(activeId).mode : 'lesson';
    const ids = this.sharing(mod).map((m) => m.id);
    for (const id of ids) {
      progress.restart(id, { open: id === activeId && mode === 'exercise' });
      progress.update(id, {
        ...(id === activeId ? {} : { mode: 'lesson', graph: null }),
        ...(progress.get(id).repoName ? { repoName: null } : {}),
      });
    }
    this.#deps.invalidated(ids);
  }
}

/** The number of a pasta do desafio, as setup.sh and reset.sh take it ("06-primeiro-push" → "06"). @param {string} folder */
function number(folder) {
  return folder.slice(0, 2);
}

/** What Arquivos says for a módulo without a pasta do desafio. @param {Modulo} mod */
function emptyFiles(mod) {
  return mod.exercise === '00'
    ? 'A configuração vale para todo o curso. Você vai preenchê-la pelo terminal.'
    : 'Os arquivos aparecem aqui quando você abrir o primeiro repositório.';
}

module.exports = { Labs };
