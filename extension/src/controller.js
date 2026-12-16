// @ts-check
'use strict';
/**
 * Course controller: the active module, its mode (lesson/exercise) and every action.
 *
 * Opening a module:
 *   1. prepare its pasta do desafio (labs.js: setup.sh NN, only if missing), 2. save work and
 *   remember the module, 3. point Arquivos, the graph and its Git Bash at the folder (labs.js,
 *   moduleTerminals.js), 4. apply the lesson or exercise layout, 5. show the graph if the module
 *   asks for it.
 * The window never reloads: the workspace is the labs folder, and the course views follow
 * the active lab.
 */

const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const { renderSlides } = require('./course');
const { runScript } = require('./shell');
const { applySettings } = require('./settings');
const { applyLayout } = require('./layout');
const { OperationTurn } = require('./operationTurn');
const { Labs } = require('./labs');
const { DesafioPanel, githubFor } = require('./panels/desafioPanel');
const { isGitMessage } = require('./courseTabs');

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
    /**
     * What the slides and desafio panel shows of each módulo, and what it keeps of this session
     * (the last Verificar, the solution, a message) (panels/desafioPanel.js).
     */
    this.desafio = new DesafioPanel({
      course: this.course,
      progress: this.progress,
      repoName: (mod) => this.labs.repoName(mod),
      log: (m) => this.log(m),
    });
    this.graphExpanded = false;
    this.keepOpenShown = false;
    // set by extension.js
    this.lesson = /** @type {import('./panels/lessonPanel').LessonPanel} */ (/** @type {any} */ (null));
    this.graph = /** @type {import('./panels/graphPanel').GraphPanel} */ (/** @type {any} */ (null));
    /** Which bash each módulo uses, started where, and when it is replaced (moduleTerminals.js). */
    this.terminals = /** @type {import('./moduleTerminals').ModuleTerminals<any>} */ (/** @type {any} */ (null));
    this.moduleCards = /** @type {import('./views/moduleCards').ModuleCards} */ (/** @type {any} */ (null));
    this.fileTree = /** @type {import('./views/fileTree').FileTree} */ (/** @type {any} */ (null));
    /** Which tabs stay pinned, without × (courseTabs.js). */
    this.tabs = /** @type {import('./courseTabs').CourseTabs} */ (/** @type {any} */ (null));
    this.brokerEnv = () => ({});
    /**
     * The pastas do desafio: created when a módulo opens, recreated on Recomeçar, and the views
     * (Arquivos, the graph, the bash) following the active módulo's (labs.js).
     */
    this.labs = new Labs({
      paths: this.paths,
      course: this.course,
      progress: this.progress,
      log: (m) => this.log(m),
      activeId: () => this.activeId,
      terminals: { show: (mod) => this.terminals.show(mod), release: (mod) => this.terminals.release(mod) },
      views: {
        files: (view) => this.fileTree.show(view),
        graph: (dir, opts) => this.graph.setDir(dir, opts),
      },
      invalidated: (ids) => {
        this.desafio.restarted(ids);
        this.moduleCards.refresh();
      },
    });
  }

  // ------------------------------------------------------------------ lookups

  module(id) { return this.course.modules.find((m) => m.id === id) || null; }
  get activeModule() { return this.activeId ? this.module(this.activeId) : null; }
  get mode() {
    const m = this.activeModule;
    return m ? this.progress.get(m.id).mode : 'lesson';
  }

  /** Absolute path of the module's pasta do desafio, or null. */
  labPath(mod) { return this.labs.dir(mod); }

  labExists(mod) { return this.labs.exists(mod); }

  // The student's terminal actions are ignored while a pasta do desafio is created, recreated or
  // deleted (the turn's 'terminal'): a bash started in it then would hold the folder.

  /** The Terminal button: the active module's bash. */
  showTerminal() {
    const mod = this.activeModule;
    if (mod && this.turn.decide('terminal') === 'run') this.terminals.show(mod, { focus: true });
  }

  /** "Novo terminal" (command, Ajuda): a new bash for the active module; the other folders keep theirs. */
  newTerminal() {
    const mod = this.activeModule;
    if (mod && this.turn.decide('terminal') === 'run') this.terminals.open(mod, { focus: true });
  }

  /**
   * "Abrir terminal aqui" (Arquivos): a new bash in `dir`. The Arquivos view shows the active
   * lab, so it takes the place of that folder's bash.
   * @param {string} dir
   */
  openTerminalIn(dir) {
    if (this.turn.decide('terminal') === 'run') this.terminals.open(this.activeModule, { dir, focus: true });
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
    if (this.context.globalState.get(key) || !this.terminals.of(this.activeModule)) return;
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
    if (!await this.labs.ensure(mod)) {
      if (!prev && mod !== this.course.modules[0]) await this.openModule(this.course.modules[0].id, { initial: true });
      return;
    }
    if (changed && prev) {
      if (!await this.closeFileTabs()) return;
      this.desafio.hideSolution(prev);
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
    // Arquivos, the graph and the folder's bash; the previous module's bash stays open (hidden),
    // with whatever runs in it.
    await this.labs.follow(mod);
    await vscode.commands.executeCommand('setContext', 'gitcourse.hasLab', !!mod.folder);
    await this.applyMode(this.progress.get(mod.id).mode, { initial: opts.initial });
    // The cards scroll the active module into view when it changes.
    this.moduleCards.refresh();
  }

  isGitEditor(uri) {
    return !!uri && uri.scheme === 'file' && isGitMessage(uri.fsPath);
  }

  async saveWork() {
    if (this.fileTabs().some((t) => this.isGitEditor(/** @type {any} */ (t.input)?.uri))) {
      vscode.window.showWarningMessage('O Git está esperando uma mensagem. Clique em "Usar esta mensagem" no aviso ou feche no × a aba MERGE_MSG ou COMMIT_EDITMSG.');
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

  // ------------------------------------------------------------------ pinned tabs come back
  // The slides, the graph and the lab's files are pinned, without × (courseTabs.js); the tab menu
  // (Fechar, Fechar todos) can still close them, and then they come back. The course's own closes
  // (switching modules, Recomeçar, layout) are not undone: the turn drops 'keepOpen' meanwhile.

  /** The slides were closed (tab menu): they come back. */
  onLessonClosed() {
    if (this.turn.decide('keepOpen') !== 'run') return;
    setTimeout(() => {
      if (this.turn.decide('keepOpen') === 'run' && !this.lesson.visible && this.activeModule) this.applyMode(this.mode);
    }, 150);
  }

  /** A file of the lab (or the course gitconfig) was closed during the exercise: it comes back in the editor column. */
  onTabsClosed(tabs) {
    this.tabs.closed(tabs);
    if (this.turn.decide('keepOpen') !== 'run' || this.mode !== 'exercise') return;
    const reopen = [];
    for (const tab of tabs) {
      const uri = /** @type {any} */ (tab.input)?.uri;
      if (this.tabs.kind(tab) === 'labFile' && fs.existsSync(uri.fsPath)) reopen.push(uri);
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

  /** A pinned tab closed from the tab menu came back: explained once per session, then silent. */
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
      if (opts.initial) await this.tabs.closeAll();
      await vscode.commands.executeCommand('workbench.view.extension.gitcourse');
      // Moving the panels empties groups for a moment: workbench.editor.closeEmptyGroups is off
      // in the course profile (managed.json), or the columns would renumber mid-way.
      if (!graph) this.graphExpanded = false;
      const cols = await applyLayout(mode, graph, this.graphExpanded);
      this.lesson.show(cols.lesson, mode === 'exercise');
      if (graph && cols.graph) this.graph.show(cols.graph);
      else this.graph.close();
      // Before the focus settles (the terminal or the slides): pinning a panel focuses its group.
      await this.tabs.pinPanels(graph && cols.graph ? ['gitcourse.lesson', 'gitcourse.graph'] : ['gitcourse.lesson']);
      if (mode === 'exercise') {
        await this.openExerciseFiles(mod, cols.editor);
        const p = this.progress.get(mod.id);
        if (p.exerciseStatus === 'not-started') this.progress.update(mod.id, { exerciseStatus: 'in-progress' });
        this.terminals.show(mod, { focus: true });
      } else {
        this.terminals.show(mod);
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

  /**
   * The lab's files are pinned however they opened, and a message Git waits for gets its
   * notification (courseTabs.js). In exercise mode, files opened elsewhere (e.g. `code arquivo`
   * from the terminal) move to the editor column; the Git message stays where Git opened it (a
   * move is a close and an open, the notification would show twice).
   */
  onTabsOpened(tabs) {
    this.tabs.opened(tabs).catch((err) => this.log(`tabs: ${err && err.message}`));
    if (this.turn.decide('editorEvent') !== 'run' || this.mode !== 'exercise') return;
    for (const tab of tabs) {
      const input = /** @type {any} */ (tab.input);
      const isText = input instanceof vscode.TabInputText || input instanceof vscode.TabInputTextDiff || input instanceof vscode.TabInputTextMerge;
      if (!isText || tab.group.viewColumn === vscode.ViewColumn.One || this.tabs.kind(tab) === 'gitMessage') continue;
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
    if (this.activeModule) this.desafio.hideSolution(this.activeModule);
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
      await this.tabs.closeAll();
      await vscode.commands.executeCommand('workbench.action.positionPanelBottom');
      if (mod) {
        this.terminals.open(mod);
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

  // ------------------------------------------------------------------ exercise actions

  async check() {
    const mod = this.activeModule;
    if (!mod || mod.check === 'none' || this.turn.decide('operation') !== 'run') return;
    // The same decision that disables Verificar in the panel (also for Ctrl+Alt+Enter).
    const github = githubFor(mod, this.session.snapshot());
    if (github.missing) {
      vscode.window.showWarningMessage('Conecte o GitHub para verificar este desafio.', 'Conectar GitHub').then((x) => { if (x) this.connectGitHub(); });
      return;
    }
    this.desafio.checkStarted(mod);
    const op = this.turn.begin('check');
    if (!op) return;
    try {
      if (!await this.saveWork()) return;
      const r = await runScript(this.paths, 'check.sh', ['--json', mod.exercise], {
        cwd: this.terminals.dirFor(mod), extraEnv: { ...this.brokerEnv(), GITCOURSE_GITHUB_LOGIN: github.login }, timeoutMs: 90000,
      });
      this.desafio.checkEnded(mod, r);
    } finally {
      this.graph.refreshSoon(50);
      await op.end();
    }
  }

  /** The full solution is separate from each check's individual hints. */
  showAnswer() {
    const mod = this.activeModule;
    if (!mod || !mod.answer) return;
    this.desafio.showSolution(mod);
    this.pushLesson();
  }

  hideAnswer() {
    const mod = this.activeModule;
    if (!mod) return;
    this.desafio.hideSolution(mod);
    this.pushLesson();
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
    const extra = mod.github ? '\n\nOs repositórios e pull requests no GitHub continuam como estão.' : '';
    const sharing = this.labs.sharing(mod);
    const shared = sharing.length > 1 ? `\n\nOs desafios ${sharing.map((m) => m.exercise).join(' e ')} usam a mesma pasta. Os dois recomeçam.` : '';
    const choice = await vscode.window.showWarningMessage(
      `Recomeçar o desafio ${mod.exercise}?`,
      { modal: true, detail: `A pasta ${mod.folder} volta ao estado inicial. Uma cópia do que você fez fica guardada em ${this.paths.backups}.${shared}${extra}` },
      'Recomeçar',
    );
    if (choice !== 'Recomeçar' || this.activeId !== previousId) return;
    const op = this.turn.begin('reset');
    if (!op) return;
    try {
      if (!await this.closeFileTabs(this.labPath(mod))) return;
      // The copy, the folder's bash (even hidden), reset.sh, the módulos that start over and, for
      // the active módulo's folder, the views on the new folder (labs.js).
      const r = await this.labs.recreate(mod);
      if (r.message) this.desafio.say(mod, r.message);
      if (r.active && this.mode === 'exercise') await this.openExerciseFiles(this.activeModule, vscode.ViewColumn.One);
    } finally {
      await op.end();
    }
  }

  async colleague() {
    const mod = this.activeModule;
    if (!mod || !mod.colleague) return;
    const op = this.turn.begin('colleague');
    if (!op) return;
    try {
      this.desafio.colleagueEnded(mod, await runScript(this.paths, 'colega.sh', [mod.exercise], { cwd: this.terminals.dirFor(mod) }));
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

  /** The slides (once per module), then what the panel shows now (panels/desafioPanel.js). */
  pushLesson() {
    const mod = this.activeModule;
    if (!mod || !this.lesson || !this.lesson.visible) return;
    let moduleMsg = null;
    if (this.lesson.moduleSent !== mod.id) {
      const slides = renderSlides(mod, (src, base) => this.lesson.assetUri(path.resolve(base, src)));
      moduleMsg = {
        type: 'module',
        key: mod.id,
        module: {
          id: mod.id, title: mod.title, part: mod.part, exercise: mod.exercise, lead: mod.lead, duration: mod.duration,
          requiresInternet: mod.requiresInternet, colleague: mod.colleague, folder: mod.folder,
          exerciseSlide: mod.exerciseSlide, optional: mod.optional,
          version: this.paths.version, canFactoryReset: !!this.resetRequest,
        },
        slides,
      };
    }
    this.lesson.update(moduleMsg, { type: 'state', ...this.panelView(mod) });
  }

  /**
   * What the slides and desafio panel shows of a module now: the session, what runs and the graph
   * go in; everything else is decided by the panel.
   * @returns {import('./panels/desafioPanel').View}
   */
  panelView(mod = this.activeModule) {
    return this.desafio.view(mod, { session: this.session.snapshot(), turn: this.turn.snapshot(), graphVisible: this.graphVisible(mod) });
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
      case 'dismissMessage': if (mod) this.desafio.dismiss(mod); return this.pushLesson();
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
