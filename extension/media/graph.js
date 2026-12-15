// Git graph webview: lanes in SVG, one aligned row per commit, details on click.
(function () {
  'use strict';
  const vscode = acquireVsCodeApi();
  const app = document.getElementById('app');
  const saved = vscode.getState() || {};
  let hideHashes = !!saved.hideHashes;
  let selected = null;
  let data = null;
  let prevRefs = null;      // "kind:name" → oid, from the previous refresh
  let prevCommits = null;   // Set of oids
  let lastFolder = null;

  const narrow = window.matchMedia('(max-width: 580px)');
  let ROW = narrow.matches ? 52 : 30;
  narrow.addEventListener('change', () => {
    ROW = narrow.matches ? 52 : 30;
    if (data) render(lastFolder);
  });
  const COLW = 16;
  const PAD = 10;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const post = (type, extra) => vscode.postMessage(Object.assign({ type }, extra || {}));
  const short = (h) => String(h || '').slice(0, 7);

  app.innerHTML = `<div class="g${hideHashes ? ' hide-hashes' : ''}" id="g">
    <header class="g-top"><div class="chips" id="chips"></div>
      <div class="g-tools">
        <label title="Mostrar o hash curto de cada commit"><input type="checkbox" id="hashes"${hideHashes ? '' : ' checked'}> hashes</label>
        <button id="pos" title="Mudar a posição do grafo (configuração: Curso de Git › Grafo: posição)"></button>
        <button id="resize" aria-pressed="false">Ampliar</button>
        <button id="collapse" title="Recolher o grafo (Ctrl+Alt+G)">Recolher</button>
        <button id="refresh" title="Atualizar agora" aria-label="Atualizar grafo">⟳</button>
      </div>
    </header>
    <div class="g-banner" id="banner"></div>
    <div class="g-body"><div class="g-scroll" id="scroll"></div><aside class="g-details" id="details" hidden></aside></div>
  </div>`;
  const $ = (id) => document.getElementById(id);

  $('hashes').addEventListener('change', (e) => {
    hideHashes = !e.target.checked;
    vscode.setState({ hideHashes });
    $('g').classList.toggle('hide-hashes', hideHashes);
  });
  $('refresh').addEventListener('click', () => post('refresh'));
  $('resize').addEventListener('click', () => post('resize'));
  $('collapse').addEventListener('click', () => post('collapse'));
  $('pos').addEventListener('click', () => post('togglePosition'));

  window.addEventListener('message', (e) => {
    const m = e.data;
    if (!m) return;
    if (m.type === 'graph') {
      if (m.folder !== lastFolder) { prevRefs = null; prevCommits = null; selected = null; $('details').hidden = true; lastFolder = m.folder; }
      data = m.data;
      $('resize').textContent = m.expanded ? 'Reduzir' : 'Ampliar';
      $('resize').setAttribute('aria-pressed', String(!!m.expanded));
      // The button says where the graph goes if clicked.
      $('pos').textContent = m.position === 'below' ? '⇆ Pôr ao lado' : '⇅ Pôr abaixo';
      render(m.folder);
    } else if (m.type === 'details') {
      renderDetails(m.details);
    }
  });

  function when(at) {
    const d = new Date(at * 1000);
    const s = (Date.now() - d.getTime()) / 1000;
    if (s < 60) return 'agora';
    if (s < 3600) return `há ${Math.floor(s / 60)} min`;
    if (s < 86400 && d.getDate() === new Date().getDate()) return `hoje, ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
    return d.toLocaleDateString('pt-BR');
  }

  function plural(n, one, many) { return `${n} ${n === 1 ? one : many}`; }

  function render(folder) {
    const chips = $('chips');
    const banner = $('banner');
    const scroll = $('scroll');
    if (!folder) {
      chips.innerHTML = '';
      banner.innerHTML = '';
      scroll.innerHTML = '<div class="g-empty"><div class="big">⑂</div><p>Este módulo não tem pasta do desafio. O grafo aparece nos desafios com repositório.</p></div>';
      return;
    }
    const d = data || { state: 'error', error: 'sem dados' };
    if (d.state === 'missing') {
      chips.innerHTML = `<span class="chip dim">${esc(folder)}</span>`;
      banner.innerHTML = '';
      scroll.innerHTML = `<div class="g-empty"><div class="big">📁</div><p>A pasta <code>${esc(folder)}</code> ainda não existe.</p><p>${/^16-/.test(folder) ? 'Ela será criada pelo <code>git clone</code> do seu fork.' : 'O curso a prepara ao abrir o desafio.'}</p></div>`;
      return;
    }
    if (d.state === 'error') {
      chips.innerHTML = '';
      banner.innerHTML = '';
      scroll.innerHTML = `<div class="g-empty"><p>Não consegui ler o repositório.</p><p><code>${esc(d.error)}</code></p></div>`;
      return;
    }
    if (d.state === 'norepo') {
      chips.innerHTML = '<span class="chip warn">sem repositório</span>';
      banner.innerHTML = '';
      scroll.innerHTML = `<div class="g-empty"><div class="big">🌱</div><p>Esta pasta ainda <strong>não é um repositório Git</strong>${d.files ? ` (há ${plural(d.files, 'arquivo', 'arquivos')})` : ''}.</p><p>${/^16-/.test(folder) ? 'Crie o fork e clone a cópia no passo 2.' : 'Rode <code>git init</code> no terminal. O grafo se atualiza a cada commit.'}</p></div>`;
      return;
    }
    chips.innerHTML = statusChips(d);
    banner.innerHTML = bannerHtml(d);
    if (d.state === 'empty') {
      scroll.innerHTML = `<div class="g-empty"><div class="big">○</div><p>Repositório criado, ainda <strong>sem commits</strong> na branch <code>${esc(d.branch || 'main')}</code>.</p><p><code>git add</code> leva os arquivos para a staging area; <code>git commit</code> cria o primeiro ponto do grafo.</p></div>`;
      prevRefs = {};
      prevCommits = new Set();
      return;
    }
    scroll.innerHTML = graphHtml(d);
    const el = selected && scroll.querySelector(`.row[data-oid="${selected}"]`);
    if (el) el.classList.add('selected');
    // Remember what we drew, to highlight what moves on the next refresh.
    prevRefs = {};
    for (const [oid, list] of Object.entries(d.refs || {})) for (const r of list) prevRefs[`${r.kind}:${r.name}`] = oid;
    prevRefs['HEAD'] = d.head;
    prevCommits = new Set(d.commits.map((c) => c.h));
  }

  function statusChips(d) {
    const s = d.status || {};
    const out = [];
    if (d.branch) out.push(`<span class="chip head" title="HEAD aponta para a branch ${esc(d.branch)}">HEAD → ${esc(d.branch)}</span>`);
    else out.push(`<span class="chip warn" title="HEAD aponta direto para um commit, sem branch">HEAD solto em ${esc(short(d.head))}</span>`);
    if (s.upstream) {
      const sync = !s.ahead && !s.behind;
      out.push(`<span class="chip ${sync ? 'ok' : 'warn'}" title="Comparação com ${esc(s.upstream)} (última informação local do remoto)">${esc(s.upstream)}: ${sync ? 'sincronizada' : `↑${s.ahead} ↓${s.behind}`}</span>`);
    }
    const parts = [];
    if (s.staged) parts.push(`${s.staged} na staging`);
    if (s.modified) parts.push(plural(s.modified, 'modificado', 'modificados'));
    if (s.untracked) parts.push(`${s.untracked} não rastreado${s.untracked === 1 ? '' : 's'}`);
    if (s.conflicts) parts.push(plural(s.conflicts, 'em conflito', 'em conflito'));
    out.push(parts.length
      ? `<span class="chip warn" title="git status">${esc(parts.join(' · '))}</span>`
      : '<span class="chip ok" title="git status">nada para commitar</span>');
    if (d.stash) out.push(`<span class="chip" title="git stash list">${plural(d.stash, 'item', 'itens')} no stash</span>`);
    if (d.commits) out.push(`<span class="chip dim">${plural(d.commits.length, 'commit', 'commits')}${d.truncated ? '+' : ''}</span>`);
    return out.join('');
  }

  function bannerHtml(d) {
    const s = d.status || {};
    const ops = {
      merge: ['Merge em andamento', s.conflicts ? `Resolva ${plural(s.conflicts, 'arquivo', 'arquivos')} em conflito, <code>git add</code> e <code>git commit</code>, ou cancele com <code>git merge --abort</code>.` : 'Conclua com <code>git commit</code> (ou cancele com <code>git merge --abort</code>).'],
      revert: ['Revert em andamento', 'Conclua com <code>git revert --continue</code> ou cancele com <code>git revert --abort</code>.'],
      rebase: ['Rebase em andamento', 'Continue com <code>git rebase --continue</code> ou cancele com <code>git rebase --abort</code>.'],
      'cherry-pick': ['Cherry-pick em andamento', 'Continue com <code>git cherry-pick --continue</code> ou cancele com <code>--abort</code>.'],
      bisect: ['Bisect em andamento', 'Termine com <code>git bisect reset</code>.'],
    };
    let html = '';
    if (d.operation && ops[d.operation]) html += `<div class="op"><strong>${ops[d.operation][0]}.</strong> ${ops[d.operation][1]}</div>`;
    const files = s.files || [];
    if (files.length) {
      const label = (f) => (f.x === '?' ? '??' : `${f.x === '.' ? ' ' : f.x}${f.y === '.' ? ' ' : f.y}`);
      html += `<details${d.operation ? ' open' : ''}><summary>Arquivos com mudanças (${files.length})</summary><ul>${files.map((f) => `<li><span class="xy">${esc(label(f))}</span> ${esc(f.path)}</li>`).join('')}</ul></details>`;
    }
    return html;
  }

  function graphHtml(d) {
    const g = d.graph;
    const width = PAD * 2 + Math.max(1, g.width) * COLW;
    const n = d.commits.length;
    const X = (col) => PAD + col * COLW + COLW / 2;
    const Y = (row) => row * ROW + ROW / 2;
    const seg = (xa, ya, xb, yb) => (xa === xb ? `L${xb},${yb}` : `C${xa},${(ya + yb) / 2} ${xb},${(ya + yb) / 2} ${xb},${yb}`);
    const paths = g.edges.map((e) => {
      const x1 = X(e.fromCol); const y1 = Y(e.fromRow);
      const xl = X(e.lane);
      const x2 = X(e.toCol); const y2 = e.open ? n * ROW : Y(e.toRow);
      let p = `M${x1},${y1}`;
      if (!e.open && e.toRow - e.fromRow === 1) p += seg(x1, y1, x2, y2);
      else {
        const ya = Y(e.fromRow + 1);
        p += seg(x1, y1, xl, ya);
        const yb = e.open ? y2 : Y(e.toRow - 1);
        p += `L${xl},${yb}`;
        if (!e.open) p += seg(xl, yb, x2, y2);
      }
      return `<path class="edge lane-${e.color % 8}${e.open ? ' open-end' : ''}" d="${p}"/>`;
    }).join('');
    const nodes = d.commits.map((c, i) => {
      const r = g.rows[i];
      const cx = X(r.col); const cy = Y(i);
      const lane = r.color % 8;
      const isNew = prevCommits && !prevCommits.has(c.h);
      const head = c.h === d.head ? `<circle class="head-ring" cx="${cx}" cy="${cy}" r="9"/>` : '';
      const merge = c.p.length > 1;
      return `${head}<circle class="node lane-${lane}${merge ? ' merge' : ''}${isNew ? ' new' : ''}" cx="${cx}" cy="${cy}" r="${merge ? 6 : 5}"/>${merge ? `<circle class="node-inner fill-${lane}" cx="${cx}" cy="${cy}" r="2.5"/>` : ''}`;
    }).join('');
    const svg = `<svg width="${width}" height="${n * ROW}" viewBox="0 0 ${width} ${n * ROW}" role="img" aria-label="Grafo com ${n} commits">${paths}${nodes}</svg>`;

    const rows = d.commits.map((c) => {
      const refs = (d.refs[c.h] || []).slice().sort((a, b) => order(a, d) - order(b, d)).map((r) => {
        const key = `${r.kind}:${r.name}`;
        const moved = prevRefs && prevRefs[key] !== c.h;
        const isHead = r.kind === 'branch' && r.name === d.branch;
        const cls = isHead ? 'head' : r.kind;
        const label = isHead ? `HEAD → ${r.name}` : r.kind === 'tag' ? `🏷 ${r.name}` : r.name;
        const title = r.kind === 'remote' ? `branch remota ${r.name} (última informação local do remoto)` : r.kind === 'tag' ? `tag ${r.name}` : isHead ? `branch atual ${r.name}` : `branch ${r.name}`;
        return `<span class="ref ${cls}${moved ? ' moved' : ''}" title="${esc(title)}">${esc(label)}</span>`;
      });
      if (!d.branch && c.h === d.head) refs.unshift(`<span class="ref detached${prevRefs && prevRefs.HEAD !== c.h ? ' moved' : ''}" title="HEAD solto (detached)">HEAD</span>`);
      const tip = `${c.s}\n${c.an} <${c.ae}>\n${new Date(c.at * 1000).toLocaleString('pt-BR')}\n${c.h}${c.p.length > 1 ? `\nmerge de ${c.p.map(short).join(' + ')}` : ''}`;
      return `<div class="row${c.h === d.head ? ' is-head' : ''}" data-oid="${c.h}" style="height:${ROW}px" title="${esc(tip)}" tabindex="0" role="button" aria-label="${esc(`${c.s}, ${c.an}`)}">
        <span class="hash">${short(c.h)}</span><span class="refs">${refs.join('')}</span><span class="subj">${esc(c.s)}</span><span class="who">${esc(c.an)} · ${when(c.at)}</span></div>`;
    }).join('');
    const more = d.truncated ? `<div class="g-empty"><p>Mostrando os ${n} commits mais recentes.</p></div>` : '';
    return `<div class="canvas">${svg}<div class="rows" style="padding-left:${width}px">${rows}</div></div>${more}`;
  }

  function order(r, d) {
    if (r.kind === 'branch' && r.name === d.branch) return 0;
    return { branch: 1, remote: 2, tag: 3 }[r.kind] || 4;
  }

  function select(oid) {
    selected = oid;
    for (const el of document.querySelectorAll('.row.selected')) el.classList.remove('selected');
    const el = document.querySelector(`.row[data-oid="${oid}"]`);
    if (el) { el.classList.add('selected'); el.scrollIntoView({ block: 'nearest' }); }
    post('details', { oid });
  }

  function renderDetails(x) {
    const box = $('details');
    if (!x) { box.hidden = true; return; }
    const refs = data && data.refs ? (data.refs[x.h] || []).map((r) => r.name).join(', ') : '';
    const parents = x.parents.map((p) => `<button class="link" data-oid="${p}">${short(p)}</button>`).join(' + ') || '(nenhum: é o primeiro commit)';
    let explain = '';
    if (x.parents.length > 1) explain = 'Commit de <strong>merge</strong>: tem dois pais, um de cada linha de história que foi integrada.';
    else if (!x.parents.length) explain = 'Primeiro commit do repositório: não tem pai.';
    if (data && x.h === data.head) explain += `${explain ? ' ' : ''}<strong>HEAD</strong> está aqui${data.branch ? `, pela branch <code>${esc(data.branch)}</code>` : ' (solto, sem branch)'}: é o estado dos seus arquivos.`;
    box.innerHTML = `<button class="close" title="Fechar" aria-label="Fechar">×</button>
      <h3>${esc(x.body.split('\n')[0])}</h3>
      ${explain ? `<p class="explain">${explain}</p>` : ''}
      <dl>
        <dt>hash</dt><dd><code>${esc(x.h)}</code> <button class="link" data-copy="${esc(x.h)}">copiar</button></dd>
        <dt>pais</dt><dd>${parents}</dd>
        ${refs ? `<dt>refs</dt><dd>${esc(refs)}</dd>` : ''}
        <dt>autor</dt><dd>${esc(x.an)} &lt;${esc(x.ae)}&gt;</dd>
        <dt>data</dt><dd>${esc(new Date(x.ad).toLocaleString('pt-BR'))}</dd>
      </dl>
      ${x.body.includes('\n') ? `<pre>${esc(x.body)}</pre>` : ''}
      ${x.stat ? `<pre>${esc(x.stat)}</pre>` : ''}`;
    box.hidden = false;
  }

  app.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    if (t.closest('.close')) { $('details').hidden = true; selected = null; for (const el of document.querySelectorAll('.row.selected')) el.classList.remove('selected'); return; }
    const copy = t.closest('[data-copy]');
    if (copy) { post('copy', { text: copy.getAttribute('data-copy') }); copy.textContent = 'copiado'; return; }
    const link = t.closest('.link[data-oid]');
    if (link) { select(link.getAttribute('data-oid')); return; }
    const row = t.closest('.row');
    if (row) select(row.getAttribute('data-oid'));
  });
  app.addEventListener('keydown', (e) => {
    const row = e.target instanceof Element ? e.target.closest('.row') : null;
    if (row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(row.getAttribute('data-oid')); }
  });

  post('ready');
})();
