// @ts-check
'use strict';
/**
 * Local credential broker: a tiny HTTP server on 127.0.0.1 that the Git credential helper
 * and the gh wrapper (tools/bin) call. Every request must carry the per-session secret;
 * the Host header must be the loopback address (no DNS rebinding). The port and secret are
 * written to GITCOURSE_BROKER_FILE, under the user's own %LOCALAPPDATA%.
 *
 *   GET /v1/git-credential      → "username=x-access-token\npassword=<token>"   (200) or reason (403)
 *   GET /v1/gh-token            → "<token>" (200) or reason (403)
 *   GET /v1/credential-rejected → GitHub refused the token (helper "erase")
 *   GET /v1/status              → session snapshot (no secrets)
 *
 * This is a guard against accidental reuse, not against the student inspecting their own
 * processes; see docs/autenticacao-github.md.
 */

const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');

class Broker {
  /**
   * @param {{ file: string, session: import('./session').GitHubSession, log?: (msg: string) => void }} opts
   */
  constructor(opts) {
    this.file = opts.file;
    this.session = opts.session;
    this.log = opts.log || (() => {});
    this.secret = crypto.randomBytes(24).toString('hex');
    this.server = null;
    this.port = 0;
  }

  async start() {
    this.server = http.createServer((req, res) => {
      this.handle(req, res).catch((err) => {
        this.log(`broker: ${err && err.message}`);
        res.writeHead(500).end('erro interno do GitCourse');
      });
    });
    await new Promise((resolve, reject) => {
      this.server.once('error', reject);
      this.server.listen(0, '127.0.0.1', () => resolve(undefined));
    });
    this.port = /** @type {import('net').AddressInfo} */ (this.server.address()).port;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(this.file, `port=${this.port}\ntoken=${this.secret}\n`);
    this.log(`broker on 127.0.0.1:${this.port}`);
  }

  /** @param {http.IncomingMessage} req @param {http.ServerResponse} res */
  async handle(req, res) {
    const auth = String(req.headers.authorization || '');
    const host = String(req.headers.host || '');
    const expected = Buffer.from(`Bearer ${this.secret}`);
    const given = Buffer.from(auth);
    const authorized = given.length === expected.length && crypto.timingSafeEqual(given, expected);
    if (!authorized || host !== `127.0.0.1:${this.port}`) {
      res.writeHead(401, { 'Content-Type': 'text/plain; charset=utf-8' }).end('não autorizado');
      return;
    }
    const url = (req.url || '').split('?')[0];
    const text = (code, body) => res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }).end(body);
    if (url === '/v1/git-credential' || url === '/v1/gh-token') {
      const c = await this.session.credential();
      if ('token' in c) {
        this.log(`broker: ${url} → token (${this.session.meta && this.session.meta.login})`);
        text(200, url === '/v1/gh-token' ? c.token : `username=x-access-token\npassword=${c.token}`);
      } else {
        this.log(`broker: ${url} → ${c.reason}`);
        text(403, c.reason);
      }
      return;
    }
    if (url === '/v1/credential-rejected') {
      this.session.markRejected();
      text(200, 'ok');
      return;
    }
    if (url === '/v1/status') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(this.session.snapshot()));
      return;
    }
    text(404, 'não encontrado');
  }

  dispose() {
    try {
      const current = fs.readFileSync(this.file, 'utf8');
      if (current.includes(this.secret)) fs.rmSync(this.file, { force: true });
    } catch { /* ignore */ }
    if (this.server) this.server.close();
  }
}

module.exports = { Broker };
