'use strict';
const assert = require('assert');
const path = require('path');
const { loadCourse, renderSlides } = require('../src/course');
const { commandButton } = require('../media/commandButton');
const { githubFor } = require('../src/panels/desafioPanel');

/** The button next to a command, as the panel has it: whether GitHub is usable for the desafio is decided once (desafioPanel.js). */
const button = (command, mod, session) => commandButton(command, githubFor(mod, session));

const desafio06 = { exercise: '06', github: true };
const disconnected = { state: 'disconnected', login: null, expiresAt: null, needsReconnect: false };
const connected = { state: 'connected', login: 'ana-dev', expiresAt: Date.now() + 3600e3, needsReconnect: false };
const expired = { state: 'expired', login: 'ana-dev', expiresAt: Date.now() - 1000, needsReconnect: false };
const rejected = { ...connected, needsReconnect: true };
const authorizing = { state: 'authorizing', login: null, expiresAt: null, needsReconnect: false };
const ALL_STATES = { disconnected, connected, expired, rejected, authorizing };

test('sem conexão, um comando de rede do desafio mostra Conectar GitHub, que inicia a conexão', () => {
  const b = button('git push -u origin main', desafio06, disconnected);
  assert.strictEqual(b.label, 'Conectar GitHub');
  assert.strictEqual(b.action, 'connectGitHub', 'a mesma mensagem do cartão do GitHub no desafio');
  assert.strictEqual(b.title, 'Este comando usa o GitHub. Conecte sua conta para copiá-lo.', 'explica por que não há Copiar');
});

test('comandos que não usam a rede continuam com Copiar em qualquer estado da conexão', () => {
  const local = ['git status', 'git remote -v', 'git commit -m "Primeira versão"', 'git log --oneline --graph --all', 'git switch -c mais-um-aprendizado'];
  for (const [name, session] of Object.entries(ALL_STATES)) {
    for (const cmd of local) {
      const b = button(cmd, desafio06, session);
      assert.deepStrictEqual([b.action, b.label], ['copy', 'Copiar'], `${cmd} (${name})`);
    }
  }
});

test('com a conexão ativa, os comandos de rede têm Copiar', () => {
  for (const cmd of ['git push -u origin main', 'git pull', 'gh pr create --base main --head mais-um-aprendizado']) {
    const b = button(cmd, desafio06, connected);
    assert.deepStrictEqual([b.action, b.label], ['copy', 'Copiar'], cmd);
  }
});

test('com a conexão expirada ou recusada pelo GitHub, os comandos de rede voltam a Conectar GitHub', () => {
  for (const [name, session] of Object.entries({ expired, rejected })) {
    const b = button('git push -u origin main', desafio06, session);
    assert.deepStrictEqual([b.action, b.label], ['connectGitHub', 'Conectar GitHub'], name);
  }
});

test('fora dos desafios que publicam no GitHub, os comandos de rede têm Copiar mesmo sem conexão', () => {
  const desafio13 = { exercise: '13', github: false };
  for (const cmd of ['git push origin main', 'git fetch origin', 'git clone ../servidor.git copia']) {
    const b = button(cmd, desafio13, disconnected);
    assert.deepStrictEqual([b.action, b.label], ['copy', 'Copiar'], cmd);
  }
});

test('enquanto o aluno autoriza no navegador, o botão mostra Conectando… e não reage', () => {
  const b = button('git push -u origin main', desafio06, authorizing);
  assert.deepStrictEqual([b.action, b.label, b.disabled], ['connectGitHub', 'Conectando…', true]);
});

test('um comando de rede tem sempre um botão, em qualquer estado da conexão', () => {
  for (const [name, session] of Object.entries(ALL_STATES)) {
    const b = button('git push -u origin main', desafio06, session);
    assert.ok(b && b.label, name);
  }
});

test('nos slides dos desafios 06, 07 e 16, sem conexão, só os comandos de rede pedem Conectar GitHub', () => {
  const course = loadCourse(path.resolve(__dirname, '..', '..'));
  const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const connect = {
    '06': [
      'gh repo create SEU-USUARIO/REPO-DO-CURSO --private',
      'git remote add origin https://github.com/SEU-USUARIO/REPO-DO-CURSO.git',
      'git push -u origin main',
    ],
    '07': [
      'git push -u origin mais-um-aprendizado',
      'gh pr create --base main --head mais-um-aprendizado --title "Mais um aprendizado" --body "Acrescenta uma linha à lista."',
      'gh pr diff mais-um-aprendizado',
      'gh pr merge mais-um-aprendizado --merge',
      'git pull',
    ],
    '16': [
      'git clone https://github.com/SEU-USUARIO/receitas-de-pizza.git .',
      'git remote add upstream https://github.com/fsilva-alt/receitas-de-pizza.git',
      'git fetch upstream',
      'git push -u origin minha-pizza',
      'gh pr create --repo fsilva-alt/receitas-de-pizza --base main --head SEU-USUARIO:minha-pizza --title "Minha receita de pizza" --body "Receita da aula de Git."',
    ],
  };
  const github = course.modules.filter((m) => m.github);
  assert.deepStrictEqual(github.map((m) => m.exercise), ['06', '07', '16']);
  for (const mod of github) {
    const commands = renderSlides(mod, (src) => src)
      .flatMap((s) => [...s.html.matchAll(/class="code-copy" data-copy="([^"]*)"/g)].map((m) => unescape(m[1])));
    const offline = commands.filter((cmd) => button(cmd, mod, disconnected).action === 'connectGitHub');
    assert.deepStrictEqual(offline, connect[mod.exercise], `desafio ${mod.exercise}`);
    assert.ok(commands.length > offline.length, `desafio ${mod.exercise}: os comandos locais continuam com Copiar`);
    for (const cmd of commands) assert.strictEqual(button(cmd, mod, connected).action, 'copy', `${cmd} (conectado)`);
  }
});
