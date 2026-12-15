// @ts-check
'use strict';
/**
 * Markdown → HTML for the course slides.
 *
 * Mirrors the dialect the chapters were written in (coursekit): CommonMark + raw HTML,
 * GFM tables, definition lists, `{.class #id}` block attributes on the line above a block,
 * and `:::` containers (nest by using more colons outside):
 *
 *   :::note|info|tip|success|important|warning|caution|danger|exercise [title]   callouts
 *   :::details summary / :::hint [summary] / :::solution [summary]               collapsibles
 *   ::::columns + :::column                                                      side by side
 *   :::card [title]                                                              titled block
 *   :::steps (wraps an ordered list)                                             numbered steps
 *
 * Code blocks are rendered line by line. In `console` blocks, lines starting with "$ " are
 * commands: the slide shows a copy button for the block and a "send to terminal" button
 * per command. `bash`/`sh` blocks treat every non-comment line as a command.
 */

const MarkdownIt = require('../vendor/markdown-it.min.js');
const container = require('../vendor/markdown-it-container.min.js');
const deflist = require('../vendor/markdown-it-deflist.min.js');

const CALLOUTS = {
  note: 'note', info: 'note', tip: 'tip', success: 'tip', important: 'important',
  warning: 'warning', caution: 'danger', danger: 'danger', exercise: 'exercise',
};
const LABELS = {
  note: 'Observação', info: 'Informação', tip: 'Dica', success: 'Pronto', important: 'Importante',
  warning: 'Atenção', caution: 'Cuidado', danger: 'Perigo', exercise: 'Exercício',
  details: 'Detalhes', hint: 'Dica', solution: 'Solução',
};
const SESSION_LANGS = new Set(['console', 'shell-session', 'sh-session']);
const SHELL_LANGS = new Set(['bash', 'sh', 'shell', 'zsh']);
const LANG_NAMES = {
  console: 'Terminal', 'shell-session': 'Terminal', 'sh-session': 'Terminal', bash: 'Bash', sh: 'Shell',
  shell: 'Shell', zsh: 'Zsh', powershell: 'PowerShell', json: 'JSON', yaml: 'YAML', yml: 'YAML',
  ini: 'INI', html: 'HTML', css: 'CSS', md: 'Markdown', markdown: 'Markdown', diff: 'Diff',
  js: 'JavaScript', javascript: 'JavaScript', python: 'Python', py: 'Python',
};

/** @param {unknown} s */
function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] || c);
}

/** @param {string} info @param {string} name */
function rest(info, name) {
  const s = info.trim();
  return s.startsWith(name) ? s.slice(name.length).trim() : s;
}

/** Turns a heading into an id: "Comandos & documentação" → "comandos-documentacao". */
function slugify(text) {
  return String(text)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/<[^>]+>/g, '').replace(/`/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'secao';
}

/** Parses "{.a .b #id key=value}" (without braces). */
function parseAttrs(spec) {
  /** @type {{classes: string[], id: string | null, attrs: Record<string, string>}} */
  const out = { classes: [], id: null, attrs: {} };
  const re = /([.#])([\w-]+)|([\w-]+)=(?:"([^"]*)"|'([^']*)'|(\S+))/g;
  let m;
  while ((m = re.exec(spec))) {
    if (m[1] === '.') out.classes.push(m[2]);
    else if (m[1] === '#') out.id = m[2];
    else out.attrs[m[3]] = m[4] ?? m[5] ?? m[6] ?? '';
  }
  return out;
}

function applyAttrs(token, attrs) {
  for (const c of attrs.classes) token.attrJoin('class', c);
  if (attrs.id) token.attrSet('id', attrs.id);
  for (const [k, v] of Object.entries(attrs.attrs)) token.attrSet(k, v);
}

/** Minimal shell highlighting: strings, trailing comments and the command name. */
function highlightShell(line) {
  let out = '';
  let i = 0;
  let atStart = true;
  while (i < line.length) {
    const ch = line[i];
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < line.length && line[j] !== ch) j += line[j] === '\\' && ch === '"' ? 2 : 1;
      const tok = line.slice(i, j + 1);
      out += `<span class="${ch === '"' ? 's2' : 's1'}">${esc(tok)}</span>`;
      i = j + 1;
      atStart = false;
      continue;
    }
    if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
      out += `<span class="c1">${esc(line.slice(i))}</span>`;
      break;
    }
    if (/\s/.test(ch)) {
      out += ch;
      i++;
      continue;
    }
    let j = i;
    while (j < line.length && !/[\s"']/.test(line[j])) j++;
    const word = line.slice(i, j);
    if (atStart && /^[\w.-]+$/.test(word)) out += `<span class="nb">${esc(word)}</span>`;
    else if (/^-{1,2}[\w-]/.test(word)) out += `<span class="nv">${esc(word)}</span>`;
    else out += esc(word);
    atStart = /[|;&]$/.test(word) || word === '&&' || word === '||';
    i = j;
  }
  return out;
}

