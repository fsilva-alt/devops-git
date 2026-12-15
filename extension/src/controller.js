// @ts-check
'use strict';
/**
 * Course controller: the active module, its mode (lesson/exercise) and every action.
 *
 * Opening a module:
 *   1. prepare its lab (setup.sh NN, only if missing), 2. save work and remember the module,
 *   3. point the file tree and the graph at the lab folder, 4. open a Git Bash in it,
 *   5. apply the lesson or exercise layout, 6. show the graph if the module asks for it.
 * The window never reloads: the workspace is the labs folder, and the course views follow
 * the active lab.
 */

const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const { renderSlides } = require('./course');
const markdown = require('./markdown');
const { runScript, stripAnsi } = require('./shell');
const { applySettings, setTerminalDirectory } = require('./settings');
const { applyLayout } = require('./layout');
const { classroomLinks } = require('./classroom');
const { terminalFolder } = require('./terminalSlots');
const { OperationTurn } = require('./operationTurn');
const { checkFeedback, checkRecord } = require('./panels/checkFeedback');
const { panelTitle } = require('./panels/panelTitle');
const { isVerified } = require('./progress');

/** Messages from the slides panel that ask for a module ("Próximo", links between chapters, "Abrir NN"). */
const NAVIGATION = ['first', 'openLink', 'openModule', 'join'];

class Controller {
  /**
   * @param {{ context: import('vscode').ExtensionContext, paths: any, course: any, progress: import('./progress').Progress,
   *           session: import('./auth/session').GitHubSession, log: (m: string) => void }} deps
   */
  constructor(deps) {
    this.context = deps.context;
    this.paths = deps.paths;
    this.course = deps.course;
    this.progress = deps.progress;
    this.session = deps.session;
    this.log = deps.log;
    /** @type {string|null} */
    this.activeId = null;
    /**
     * One transition at a time: what runs, what waits ("a seguir" in the list), and whether each
     * action runs now, waits or is dropped (operationTurn.js).
     */
    this.turn = new OperationTurn({
      openModule: (id, opts) => this.openModule(id, opts),
      activeId: () => this.activeId,
      changed: () => {
        this.pushLesson();
        this.moduleCards.refresh();
      },
    });
    const request = process.env.GITCOURSE_RESET_REQUEST || '';
    this.resetRequest = /^\.reset-[a-f0-9]{32}$/.test(request) ? path.join(this.paths.home, request) : null;
    this.results = new Map();
    this.answers = new Map();
    this.messages = new Map();
    this.graphExpanded = false;
    this.keepOpenShown = false;
    // set by extension.js
    this.lesson = /** @type {import('./panels/lessonPanel').LessonPanel} */ (/** @type {any} */ (null));
    this.graph = /** @type {import('./panels/graphPanel').GraphPanel} */ (/** @type {any} */ (null));
    this.terminal = /** @type {import('./terminal').CourseTerminal} */ (/** @type {any} */ (null));
    this.moduleCards = /** @type {import('./views/moduleCards').ModuleCards} */ (/** @type {any} */ (null));
    this.fileTree = /** @type {import('./views/fileTree').FileTree} */ (/** @type {any} */ (null));
    this.fileView = /** @type {import('vscode').TreeView<any>} */ (/** @type {any} */ (null));
    this.brokerEnv = () => ({});
  }

  // ------------------------------------------------------------------ lookups

  module(id) { return this.course.modules.find((m) => m.id === id) || null; }
  get activeModule() { return this.activeId ? this.module(this.activeId) : null; }
  get mode() {
    const m = this.activeModule;
    return m ? this.progress.get(m.id).mode : 'lesson';
  }

  /** Absolute path of the module's lab folder, or null. */
  labPath(mod) { return mod && mod.folder ? path.join(this.paths.labs, mod.folder) : null; }

  labExists(mod) {
    const dir = this.labPath(mod);
    return !!dir && fs.existsSync(dir);
  }

  /** Working directory for the terminal: the lab, or the labs folder. */
  cwdFor(mod) {
    const dir = this.labPath(mod);
    return dir && fs.existsSync(dir) ? dir : this.paths.labs;
  }

  /** Shows the module's terminal (its folder's, started in cwdFor), opening one if it has none. */
  revealTerminal(mod, preserveFocus = true) {
    return this.terminal.reveal(terminalFolder(mod), this.cwdFor(mod), preserveFocus);
  }

  // The student's terminal actions are ignored while a pasta do desafio is created, recreated or
  // deleted (the turn's 'terminal'): a bash started in it then would hold the folder.

  /** The Terminal button: the active module's terminal. */
  showTerminal() {
    const mod = this.activeModule;
    if (mod && this.turn.decide('terminal') === 'run') this.revealTerminal(mod, false);
  }

  /** "Novo terminal" (command, Ajuda): a fresh terminal for the active module; the other folders keep theirs. */
  newTerminal() {
    const mod = this.activeModule;
    if (mod && this.turn.decide('terminal') === 'run') this.openTerminal(mod, { preserveFocus: false });
  }

  /**
   * "Abrir terminal aqui" (Arquivos): a fresh terminal in `dir`. The Arquivos view shows the active
   * lab, so it takes the place of that folder's terminal.
   * @param {string} dir
   */
  openTerminalIn(dir) {
    if (this.turn.decide('terminal') === 'run') this.terminal.open(terminalFolder(this.activeModule), dir, { preserveFocus: false });
  }

