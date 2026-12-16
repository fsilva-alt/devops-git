// @ts-check
'use strict';
/**
 * GitCourse — course extension, built into the VSCodium bundled in GitCourse.exe.
 *
 * Sidebar: "Módulos" (course navigation + GitHub status) and "Arquivos" (active lab).
 * Editor area: lesson/exercise webview, live Git graph, the student's files.
 * Panel: a real Git Bash in the active lab folder.
 */

const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const { resolvePaths, forward } = require('./src/paths');
const { courseVariables, pathEntries } = require('./src/env');
const { loadCourse } = require('./src/course');
const { Progress, isVerified } = require('./src/progress');
const { browserLogin } = require('./src/auth/browser');
const { GitHubSession } = require('./src/auth/session');
const { Broker } = require('./src/auth/broker');
const { Controller } = require('./src/controller');
const { ModuleCards, VIEW_ID: MODULES_VIEW } = require('./src/views/moduleCards');
const { FileTree } = require('./src/views/fileTree');
const { LessonPanel } = require('./src/panels/lessonPanel');
const { GraphPanel } = require('./src/panels/graphPanel');
const { ModuleTerminals } = require('./src/moduleTerminals');
const { vscodeTerminals } = require('./src/terminal');
const { CourseTabs } = require('./src/courseTabs');
const { vscodeTabs } = require('./src/editorTabs');
const { applySettings } = require('./src/settings');
const { diagnostics } = require('./src/diagnostics');
const { ReadOnlyDocs } = require('./src/readOnlyDoc');
const { toggleTheme } = require('./src/theme');

/** @type {Controller | null} */
let controller = null;
/** @type {Broker | null} */
let broker = null;
/** @type {GitHubSession | null} */
let session = null;
let progressRef = null;