/** Renders one fenced code block. */
function renderCode(code, lang, example = false) {
  if (code.endsWith('\n')) code = code.slice(0, -1);
  const lines = code.split('\n');
  const session = SESSION_LANGS.has(lang);
  const shell = SHELL_LANGS.has(lang);
  const copy = (text) => `<button type="button" class="code-copy" data-copy="${esc(text)}" aria-label="Copiar ${esc(text)}">Copiar</button>`;
  const command = (text, prompt = '') => `<span class="line cmd"><span>${prompt}${highlightShell(text)}</span>${example || !text ? '' : copy(text)}</span>`;
  const body = lines.map((line) => {
    if (session) {
      if (line === '$' || line.startsWith('$ ')) {
        const cmd = line.slice(2);
        return command(cmd, '<span class="gp">$</span> ');
      }
      if (/^\s*#/.test(line)) return `<span class="line"><span class="c1">${esc(line)}</span></span>`;
      return `<span class="line"><span class="go">${esc(line)}</span></span>`;
    }
    if (shell) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        return command(line);
      }
      return `<span class="line">${highlightShell(line)}</span>`;
    }
    return `<span class="line">${esc(line)}</span>`;
  }).join('\n');
  const displayOnly = example && (session || shell);
  const name = displayOnly ? 'Exemplo · acompanhe com o professor' : LANG_NAMES[lang] || '';
  const head = (name ? `<span class="code-lang">${esc(name)}</span>` : '')
    + (session || shell || !code ? '' : copy(code));
  return `<div class="code${displayOnly ? ' example' : ''}" data-lang="${esc(lang || 'text')}"><div class="code-head">${head}</div>`
    + `<pre><code>${body}</code></pre></div>\n`;
}

/**
 * Creates the renderer. `env` passed to render() may contain:
 *   resolveAsset(src) → URL usable in the webview (images)
 *   ids: Set<string> — heading ids already used in this module
 */