  /**
   * A fresh terminal for the module, in cwdFor; only that folder's previous one closes.
   * @param {{ preserveFocus?: boolean }} [opts]
   */
  openTerminal(mod, opts) {
    return this.terminal.open(terminalFolder(mod), this.cwdFor(mod), opts);
  }

  graphVisible(mod) {
    if (!mod) return false;
    const p = this.progress.get(mod.id);
    return p.graph === null || p.graph === undefined ? p.mode === 'exercise' && mod.graph : p.graph;
  }

  // ------------------------------------------------------------------ start-up

  async start() {
    fs.mkdirSync(this.paths.labs, { recursive: true });
    // The "global" defaults (init.defaultBranch, core.editor, pull.rebase) in the course gitconfig.
    const config = await runScript(this.paths, 'setup.sh', ['--config']);
    if (config.code !== 0) {
      this.log(`setup.sh --config: ${config.code} ${config.stderr}`);
      vscode.window.showErrorMessage('Não consegui configurar o Git do curso. Abra o desafio 00 e clique em Verificar.');
    }
    const first = this.course.modules[0];
    const id = this.progress.active && this.module(this.progress.active) ? this.progress.active : first && first.id;
    if (id) await this.requestModule(id, { initial: true });
    await this.sizePanelOnce();
  }

  /** The default panel is tall on a maximized window; on the first run, give the slides more room. */
  async sizePanelOnce() {
    const key = 'gitcourse.panelSized';
    if (this.context.globalState.get(key) || !this.terminal.terminal) return;
    await this.context.globalState.update(key, true);
    try {
      // Resize commands act on the focused part: grow the editor area (the panel shrinks).
      await vscode.commands.executeCommand('workbench.action.focusFirstEditorGroup');
      await new Promise((r) => setTimeout(r, 300));
      for (let i = 0; i < 4; i++) await vscode.commands.executeCommand('workbench.action.increaseViewHeight');
    } catch (err) {
      this.log(`panel size: ${err && err.message}`);
    }
    const mod = this.activeModule;
    if (mod && this.mode === 'lesson') this.lesson.show(vscode.ViewColumn.One, false);
  }

  // ------------------------------------------------------------------ modules

  /**
   * One transition at a time. A module asked for during an operation (a card, "Escolher
   * módulo…", a link between chapters) waits, marked "a seguir" in the list, and opens when the
   * operation ends (operationTurn.js). Never send a command to the previous lab during setup.
   */
  async requestModule(id, opts = {}) {
    if (this.module(id)) await this.turn.navigate(id, opts);
  }

  /** "Escolher módulo…": every module in a quick pick. */
  async chooseModule() {
    const pick = await vscode.window.showQuickPick(this.course.modules.map((m) => ({
      label: m.exercise ? `${m.exercise} · ${m.title}` : m.title, description: m.part, id: m.id,
    })), { placeHolder: 'Escolha um módulo' });
    if (pick) await this.requestModule(pick.id);
  }

  /**
   * @param {string} id
   * @param {{ mode?: 'lesson'|'exercise', slide?: number, initial?: boolean }} [opts]
   */
  async openModule(id, opts = {}) {
    const mod = this.module(id);
    if (!mod) return;
    const prev = this.activeModule;
    const changed = !prev || prev.id !== mod.id;
    if (!await this.prepareLab(mod)) {
      if (!prev && mod !== this.course.modules[0]) await this.openModule(this.course.modules[0].id, { initial: true });
      return;
    }
    if (changed && prev) {
      if (!await this.closeFileTabs()) return;
      this.answers.delete(prev.id);
    }
    const p = this.progress.get(mod.id);
    this.activeId = mod.id;
    this.progress.active = mod.id;
    /** @type {Partial<import('./progress').ModuleProgress>} */
    const patch = {};
    if (opts.slide !== undefined) patch.currentSlide = opts.slide;
    if (opts.mode) patch.mode = opts.mode;
    if (!mod.exercise) patch.mode = 'lesson';
    if (p.currentSlide >= mod.slides.length || mod.slides[p.currentSlide]?.isExercise) patch.currentSlide = 0;
    this.progress.update(mod.id, patch);

    if (changed) this.graphExpanded = false;
    await setTerminalDirectory(this.cwdFor(mod), this.log);
    this.fileTree.setRoot(this.labPath(mod));
    this.updateFileView(mod);
    this.graph.setDir(this.labPath(mod));
    // Each folder keeps its terminal: the previous module's stays open (hidden), with whatever runs in it.
    this.revealTerminal(mod);
    await vscode.commands.executeCommand('setContext', 'gitcourse.hasLab', !!mod.folder);
    await this.applyMode(this.progress.get(mod.id).mode, { initial: opts.initial });
    // The cards scroll the active module into view when it changes.
    this.moduleCards.refresh();
  }

  updateFileView(mod) {
    if (!this.fileView) return;
    const dir = this.labPath(mod);
    this.fileView.description = mod.folder || '';
    if (!mod.folder) {
      this.fileView.message = mod.exercise === '00'
        ? 'A configuração vale para todo o curso. Você vai preenchê-la pelo terminal.'
        : 'Os arquivos aparecem aqui quando você abrir o primeiro repositório.';
    } else if (!dir || !fs.existsSync(dir)) {
      this.fileView.message = 'Preparando a pasta do desafio…';
    } else {
      this.fileView.message = undefined;
    }
  }

