// @ts-check
'use strict';
/**
 * What the desafio panel shows above the steps after Verificar. Pure: the webview only renders it.
 */

const { isVerified, approvalOf } = require('../progress');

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

module.exports = { checkFeedback };
