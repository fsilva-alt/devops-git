// @ts-check
'use strict';
/**
 * What the desafio panel shows above the steps after Verificar. Pure: the webview only renders it.
 * It also turns a check run (check.sh --json: `falhas`, `mensagens`, `extra`) into what progress
 * keeps, so progress.js stores what it is given and knows nothing of check.sh.
 */

const { isVerified } = require('../progress');

/**
 * What the approval panel shows of a passing check, and nothing else: the panel can be shown
 * again after the course restarts, without keeping the check's raw output.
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
 * What progress keeps of a check run.
 * @param {{ ok: boolean, error?: string, at: string, extra?: string, mensagens?: unknown[] }} result
 *   check.sh --json, with the time the controller adds and, if it could not run, an error
 * @returns {import('../progress').CheckRecord}
 */
function checkRecord(result) {
  return { ok: !!result.ok, error: result.error, at: result.at, approval: result.ok ? approvalOf(result) : null };
}

/**
 * @param {{ exercise: string, progress: import('../progress').ModuleProgress, result: any }} o
 *   result: the check run in this session, if any
 */
function checkFeedback({ exercise, progress, result }) {
  if (result && result.error) return { kind: 'error', error: String(result.error) };
  if (result && !result.ok) {
    const problems = result.falhas || [];
    const count = `${problems.length} ponto${problems.length === 1 ? '' : 's'} para ajustar`;
    return {
      kind: 'problems',
      // A failure never verifies: verified now means verified by an earlier check.
      title: isVerified(progress) ? `Verificado antes. Agora: ${count}` : count,
      problems,
      messages: result.mensagens || [],
      at: result.at,
    };
  }
  let approval = null;
  if (result && result.ok) approval = approvalOf(result);
  // Verified before this file kept the panel: everything but the extra activity and the messages.
  else if (!result && isVerified(progress)) approval = progress.approval || { extra: false, messages: [] };
  if (!approval) return null;
  return {
    kind: 'approved',
    title: `✓ Desafio ${exercise} verificado`,
    signal: `${exercise} OK`,
    extra: approval.extra,
    messages: approval.messages,
  };
}

module.exports = { checkFeedback, checkRecord };