  /** Generates the module's lab with setup.sh if it does not exist yet. */
  async prepareLab(mod) {
    if (!mod.folder) return true;
    const dir = this.labPath(mod);
    const empty = !dir || !fs.existsSync(dir) || fs.readdirSync(dir).length === 0;
    if (!empty) return true;
    if (mod.exercise === '16' && fs.existsSync(dir)) return true;
    const nn = mod.folder.slice(0, 2);
    return vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: `Preparando a pasta do desafio ${mod.exercise}…` },
      async () => {
        const r = await runScript(this.paths, 'setup.sh', [nn]);
        this.log(`setup.sh ${nn}: exit ${r.code}${r.stderr ? `\n${r.stderr}` : ''}`);
        if (r.code !== 0 || !fs.existsSync(dir)) {
          vscode.window.showErrorMessage(`Não consegui preparar a pasta do desafio ${mod.exercise}. Veja Diagnóstico do curso.`, 'Diagnóstico')
            .then((x) => { if (x) vscode.commands.executeCommand('gitcourse.diagnostics'); });
          return false;
        }
        this.clearLabProgress(mod);
        return true;
      },
    );
  }

  isGitEditor(uri) {
    return uri && uri.scheme === 'file' && /[\\/]\.git[\\/](COMMIT_EDITMSG|MERGE_MSG|TAG_EDITMSG|SQUASH_MSG|rebase-merge[\\/]git-rebase-todo)$/i.test(uri.fsPath);
  }

  async saveWork() {
    if (this.fileTabs().some((t) => this.isGitEditor(/** @type {any} */ (t.input)?.uri))) {
      vscode.window.showWarningMessage('O Git aguarda a mensagem do commit. Selecione a aba em .git, salve com Ctrl+S e feche com Ctrl+W.');
      return false;
    }
    if (!await vscode.workspace.saveAll(false)) {
      vscode.window.showErrorMessage('Não consegui salvar todas as alterações. Confira as abas com mudanças e salve com Ctrl+S antes de continuar.');
      return false;
    }
    return true;
  }

  /**
   * Every tab except the course's own panels (slides, graph); only those inside `dir` if given.
   * @param {string|null} [dir]
   */
  fileTabs(dir = null) {
    const prefix = dir ? dir.toLowerCase() + path.sep : null;
    const tabs = [];
    for (const group of vscode.window.tabGroups.all) {
      for (const tab of group.tabs) {
        const input = /** @type {any} */ (tab.input);
        if (input instanceof vscode.TabInputWebview && /gitcourse\./.test(input.viewType)) continue;
        if (prefix) {
          const uri = input && (input.uri || input.modified);
          if (!uri || uri.scheme !== 'file' || !uri.fsPath.toLowerCase().startsWith(prefix)) continue;
        }
        tabs.push(tab);
      }
    }
    return tabs;
  }

  /**
   * Clears the file tabs: when switching modules (all of them) or before Recomeçar (the lab's).
   * Everything is saved first; an unsaved new untitled file is left alone.
   * @param {string|null} [dir]
   */
  async closeFileTabs(dir = null) {
    if (!await this.saveWork()) return false;
    this.turn.pauseKeepOpen();
    const tabs = this.fileTabs(dir).filter((t) => !t.isDirty);
    if (tabs.length && !await vscode.window.tabGroups.close(tabs, true)) return false;
    return !this.fileTabs(dir).some((t) => t.isDirty && /** @type {any} */ (t.input)?.uri?.scheme === 'file');
  }

  // ------------------------------------------------------------------ nothing closes
  // The course's own closes (switching modules, Recomeçar, layout) are not undone: the turn
  // drops 'keepOpen' meanwhile.

  /** The slides were closed (tab menu, middle click): they come back. */
  onLessonClosed() {
    if (this.turn.decide('keepOpen') !== 'run') return;
    setTimeout(() => {
      if (this.turn.decide('keepOpen') === 'run' && !this.lesson.visible && this.activeModule) this.applyMode(this.mode);
    }, 150);
  }

  /** A file of the lab was closed during the exercise: it comes back in the editor column. */
  onTabsClosed(tabs) {
    if (this.turn.decide('keepOpen') !== 'run' || this.mode !== 'exercise') return;
    const dir = this.labPath(this.activeModule);
    const prefix = dir ? dir.toLowerCase() + path.sep : null;
    const reopen = [];
    for (const tab of tabs) {
      const input = /** @type {any} */ (tab.input);
      if (!(input instanceof vscode.TabInputText) || input.uri.scheme !== 'file') continue;
      const f = input.uri.fsPath.toLowerCase();
      const ours = (prefix && f.startsWith(prefix)) || f === String(this.paths.gitconfig).toLowerCase();
      if (ours && !this.isGitEditor(input.uri) && fs.existsSync(input.uri.fsPath)) reopen.push(input.uri);
    }
    if (!reopen.length) return;
    setTimeout(async () => {
      for (const uri of reopen) {
        if (this.turn.decide('keepOpen') !== 'run' || this.isOpen(uri)) continue;
        try {
          await vscode.window.showTextDocument(uri, { viewColumn: vscode.ViewColumn.One, preview: false, preserveFocus: true });
        } catch (err) {
          this.log(`reopen ${uri.fsPath}: ${err && err.message}`);
        }
      }
    }, 150);
    this.keepOpenNotice();
  }

  isOpen(uri) {
    const key = uri.toString();
    return vscode.window.tabGroups.all.some((g) => g.tabs.some((t) => {
      const input = /** @type {any} */ (t.input);
      return input && input.uri && input.uri.toString() === key;
    }));
  }

  /** Ctrl+W and friends: explained once per session, then silent. */
  keepOpenNotice() {
    if (this.keepOpenShown) return;
    this.keepOpenShown = true;
    vscode.window.showInformationMessage('No curso, os slides e os arquivos ficam sempre abertos. Use as abas para trocar de arquivo; ao mudar de módulo, as abas são fechadas sozinhas.');
  }

  /** "Novo arquivo": in the active lab, in the editor column (starts the exercise if needed). */
  async newFile() {
    const mod = this.activeModule;
    if (!mod || !this.labExists(mod)) {
      vscode.window.showInformationMessage('Este módulo não tem pasta do desafio. Escolha um desafio para criar arquivos.');
      return;
    }
    if (this.mode !== 'exercise') {
      if (this.turn.decide('layout') !== 'run') return;
      await this.applyMode('exercise');
    }
    await vscode.commands.executeCommand('gitcourse.files.newFile');
  }

  // ------------------------------------------------------------------ layout and modes

  /**
   * Applies the layout of the mode, as a layout of the turn (while it runs, a module asked for
   * waits and the editors that move are not reopened).
   * @param {'lesson'|'exercise'} mode
   */
  async applyMode(mode, opts = {}) {
    const mod = this.activeModule;
    if (!mod) return;
    await this.turn.layout(async () => {
      if (!mod.exercise) mode = 'lesson';
      this.progress.update(mod.id, { mode });
      await vscode.commands.executeCommand('setContext', 'gitcourse.mode', mode);
      const graph = this.graphVisible(mod);
      if (opts.initial) await vscode.commands.executeCommand('workbench.action.closeAllEditors');
      await vscode.commands.executeCommand('workbench.view.extension.gitcourse');
      // Moving the panels empties groups for a moment: workbench.editor.closeEmptyGroups is off
      // in the course profile (managed.json), or the columns would renumber mid-way.
      if (!graph) this.graphExpanded = false;
      const cols = await applyLayout(mode, graph, this.graphExpanded);
      this.lesson.show(cols.lesson, mode === 'exercise');
      if (graph && cols.graph) this.graph.show(cols.graph);
      else this.graph.close();
      if (mode === 'exercise') {
        await this.openExerciseFiles(mod, cols.editor);
        const p = this.progress.get(mod.id);
        if (p.exerciseStatus === 'not-started') this.progress.update(mod.id, { exerciseStatus: 'in-progress' });
        this.revealTerminal(mod, false);
      } else {
        this.revealTerminal(mod, true);
        this.lesson.show(cols.lesson, false);
      }
    });
  }

  rememberFile(uri) {
    const mod = this.activeModule;
    const dir = this.labPath(mod);
    if (!dir || this.turn.decide('lastFile') !== 'run' || this.mode !== 'exercise' || uri.scheme !== 'file') return;
    const rel = path.relative(dir, uri.fsPath);
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel) || this.isGitEditor(uri)) return;
    if (this.progress.get(mod.id).lastFile !== rel) this.progress.update(mod.id, { lastFile: rel });
  }

  async openExerciseFiles(mod, column) {
    const files = [];
    if (mod.openGitConfig) {
      if (!fs.existsSync(this.paths.gitconfig)) {
        fs.mkdirSync(path.dirname(this.paths.gitconfig), { recursive: true });
        fs.writeFileSync(this.paths.gitconfig, '');
      }
      files.push(this.paths.gitconfig);
    }
    const dir = this.labPath(mod);
    if (dir) for (const f of mod.open) files.push(path.join(dir, f));
    const last = this.progress.get(mod.id).lastFile;
    if (dir && last) {
      const candidate = path.resolve(dir, last);
      if (candidate.startsWith(dir + path.sep) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        const index = files.indexOf(candidate);
        if (index !== -1) files.splice(index, 1);
        files.push(candidate);
      }
    }
    let opened = 0;
    for (const f of files) {
      if (!fs.existsSync(f)) continue;
      try {
        await vscode.window.showTextDocument(vscode.Uri.file(f), { viewColumn: column, preview: false, preserveFocus: true });
        opened++;
      } catch (err) {
        this.log(`open ${f}: ${err && err.message}`);
      }
    }
    return opened;
  }

  /** In exercise mode, files opened elsewhere (e.g. `code arquivo` from the terminal) move to the editor column. */
  onTabsOpened(tabs) {
    if (this.turn.decide('editorEvent') !== 'run' || this.mode !== 'exercise') return;
    for (const tab of tabs) {
      const input = /** @type {any} */ (tab.input);
      const isText = input instanceof vscode.TabInputText || input instanceof vscode.TabInputTextDiff || input instanceof vscode.TabInputTextMerge;
      if (!isText || tab.group.viewColumn === vscode.ViewColumn.One) continue;
      if (tab.isActive && vscode.window.tabGroups.activeTabGroup === tab.group) {
        vscode.commands.executeCommand('workbench.action.moveEditorToFirstGroup');
      }
    }
  }

  async startExercise() {
    if (this.turn.decide('layout') === 'run') await this.applyMode('exercise');
  }

  async backToLesson() {
    if (this.turn.decide('layout') !== 'run') return;
    if (this.activeId) this.answers.delete(this.activeId);
    await this.applyMode('lesson');
  }

  async resizeGraph() {
    if (!this.graph.visible || this.turn.decide('layout') !== 'run') return;
    this.graphExpanded = !this.graphExpanded;
    await this.turn.layout(() => applyLayout(this.mode, true, this.graphExpanded));
    this.graph.refreshSoon(10);
  }

  async toggleGraph() {
    const mod = this.activeModule;
    if (!mod?.folder || this.turn.decide('layout') !== 'run') return;
    this.progress.update(mod.id, { graph: !this.graphVisible(mod) });
    await this.applyMode(this.mode);
  }

  /**
   * "Restaurar painéis" (the Módulos title bar, Ajuda): the course settings, the panel at the
   * bottom, a fresh terminal and the mode's layout. Ignored while something runs: during
   * Recomeçar it would open a bash inside the folder being recreated.
   */
  async resetLayout() {
    if (this.turn.decide('layout') !== 'run') return;
    await this.turn.layout(async () => {
      await applySettings(this.context, this.paths, { force: true, log: this.log });
      this.graphExpanded = false;
      const mod = this.activeModule;
      if (mod) this.progress.update(mod.id, { graph: null });
      await vscode.commands.executeCommand('workbench.action.closeAllEditors');
      await vscode.commands.executeCommand('workbench.action.positionPanelBottom');
      if (mod) {
        this.openTerminal(mod);
        await this.applyMode(this.mode);
      }
    });
  }

  /** gitcourse.graph.position changed: the graph moves (beside or below), now or at the next layout. */
  async onGraphPositionChanged() {
    const mod = this.activeModule;
    if (mod && this.graphVisible(mod) && this.turn.decide('layout') === 'run') await this.applyMode(this.mode);
    this.graph.refreshSoon(50);
  }

  onGraphClosed() {
    const mod = this.activeModule;
    if (mod && this.turn.decide('editorEvent') === 'run' && this.graphVisible(mod)) {
      this.progress.update(mod.id, { graph: false });
      this.pushLesson();
    }
  }

  setSlide(index) {
    const mod = this.activeModule;
    if (!mod) return;
    const i = Math.max(0, Math.min(mod.slides.length - 1, Number(index) || 0));
    if (mod.slides[i]?.isExercise) return this.startExercise();
    this.progress.update(mod.id, { currentSlide: i });
    this.pushLesson();
  }

  nextModule(mod = this.activeModule) {
    if (!mod) return null;
    return this.course.modules[mod.order + 1] || null;
  }

  // ------------------------------------------------------------------ exercise actions

  async check() {
    const mod = this.activeModule;
    if (!mod || mod.check === 'none' || this.turn.decide('operation') !== 'run') return;
    const auth = this.session.snapshot();
    if (mod.github && (auth.state !== 'connected' || auth.needsReconnect)) {
      vscode.window.showWarningMessage('Conecte o GitHub para verificar este desafio.', 'Conectar GitHub').then((x) => { if (x) this.connectGitHub(); });
      return;
    }
    this.messages.delete(mod.id);
    this.answers.delete(mod.id);
    const op = this.turn.begin('check');
    if (!op) return;
    try {
      if (!await this.saveWork()) return;
      const r = await runScript(this.paths, 'check.sh', ['--json', mod.exercise], {
        cwd: this.cwdFor(mod), extraEnv: { ...this.brokerEnv(), GITCOURSE_GITHUB_LOGIN: mod.github ? auth.login : '' }, timeoutMs: 90000,
      });
      const line = r.stdout.trim().split('\n').reverse().find((l) => l.startsWith('{'));
      let result;
      try {
        result = JSON.parse(line || '');
      } catch {
        result = { ok: false, falhas: [], mensagens: [], error: stripAnsi(r.stderr || r.stdout || r.error || `check.sh terminou com código ${r.code}`).trim() };
      }
      if (r.timedOut) result = { ok: false, falhas: [], mensagens: [], error: 'A verificação demorou demais. Tente de novo.' };
      result.at = new Date().toISOString();
      result.stderr = stripAnsi(r.stderr || '').trim().slice(0, 4000);
      this.results.set(mod.id, result);
      this.progress.recordCheck(mod.id, checkRecord(result));
      this.log(`check ${mod.exercise}: ${result.ok ? 'ok' : `${(result.falhas || []).length} falha(s)`}${result.error ? ` (${result.error})` : ''}`);
    } finally {
      this.graph.refreshSoon(50);
      await op.end();
    }
  }

  /** The full solution is separate from each check's individual hints. */
  showAnswer() {
    const mod = this.activeModule;
    if (!mod || !mod.answer) return;
    this.messages.delete(mod.id);
    this.answers.set(mod.id, markdown.render(mod.answer, { ids: new Set() }));
    this.pushLesson();
  }

  hideAnswer() {
    const mod = this.activeModule;
    if (!mod) return;
    this.answers.delete(mod.id);
    this.pushLesson();
  }

  /** 06 and 07 share a repository. Recreating it invalidates both checks. */
  clearLabProgress(mod) {
    for (const item of this.course.modules.filter((m) => mod.folder ? m.folder === mod.folder : m.id === mod.id)) {
      this.results.delete(item.id);
      this.answers.delete(item.id);
      this.messages.delete(item.id);
      this.progress.restart(item.id, { open: item.id === this.activeId && this.mode === 'exercise' });
      this.progress.update(item.id, {
        ...(item.id === this.activeId ? {} : { mode: 'lesson', graph: null }),
        ...(item.exercise === '06' ? { repoName: null } : {}),
      });
    }
    this.moduleCards.refresh();
  }

  /** The launcher clears this release only after the editor releases its files. */
  async factoryReset() {
    if (!this.resetRequest || this.turn.decide('operation') !== 'run') return;
    const choice = await vscode.window.showWarningMessage(
      `Apagar todos os dados da versão ${this.paths.version}?`,
      {
        modal: true,
        detail: `O curso vai fechar e abrir do início. Você perderá a pasta dos desafios com os repositórios locais, as cópias de segurança, o progresso, as configurações e a conexão com o GitHub desta versão.\n\nAs outras versões e os repositórios no site do GitHub ficam como estão. Esta ação não pode ser desfeita.`,
      },
      'Apagar e reiniciar',
    );
    if (choice !== 'Apagar e reiniciar') return;
    // Until the window closes (or the shutdown is canceled), nothing else runs.
    const op = this.turn.begin('factoryReset');
    if (!op) return;
    try {
      if (!await this.saveWork()) return;
      this.session.cancel();
      await this.session.disconnect();
      fs.writeFileSync(this.resetRequest, this.paths.version, { flag: 'wx' });
      // A canceled shutdown must not turn a later normal exit into a reset.
      const cancel = () => {
        if (this.turn.snapshot().closing) return;
        try { fs.unlinkSync(this.resetRequest); } catch { return; }
        op.end();
        vscode.window.showInformationMessage('O curso continuou aberto. A restauração foi cancelada.');
      };
      const timer = setTimeout(cancel, 10000);
      try {
        await vscode.commands.executeCommand('workbench.action.quit');
      } catch (err) {
        clearTimeout(timer);
        cancel();
        throw err;
      }
    } catch (err) {
      vscode.window.showErrorMessage(`Não foi possível reiniciar o curso. ${err.message}`);
    } finally {
      if (!fs.existsSync(this.resetRequest)) await op.end();
    }
  }

  /** Recomeçar recreates the pasta do desafio, so it is offered only where there is one. */
  async reset(id = this.activeId) {
    const mod = this.module(id);
    if (!mod || !mod.folder || this.turn.decide('operation') !== 'run') return;
    const previousId = this.activeId;
    const nn = mod.folder.slice(0, 2);
    const dir = this.labPath(mod);
    const extra = mod.github ? '\n\nOs repositórios e pull requests no GitHub continuam como estão.' : '';
    const shared = nn === '06' ? '\n\nOs desafios 06 e 07 usam a mesma pasta. Os dois recomeçam.' : '';
    const choice = await vscode.window.showWarningMessage(
      `Recomeçar o desafio ${mod.exercise}?`,
      { modal: true, detail: `A pasta ${mod.folder} volta ao estado inicial. Uma cópia do que você fez fica guardada em ${this.paths.backups}.${shared}${extra}` },
      'Recomeçar',
    );
    if (choice !== 'Recomeçar' || this.activeId !== previousId) return;
    const op = this.turn.begin('reset');
    if (!op) return;
    const here = this.activeModule?.folder === mod.folder;
    try {
      if (!await this.closeFileTabs(dir)) return;
      let backup;
      try {
        backup = this.backup(mod);
      } catch (err) {
        this.log(`backup: ${err && err.message}`);
        vscode.window.showErrorMessage('Não consegui fazer a cópia. Mantive a pasta do desafio como está. Confira o espaço em disco e tente novamente.');
        if (here && this.mode === 'exercise') await this.openExerciseFiles(this.activeModule, vscode.ViewColumn.One);
        return;
      }
      // The folder's terminal may be hidden (another module is active): it closes either way.
      await this.terminal.closeAndWait(terminalFolder(mod));
      const r = await runScript(this.paths, 'reset.sh', [nn], { cwd: this.paths.labs });
      this.log(`reset.sh ${nn}: exit ${r.code}${r.stderr ? `\n${r.stderr}` : ''}`);
      this.clearLabProgress(mod);
      if (r.code !== 0) {
        this.messages.set(mod.id, `Não consegui recriar a pasta do desafio. Tente Recomeçar novamente.${backup ? ` Cópia do anterior em ${backup}` : ''}`);
        vscode.window.showErrorMessage(this.messages.get(mod.id));
      } else {
        this.messages.set(mod.id, `Pasta do desafio recriada.${backup ? ` Cópia do anterior: ${backup}` : ''}`);
      }
      if (!here) {
        if (r.code === 0) vscode.window.showInformationMessage(`Desafio ${mod.exercise} pronto para recomeçar.`);
        return;
      }
      this.graph.dir = null;
      this.graph.setDir(dir);
      this.fileTree.setRoot(dir);
      await setTerminalDirectory(this.cwdFor(mod), this.log);
      this.openTerminal(mod);
      if (this.mode === 'exercise') await this.openExerciseFiles(this.activeModule, vscode.ViewColumn.One);
    } finally {
      await op.end();
    }
  }

  /** Copies the lab before a reset; keeps the 5 most recent copies per folder. */
  backup(mod) {
    const dir = this.labPath(mod);
    if (!dir || !fs.existsSync(dir)) return null;
    if (fs.readdirSync(dir).length === 0) return null;
    const stamp = new Date().toISOString().replace(/[:T]/g, '-');
    const target = path.join(this.paths.backups, `${mod.folder}-${stamp}`);
    fs.mkdirSync(this.paths.backups, { recursive: true });
    const opts = { recursive: true, errorOnExist: true, force: false };
    fs.cpSync(dir, target, opts);
    try {
      const old = fs.readdirSync(this.paths.backups).filter((n) => n.startsWith(`${mod.folder}-`)).sort();
      for (const n of old.slice(0, Math.max(0, old.length - 5))) fs.rmSync(path.join(this.paths.backups, n), { recursive: true, force: true });
    } catch (err) {
      this.log(`old backups: ${err && err.message}`);
    }
    return target;
  }

  async colleague() {
    const mod = this.activeModule;
    if (!mod || !mod.colleague) return;
    const op = this.turn.begin('colleague');
    if (!op) return;
    try {
      const r = await runScript(this.paths, 'colega.sh', [mod.exercise], { cwd: this.cwdFor(mod) });
      const text = stripAnsi(`${r.stdout}\n${r.stderr}`).trim();
      this.messages.set(mod.id, text || (r.code === 0 ? 'O colega publicou.' : 'O colega não conseguiu publicar.'));
      this.log(`colega.sh ${mod.exercise}: exit ${r.code}\n${text}`);
    } finally {
      this.graph.refreshSoon(50);
      await op.end();
    }
  }

  // ------------------------------------------------------------------ GitHub

  async connectGitHub() {
    const s = this.session;
    if (s.snapshot().state === 'authorizing') return;
    const hours = this.course.github.sessionHours;
    try {
      await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: 'Conectando ao GitHub', cancellable: true }, async (progress, token) => {
        if (!s.clientId) progress.report({ message: 'Autorize o Git Credential Manager no navegador e volte ao curso.' });
        token.onCancellationRequested(() => s.cancel());
        await s.connect({
          showCode: (code, uri) => {
            vscode.env.clipboard.writeText(code);
            progress.report({ message: `código ${code} (copiado) · aguardando a autorização no navegador…` });
            vscode.window.showInformationMessage(`Seu código: ${code}`, {
              modal: true,
              detail: `O código já foi copiado. Clique em "Abrir o GitHub", entre na conta que você vai usar no curso, cole o código e autorize.\n\nA conexão do curso vale por ${hours} horas a partir de agora. Seus arquivos nunca são apagados.`,
            }, 'Abrir o GitHub').then((pick) => {
              if (pick) vscode.env.openExternal(vscode.Uri.parse(uri));
              else s.cancel();
            });
          },
        });
      });
      const snap = s.snapshot();
      vscode.window.showInformationMessage(`GitHub conectado como @${snap.login}. A conexão do curso termina em ${new Date(snap.expiresAt).toLocaleString('pt-BR')}.`);
    } catch (err) {
      const msg = String(err && err.message || err);
      if (msg === 'fetch failed') vscode.window.showErrorMessage('Não foi possível acessar o GitHub. Confira sua conexão ou continue o curso sem entrar.');
      else if (msg !== 'cancelled') vscode.window.showErrorMessage(`Não consegui conectar ao GitHub: ${msg}`);
    }
  }

  async disconnectGitHub() {
    const snap = this.session.snapshot();
    if (snap.state !== 'connected') return this.connectGitHub();
    const x = await vscode.window.showWarningMessage(`Desconectar @${snap.login}?`, {
      modal: true,
      detail: 'O curso esquece o login do GitHub agora. Seus commits e pastas continuam no computador e no GitHub. Para revogar o acesso no GitHub, use Settings → Applications.',
    }, 'Desconectar');
    if (x) await this.session.disconnect();
  }

  onSessionChange() {
    this.moduleCards.refresh();
    vscode.commands.executeCommand('setContext', 'gitcourse.github', this.session.snapshot().state);
    this.pushLesson();
  }

  // ------------------------------------------------------------------ webview bridge

  pushLesson() {
    const mod = this.activeModule;
    if (!mod || !this.lesson || !this.lesson.visible) return;
    const p = this.progress.get(mod.id);
    let moduleMsg = null;
    if (this.lesson.moduleSent !== mod.id) {
      const slides = renderSlides(mod, (src, base) => this.lesson.assetUri(path.resolve(base, src)));
      moduleMsg = {
        type: 'module',
        key: mod.id,
        module: {
          id: mod.id, title: mod.title, part: mod.part, exercise: mod.exercise, lead: mod.lead, duration: mod.duration,
          requiresInternet: mod.requiresInternet, github: mod.github, colleague: mod.colleague, check: mod.check,
          folder: mod.folder, exerciseSlide: mod.exerciseSlide, hasAnswer: !!mod.answer,
          optional: mod.optional, question: mod.question,
          version: this.paths.version, canFactoryReset: !!this.resetRequest,
        },
        slides,
      };
    }
    const next = this.nextModule(mod);
    let repoName;
    if (mod.exercise === '06' || mod.exercise === '07') {
      const first = this.course.modules.find((m) => m.exercise === '06');
      repoName = this.progress.get(first.id).repoName;
      if (!repoName) {
        repoName = 'gitcurso-' + require('crypto').randomBytes(4).toString('hex');
        this.progress.update(first.id, { repoName });
      }
    }
    const state = {
      repoName,
      type: 'state',
      panelTitle: panelTitle(mod, p.mode),
      index: Math.min(p.currentSlide, mod.slides.length - 1),
      mode: p.mode,
      verified: isVerified(p),
      feedback: mod.exercise ? checkFeedback({ exercise: mod.exercise, progress: p, result: this.results.get(mod.id) || null }) : null,
      answer: this.answers.get(mod.id) || null,
      message: this.messages.get(mod.id) || null,
      busy: this.turn.snapshot().operation,
      github: this.session.snapshot(),
      links: classroomLinks(this.course, this.progress, mod),
      graphVisible: this.graphVisible(mod),
      labPath: this.labPath(mod),
      labExists: this.labExists(mod),
      next: next ? { id: next.id, title: next.exercise ? `${next.exercise} · ${next.title}` : next.title } : null,
    };
    this.lesson.update(moduleMsg, state);
  }

  async onLessonMessage(msg) {
    if (!msg || typeof msg.type !== 'string') return;
    const mod = this.activeModule;
    // The ways to another module count from any panel, even one still showing the previous module
    // while the next one opens: the turn decides whether they open or wait ("a seguir"). Everything
    // else acts on the active module, so it counts only from that module's panel, when the turn
    // lets the panel act ('panel': not while a module opens); Verificar, Recomeçar and the others
    // then ask for their own kind of action.
    if (!NAVIGATION.includes(msg.type) && ((msg.moduleId && msg.moduleId !== this.activeId) || this.turn.decide('panel') !== 'run')) return;
    switch (msg.type) {
      case 'first': {
        const first = this.course.modules.find((m) => m.exercise);
        if (first) return this.requestModule(first.id, { mode: 'exercise' });
        return;
      }
      case 'factoryReset': return this.factoryReset();
      case 'labs': return vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(this.paths.labs));
      case 'schedule': return this.openDoc('docs/ementa.md');
      case 'teacher': return this.openDoc('docs/guia-do-professor.md');
      case 'terminal': return this.newTerminal();
      case 'layout': return this.resetLayout();
      case 'slide': return this.setSlide(msg.index);
      case 'startExercise': return this.startExercise();
      case 'backToLesson': return this.backToLesson();
      case 'check': return this.check();
      case 'answer': return this.showAnswer();
      case 'hideAnswer': return this.hideAnswer();
      case 'reset': return this.reset();
      case 'colleague': return this.colleague();
      case 'connectGitHub': return this.connectGitHub();
      case 'cancelGitHub': return this.session.cancel();
      case 'disconnectGitHub': return this.disconnectGitHub();
      case 'toggleGraph': return this.toggleGraph();
      case 'dismissMessage': if (mod) this.messages.delete(mod.id); return this.pushLesson();
      case 'copy':
        await vscode.env.clipboard.writeText(String(msg.text || ''));
        return undefined;
      case 'openExternal': {
        const url = String(msg.url || '');
        if (/^https?:\/\//i.test(url)) await vscode.env.openExternal(vscode.Uri.parse(url));
        return undefined;
      }
      case 'openLink': return this.openChapterLink(String(msg.href || ''), (msg.moduleId && this.module(msg.moduleId)) || mod);
      case 'openModule': return this.requestModule(String(msg.id || ''));
      case 'join': return this.requestModule(String(msg.id || ''), { mode: 'exercise' });
      case 'openFolder': {
        const dir = mod && this.labPath(mod);
        if (dir && fs.existsSync(dir)) await vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(dir));
        return undefined;
      }
      default: return undefined;
    }
  }

  /**
   * Links between chapters ("../06-…/README.md#x" or "02-caminhos.md") open the right module.
   * @param {string} href @param {any} [mod] the module whose slides hold the link
   */
  openChapterLink(href, mod = this.activeModule) {
    const m = /(?:^|\/)(\d\d)-[\w-]+(?:\/README)?\.md/.exec(href);
    let target = null;
    if (mod) {
      const file = path.resolve(mod.dir, href.split('#')[0]);
      target = this.course.modules.find((x) => x.file.toLowerCase() === file.toLowerCase()) || null;
    }
    if (!target && m) target = this.course.modules.find((x) => x.exercise === m[1]) || null;
    if (target) return this.requestModule(target.id, { mode: 'lesson', slide: 0 });
    return undefined;
  }

  openDoc(rel) {
    const file = path.join(this.course.root, rel);
    if (fs.existsSync(file)) vscode.commands.executeCommand('markdown.showPreview', vscode.Uri.file(file));
  }
}

module.exports = { Controller };
