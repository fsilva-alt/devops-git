// @ts-check
'use strict';
/**
 * View model of the "Módulos" sidebar: the course parts with their modules as cards
 * (number, title, time, status), overall progress, the GitHub connection and the theme.
 * Pure (no VS Code API), so it is tested in Node.
 */

/** Done: the exercise passed Verificar, or a lesson-only module was opened. */
function isDone(mod, p) {
  return mod.exercise ? p.exerciseStatus === 'completed' : !!p.lastOpenedAt;
}

/** @returns {'done'|'in-progress'|'not-started'} */
function statusOf(mod, p) {
  if (isDone(mod, p)) return 'done';
  if (mod.exercise && p.exerciseStatus === 'in-progress') return 'in-progress';
  return 'not-started';
}

/** "Módulo 3 · Branches" → { kicker: "Módulo 3", title: "Branches" }; "Abertura" stays whole. */
function splitPartTitle(text) {
  const m = /^(.+?)\s+·\s+(.+)$/.exec(String(text));
  return m ? { kicker: m[1], title: m[2] } : { kicker: '', title: String(text) };
}

/** 98 → "1 h 38 min" */
function formatMinutes(min) {
  if (!min || min < 0) return '';
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (!h) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** @param {{ state: string, login: string|null, expiresAt: number|string|null, needsReconnect?: boolean }} s */
function githubModel(s) {
  const base = { state: s.state, login: s.login || null };
  switch (s.state) {
    case 'connected': {
      const until = s.expiresAt
        ? new Date(s.expiresAt).toLocaleString('pt-BR', { weekday: 'short', hour: '2-digit', minute: '2-digit' })
        : '';
      return {
        ...base,
        title: `@${s.login}`,
        detail: s.needsReconnect ? 'o GitHub recusou o acesso: conecte de novo' : `conectado até ${until}`,
        action: s.needsReconnect ? 'connect' : 'disconnect',
        actionLabel: s.needsReconnect ? 'Reconectar' : 'Desconectar',
      };
    }
    case 'authorizing':
      return { ...base, title: 'Conectando…', detail: 'autorize o curso no navegador', action: 'cancel', actionLabel: 'Cancelar' };
    case 'unconfigured':
      return { ...base, title: 'Curso offline', detail: 'GitHub indisponível', action: null, actionLabel: '' };
    case 'expired':
      return { ...base, title: 'Conexão expirada', detail: 'conecte de novo para publicar', action: 'connect', actionLabel: 'Conectar' };
    default:
      return { ...base, title: 'GitHub', detail: 'Desafios 06, 07 e 16', action: 'connect', actionLabel: 'Conectar' };
  }
}

/**
 * @param {{ course: { title: string, modules: any[] }, progress: { get(id: string): any },
 *           activeId: string|null, github: any, theme: 'light'|'dark' }} o
 */
function buildModel(o) {
  /** @type {Map<string, any>} */
  const parts = new Map();
  let done = 0;
  let remaining = 0;
  for (const m of o.course.modules) {
    const p = o.progress.get(m.id);
    if (!parts.has(m.part)) {
      parts.set(m.part, { name: m.part, ...splitPartTitle(m.part), index: parts.size, done: 0, total: 0, modules: [] });
    }
    const part = parts.get(m.part);
    const status = statusOf(m, p);
    const active = o.activeId === m.id;
    part.total++;
    if (status === 'done') {
      part.done++;
      if (m.exercise) done++;
    } else if (m.exercise && m.duration) {
      remaining += m.duration;
    }
    const time = m.duration ? `${m.duration} min` : '';
    const statusText = status === 'done' ? (m.exercise ? 'concluído' : 'visto') : status === 'in-progress' ? 'em andamento' : '';
    part.modules.push({
      id: m.id,
      number: m.exercise || '',
      title: m.title,
      lead: m.lead || '',
      time,
      internet: !!m.requiresInternet,
      optional: !!m.optional,
      status,
      statusText,
      active,
      // Recomeçar recreates the pasta do desafio, so only cards with one offer it (button and menu).
      canRestart: !!m.folder,
      // context menu: labs and clones can be opened in Explorer
      section: m.folder ? (m.generated ? 'module.lab' : 'module.clone') : 'module',
      label: [m.exercise ? `Desafio ${m.exercise}: ${m.title}` : m.title, time, m.requiresInternet ? 'usa a internet' : '', m.optional ? 'opcional' : '', statusText, active ? 'aberto' : '']
        .filter(Boolean).join(', '),
    });
  }
  const total = o.course.modules.filter((m) => m.exercise).length;
  return {
    type: 'state',
    title: o.course.title,
    theme: o.theme,
    activeId: o.activeId,
    done,
    total,
    remaining: formatMinutes(remaining),
    github: githubModel(o.github),
    parts: [...parts.values()],
  };
}

module.exports = { buildModel, statusOf, splitPartTitle, formatMinutes, githubModel };