/** @param {vscode.ExtensionContext} context */
async function activate(context) {
  const output = vscode.window.createOutputChannel('GitCourse');
  context.subscriptions.push(output);
  const logLines = [];
  const log = (m) => {
    const line = `${new Date().toISOString()} ${m}`;
    logLines.push(line);
    if (logLines.length > 500) logLines.shift();
    output.appendLine(line);
  };

  const paths = resolvePaths(context.extensionPath);
  for (const d of [paths.home, paths.labs, paths.profile, path.dirname(paths.progressFile), paths.authDir, paths.ghConfigDir]) {
    fs.mkdirSync(d, { recursive: true });
  }
  log(`GitCourse ${paths.version} · runtime ${paths.runtime || '(dev)'} · course ${paths.course} · labs ${paths.labs}`);

  // Terminals created by anyone (including "+" in the panel) get the course environment.
  const envc = context.environmentVariableCollection;
  envc.persistent = false;
  envc.clear();
  envc.replace('GITCOURSE_RESET_REQUEST', '');
  for (const [k, v] of Object.entries(courseVariables(paths))) envc.replace(k, v);
  envc.prepend('PATH', pathEntries(paths).join(path.delimiter) + path.delimiter);
  envc.description = 'Git, GitHub CLI e scripts do Curso de Git';

  await applySettings(context, paths, { log });

  const course = loadCourse(paths.course);
  for (const p of course.problems) log(`course: ${p}`);
  const progress = new Progress(paths.progressFile, paths.version === 'dev' ? course.version : paths.version);
  progressRef = progress;

  session = new GitHubSession({
    secrets: context.secrets,
    browserLogin: (signal) => browserLogin(paths, signal),
    authDir: paths.authDir,
    clientId: process.env.GITCOURSE_GITHUB_CLIENT_ID || course.github.clientId,
    scope: course.github.scope,
    sessionHours: course.github.sessionHours,
  });
  await session.init();
  broker = new Broker({ file: paths.brokerFile, session, log });
  try {
    await broker.start();
  } catch (err) {
    log(`broker failed: ${err && err.message}`);
  }

  const c = new Controller({ context, paths, course, progress, session, log });
  controller = c;
  vscode.commands.executeCommand('setContext', 'gitcourse.canFactoryReset', !!c.resetRequest);
  context.subscriptions.push(vscode.window.onDidChangeActiveTextEditor((editor) => {
    if (editor) c.rememberFile(editor.document.uri);
  }));
  c.brokerEnv = () => ({ GITCOURSE_BROKER_FILE: paths.brokerFile });
  c.terminals = new ModuleTerminals(paths.labs, vscodeTerminals(paths, c.brokerEnv, log));
  c.tabs = new CourseTabs(vscodeTabs(), () => ({ labDir: c.labPath(c.activeModule), gitconfig: paths.gitconfig }));
  c.lesson = new LessonPanel(c);
  c.graph = new GraphPanel(c);
  c.moduleCards = new ModuleCards(c);
  c.fileTree = new FileTree('gitcourse.files');
  const moduleView = vscode.window.registerWebviewViewProvider(MODULES_VIEW, c.moduleCards, { webviewOptions: { retainContextWhenHidden: true } });
  // When the window closes, nothing else runs or is reopened (deactivate() also closes the turn first).
  context.subscriptions.push({ dispose: () => { c.turn.close(); c.lesson.dispose(); } });
  context.subscriptions.push(moduleView, c.moduleCards, c.terminals, c.graph, c.fileTree);
  context.subscriptions.push(session.onChange(() => c.onSessionChange()));
  context.subscriptions.push(vscode.window.onDidChangeActiveColorTheme(() => c.moduleCards.refresh()));
  context.subscriptions.push(vscode.window.tabGroups.onDidChangeTabs((e) => {
    c.onTabsOpened(e.opened);
    if (e.closed.length) c.onTabsClosed(e.closed);
  }));
  context.subscriptions.push(vscode.workspace.onDidChangeConfiguration((e) => {
    if (e.affectsConfiguration('gitcourse.graph.position')) c.onGraphPositionChanged();
  }));
  context.subscriptions.push(vscode.window.onDidChangeWindowState((s) => { if (s.focused && session) session.enforce(); }));
  vscode.commands.executeCommand('setContext', 'gitcourse.github', session.snapshot().state);

  const cmd = (id, fn) => context.subscriptions.push(vscode.commands.registerCommand(id, fn));
  cmd('gitcourse.openDashboard', () => c.requestModule(c.activeId || course.modules[0].id));
  cmd('gitcourse.openModule', (id) => (typeof id === 'string' ? c.requestModule(id) : c.chooseModule()));
  cmd('gitcourse.startExercise', () => c.startExercise());
  cmd('gitcourse.backToLesson', () => c.backToLesson());
  cmd('gitcourse.checkExercise', () => c.check());
  cmd('gitcourse.showAnswer', () => c.showAnswer());
  cmd('gitcourse.resetExercise', (item) => c.reset(item?.kind === 'module' ? item.id : c.activeId));
  cmd('gitcourse.simulateColleague', () => c.colleague());
  cmd('gitcourse.toggleGraph', () => c.toggleGraph());
  cmd('gitcourse.connectGitHub', () => c.connectGitHub());
  cmd('gitcourse.disconnectGitHub', () => c.disconnectGitHub());
  cmd('gitcourse.cancelGitHub', () => session && session.cancel());
  cmd('gitcourse.factoryReset', () => c.factoryReset());
  cmd('gitcourse.resetLayout', () => c.resetLayout());
  cmd('gitcourse.showTerminal', () => c.showTerminal());
  const terminalButton = vscode.window.createStatusBarItem('terminal', vscode.StatusBarAlignment.Right, -Number.MAX_VALUE);
  terminalButton.name = 'Terminal do curso';
  terminalButton.text = '$(terminal) Terminal';
  terminalButton.tooltip = 'Mostrar o terminal do desafio';
  terminalButton.command = 'gitcourse.showTerminal';
  context.subscriptions.push(terminalButton);
  terminalButton.show();
  cmd('gitcourse.newTerminal', () => c.newTerminal());
  cmd('gitcourse.openLabFolder', async (item) => {
    const m = item && item.kind === 'module' ? c.module(item.id) : c.activeModule;
    const dir = m && c.labPath(m);
    if (dir && fs.existsSync(dir)) await vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(dir));
    else await vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(paths.labs));
  });
  cmd('gitcourse.toggleTheme', () => toggleTheme());
  // The activity bar is hidden: when the sidebar is closed (or shows another view), this
  // title-bar button is the way back to the course list (Ctrl+B also works).
  cmd('gitcourse.showModules', () => vscode.commands.executeCommand('workbench.view.extension.gitcourse'));
  cmd('gitcourse.newFile', () => c.newFile());
  cmd('gitcourse.zoomIn', () => vscode.commands.executeCommand('workbench.action.zoomIn'));
  cmd('gitcourse.zoomOut', () => vscode.commands.executeCommand('workbench.action.zoomOut'));
  cmd('gitcourse.toggleGraphPosition', () => {
    const cfg = vscode.workspace.getConfiguration('gitcourse');
    return cfg.update('graph.position', cfg.get('graph.position') === 'below' ? 'side' : 'below', vscode.ConfigurationTarget.Global);
  });
  const docs = new ReadOnlyDocs();
  context.subscriptions.push(docs);
  cmd('gitcourse.diagnostics', () => diagnostics(c, logLines, docs));
  cmd('gitcourse.showLog', () => output.show());

  // Files view
  cmd('gitcourse.files.open', (uri) => vscode.commands.executeCommand('vscode.open', uri, { viewColumn: vscode.ViewColumn.One, preview: false }));
  cmd('gitcourse.files.refresh', () => c.fileTree.refresh());
  cmd('gitcourse.files.newFile', (target) => createEntry(c, target, 'file'));
  cmd('gitcourse.files.newFolder', (target) => createEntry(c, target, 'folder'));
  cmd('gitcourse.files.rename', async (uri) => {
    if (!uri) return;
    const name = await vscode.window.showInputBox({ prompt: 'Novo nome', value: path.basename(uri.fsPath), validateInput: validName });
    if (!name) return;
    await vscode.workspace.fs.rename(uri, vscode.Uri.file(path.join(path.dirname(uri.fsPath), name)), { overwrite: false });
    c.fileTree.refresh();
  });
  cmd('gitcourse.files.delete', async (uri) => {
    if (!uri) return;
    const x = await vscode.window.showWarningMessage(`Apagar ${path.basename(uri.fsPath)}?`, { modal: true, detail: 'O arquivo vai para a Lixeira do Windows.' }, 'Apagar');
    if (x) {
      await vscode.workspace.fs.delete(uri, { recursive: true, useTrash: true });
      c.fileTree.refresh();
    }
  });
  cmd('gitcourse.files.reveal', (uri) => vscode.commands.executeCommand('revealFileInOS', uri || vscode.Uri.file(paths.labs)));
  cmd('gitcourse.files.openInTerminal', (uri) => {
    const dir = uri && fs.statSync(uri.fsPath).isDirectory() ? uri.fsPath : path.dirname(uri ? uri.fsPath : paths.labs);
    c.openTerminalIn(dir);
  });

  log(`${course.modules.length} módulos carregados`);
  await c.start();

  if (process.env.GITCOURSE_SMOKE_TEST) smokeTest(c, process.env.GITCOURSE_SMOKE_TEST, log);
}

