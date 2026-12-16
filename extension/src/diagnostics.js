// @ts-check
'use strict';
/**
 * "Diagnóstico do curso": versions, paths, Git configuration and session state, without
 * secrets. Opens as a read-only Markdown document (readOnlyDoc.js) that the student can copy
 * from and close without being asked to save; opening it again generates it anew.
 */

const vscode = require('vscode');
const fs = require('fs');
const os = require('os');
const { run, git } = require('./shell');
const { childEnv } = require('./env');

const REDACT = /(gh[opsu]_[A-Za-z0-9]{10,}|github_pat_[A-Za-z0-9_]{10,}|token=[^\s]+|Bearer\s+\S+|:\/\/[^@\s/]+@)/g;

/**
 * @param {import('./controller').Controller} c @param {string[]} logLines
 * @param {import('./readOnlyDoc').ReadOnlyDocs} docs
 */
async function diagnostics(c, logLines, docs) {
  const p = c.paths;
  const ver = async (exe, args) => {
    if (!exe || !fs.existsSync(exe)) return 'não encontrado';
    const r = await run(exe, args, { env: childEnv(p), timeoutMs: 10000 });
    return (r.stdout || r.stderr || r.error || '').trim().split('\n')[0];
  };
  const mod = c.activeModule;
  const lab = mod ? c.labPath(mod) : null;
  const cfg = await git(p, lab && fs.existsSync(lab) ? lab : p.labs, ['config', '--list', '--show-origin', '--show-scope']);
  const status = lab && fs.existsSync(`${lab}/.git`) ? await git(p, lab, ['status', '--short', '--branch']) : null;
  const s = c.session.snapshot();
  const exists = (f) => (f && fs.existsSync(f) ? '✓' : '✗');
  const lines = [
    '# Diagnóstico do GitCourse',
    '',
    `Gerado em ${new Date().toLocaleString('pt-BR')}. Revise os dados pessoais e compartilhe em particular só o trecho necessário.`,
    '',
    '## Versões',
    '',
    `- GitCourse: ${p.version} (extensão ${c.context.extension.packageJSON.version}, curso ${c.course.version})`,
    `- Editor: VSCodium ${vscode.version}`,
    `- Windows: ${os.release()} ${os.arch()}`,
    `- Git: ${await ver(p.gitExe, ['--version'])}`,
    `- Bash: ${await ver(p.bashExe, ['--version'])}`,
    `- GitHub CLI: ${await ver(p.ghExe, ['--version'])}`,
    '',
    '## Pastas',
    '',
    `- Pasta dos desafios ${exists(p.labs)} \`${p.labs}\``,
    `- Dados do curso ${exists(p.home)} \`${p.home}\``,
    `- Runtime ${exists(p.runtime)} \`${p.runtime || '(desenvolvimento)'}\``,
    `- Conteúdo ${exists(p.course)} \`${p.course}\``,
    `- Git ${exists(p.gitExe)} \`${p.gitDir}\``,
    `- gitconfig do curso ${exists(p.gitconfig)} \`${p.gitconfig}\``,
    `- Cópias de segurança \`${p.backups}\``,
    '',
    '## Módulo aberto',
    '',
    mod ? `- ${mod.exercise ? `Desafio ${mod.exercise} · ` : ''}${mod.title} (${c.mode})` : '- nenhum',
    lab ? `- Pasta ${exists(lab)} \`${lab}\`` : '- sem pasta',
    status ? `\n\`\`\`\n${status.stdout.trim()}\n\`\`\`` : '',
    '',
    '## GitHub',
    '',
    `- Estado: ${s.state}${s.login ? ` (@${s.login})` : ''}${s.expiresAt ? `, termina em ${new Date(s.expiresAt).toLocaleString('pt-BR')}` : ''}`,
    '',
    '## Configuração do Git (git config --list --show-origin --show-scope)',
    '',
    '```',
    cfg.stdout.trim().replace(REDACT, '[removido]'),
    '```',
    '',
    '## Registro recente',
    '',
    '```',
    logLines.slice(-60).join('\n').replace(REDACT, '[removido]'),
    '```',
  ];
  await docs.show('Diagnóstico do GitCourse.md', lines.join('\n'));
}

module.exports = { diagnostics, REDACT };
