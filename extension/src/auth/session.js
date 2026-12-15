// @ts-check
'use strict';
/**
 * GitHub session for the course, with a fixed lifetime.
 *
 *   DISCONNECTED → AUTHORIZING → CONNECTED (until createdAt + 24 h) → EXPIRED
 *                                    └── Disconnect → DISCONNECTED
 *
 * - The bundled Git Credential Manager opens the browser by default.
 *   A course with its own OAuth client ID can use the device flow instead.
 * - The deadline is absolute: createdAt + session_hours. Restarting the app does not
 *   extend it. A GitHub token that expires earlier (GitHub App tokens last ~8 h) can be
 *   renewed by signing in again; the new token keeps the original deadline.
 * - The token lives in VS Code SecretStorage (Windows DPAPI). session.json holds only
 *   non-secret metadata (login, dates) so that the deadline survives a reinstall of the
 *   profile.
 * - Expiry deletes the local token; it is checked on start-up, on every credential
 *   request, when the window regains focus (sleep/resume) and every 30 s.
 *
 * Server-side revocation needs the app's client secret and therefore a backend; see
 * docs/autenticacao-github.md.
 */

const fs = require('fs');
const path = require('path');

const SECRET_KEY = 'gitcourse.github.token';
const HOUR = 3600 * 1000;

/** @typedef {'disconnected'|'authorizing'|'connected'|'expired'|'unconfigured'} State */

class GitHubSession {
  /**
   * @param {{ secrets: import('vscode').SecretStorage, authDir: string, clientId: string, scope: string, sessionHours: number,
   *           browserLogin?: (signal: AbortSignal) => Promise<{access_token: string, expires_in?: number}>, fetch?: typeof fetch, now?: () => number, sleep?: (ms: number) => Promise<void> }} opts
   */
  constructor(opts) {
    this.sleep = opts.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.secrets = opts.secrets;
    this.file = path.join(opts.authDir, 'session.json');
    this.clientId = opts.clientId;
    this.browserLogin = opts.browserLogin;
    this.configured = !!(this.clientId || this.browserLogin);
    this.scope = opts.scope;
    this.sessionMs = Math.max(1, opts.sessionHours || 24) * HOUR;
    this.fetch = opts.fetch || globalThis.fetch;
    this.now = opts.now || Date.now;
    /** @type {{ login: string, createdAt: number, expiresAt: number, tokenExpiresAt: number|null, rejected?: boolean } | null} */
    this.meta = null;
    /** @type {string|null} */
    this.token = null;
    /** @type {State} */
    this.state = this.configured ? 'disconnected' : 'unconfigured';
    this.listeners = new Set();
    this.cancelFlow = null;
    this.timer = null;
  }

  onChange(fn) {
    this.listeners.add(fn);
    return { dispose: () => this.listeners.delete(fn) };
  }

  emit() {
    for (const fn of this.listeners) {
      try { fn(this.snapshot()); } catch (err) { console.error(err); }
    }
  }

  snapshot() {
    return {
      state: this.state,
      login: this.meta ? this.meta.login : null,
      expiresAt: this.meta ? this.meta.expiresAt : null,
      configured: this.configured,
      needsReconnect: !!(this.meta && (this.meta.rejected || (this.meta.tokenExpiresAt && this.now() >= this.meta.tokenExpiresAt))),
    };
  }

  async init() {
    try {
      this.meta = JSON.parse(fs.readFileSync(this.file, 'utf8'));
    } catch {
      this.meta = null;
    }
    if (this.meta) {
      this.token = (await this.secrets.get(SECRET_KEY)) || null;
      if (this.token) this.state = 'connected';
      else this.state = this.meta.expiresAt > this.now() ? 'disconnected' : 'expired';
    }
    await this.enforce();
    this.timer = setInterval(() => { this.enforce(); }, 30000);
  }

  dispose() {
    if (this.timer) clearInterval(this.timer);
    if (this.cancelFlow) this.cancelFlow();
  }

  /** Deletes the token once the absolute deadline has passed. */
  async enforce() {
    if (this.state === 'authorizing') return false;
    if (this.meta && this.now() >= this.meta.expiresAt && (this.token || this.state === 'connected')) {
      this.token = null;
      await this.secrets.delete(SECRET_KEY);
      this.state = 'expired';
      this.emit();
      return false;
    }
    if (this.meta && this.now() >= this.meta.expiresAt && this.state !== 'expired' && this.state !== 'unconfigured') {
      this.state = 'expired';
      this.emit();
    }
    return this.state === 'connected';
  }

  /**
   * A credential for Git/gh, or the reason there is none.
   * @returns {Promise<{ token: string } | { reason: string }>}
   */
  async credential() {
    const ok = await this.enforce();
    if (this.state === 'unconfigured') {
      return { reason: 'o GitHub ainda não foi configurado neste curso (veja docs/autenticacao-github.md).' };
    }
    if (!ok || !this.token) {
      return {
        reason: this.state === 'expired'
          ? 'a conexão do curso com o GitHub expirou (24 h). Clique em Conectar GitHub no painel do curso.'
          : 'conecte sua conta do GitHub no painel do curso (botão Conectar GitHub).',
      };
    }
    if (this.snapshot().needsReconnect) {
      return { reason: 'o login do GitHub precisa ser renovado. Clique em Conectar GitHub no painel do curso.' };
    }
    return { token: this.token };
  }

