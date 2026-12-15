// "Módulos" sidebar: the course as cards. Renders the state the extension sends; posts clicks back.
(function () {
  'use strict';
  const vscode = acquireVsCodeApi();
  const app = document.getElementById('app');
  const saved = vscode.getState() || {};
  /** Parts the student collapsed, by name (kept across reloads). */
  const collapsed = new Set(saved.collapsed || []);
  let state = null;
  let shownActive = null;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const post = (type, extra) => vscode.postMessage(Object.assign({ type }, extra || {}));
  const svg = (body, cls) => `<svg class="${cls || 'i'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
  const ICON = {
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>'),
    moon: svg('<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/>'),
    reset: svg('<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6"/>'),
    check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    chevron: svg('<path d="M6 9l6 6 6-6"/>', 'chev'),
    clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    next: svg('<path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5"/>'),
    globe: svg('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5S9.6 5.8 12 3.5z"/>'),
    book: svg('<path d="M2.5 5h6a3.5 3.5 0 0 1 3.5 3.5V20a2.5 2.5 0 0 0-2.5-2.5h-7z"/><path d="M21.5 5h-6A3.5 3.5 0 0 0 12 8.5V20a2.5 2.5 0 0 1 2.5-2.5h7z"/>'),
    github: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
  };

  window.addEventListener('message', (e) => {
    const m = e.data;
    if (!m || m.type !== 'state') return;
    state = m;
    render();
  });

  // ---------------------------------------------------------------- render

  function render() {
    // A refresh replaces the markup: keep the keyboard focus where it was.
    const focused = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.focus : null;
    // Opening a module inside a collapsed part expands it.
    const activePart = state.parts.find((p) => p.modules.some((m) => m.active));
    if (activePart && state.activeId !== shownActive) collapsed.delete(activePart.name);

    const offset = app.querySelector('.parts')?.scrollTop || 0;
    app.innerHTML = head() + github() + `<nav class="parts" aria-label="Módulos do curso">${state.parts.map(part).join('')}</nav>`;

    app.querySelector('.parts').scrollTop = offset;
    if (focused) {
      const el = app.querySelector(`[data-focus="${CSS.escape(focused)}"]`);
      if (el) el.focus();
    }
    if (state.activeId !== shownActive) {
      shownActive = state.activeId;
      const card = app.querySelector('.card.is-active');
      if (card) card.scrollIntoView({ block: 'nearest' });
    }
  }

  function head() {
    const pct = state.total ? Math.round((state.verified / state.total) * 100) : 0;
    const theme = (kind, icon, label) =>
      `<button type="button" data-theme-set="${kind}" data-focus="theme:${kind}" aria-pressed="${state.theme === kind}" title="Tema ${label.toLowerCase()}">${icon}<span class="lbl">${label}</span></button>`;
    return `<header class="head">
      <div class="brand-row">
        <div class="brand"><span class="brand-mark">${svg('<circle cx="6" cy="5" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="6" cy="19" r="2.5"/><path d="M6 7.5v9m12-8c0 6-12 2-12 8"/>')}</span><span class="brand-title">${esc(state.title)}</span></div>
        <div class="theme-switch" role="group" aria-label="Tema da interface">${theme('light', ICON.sun, 'Claro')}${theme('dark', ICON.moon, 'Escuro')}</div>
      </div>
      <div class="progress" role="progressbar" aria-label="Progresso no curso" aria-valuemin="0" aria-valuemax="${state.total}" aria-valuenow="${state.verified}"><span style="width:${pct}%"></span></div>
      <div class="progress-text">${state.verified} de ${state.total} desafios verificados</div>
    </header>`;
  }

  function github() {
    const g = state.github;
    if (!g.action) return '';
    return `<section class="gh gh-${esc(g.state)}" aria-label="Conexão com o GitHub">
      <span class="gh-icon">${g.state === 'authorizing' ? '<span class="spinner"></span>' : ICON.github}</span>
      <span class="gh-text"><span class="gh-title">${esc(g.title)}</span><span class="gh-detail">${esc(g.detail)}</span></span>
      <button type="button" class="mini-btn${g.action === 'connect' && g.state !== 'unconfigured' ? ' primary' : ''}" data-gh="${esc(g.action)}" data-focus="gh">${esc(g.actionLabel)}</button>
    </section>`;
  }

  function part(p) {
    const open = !collapsed.has(p.name);
    const complete = p.total > 0 && p.verified === p.total;
    return `<section class="part">
      <button type="button" class="part-head" title="${esc(p.name)}" data-part="${esc(p.name)}" data-focus="part:${p.index}" aria-expanded="${open}" aria-controls="part-${p.index}">
        <span class="part-title">${esc(p.title)}</span>
        <span class="part-count${complete ? ' complete' : ''}" title="${p.verified} de ${p.total} ${p.total === 1 ? 'desafio verificado' : 'desafios verificados'}">${p.verified}/${p.total}</span>
        ${ICON.chevron}
      </button>
      <ol class="cards" id="part-${p.index}"${open ? '' : ' hidden'}>${p.modules.map(card).join('')}</ol>
    </section>`;
  }

  function card(m) {
    // is-waiting: clicked during an operation (a module opening, Verificar…); it opens when that ends.
    const cls = ['card', `is-${m.status}`, m.active ? 'is-active' : '', m.waiting ? 'is-waiting' : ''].filter(Boolean).join(' ');
    // Right-click menu (webview/context in package.json); the commands receive { kind, id }.
    const ctx = JSON.stringify({ gitcourseCard: m.section, gitcourseCanRestart: !!m.canRestart, kind: 'module', id: m.id, preventDefaultContextMenuItems: true });
    const badge = m.number
      ? `<span class="badge">${esc(m.number)}${m.status === 'verified' ? `<span class="badge-ok">${ICON.check}</span>` : ''}</span>`
      : `<span class="badge">${ICON.book}</span>`;
    const meta = [];
    if (m.waiting) meta.push(`<span class="m waiting">${ICON.next}a seguir</span>`);
    if (m.active && m.time) meta.push(`<span class="m">${ICON.clock}${esc(m.time)}</span>`);
    if (m.internet) meta.push(`<span class="tag net">${ICON.globe}internet</span>`);
    if (m.optional) meta.push('<span class="tag">opcional</span>');
    if (m.status === 'in-progress' && !m.active) meta.push('<span class="tag doing">em andamento</span>');
    const resetLabel = esc(m.number ? `Recomeçar o desafio ${m.number}` : `Recomeçar ${m.title}`);
    const reset = m.canRestart
      ? `<button type="button" class="module-reset" data-reset="${esc(m.id)}" data-focus="reset:${esc(m.id)}" title="${resetLabel}" aria-label="${resetLabel}">${ICON.reset}</button>`
      : '';
    return `<li class="module-row"><button type="button" class="${cls}" data-id="${esc(m.id)}" data-focus="card:${esc(m.id)}" data-vscode-context="${esc(ctx)}"
        aria-label="${esc(m.label)}"${m.active ? ' aria-current="true"' : ''}${m.lead ? ` title="${esc(m.lead)}"` : ''}>
      ${badge}
      <span class="card-body">
        <span class="card-title">${esc(m.title)}</span>

        ${meta.length ? `<span class="meta">${meta.join('')}</span>` : ''}
      </span>
    </button>${reset}</li>`;
  }

  // ---------------------------------------------------------------- actions

  app.addEventListener('click', (e) => {
    const t = /** @type {HTMLElement} */ (e.target);
    const reset = t.closest('[data-reset]');
    if (reset) return post('reset', { id: reset.dataset.reset });
    const themeBtn = t.closest('[data-theme-set]');
    if (themeBtn) {
      const kind = themeBtn.getAttribute('data-theme-set');
      if (state && state.theme !== kind) {
        state.theme = kind; // instant feedback; the extension confirms with the next state
        render();
        post('theme', { kind });
      }
      return;
    }
    const gh = t.closest('[data-gh]');
    if (gh) return post('github', { action: gh.getAttribute('data-gh') });
    const head = t.closest('.part-head');
    if (head) {
      const name = head.getAttribute('data-part');
      if (collapsed.has(name)) collapsed.delete(name);
      else collapsed.add(name);
      vscode.setState({ collapsed: [...collapsed] });
      return render();
    }
    const c = t.closest('.card');
    if (c) post('open', { id: c.getAttribute('data-id') });
    return undefined;
  });

  document.body.setAttribute('data-vscode-context', JSON.stringify({ preventDefaultContextMenuItems: true }));
  post('ready');
})();
