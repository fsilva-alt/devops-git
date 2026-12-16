// Lesson / exercise webview. Renders what the extension sends (the module's slides once, then the
// view of src/panels/desafioPanel.js: title, box, buttons, GitHub, shortcuts, next module); posts
// the student's actions.
(function () {
  'use strict';
  const vscode = acquireVsCodeApi();
  const { commandButton } = window.GitCourseCommands;
  const app = document.getElementById('app');

  let mod = null;
  let slides = [];
  let state = null;
  let shellKey = '';
  let shownSlide = -1;
  let dismissed = null;
  const seen = new Set();

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const post = (type, extra) => vscode.postMessage(Object.assign({ type, moduleId: mod && mod.id }, extra || {}));
  const $ = (sel) => app.querySelector(sel);

  window.addEventListener('message', (e) => {
    const m = e.data;
    if (!m) return;
    if (m.type === 'module') {
      mod = m.module;
      slides = m.slides || [];
      shellKey = '';
      shownSlide = -1;
      seen.clear();
    } else if (m.type === 'state') {
      state = m;
      render();
    }
  });

  function render() {
    if (!mod || !state) return;
    const key = `${mod.id}:${state.mode}:${JSON.stringify(state.placeholders)}`;
    if (key !== shellKey) {
      shellKey = key;
      shownSlide = -1;
      dismissed = null;
      app.innerHTML = (state.mode === 'exercise' ? exerciseShell() : lessonShell()) + helpDialog();
    }
    if (state.mode === 'exercise') updateExercise();
    else updateLesson();
  }

  // ---------------------------------------------------------------- shared header

  function helpDialog() {
    return `<dialog id="help" aria-labelledby="help-title">
      <form method="dialog"><h2 id="help-title">Ajuda rápida</h2><button class="icon-btn">Fechar</button></form>
      <details open><summary>Como usar o terminal</summary>
        <p>Clique em <b>Copiar</b> ao lado do comando. No terminal, cole com <b>Ctrl+V</b>, confira e pressione <b>Enter</b>. Se digitar, deixe o <b>$</b> de fora.</p>
        <p>O terminal ficou em silêncio? Muitos comandos só mostram algo quando há um problema. Use <code>git status</code> para conferir.</p>
        <p>Para limpar uma linha antes de executar, use <b>Ctrl+U</b>. Para sair de uma lista que mostra <b>(END)</b>, pressione <b>q</b>.</p>
      </details>
      <details><summary>Arquivos, erros e atalhos</summary>
        <p><b>Ctrl+N</b> cria um arquivo na pasta do desafio. <b>Ctrl+S</b> salva. Se o Git abrir uma mensagem de commit, clique em <b>Usar esta mensagem</b> no aviso ou feche a aba no <b>×</b>.</p>
        <p><b>Ctrl+Alt+Enter</b> verifica o trabalho. Se aparecer um aviso, abra <b>Mostrar dica</b>. Ao pedir ajuda, diga o número do desafio e do passo.</p>
        <p><b>Ctrl+Alt+G</b> mostra ou oculta o grafo. Clique em um commit para ver os detalhes.</p>
      </details>
      <details><summary>Terminal e painéis</summary>
        <p>Para voltar ao terminal, clique em <b>Terminal</b> no canto inferior direito. Se a lista de módulos sumir, clique em <b>Mostrar módulos</b> no canto superior esquerdo.</p>
        <p>Mudou de pasta? Termine o comando atual antes de abrir outro terminal.</p>
        <button class="btn" data-act="terminal">Novo terminal na pasta certa</button>
        <button class="btn ghost" data-act="layout">Restaurar painéis</button>
      </details>
      <details><summary>Onde meu trabalho fica salvo?</summary>
        <p>Ao reabrir esta versão do GitCourse, você volta aos slides ou ao desafio que estava aberto. Cada versão tem sua própria pasta dos desafios, seu progresso, suas configurações e, se houver, uma sessão do GitHub.</p>
        <button class="btn ghost" data-act="labs">Abrir pasta dos desafios</button>
      </details>
      <details><summary>Para quem dá a aula</summary>
        <p>O roteiro inclui os tempos da aula, perguntas e sugestões para ajudar quem ficou para trás.</p>
        <button class="btn ghost" data-act="teacher">Guia do professor</button>
        <button class="btn ghost" data-act="schedule">Cronograma</button>
      </details>
      ${mod.canFactoryReset ? `<details class="reset-course"><summary>Apagar dados e reiniciar o curso</summary>
        <p>Ao fechar e abrir normalmente, você continua de onde parou. Esta opção apaga os arquivos e o progresso da versão ${esc(mod.version)}.</p>
        <button class="btn ghost" data-act="factoryReset">Apagar dados e reiniciar…</button>
      </details>` : ''}
    </dialog>`;
  }

  function header() {
    const practice = state.mode === 'exercise';
    const badge = mod.exercise ? `<span class="number" aria-label="Desafio ${esc(mod.exercise)}">${esc(mod.exercise)}</span>` : '';
    const section = practice ? '' : `<div class="crumbs">${esc(mod.part)}${mod.duration ? ` · ${mod.duration} min` : ''}${mod.optional ? ' · opcional' : ''}</div>`;
    const mode = !mod.exercise ? '' : practice
      ? '<button class="btn compact" data-act="backToLesson">← Slides</button>'
      : '<button class="btn compact" data-act="startExercise">Desafio →</button>';
    const graph = mod.folder ? '<button class="icon-btn" id="graph-btn" data-act="toggleGraph" title="Mostrar ou ocultar o grafo (Ctrl+Alt+G)">Grafo</button>' : '';
    return `<header class="top">
      <div class="title-row">${badge}<div class="heading">${section}<h1>${esc(mod.title)} <span id="done-chip" hidden aria-label="Verificado">✓</span></h1></div>
      <div class="tools">${mode}${graph}<button class="icon-btn" data-act="help" title="Ajuda rápida">Ajuda</button></div></div>
      ${practice ? '' : '<nav class="dots" id="dots" aria-label="Slides"></nav>'}
    </header>`;
  }

  function updateHeader() {
    const done = $('#done-chip');
    if (done) done.hidden = !state.verified;
    const g = $('#graph-btn');
    if (g) {
      g.textContent = state.graphVisible ? 'Recolher grafo' : 'Mostrar grafo';
      g.setAttribute('aria-expanded', String(state.graphVisible));
    }
  }

  // ---------------------------------------------------------------- lesson mode

  function lessonShell() {
    return `<div class="lesson">
      ${header()}
      <div class="stage" id="stage"><article class="slide prose" id="slide" tabindex="-1" aria-live="polite"></article></div>
      <footer class="nav">
        <button class="btn secondary" data-act="prev" id="prev">← Anterior</button>
        <span class="counter" id="counter"></span>
        <button class="btn" data-act="next" id="next">Próximo →</button>
      </footer>
    </div>`;
  }

  function updateLesson() {
    updateHeader();
    const i = Math.max(0, Math.min(slides.length - 1, state.slide));
    seen.add(i);
    const dots = $('#dots');
    if (dots) {
      dots.innerHTML = slides.map((s, k) => `<button class="dot${k === i ? ' current' : ''}${seen.has(k) || k < i ? ' seen' : ''}${s.isExercise ? ' task' : ''}" data-slide="${k}" aria-label="Slide ${k + 1}: ${esc(s.title)}"${k === i ? ' aria-current="step"' : ''} title="${esc(s.title)}"></button>`).join('');
    }
    if (shownSlide !== i) {
      shownSlide = i;
      const slide = $('#slide');
      $('.lesson').classList.toggle('welcome', !mod.exercise && i === 0);
      slide.innerHTML = slides[i]?.isExercise
        ? '<button class="btn" data-act="startExercise">Abrir o desafio →</button>'
        : personalize(slides[i]?.html || '');
      const stage = $('#stage');
      if (stage) stage.scrollTop = 0;
    }
    const signIn = $('#github-start');
    if (signIn) signIn.innerHTML = githubCard();
    $('#counter').textContent = `${i + 1} / ${slides.length}`;
    $('#prev').disabled = i === 0;
    const next = $('#next');
    const last = i === slides.length - 1;
    if (mod.exercise && (slides[i]?.isExercise || slides[i + 1]?.isExercise || last)) {
      next.textContent = 'Começar o desafio →';
      next.dataset.act = 'startExercise';
      next.disabled = false;
    } else if (last && state.next) {
      next.textContent = `Próximo: ${state.next.title} →`;
      next.dataset.act = 'nextModule';
      next.disabled = false;
    } else {
      next.textContent = 'Próximo →';
      next.dataset.act = 'next';
      next.disabled = last;
    }
    syncCommandButtons();
  }

  // ---------------------------------------------------------------- exercise mode

  function exerciseShell() {
    const ex = slides[mod.exerciseSlide];
    const b = state.buttons;
    return `<div class="lesson exercise">
      ${header()}
      <div class="stage" id="stage">
        <div class="feedback" id="feedback" aria-live="polite"></div>
        <article class="slide prose" id="slide" tabindex="-1">
          <div id="guide"></div>
          <div id="task">${ex ? personalize(ex.html) : ''}</div>
        </article>
      </div>
      <footer class="actions" aria-label="Ações do desafio">
        ${b.check ? '<button class="btn" data-act="check" id="check-btn" title="Verificar (Ctrl+Alt+Enter)">Verificar</button>' : ''}
        ${b.solution ? '<button class="icon-btn" data-act="answer" id="answer-btn">Ver solução</button>' : ''}
        ${b.reset ? '<button class="icon-btn" data-act="reset" id="reset-btn" title="Recomeçar este desafio">Recomeçar</button>' : ''}
      </footer>
    </div>`;
  }

  function githubCard() {
    const card = state.github.card;
    if (card.state === 'authorizing') return '<span>Autorize o acesso no navegador e volte ao curso.</span><button class="icon-btn" data-act="cancelGitHub">Cancelar</button>';
    if (card.state === 'connected') {
      const until = new Date(card.expiresAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
      return `<span><strong>GitHub conectado · @${esc(card.login)}</strong><small>Até ${esc(until)}. Use HTTPS para fazer push e pull sem digitar senha.</small></span><button class="icon-btn" data-act="disconnectGitHub">Desconectar</button>`;
    }
    const label = card.state === 'reconnect' ? 'Reconectar GitHub' : 'Conectar GitHub';
    return `<span><strong>GitHub · desafios 06, 07 e 16</strong><small>Entre pelo navegador e autorize o acesso. Você pode fazer os outros desafios sem internet.</small></span><button class="btn compact" data-act="connectGitHub">${label}</button>`;
  }

  /** SEU-USUARIO and REPO-DO-CURSO, with the values the extension sends (only those it can fill in). */
  function personalize(html) {
    for (const [name, value] of Object.entries(state.placeholders)) html = html.split(name).join(value);
    return html;
  }

  function guidance() {
    const { github, identity, previous } = state.guide;
    const link = (id, text) => `<button class="icon-btn" data-join="${esc(id)}">${esc(text)}</button>`;
    const notes = [];
    const auth = github ? `<div class="github-start">${githubCard()}</div>` : '';
    if (identity) notes.push(`Antes do primeiro commit, configure seu nome e e-mail. ${link(identity, 'Abrir 00')}`);
    if (previous) notes.push(`Faça primeiro o desafio ${esc(previous.number)} e clique em Verificar. ${link(previous.id, 'Abrir ' + previous.number)}`);
    return auth + notes.map((text) => `<p class="guidance">${text}</p>`).join('');
  }

  const STEPS = '<button class="icon-btn" data-act="steps">Voltar aos passos</button>';

  /** The box above the steps, as the extension chose it (a message, the solution, Verificar). */
  function boxHtml(box) {
    switch (box.kind) {
      case 'message':
        return `<div class="box info"><p class="message">${esc(box.text)}</p><button class="icon-btn" data-act="dismissMessage">Fechar</button></div>`;
      case 'solution':
        return `<div class="box answer"><h3>Solução completa</h3><p class="meta">Continue de onde parou. Confira cada comando antes de pressionar Enter.</p><div class="prose" id="answer">${box.html}</div></div>`;
      case 'checking':
        return '<div class="box info"><h3><span class="spinner" aria-hidden="true"></span> Verificando o repositório…</h3></div>';
      case 'error':
        return `<div class="box error"><h3>Não foi possível verificar</h3><pre class="plain">${esc(box.error)}</pre></div>${STEPS}`;
      case 'approved': {
        const question = box.question ? `<p>${esc(box.question)}</p>` : '';
        const delivery = box.delivery ? `<p>${esc(box.delivery)}</p>` : '';
        const copyLabel = `Copiar “${box.signal}”`;
        const signal = `<p class="meta">Avise o professor com “${esc(box.signal)}” no chat ou levante a mão.</p>`
          + `<div class="row-actions"><button class="btn secondary compact" data-copy="${esc(box.signal)}" data-label="${esc(copyLabel)}">${esc(copyLabel)}</button></div>`;
        const extra = box.extra ? '<p>Você também concluiu a atividade extra.</p>' : '';
        const msgs = box.messages.map((m) => `<p class="meta">${esc(m)}</p>`).join('');
        const next = state.next ? `<div class="row-actions"><button class="btn" data-act="nextModule">Próximo: ${esc(state.next.title)} →</button></div>` : '';
        return `<div class="box ok"><h3>${esc(box.title)}</h3>${extra}${msgs}${delivery}${signal}${question}${next}</div>${STEPS}`;
      }
      case 'problems': {
        const items = box.problems.map((x) => `<li><div>${esc(x.problem)}</div><details class="tip"><summary>Mostrar dica</summary>${x.command
          ? `<div class="cmdline"><code>${esc(x.hint)}</code><button class="code-copy" data-copy="${esc(x.hint)}">Copiar</button></div>`
          : `<div>${esc(x.hint)}</div>`}</details></li>`).join('');
        const msgs = box.messages.map((m) => `<p class="meta">${esc(m)}</p>`).join('');
        return `<div class="box fail"><h3>${esc(box.title)}</h3><button class="icon-btn" data-act="steps">Voltar aos passos ↓</button><ol class="problems">${items}</ol>${msgs}<p class="meta">Verificado às ${esc(new Date(box.at).toLocaleTimeString('pt-BR'))}. Os arquivos são salvos antes de verificar.</p></div>`;
      }
      default: return '';
    }
  }

  function updateExercise() {
    updateHeader();
    if (shownSlide !== -2) {
      shownSlide = -2;
      for (const title of $('#task').querySelectorAll('.card-title')) {
        if (title.textContent === 'Clique em Verificar') title.textContent = 'O que conferir';
      }
    }
    const b = state.buttons;
    if (b.check?.running || b.reset?.running) dismissed = null;
    if (b.reset?.running) $('#stage').scrollTop = 0;
    for (const el of app.querySelectorAll('#task [data-act], .tools button')) el.disabled = !b.others;
    const setButton = (id, button, label, runningLabel) => {
      const el = $(id);
      if (!el || !button) return;
      el.disabled = !button.enabled;
      el.innerHTML = button.running ? `<span class="spinner" aria-hidden="true"></span> ${runningLabel}` : label;
    };
    setButton('#check-btn', b.check, 'Verificar', 'Verificando…');
    setButton('#reset-btn', b.reset, 'Recomeçar', 'Recomeçando…');
    setButton('#colleague-btn', b.colleague, 'Simular o colega', 'O colega está publicando…');
    const ans = $('#answer-btn');
    if (ans && b.solution) {
      const shown = b.solution.shown;
      ans.textContent = shown ? 'Ocultar solução' : 'Ver solução';
      ans.dataset.act = shown ? 'hideAnswer' : 'answer';
      ans.title = shown ? 'Voltar ao desafio' : 'Mostrar a solução completa';
      ans.setAttribute('aria-expanded', String(shown));
      ans.disabled = !b.solution.enabled;
    }

    $('#guide').innerHTML = guidance();
    const fb = $('#feedback');
    const html = state.box && dismissed !== boxKey() ? boxHtml(state.box) : '';
    if (fb.dataset.html !== html) {
      const opening = state.box?.kind === 'solution' && !$('#answer');
      fb.innerHTML = html;
      fb.dataset.html = html;
      if (opening) $('.box.answer').scrollIntoView({ block: 'start' });
      else $('#stage').scrollTop = 0;
    }
    syncCommandButtons();
  }

  /** "Voltar aos passos" hides this box until it changes (each check and Recomeçar also show it again). */
  function boxKey() {
    return JSON.stringify(state.box || null);
  }

  // ---------------------------------------------------------------- content behaviour

  // Copiar next to each command, or Conectar GitHub when it needs the connection
  // (media/commandButton.js). Runs on every update, so the buttons follow the session.
  function syncCommandButtons() {
    for (const b of app.querySelectorAll('.code-copy')) {
      if (b.classList.contains('is-copied')) continue;
      const cmd = b.getAttribute('data-copy') || '';
      const kind = commandButton(cmd, state.github);
      b.textContent = kind.label;
      b.title = kind.title || '';
      b.setAttribute('aria-label', kind.title ? `${kind.label}. ${kind.title}` : `${kind.label} ${cmd}`);
      b.disabled = !!kind.disabled;
      if (kind.action === 'copy') b.removeAttribute('data-act');
      else b.dataset.act = kind.action;
    }
  }

  function goto(i) {
    if (!slides.length) return;
    const k = Math.max(0, Math.min(slides.length - 1, i));
    if (slides[k].isExercise) post('startExercise');
    else post('slide', { index: k });
  }

  app.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    const join = t.closest('[data-join]');
    if (join) { post('join', { id: join.dataset.join }); return; }
    const copy = t.closest('[data-copy]:not([data-act])');  // Conectar GitHub falls through to data-act
    if (copy) {
      post('copy', { text: copy.getAttribute('data-copy') || '' });
      copy.classList.add('is-copied');
      copy.textContent = 'Copiado';
      setTimeout(() => { copy.classList.remove('is-copied'); copy.textContent = copy.dataset.label || 'Copiar'; }, 1500);
      return;
    }
    const dot = t.closest('[data-slide]');
    if (dot) { goto(Number(dot.getAttribute('data-slide'))); return; }
    const a = t.closest('a');
    if (a) {
      e.preventDefault();
      if (a.dataset.external) post('openExternal', { url: a.getAttribute('href') });
      else if (a.dataset.anchor) {
        const k = slides.findIndex((s) => (s.ids || []).includes(a.dataset.anchor));
        if (k >= 0) goto(k);
      } else if (a.dataset.chapter) post('openLink', { href: a.dataset.chapter });
      return;
    }
    const act = t.closest('[data-act]');
    if (!act || act.disabled) return;
    const name = act.getAttribute('data-act');
    if (name === 'help') { $('#help').showModal(); return; }
    if (act.closest('dialog')) $('#help').close();
    if (name === 'steps') {
      dismissed = boxKey();
      updateExercise();
      const slide = $('#slide');
      slide.tabIndex = -1;
      slide.focus({ preventScroll: true });
      $('#stage').scrollTop = 0;
    }
    else if (name === 'next') goto(state.slide + 1);
    else if (name === 'prev') goto(state.slide - 1);
    else if (name === 'nextModule') { if (state.next) post('openModule', { id: state.next.id }); }
    else post(name);
  });

  post('ready');
})();