  /** Git reported that GitHub refused the token (helper "erase"). */
  markRejected() {
    if (this.meta) {
      this.meta.rejected = true;
      this.saveMeta();
      this.emit();
    }
  }

  saveMeta() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(this.file, JSON.stringify({ schemaVersion: 1, ...this.meta }, null, 2));
  }

  async post(url, body) {
    const res = await this.fetch(url, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(body).toString(),
    });
    const data = /** @type {any} */ (await res.json().catch(() => ({})));
    if (!res.ok && !data.error) throw new Error(`GitHub respondeu ${res.status}`);
    return data;
  }

  async deviceLogin(ui, signal) {
    const device = await this.post('https://github.com/login/device/code', { client_id: this.clientId, scope: this.scope });
    if (device.error) throw new Error(device.error_description || device.error);
    if (signal.aborted) throw new Error('cancelled');
    ui.showCode(device.user_code, device.verification_uri);
    let interval = Math.max(5, Number(device.interval) || 5) * 1000;
    const deadline = this.now() + (Number(device.expires_in) || 900) * 1000;
    let token = null;
    while (!token) {
      await this.sleep(interval);
      if (signal.aborted) throw new Error('cancelled');
      if (this.now() > deadline) throw new Error('O código expirou. Tente conectar de novo.');
      const r = await this.post('https://github.com/login/oauth/access_token', {
        client_id: this.clientId,
        device_code: device.device_code,
        grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
      });
      if (r.access_token) token = r;
      else if (r.error === 'authorization_pending') continue;
      else if (r.error === 'slow_down') interval += 5000;
      else if (r.error === 'access_denied') throw new Error('A autorização foi negada no GitHub.');
      else if (r.error === 'expired_token') throw new Error('O código expirou. Tente conectar de novo.');
      else throw new Error(r.error_description || r.error || 'Resposta inesperada do GitHub.');
    }
    return token;
  }

  /**
   * Browser or device flow. `ui.showCode(userCode, verificationUri)` displays the code; the promise
   * resolves when the user authorizes in the browser.
   * @param {{ showCode: (code: string, uri: string) => void }} ui
   */
  async connect(ui) {
    if (!this.configured) throw new Error('A conexão com o GitHub está indisponível.');
    if (this.cancelFlow) throw new Error('cancelled');
    this.state = 'authorizing';
    this.emit();
    const abort = new AbortController();
    const { signal } = abort;
    this.cancelFlow = () => abort.abort();
    try {
      const token = this.clientId ? await this.deviceLogin(ui, signal) : await this.browserLogin(signal);
      if (signal.aborted) throw new Error('cancelled');
      const user = await this.fetch('https://api.github.com/user', {
        signal,
        headers: { Authorization: `Bearer ${token.access_token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'GitCourse' },
      });
      const profile = /** @type {any} */ (await user.json().catch(() => ({})));
      if (signal.aborted) throw new Error('cancelled');
      if (!user.ok || !profile.login) throw new Error('Não consegui ler a conta do GitHub com o token recebido.');

      const now = this.now();
      // Same account, deadline still ahead (e.g. an 8 h GitHub App token expired): keep the deadline.
      const keep = this.meta && this.meta.login === profile.login && this.meta.expiresAt > now && !this.meta.rejected;
      await this.secrets.store(SECRET_KEY, token.access_token);
      this.meta = {
        login: profile.login,
        createdAt: keep && this.meta ? this.meta.createdAt : now,
        expiresAt: keep && this.meta ? this.meta.expiresAt : now + this.sessionMs,
        tokenExpiresAt: token.expires_in ? now + Number(token.expires_in) * 1000 : null,
      };
      this.token = token.access_token;
      this.saveMeta();
      this.state = 'connected';
      this.emit();
      return this.snapshot();
    } catch (err) {
      this.state = this.token ? 'connected' : (this.meta && this.meta.expiresAt <= this.now() ? 'expired' : 'disconnected');
      if (this.state === 'disconnected' && !this.configured) this.state = 'unconfigured';
      this.emit();
      if (signal.aborted) throw new Error('cancelled');
      throw err;
    } finally {
      this.cancelFlow = null;
    }
  }

  cancel() {
    if (this.cancelFlow) this.cancelFlow();
  }

  /** Ends the course session now. Local work is never touched. */
  async disconnect() {
    this.token = null;
    await this.secrets.delete(SECRET_KEY);
    this.meta = null;
    try { fs.rmSync(this.file, { force: true }); } catch { /* ignore */ }
    this.state = this.configured ? 'disconnected' : 'unconfigured';
    this.emit();
  }
}

module.exports = { GitHubSession, SECRET_KEY };