function createMarkdown() {
  const md = new MarkdownIt({ html: true, linkify: true, typographer: false });
  md.linkify.set({ fuzzyLink: false });
  md.use(deflist);

  const inline = (text) => (text ? md.renderInline(text) : '');

  for (const [kind, style] of Object.entries(CALLOUTS)) {
    md.use(container, kind, {
      render(tokens, idx) {
        const tok = tokens[idx];
        if (tok.nesting !== 1) return '</div></div>\n';
        const title = rest(tok.info, kind);
        const label = title ? inline(title) : esc(LABELS[kind] || kind);
        return `<div class="callout callout-${style}" role="note"><div class="callout-title"><span>${label}</span></div><div class="callout-body">\n`;
      },
    });
  }
  for (const kind of ['details', 'hint', 'solution']) {
    md.use(container, kind, {
      render(tokens, idx) {
        const tok = tokens[idx];
        if (tok.nesting !== 1) return '</div></details>\n';
        const title = rest(tok.info, kind);
        return `<details class="details details-${kind}"><summary><span>${title ? inline(title) : esc(LABELS[kind])}</span></summary><div class="details-body">\n`;
      },
    });
  }
  const simple = (name, open) => md.use(container, name, {
    render: (tokens, idx) => (tokens[idx].nesting === 1 ? open : '</div>\n'),
  });
  simple('columns', '<div class="columns">\n');
  simple('column', '<div class="column">\n');
  simple('steps', '<div class="steps">\n');
  md.use(container, 'card', {
    render(tokens, idx) {
      const tok = tokens[idx];
      if (tok.nesting !== 1) return '</div>\n';
      const title = rest(tok.info, 'card');
      return `<div class="card">${title ? `<div class="card-title">${inline(title)}</div>` : ''}\n`;
    },
  });

  // {.class} on the line above a block (or on the first line of a paragraph).
  md.core.ruler.before('inline', 'gitcourse_block_attrs', (state) => {
    const t = state.tokens;
    for (let i = 0; i < t.length; i++) {
      if (t[i].type !== 'paragraph_open' || !t[i + 1] || t[i + 1].type !== 'inline') continue;
      const inl = t[i + 1];
      const m = /^\{([.#][^}\n]*)\}[ \t]*(?:\n|$)/.exec(inl.content);
      if (!m) continue;
      const attrs = parseAttrs(m[1]);
      const remaining = inl.content.slice(m[0].length);
      if (remaining.trim()) {
        inl.content = remaining;
        applyAttrs(t[i], attrs);
      } else {
        t.splice(i, 3);
        if (t[i]) applyAttrs(t[i], attrs);
        i--;
      }
    }
  });

  // Heading ids, so that "#section" links can jump to the right slide.
  md.core.ruler.push('gitcourse_heading_ids', (state) => {
    const ids = state.env && state.env.ids instanceof Set ? state.env.ids : new Set();
    const t = state.tokens;
    for (let i = 0; i < t.length; i++) {
      if (t[i].type !== 'heading_open' || t[i].attrGet('id')) continue;
      const text = (t[i + 1] && t[i + 1].content) || '';
      let id = slugify(text);
      let n = 2;
      while (ids.has(id)) id = `${slugify(text)}-${n++}`;
      ids.add(id);
      t[i].attrSet('id', id);
    }
  });

  const rules = md.renderer.rules;
  rules.fence = (tokens, idx, options, env) => {
    const info = (tokens[idx].info || '').trim();
    return renderCode(tokens[idx].content, (info.split(/\s+/)[0] || '').toLowerCase(), env.example);
  };
  rules.code_block = (tokens, idx) => renderCode(tokens[idx].content, '');
  rules.table_open = () => '<div class="table-wrap"><table>\n';
  rules.table_close = () => '</table></div>\n';

  const defaultLink = rules.link_open || ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options));
  rules.link_open = (tokens, idx, options, env, self) => {
    const tok = tokens[idx];
    const href = tok.attrGet('href') || '';
    if (/^(https?:|mailto:)/i.test(href)) tok.attrSet('data-external', '1');
    else if (/\.md(#.*)?$/i.test(href)) tok.attrSet('data-chapter', href);
    else if (href.startsWith('#')) tok.attrSet('data-anchor', href.slice(1));
    return defaultLink(tokens, idx, options, env, self);
  };
  const defaultImage = rules.image;
  rules.image = (tokens, idx, options, env, self) => {
    const tok = tokens[idx];
    const src = tok.attrGet('src') || '';
    if (env && typeof env.resolveAsset === 'function' && src && !/^(https?:|data:)/i.test(src)) {
      tok.attrSet('src', env.resolveAsset(src));
    }
    return defaultImage ? defaultImage(tokens, idx, options, env, self) : self.renderToken(tokens, idx, options);
  };
  return md;
}

let shared = null;
/** Renders Markdown with the course dialect. */
function render(source, env = {}) {
  if (!shared) shared = createMarkdown();
  return shared.render(source, env);
}

module.exports = { render, renderCode, slugify, parseAttrs, highlightShell, esc };
