// @ts-check
'use strict';
/**
 * What the slides and desafio panel shows of a módulo, decided in one place: the tab's title, the
 * box above the steps (a message, the solution, "Verificando…" or what the last Verificar found,
 * in that order), the problems with their hints, which buttons work, the shortcuts to what comes
 * first, the GitHub card and the next módulo. media/lesson.js renders the view it is given.
 *
 * In: the módulo, its progress (progress.js), the GitHub session (GitHubSession.snapshot()), what
 * runs (OperationTurn.snapshot()) and the scripts' raw runs (check.sh --json, colega.sh): reading
 * the last JSON line, the timeout and stderr are handled here. Kept for this session, per módulo:
 * the last Verificar, the solution if shown, and a message (Recomeçar, Simular o colega), with the
 * rules for when each goes. Kept in progress: what the approval panel shows of a passing check,
 * never the script's output, so the panel comes back the same when the course opens again.
 *
 * Whether GitHub is usable for a desafio is decided once, in `githubFor`: it disables Verificar,
 * puts the GitHub card above the steps, makes the network commands ask for the connection
 * (media/commandButton.js applies it per command) and fills in SEU-USUARIO.
 */

const { isVerified } = require('../progress');
const { stripAnsi } = require('../shell');
const markdown = require('../markdown');

/**
 * @typedef {{ state: string, login?: string|null, expiresAt?: number|string|null, needsReconnect?: boolean }} Session
 *   GitHubSession.snapshot()
 * @typedef {{ code: number|null, stdout: string, stderr: string, timedOut?: boolean, error?: string }} Run
 *   a script's raw run (shell.js)
 * @typedef {object} GitHub whether GitHub is usable for the desafio, and the GitHub card
 * @property {boolean} missing the desafio publishes to GitHub (06, 07, 16) and the connection is not usable
 * @property {string} login the student's login for this desafio: '' if it does not use GitHub or the
 *   connection is not usable
 * @property {{ state: 'connect'|'authorizing'|'connected'|'reconnect', login: string|null, expiresAt: number|string|null }} card
 * @typedef {{ kind: 'message', text: string }
 *   | { kind: 'solution', html: string }
 *   | { kind: 'checking' }
 *   | { kind: 'error', error: string }
 *   | { kind: 'approved', title: string, signal: string, extra: boolean, messages: string[], question: string|null, delivery: string|null }
 *   | { kind: 'problems', title: string, problems: { problem: string, hint: string, command: boolean }[], messages: unknown[], at: string }} Box
 *   the box above the steps; `command`: the hint can be copied and run as it is
 * @typedef {{ enabled: boolean, running: boolean }} Running
 * @typedef {object} View what the panel shows of a módulo
 * @property {string} title the tab: "Slides · NN", "Desafio NN", or "Slides" in a módulo without a desafio
 * @property {'lesson'|'exercise'} mode
 * @property {number} slide the slide the student is on
 * @property {boolean} graphVisible
 * @property {boolean} verified the ✓ next to the title
 * @property {Record<string, string>} placeholders what replaces SEU-USUARIO and REPO-DO-CURSO in the slides
 * @property {Box|null} box
 * @property {GitHub} github
 * @property {{ github: boolean, identity: string|null, previous: { id: string, number: string }|null }} guide above
 *   the steps: the GitHub card, the 00 (name and e-mail) and the desafio to verify first
 * @property {{ check: Running|null, solution: { enabled: boolean, shown: boolean }|null, reset: Running|null,
 *              colleague: Running|null, others: boolean }} buttons Verificar, Ver solução, Recomeçar and Simular o
 *   colega (null where the módulo has none), and the others: the header's and the desafio text's
 * @property {{ id: string, title: string }|null} next the next módulo
 */

class DesafioPanel {
  /**
   * @param {{ course: { modules: any[] }, progress: import('../progress').Progress,
   *           repoName: (mod: any) => string|undefined, log: (m: string) => void }} deps
   *   `repoName`: the GitHub repository of the módulo's pasta do desafio (labs.js)
   */
  constructor(deps) {
    this.#deps = deps;
  }

  #deps;
  /** @type {Map<string, { result?: any, solution?: string|null, message?: string|null }>} this session, per módulo */
  #shown = new Map();