function validName(v) {
  if (!v || !v.trim()) return 'Digite um nome.';
  if (/^(\.{1,2}|\.git)$/i.test(v) || /[. ]$/.test(v)) return 'Escolha outro nome para o arquivo ou pasta.';
  if (/[\\/:*?"<>|]/.test(v)) return 'O nome não pode ter \\ / : * ? " < > |';
  return undefined;
}

async function createEntry(c, target, kind) {
  const m = c.activeModule;
  const root = c.labPath(m);
  if (!root || !fs.existsSync(root)) {
    vscode.window.showInformationMessage('Este módulo não tem uma pasta do desafio aberta.');
    return;
  }
  let base = root;
  if (target && target.fsPath && fs.existsSync(target.fsPath)) base = fs.statSync(target.fsPath).isDirectory() ? target.fsPath : path.dirname(target.fsPath);
  const name = await vscode.window.showInputBox({
    prompt: kind === 'file' ? 'Nome do novo arquivo' : 'Nome da nova pasta',
    validateInput: (v) => v.split(/[\\/]/).map(validName).find(Boolean),
  });
  if (!name || c.activeId !== m.id) return;
  const uri = vscode.Uri.file(path.join(base, name));
  if (kind === 'file') {
    try {
      fs.mkdirSync(path.dirname(uri.fsPath), { recursive: true });
      fs.writeFileSync(uri.fsPath, '', { flag: 'wx' });
    } catch (err) {
      if (err.code !== 'EEXIST' || !fs.statSync(uri.fsPath).isFile()) {
        vscode.window.showErrorMessage(`Não consegui criar ${name}. Confira o nome e a pasta do desafio.`);
        return;
      }
      vscode.window.showInformationMessage(`${name} já existe. Abri o arquivo sem alterar o conteúdo.`);
    }
    await vscode.window.showTextDocument(uri, { viewColumn: vscode.ViewColumn.One, preview: false });
  } else {
    await vscode.workspace.fs.createDirectory(uri);
  }
  c.fileTree.refresh();
}

/**
 * Automated end-to-end check used by build/smoke-test.ps1: opens a module, enters the
 * exercise, runs Verificar (expected to fail on a fresh lab), checks the answer and the
 * graph, then writes the result and closes the window.
 */
async function smokeTest(c, outFile, log) {
  const report = { activated: true, modules: c.course.modules.length, steps: [], errors: [] };
  const step = async (name, fn) => {
    try {
      const v = await fn();
      report.steps.push({ name, ok: true, value: v === undefined ? null : v });
    } catch (err) {
      report.steps.push({ name, ok: false, error: String(err && err.stack || err) });
      report.errors.push(name);
    }
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const openTabs = () => vscode.window.tabGroups.all.flatMap((g) => g.tabs);
  if (process.env.GITCOURSE_SMOKE_RESUME === '1') {
    await step('resume exercise, last file and completion', async () => {
      const m = c.activeModule;
      if (m.exercise !== '01' || c.mode !== 'exercise' ||
          !isVerified(c.progress.get(m.id))) throw new Error('progresso incorreto');
      const file = vscode.Uri.file(path.join(c.labPath(m), 'pizza.md'));
      if (!c.isOpen(file) || !fs.readFileSync(file.fsPath, 'utf8').includes('Pizza da turma')) throw new Error('arquivo não retomado');
      await c.check();
      if (c.panelView().box?.kind !== 'approved') throw new Error('histórico não preservado');
      return m.title;
    });
    await step('profile secret survived a restart', async () => {
      const key = 'gitcourse.test.persistence';
      if (await c.context.secrets.get(key) !== 'teste-local') throw new Error('perfil diferente');
      await c.context.secrets.delete(key);
    });
    fs.writeFileSync(outFile, JSON.stringify(report, null, 2));
    setTimeout(() => vscode.commands.executeCommand('workbench.action.quit'), 500);
    return;
  }
  await step('first screen and jump to practice', async () => {
    if (c.activeId !== 'antes-de-comecar') throw new Error('abertura ausente');
    await c.onLessonMessage({ type: 'first' });
    if (c.mode !== 'exercise' || c.activeModule.exercise !== '00') throw new Error('não abriu o desafio 00');
    return c.activeModule.title;
  });
  await step('open 03 exercise', async () => {
    await c.openModule('03-branch-de-funcionalidade', { mode: 'exercise', slide: 0 });
    await wait(1500);
    return { lab: c.labExists(c.activeModule), lesson: c.lesson.visible, graph: c.graph.visible, terminal: !!c.terminals.of(c.activeModule) };
  });
  await step('check fresh lab fails with hints', async () => {
    await c.check();
    const box = c.panelView().box;
    if (box?.kind !== 'problems' || !box.problems.length) throw new Error(`unexpected result: ${JSON.stringify(box)}`);
    return box.problems.map((p) => p.problem);
  });
  await step('answer from gabarito', async () => {
    c.showAnswer();
    const box = c.panelView().box;
    if (box?.kind !== 'solution' || !box.html.includes('feature/sobremesas')) throw new Error('answer missing');
    return box.html.length;
  });
  await step('switch labs and return without losing work, the terminal or projecting the answer', async () => {
    const id = c.activeId;
    const file = path.join(c.labPath(c.activeModule), 'rascunho.txt');
    fs.writeFileSync(file, 'trabalho em andamento', { flag: 'wx' });
    const shell = c.terminals.of(c.activeModule)?.terminal;
    if (!shell) throw new Error('o 03 não tem terminal');
    await c.requestModule('08-commit-cirurgico', { mode: 'exercise' });
    if (c.activeModule.exercise !== '08' || c.panelView(c.module(id)).box?.kind === 'solution') throw new Error('troca ou ocultação da solução falhou');
    if (c.terminals.of(c.activeModule)?.terminal === shell || !vscode.window.terminals.includes(shell)) throw new Error('o terminal do 03 foi encerrado ou reaproveitado');
    await c.requestModule(id);
    if (c.activeId !== id || c.mode !== 'exercise' || fs.readFileSync(file, 'utf8') !== 'trabalho em andamento') throw new Error('retomada falhou');
    const back = c.terminals.of(c.activeModule);
    if (!back || back.terminal !== shell || shell.exitStatus) throw new Error('o terminal do 03 não voltou');
    return back.dir;
  });
  await step('the slides, the graph and the lab files are pinned; Ctrl+W keeps them and closes a Git message', async () => {
    await wait(1000); // a tab is pinned when the editor reports it open, a moment after the module opens
    const tabs = openTabs();
    const isPanel = (t, viewType) => /** @type {any} */ (t.input)?.viewType?.endsWith(viewType);
    const loose = tabs.filter((t) => !t.isPinned && (isPanel(t, 'gitcourse.lesson') || isPanel(t, 'gitcourse.graph') || c.tabs.kind(t) === 'courseFile'));
    if (loose.length) throw new Error(`abas sem fixar: ${loose.map((t) => t.label).join(', ')}`);
    const readme = vscode.Uri.file(path.join(c.labPath(c.activeModule), 'README.md'));
    await vscode.window.showTextDocument(readme, { viewColumn: vscode.ViewColumn.One, preview: false });
    await wait(500); // pinned when its tab opens
    await vscode.commands.executeCommand('workbench.action.closeActiveEditor');
    await wait(500);
    if (!c.isOpen(readme)) throw new Error('Ctrl+W fechou um arquivo fixado');
    const file = vscode.Uri.file(path.join(c.labPath(c.activeModule), '.git', 'COMMIT_EDITMSG'));
    await vscode.window.showTextDocument(file, { viewColumn: vscode.ViewColumn.One, preview: false });
    await wait(500);
    const message = openTabs().find((t) => /** @type {any} */ (t.input)?.uri?.toString() === file.toString());
    if (!message || message.isPinned) throw new Error('a aba COMMIT_EDITMSG deveria ter ×');
    await vscode.commands.executeCommand('workbench.action.closeActiveEditor');
    await wait(500);
    if (c.isOpen(file)) throw new Error('a aba COMMIT_EDITMSG deveria ficar fechada');
    return { pinned: tabs.filter((t) => t.isPinned).length };
  });
  await step('the Diagnóstico is read-only, generated anew when opened again, and closes without asking', async () => {
    const diagTabs = () => openTabs().filter((t) => /** @type {any} */ (t.input)?.uri?.scheme === 'gitcourse');
    await vscode.commands.executeCommand('gitcourse.diagnostics');
    await wait(500);
    const first = vscode.window.activeTextEditor?.document;
    if (!first || first.uri.scheme !== 'gitcourse' || !first.getText().startsWith('# Diagnóstico do GitCourse')) throw new Error(`documento: ${first && first.uri.toString()}`);
    const before = first.getText();
    await wait(1100); // "Gerado em" shows the seconds
    await vscode.commands.executeCommand('gitcourse.diagnostics');
    await wait(500);
    const doc = vscode.window.activeTextEditor?.document;
    if (diagTabs().length !== 1) throw new Error(`${diagTabs().length} abas do Diagnóstico`);
    if (!doc || doc.getText() === before) throw new Error('o Diagnóstico não foi gerado de novo');
    if (doc.isDirty || diagTabs()[0].isPinned) throw new Error('o Diagnóstico deveria fechar no ×, sem perguntar');
    await vscode.commands.executeCommand('workbench.action.closeActiveEditor');
    await wait(500);
    if (diagTabs().length) throw new Error('o Diagnóstico não fechou');
    return true;
  });
  await step('git commit -e in the terminal waits for the message; "Usar esta mensagem" closes the tab and the commit finishes', async () => {
    const { git } = require('./src/shell');
    const dir = c.labPath(c.activeModule);
    const terminal = c.terminals.of(c.activeModule)?.terminal;
    if (!terminal) throw new Error('o desafio não tem terminal');
    const file = vscode.Uri.file(path.join(dir, '.git', 'COMMIT_EDITMSG'));
    // The course's core.editor (code --wait), as the student has it: a GIT_EDITOR inherited from whoever started the test would win over it.
    terminal.sendText('(unset GIT_EDITOR; git -c user.name=Teste -c user.email=teste@curso.test commit --allow-empty -m "Mensagem do teste" -e)');
    for (let i = 0; i < 150 && !c.isOpen(file); i++) await wait(100);
    if (!c.isOpen(file)) throw new Error('o Git não abriu COMMIT_EDITMSG');
    await wait(800); // the notification shows up after the tab
    // Verificar while Git waits: nothing runs, the same notification shows again and its button works.
    if (await c.saveWork()) throw new Error('Verificar seguiu com o Git esperando a mensagem');
    await wait(800);
    await vscode.commands.executeCommand('notification.acceptPrimaryAction'); // the newest notification's button
    for (let i = 0; i < 50 && c.isOpen(file); i++) await wait(100);
    if (c.isOpen(file)) throw new Error('Usar esta mensagem não fechou a aba');
    let subject = '';
    for (let i = 0; i < 50 && subject !== 'Mensagem do teste'; i++) {
      subject = (await git(c.paths, dir, ['log', '-1', '--format=%s'])).stdout.trim();
      if (subject !== 'Mensagem do teste') await wait(100);
    }
    if (subject !== 'Mensagem do teste') throw new Error(`último commit: ${subject}`);
    return subject;
  });
  await step('recreating the shared lab clears 06 and 07 only', () => {
    const shared = c.course.modules.filter((m) => ['06', '07'].includes(m.exercise));
    for (const m of shared) c.progress.update(m.id, { exerciseStatus: 'completed', completedAt: 'test' });
    c.labs.invalidate(shared[0]);
    if (shared.some((m) => c.progress.get(m.id).completedAt || c.progress.get(m.id).exerciseStatus !== 'not-started')) throw new Error('verificação antiga');
    if (c.progress.get(c.activeId).exerciseStatus !== 'in-progress') throw new Error('progresso de outro desafio alterado');
    return true;
  });
  await step('graph data', async () => {
    const { readGraph } = require('./src/git/graphData');
    const g = await readGraph(c.paths, c.labPath(c.activeModule));
    if (g.state !== 'ok' || g.commits.length < 2) throw new Error(`graph ${g.state}`);
    return { commits: g.commits.length, branch: g.branch };
  });
  await step('broker refuses without GitHub session', async () => {
    const txt = fs.readFileSync(c.paths.brokerFile, 'utf8');
    const kv = Object.fromEntries(txt.trim().split('\n').map((l) => l.split('=')));
    const res = await fetch(`http://127.0.0.1:${kv.port}/v1/git-credential`, { headers: { Authorization: `Bearer ${kv.token}` } });
    if (res.status === 200) throw new Error('broker returned a credential without a session');
    return res.status;
  });
  await step('git credential helper via env', async () => {
    const { run } = require('./src/shell');
    const { childEnv } = require('./src/env');
    const r = await run(c.paths.gitExe, ['config', '--get-all', 'credential.https://github.com.helper'], { env: childEnv(c.paths), cwd: c.paths.labs });
    if (r.stdout.trim() !== 'gitcourse') throw new Error(`helper: ${r.stdout} ${r.stderr}`);
    const sys = await run(c.paths.gitExe, ['config', '--get-all', 'credential.helper'], { env: childEnv(c.paths), cwd: c.paths.labs });
    if (sys.stdout.trim()) throw new Error(`system helper still active: ${sys.stdout}`);
    return 'ok';
  });
  await step('open 00 and lesson-only intro', async () => {
    await c.openModule('00-configure-sua-identidade', { mode: 'exercise' });
    await wait(800);
    await c.openModule('antes-de-comecar');
    await wait(800);
    return c.mode;
  });
  await step('module cards rendered', () => {
    if (!c.moduleCards.ready) throw new Error('the Módulos view did not load');
    return true;
  });
  await step('light/dark switch', async () => {
    const { themeKind } = require('./src/theme');
    const start = themeKind();
    const other = start === 'dark' ? 'light' : 'dark';
    const seen = [];
    for (const kind of [other, start]) {
      await c.moduleCards.onMessage({ type: 'theme', kind });
      for (let i = 0; i < 20 && themeKind() !== kind; i++) await wait(100);
      if (themeKind() !== kind) throw new Error(`theme stayed ${themeKind()}, expected ${kind}`);
      seen.push(vscode.window.activeColorTheme.kind);
    }
    return { start, seen };
  });
  await step('closed slides come back', async () => {
    await wait(2700); // past the pause that follows the course's own layout changes
    if (!c.lesson.panel) throw new Error('slides not open');
    c.lesson.panel.dispose();
    for (let i = 0; i < 30 && !c.lesson.visible; i++) await wait(100);
    if (!c.lesson.visible) throw new Error('the slides stayed closed');
    return true;
  });
  await step('closed lab file comes back; switching module clears the tabs', async () => {
    await c.openModule('03-branch-de-funcionalidade', { mode: 'exercise' });
    const lab = c.labPath(c.activeModule);
    const readme = vscode.Uri.file(path.join(lab, 'README.md'));
    await wait(2700);
    const tab = c.fileTabs(lab).find((t) => /** @type {any} */ (t.input).uri.toString() === readme.toString());
    if (!tab) throw new Error('README.md is not open');
    await vscode.window.tabGroups.close(tab);
    for (let i = 0; i < 30 && !c.isOpen(readme); i++) await wait(100);
    if (!c.isOpen(readme)) throw new Error('README.md stayed closed');
    await c.openModule('04-caminhos-que-divergem', { mode: 'lesson' });
    const left = c.fileTabs().length;
    if (left) throw new Error(`${left} file tab(s) still open after switching module`);
    return { reopened: true, cleared: true };
  });
  await step('zoom in and out', async () => {
    const level = () => Number(vscode.workspace.getConfiguration('window').get('zoomLevel') || 0);
    const z0 = level();
    await vscode.commands.executeCommand('gitcourse.zoomIn');
    for (let i = 0; i < 20 && level() === z0; i++) await wait(100);
    const z1 = level();
    await vscode.commands.executeCommand('gitcourse.zoomOut');
    for (let i = 0; i < 20 && level() !== z0; i++) await wait(100);
    if (!(z1 > z0) || level() !== z0) throw new Error(`zoom ${z0} → ${z1} → ${level()}`);
    return { z0, z1, back: level() };
  });
  await step('graph expands, shrinks and collapses', async () => {
    if (!c.graph.visible) await c.toggleGraph();
    await c.resizeGraph();
    if (!c.graphExpanded || !c.graph.visible) throw new Error('grafo não ampliado');
    await c.resizeGraph();
    if (c.graphExpanded) throw new Error('grafo não reduzido');
    await c.toggleGraph();
    if (c.graph.visible) throw new Error('grafo não recolhido');
    await c.toggleGraph();
    if (!c.graph.visible) throw new Error('grafo não voltou');
  });
  await step('the native + terminal uses the current lab', async () => {
    const before = new Set(vscode.window.terminals);
    await vscode.commands.executeCommand('workbench.action.terminal.new');
    for (let i = 0; i < 40 && !vscode.window.terminals.some((t) => !before.has(t)); i++) await wait(100);
    const added = vscode.window.terminals.find((t) => !before.has(t));
    if (!added) throw new Error('o botão + não abriu um terminal');
    try {
      for (let i = 0; i < 40 && !added.shellIntegration?.cwd; i++) await wait(100);
      const cwd = added.shellIntegration?.cwd?.fsPath || vscode.workspace.getConfiguration('terminal.integrated').get('cwd');
      if (path.relative(c.terminals.dirFor(c.activeModule), cwd)) throw new Error(`pasta incorreta: ${cwd}`);
      return { cwd, shellIntegration: !!added.shellIntegration?.cwd };
    } finally { added.dispose(); }
  });
  await step('Terminal reveals the same shell and replaces a closed one', async () => {
    const m = c.activeModule;
    if (vscode.workspace.getConfiguration('terminal.integrated').get('cwd') !== c.terminals.dirFor(m)) throw new Error('pasta para o botão + incorreta');
    const original = c.terminals.of(m)?.terminal;
    if (!original) throw new Error('terminal inicial ausente');
    await vscode.commands.executeCommand('workbench.action.closePanel');
    await vscode.commands.executeCommand('gitcourse.showTerminal');
    if (c.terminals.of(m)?.terminal !== original) throw new Error('terminal oculto substituído');
    await c.terminals.release(m);
    await vscode.commands.executeCommand('gitcourse.showTerminal');
    const reopened = c.terminals.of(m);
    if (!reopened || reopened.terminal === original || reopened.dir !== c.terminals.dirFor(m)) throw new Error('pasta incorreta');
    await vscode.commands.executeCommand('gitcourse.showTerminal');
    if (reopened.terminal !== c.terminals.of(m)?.terminal || !vscode.workspace.getConfiguration('workbench').get('statusBar.visible')) throw new Error('botão indisponível ou terminal duplicado');
    return true;
  });
  await step('hidden sidebar comes back with "Mostrar módulos"', async () => {
    await vscode.commands.executeCommand('workbench.action.closeSidebar');
    for (let i = 0; i < 20 && c.moduleCards.view && c.moduleCards.view.visible; i++) await wait(100);
    const hidden = !(c.moduleCards.view && c.moduleCards.view.visible);
    await vscode.commands.executeCommand('gitcourse.showModules');
    for (let i = 0; i < 30 && !(c.moduleCards.view && c.moduleCards.view.visible); i++) await wait(100);
    if (!hidden || !(c.moduleCards.view && c.moduleCards.view.visible)) throw new Error(`hidden=${hidden}, back=${!!(c.moduleCards.view && c.moduleCards.view.visible)}`);
    return true;
  });
  await step('settings applied', () => ({
    tabs: vscode.workspace.getConfiguration('workbench').get('editor.showTabs'),
    closeButtons: vscode.workspace.getConfiguration('workbench').get('editor.tabActionCloseVisibility'),
    unpinButtons: vscode.workspace.getConfiguration('workbench').get('editor.tabActionUnpinVisibility'),
    autoSaveDelay: vscode.workspace.getConfiguration('files').get('autoSaveDelay'),
    activityBar: vscode.workspace.getConfiguration('workbench').get('activityBar.location'),
    gitPath: vscode.workspace.getConfiguration('git').get('path'),
    trust: vscode.workspace.getConfiguration('security').get('workspace.trust.enabled'),
  }));
  if (process.env.GITCOURSE_SMOKE_PREPARE_RESUME === '1') {
    await step('create local repository, commit and check', async () => {
      const { git } = require('./src/shell');
      const mod = c.course.modules.find((m) => m.exercise === '01');
      await c.requestModule(mod.id, { mode: 'exercise' });
      const dir = c.labPath(mod);
      const run = async (...args) => {
        const r = await git(c.paths, dir, args);
        if (r.code !== 0) throw new Error(r.stderr);
      };
      await run('init', '-b', 'main');
      const uri = vscode.Uri.file(path.join(dir, 'pizza.md'));
      fs.writeFileSync(uri.fsPath, '# Pizza da turma\n', { flag: 'wx' });
      await vscode.window.showTextDocument(uri, { viewColumn: vscode.ViewColumn.One, preview: false });
      await run('add', '.');
      await run('-c', 'user.name=Turma', '-c', 'user.email=turma@curso.test', 'commit', '-m', 'Pizza da turma');
      await c.check();
      const box = c.panelView().box;
      if (box?.kind !== 'approved') throw new Error(JSON.stringify(box));
      await c.context.secrets.store('gitcourse.test.persistence', 'teste-local');
      if (!c.resetRequest) throw new Error('o pacote não oferece restauração');
      return c.progress.get(mod.id).lastFile;
    });
  }
  // GITCOURSE_SMOKE_FINAL="<module>:<lesson|exercise>[:slide]" leaves that screen open (screenshots),
  // in the GITCOURSE_SMOKE_THEME (light|dark) theme if given, after GITCOURSE_SMOKE_COMMANDS.
  const final = process.env.GITCOURSE_SMOKE_FINAL;
  if (final) {
    const [id, mode, slide] = final.split(':');
    await step(`final screen ${final}`, async () => {
      await c.openModule(id, { mode: mode === 'exercise' ? 'exercise' : 'lesson', slide: slide ? Number(slide) : undefined });
      if (process.env.GITCOURSE_SMOKE_CHECK === '1') await c.check();
      if (process.env.GITCOURSE_SMOKE_ANSWER === '1') c.showAnswer();
      const theme = process.env.GITCOURSE_SMOKE_THEME;
      if (theme === 'light' || theme === 'dark') await require('./src/theme').setThemeKind(theme);
      // GITCOURSE_SMOKE_COMMANDS="cmd1,cmd2": run at the end (e.g. workbench.action.closeSidebar).
      for (const id of String(process.env.GITCOURSE_SMOKE_COMMANDS || '').split(',').filter(Boolean)) await vscode.commands.executeCommand(id.trim());
      await wait(1500);
      return { mode: c.mode, groups: vscode.window.tabGroups.all.map((g) => `${g.viewColumn}: ${g.tabs.map((t) => t.label).join(', ')}`) };
    });
  }
  fs.writeFileSync(outFile, JSON.stringify(report, null, 2));
  log(`smoke test written to ${outFile}`);
  if (process.env.GITCOURSE_SMOKE_QUIT !== '0') {
    if (progressRef) progressRef.save();
    setTimeout(() => vscode.commands.executeCommand('workbench.action.quit'), 500);
  }
}

function deactivate() {
  if (controller) controller.turn.close();
  if (progressRef) progressRef.save();
  if (broker) broker.dispose();
  if (session) session.dispose();
  controller = null;
}

module.exports = { activate, deactivate, forward };
