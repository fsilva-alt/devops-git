// Generates a local Webview test page. Open build/.stage-ui/index.html in a browser.
// The mock only exchanges messages. The slides, scripts and styles are the application's, and what
// the desafio panel shows is computed by the extension's own src/panels/desafioPanel.js.
'use strict';
const fs = require('fs');
const path = require('path');
const { loadCourse, renderSlides } = require('../extension/src/course');
const { buildModel } = require('../extension/src/views/moduleModel');
const { DesafioPanel } = require('../extension/src/panels/desafioPanel');
const root = path.join(__dirname, '..');
const course = loadCourse(root);
const out = path.join(root, 'build', '.stage-ui');
fs.mkdirSync(out, { recursive: true });
const media = (name) => fs.readFileSync(path.join(root, 'extension', 'media', name), 'utf8');
const custom = fs.readFileSync(path.join(root, 'styles', 'custom.css'), 'utf8');
const modules = course.modules.map((m) => ({
  ...m, version:'1.2.0', canFactoryReset:true, file: undefined, dir: undefined, answer: undefined,
  slides: renderSlides(m, (src) => src),
}));
const progress = { get: (id) => ({ exerciseStatus: modules.findIndex((m) => m.id === id) < 4 ? 'completed' : 'in-progress' }) };
const model = buildModel({ course, progress, activeId: modules[4].id, github: { state: 'disconnected' }, theme: 'light' });
// What the desafio panel shows of each module, without and with the GitHub connection, and 03 after a failing check.
const panel = new DesafioPanel({
  course, log() {},
  progress: { get: (id) => ({ ...progress.get(id), mode: 'exercise', currentSlide: 0 }), recordCheck() {} },
  repoName: (m) => (m.folder && m.folder === course.modules[7].folder ? 'gitcurso-0123abcd' : undefined),
});
const sessions = {
  disconnected: { state: 'disconnected', login: null, expiresAt: null },
  connected: { state: 'connected', login: 'aluna', expiresAt: Date.now() + 864e5 },
};
const views = course.modules.map((m) => Object.fromEntries(Object.entries(sessions).map(([k, session]) => [k, panel.view(m, { session, turn: { operation: null } })])));
panel.checkEnded(course.modules[4], { code: 1, stdout: JSON.stringify({ ok: false, falhas: [{ problema: 'Erro', dica: 'git status' }], mensagens: [] }), stderr: '' });
const failed = panel.view(course.modules[4], { session: sessions.connected, turn: { operation: null } }).box;
const page = (panel, styles, js, scripts = [panel]) => `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<style>body.vscode-dark {--vscode-editor-background:#1e2025;--vscode-editor-foreground:#e4e6eb;--vscode-foreground:#e4e6eb}
body.vscode-light {--vscode-sideBar-background:#f7f8fa}${media('theme.css')}${styles.map(media).join('')}</style>
<body class="vscode-light"><div id="app"></div><script>
const msgs = [];
const acquireVsCodeApi = () => ({postMessage: m => msgs.push(m),getState:()=>({}),setState:()=>{}});
const send = data => dispatchEvent(new MessageEvent('message',{data}));
${scripts.map((s) => media(s + '.js')).join('\n')}
${js}
</script></body></html>`;
const lesson = page('lesson', ['prose.css', 'lesson.css'], `
const modules=${JSON.stringify(modules).replace(/</g, '\\u003c')};
const views=${JSON.stringify(views).replace(/</g, '\\u003c')};
const failed=${JSON.stringify(failed).replace(/</g, '\\u003c')};
const style=document.createElement('style'); style.textContent=${JSON.stringify(custom)};document.head.append(style);
let session='disconnected', state=null, shown=0;
function openTask(index,mode='exercise',slide=0) {
  const m=modules[index];
  shown=index;
  send({type:'module',module:m,slides:m.slides});
  state=Object.assign({},views[index][session],{type:'state',mode,slide});
  send(state);
}
function connect() {
  session='connected';
  state=Object.assign({},views[shown].connected,{type:'state',mode:state.mode,slide:state.slide});
  send(state);
}
function fail() {
  state=Object.assign({},state,{box:failed});
  send(state);
}
`, ['commandButton', 'lesson']);
const commits = [
  { h: '45bd5da', p: ['cf9f310', 'a97c2bc'], s: 'Integra as bebidas ao livro' },
  { h: 'a97c2bc', p: ['e883294'], s: 'Acrescenta suco de manga' },
  { h: 'cf9f310', p: ['e883294'], s: 'Inclui o bolo no cardápio' },
  { h: 'e883294', p: [], s: 'Cria o livro de receitas' },
].map((m) => ({ ...m, an: 'Ana', at: 1760000000 }));
const graph = { type: 'graph', folder: '04-caminhos-que-divergem', data: {
  state: 'ok', branch: 'main', head: commits[0].h, commits,
  graph: require('../extension/src/git/lanes').layout(commits),
  refs: { '45bd5da': [{kind:'branch',name:'main'}], a97c2bc:[{kind:'branch',name:'feature/bebidas'}] },
} };
fs.writeFileSync(path.join(out, 'graph.html'), page('graph',['graph.css'], `send(${JSON.stringify(graph)});`));
const sidebar = page('modules', ['modules.css'], `send(${JSON.stringify(model)});`);
fs.writeFileSync(path.join(out, 'sidebar.html'), sidebar);
fs.writeFileSync(path.join(out, 'lesson.html'), lesson);
fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<style>body{margin:0;max-width:953px;display:flex;align-items:start;background:#d3d8df;gap:2px;flex-wrap:wrap}iframe{border:0;background:white}output{font:16px system-ui;display:block;padding:.4rem;}</style>
<iframe src="sidebar.html" width="262" height="510"></iframe>
<iframe src="lesson.html" width="365" height="510"></iframe>
<iframe src="lesson.html" width="320" height="510"></iframe>
<iframe src="lesson.html" width="658" height="480"></iframe>
<iframe src="lesson.html" width="288" height="480"></iframe>
<iframe src="graph.html" width="280" height="510" style="position:absolute;left:955px;top:0"></iframe>
<iframe src="lesson.html" width="280" height="480" style="position:absolute;left:955px;top:512px"></iframe>
<output id="result">Testando…</output>
<script>
window.addEventListener('load',()=>{
  const failures=[];
  const check=(v,s)=>{if(!v)failures.push(s)};
  const w=frames[1], $=s=>w.document.querySelector(s);
  try {
    check(frames[0].document.querySelectorAll('.card').length===18,'menu');
    const sidebar=frames[0].document;
    check(!sidebar.querySelector('.join'),'atalho duplicado');
    sidebar.querySelector('.is-active + [data-reset]').click();
    check(frames[0].eval('msgs.at(-1).type')==='reset','recomeçar');
    w.openTask(0,'lesson');
    $('#github-start [data-act="connectGitHub"]').click();
    check(w.eval('msgs.at(-1).type')==='connectGitHub','login');
    w.openTask(0,'lesson',1);
    w.eval('msgs.length=0');
    for (const key of ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown']) {
      w.document.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true}));
    }
    check(w.eval("msgs.length===0"),'as setas mudaram o slide');
    $('#next').click();
    check(w.eval("msgs.at(-1).index")===2,'botão Próximo');
    $('#prev').click();
    check(w.eval("msgs.at(-1).index")===0,'botão Anterior');
    const graphDoc=frames[5].document;
    check(graphDoc.querySelectorAll('.row').length===4,'commits no grafo');
    const scroll=graphDoc.getElementById('scroll');
    check(scroll.scrollWidth <= scroll.clientWidth+1,'largura do grafo');
    for(let i=1;i<=17;i++){
      w.openTask(i);
      const items=w.document.querySelectorAll('#task .steps > ol > li');
      check(items.length>=2 && [...items].every(el=>el.getClientRects().length),'todos os passos '+i);
      check(!$('.run, [data-run], [data-step], #all-steps'),'controles antigos '+i);
      check($('#stage').scrollWidth <= $('#stage').clientWidth+1,'largura '+i);
      check($('#check-btn').disabled===[7,8,17].includes(i),'verificar '+i);
      check($('[data-act="backToLesson"].btn.compact'),'voltar aos slides '+i);
      $('[data-act="help"]').click();
      check($('#help').open && $('#help [data-act="factoryReset"]'),'ajuda '+i);
      $('#help').close();
    }
    graphDoc.querySelector('#resize').click();
    check(frames[5].eval('msgs.at(-1).type')==='resize','ampliar grafo');
    graphDoc.querySelector('#collapse').click();
    check(frames[5].eval('msgs.at(-1).type')==='collapse','recolher grafo');
    w.openTask(17);
    w.connect();
    check(!$('#check-btn').disabled && $('[data-copy*=\"aluna:minha-pizza\"]'),'conta no PR');
    w.openTask(7);
    check($('[data-copy*=\"aluna/gitcurso-0123abcd\"]'),'repositório privado');
    w.openTask(4);
    $('.code-copy').click();
    check(w.eval("msgs.at(-1).text")==='git switch -c feature/sobremesas' && w.eval("msgs.at(-1).type")==='copy','copiar comando');
    w.fail();
    $('.tip summary').click();
    check($('.tip').open,'dica');
    $('.tip .code-copy').click();
    check(w.eval('msgs.at(-1).text')==='git status','copiar dica');
    $('[data-act="steps"]').click();
    check(!$('.box.fail'),'voltar ao exercício');
  } catch(e) { failures.push(e.stack); }
  document.getElementById('result').textContent=failures.length?failures.join(' | '):'OK · 17 desafios';
  frames[1].openTask(4);
  frames[2].document.body.className='vscode-dark';
  frames[2].openTask(17);
  frames[3].openTask(0,'lesson');
  frames[4].openTask(1);
  frames[6].openTask(8);
});
</script></html>`);