  /**
   * @param {any} mod
   * @param {{ session: Session, turn: { operation: string|null }, graphVisible?: boolean }} now
   * @returns {View}
   */
  view(mod, now) {
    const p = this.#deps.progress.get(mod.id);
    const shown = this.#shown.get(mod.id) || {};
    const operation = now.turn.operation;
    const github = githubFor(mod, now.session);
    const placeholders = this.#placeholders(mod, github);
    const personal = (/** @type {string} */ text) => personalize(text, placeholders);
    let box = null;
    if (shown.message) box = { kind: 'message', text: shown.message };
    else if (shown.solution) box = { kind: 'solution', html: personal(shown.solution) };
    else if (operation === 'check') box = { kind: 'checking' };
    else if (mod.exercise) box = feedback(mod, p, shown.result || null, personal);
    const idle = !operation;
    const verified = isVerified(p);
    const next = this.#deps.course.modules[mod.order + 1];
    return {
      title: !mod.exercise ? 'Slides' : p.mode === 'exercise' ? `Desafio ${mod.exercise}` : `Slides · ${mod.exercise}`,
      mode: p.mode,
      slide: Math.min(p.currentSlide, mod.slides.length - 1),
      graphVisible: !!now.graphVisible,
      verified,
      placeholders,
      box,
      github,
      // A verified desafio that has what it needs shows only its steps.
      guide: verified && !github.missing ? { github: false, identity: null, previous: null } : { github: github.missing, ...this.#prerequisites(mod) },
      buttons: {
        check: mod.check === 'none' ? null : { enabled: idle && !github.missing, running: operation === 'check' },
        solution: mod.answer ? { enabled: idle, shown: !!shown.solution } : null,
        reset: mod.folder ? { enabled: idle, running: operation === 'reset' } : null,
        colleague: mod.colleague ? { enabled: idle, running: operation === 'colleague' } : null,
        others: idle,
      },
      next: next ? { id: next.id, title: next.exercise ? `${next.exercise} · ${next.title}` : next.title } : null,
    };
  }

  /** Verificar starts: the message and the solution close. @param {any} mod */
  checkStarted(mod) {
    this.#set(mod, { message: null, solution: null });
  }

  /** Ver solução: the solution from the gabarito, in place of the message. @param {any} mod */
  showSolution(mod) {
    if (!mod.answer) return;
    this.#set(mod, { message: null, solution: markdown.render(mod.answer, { ids: new Set() }) });
  }

  /**
   * Ocultar solução, and when the student leaves the desafio (back to the slides, or to another
   * módulo): the solution is not left on screen. @param {any} mod
   */
  hideSolution(mod) {
    this.#set(mod, { solution: null });
  }

  /** A message above everything else until the student closes it (Recomeçar). @param {any} mod @param {string} text */
  say(mod, text) {
    this.#set(mod, { message: text });
  }

  /** The student closed the message. @param {any} mod */
  dismiss(mod) {
    this.#set(mod, { message: null });
  }

  /**
   * These módulos started over (their pasta do desafio was created or recreated): what the panel
   * showed of them goes. @param {string[]} ids
   */
  restarted(ids) {
    for (const id of ids) this.#shown.delete(id);
  }

  /**
   * check.sh --json ended: its last line is the result. Without one, the panel shows what the
   * script said (stderr, without colors); a run that took too long counts as not run. Progress
   * records the check: passing verifies the desafio, a failure afterwards does not undo it.
   * @param {any} mod @param {Run} run
   */
  checkEnded(mod, run) {
    const line = String(run.stdout || '').trim().split('\n').reverse().find((l) => l.startsWith('{'));
    let result;
    try {
      result = JSON.parse(line || '');
    } catch {
      result = { ok: false, falhas: [], mensagens: [], error: stripAnsi(run.stderr || run.stdout || run.error || `check.sh terminou com código ${run.code}`).trim() };
    }
    if (run.timedOut) result = { ok: false, falhas: [], mensagens: [], error: 'A verificação demorou demais. Tente de novo.' };
    result.at = new Date().toISOString();
    this.#set(mod, { result });
    this.#deps.progress.recordCheck(mod.id, checkRecord(result));
    this.#deps.log(`check ${mod.exercise}: ${result.ok ? 'ok' : `${(result.falhas || []).length} falha(s)`}${result.error ? ` (${result.error})` : ''}`);
  }

  /**
   * colega.sh ended: the panel says what it printed, or whether the colleague published.
   * @param {any} mod @param {Run} run
   */
  colleagueEnded(mod, run) {
    const text = stripAnsi(`${run.stdout || ''}\n${run.stderr || ''}`).trim();
    this.say(mod, text || (run.code === 0 ? 'O colega publicou.' : 'O colega não conseguiu publicar.'));
    this.#deps.log(`colega.sh ${mod.exercise}: exit ${run.code}\n${text}`);
  }

  /**
   * Shortcuts to what comes first, while it is not verified: 00 (name and e-mail) before the first
   * commit, and the desafio that starts the same pasta do desafio (06 before 07). Suggestions only:
   * the student can always stay on this desafio.
   * @param {any} mod
   */
  #prerequisites(mod) {
    const { course, progress } = this.#deps;
    const identity = course.modules.find((m) => m.exercise === '00');
    const previous = course.modules.find((m) => mod.folder && m.folder === mod.folder && m.order < mod.order);
    return {
      identity: mod.exercise && identity && identity.id !== mod.id && !isVerified(progress.get(identity.id)) ? identity.id : null,
      previous: previous && !isVerified(progress.get(previous.id)) ? { id: previous.id, number: previous.exercise } : null,
    };
  }

