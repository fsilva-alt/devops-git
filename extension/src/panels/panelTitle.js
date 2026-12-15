// @ts-check
'use strict';
/**
 * The title of the slides panel's tab. Pure: lessonPanel.js only sets it.
 */

/**
 * "Slides · NN" in the slides, "Desafio NN" in the desafio, "Slides" in a module without a desafio.
 * @param {{ exercise?: string|null }} mod @param {'lesson'|'exercise'} mode
 */
function panelTitle(mod, mode) {
  if (!mod.exercise) return 'Slides';
  return mode === 'exercise' ? `Desafio ${mod.exercise}` : `Slides · ${mod.exercise}`;
}

module.exports = { panelTitle };