  /**
   * What replaces the placeholders in the slides, the hints and the solution: SEU-USUARIO, the
   * student's GitHub login in the desafios that publish there; REPO-DO-CURSO, the repository of
   * 06's pasta do desafio. Only values that can go into HTML as they are.
   * @param {any} mod @param {{ login: string }} github
   */
  #placeholders(mod, github) {
    /** @type {Record<string, string>} */
    const values = {};
    if (/^[a-z0-9-]+$/i.test(github.login)) values['SEU-USUARIO'] = github.login;
    const repo = this.#deps.repoName(mod);
    if (repo && /^gitcurso-[a-f0-9]{8}$/.test(repo)) values['REPO-DO-CURSO'] = repo;
    return values;
  }

  #set(mod, patch) {
    this.#shown.set(mod.id, { ...this.#shown.get(mod.id), ...patch });
  }
}

/**
 * Is GitHub usable for this desafio: connected, and not refused or expired since. Decided here,
 * once: the panel's view, Verificar in the controller and the command buttons all use it.
 * @param {{ github?: boolean }} mod @param {Session} session @returns {GitHub}
 */
function githubFor(mod, session) {
  const usable = session.state === 'connected' && !session.needsReconnect;
  let card = 'connect';
  if (session.state === 'authorizing') card = 'authorizing';
  else if (usable) card = 'connected';
  else if (session.needsReconnect || session.state === 'expired') card = 'reconnect';
  return {
    missing: !!mod.github && !usable,
    login: mod.github && usable ? String(session.login || '') : '',
    card: { state: /** @type {GitHub['card']['state']} */ (card), login: session.login || null, expiresAt: session.expiresAt ?? null },
  };
}

/**
 * What the approval panel shows of a passing check (check.sh: `extra`, `mensagens`), and nothing
 * else: progress keeps it so the panel comes back after a restart.
 * @param {{ extra?: string, mensagens?: unknown[] }} result
 * @returns {import('../progress').Approval}
 */
function approvalOf(result) {
  return {
    extra: result.extra === 'ok',
    messages: (result.mensagens || []).filter((m) => typeof m === 'string'),
  };
}

/**
 * What progress keeps of a check run: it passed, failed or could not run, when, and the approval.
 * @param {{ ok: boolean, error?: string, at: string, extra?: string, mensagens?: unknown[] }} result
 * @returns {import('../progress').CheckRecord}
 */
function checkRecord(result) {
  return { ok: !!result.ok, error: result.error, at: result.at, approval: result.ok ? approvalOf(result) : null };
}

/** @param {string} text @param {Record<string, string>} placeholders */
function personalize(text, placeholders) {
  for (const [name, value] of Object.entries(placeholders)) text = text.split(name).join(value);
  return text;
}

/**
 * The box after Verificar (check.sh: `falhas` with `problema` and `dica`, `mensagens`, `extra`):
 * could not run, points to fix, or approved; approved too when progress says it was verified
 * before this session.
 * @param {any} mod @param {import('../progress').ModuleProgress} progress
 * @param {any} result this session's last check, if any @param {(text: string) => string} personal
 * @returns {Box|null}
 */
function feedback(mod, progress, result, personal) {
  if (result && result.error) return { kind: 'error', error: String(result.error) };
  if (result && !result.ok) {
    const problems = result.falhas || [];
    const count = `${problems.length} ponto${problems.length === 1 ? '' : 's'} para ajustar`;
    return {
      kind: 'problems',
      // A failure never verifies: verified now means verified by an earlier check.
      title: isVerified(progress) ? `Verificado antes. Agora: ${count}` : count,
      problems: problems.map((x) => {
        const hint = personal(String((x && x.dica) || ''));
        return { problem: String((x && x.problema) || ''), hint, command: looksLikeCommand(hint) };
      }),
      messages: result.mensagens || [],
      at: result.at,
    };
  }
  let approval = null;
  if (result && result.ok) approval = approvalOf(result);
  // Verified before this session (or before progress kept the panel): the approval as progress has it.
  else if (!result && isVerified(progress)) approval = progress.approval || { extra: false, messages: [] };
  if (!approval) return null;
  return {
    kind: 'approved',
    title: `✓ Desafio ${mod.exercise} verificado`,
    signal: `${mod.exercise} OK`,
    extra: approval.extra,
    messages: approval.messages,
    question: mod.question || null,
    delivery: mod.exercise === '16' ? 'Mostre ao professor o link do pull request no GitHub.' : null,
  };
}

/** A hint the student can copy and run as it is. @param {string} s */
function looksLikeCommand(s) {
  return /^(git|colega\.sh)\s/.test(s.trim()) && !/[<>(),]|\.\.\.| [ée] |SEU-USUARIO/.test(s);
}

module.exports = { DesafioPanel, githubFor };
