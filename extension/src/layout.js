// @ts-check
'use strict';
/**
 * Editor-area layouts. The terminal stays in the bottom panel; the course sidebar on the left.
 * The graph goes beside the content (default) or below it: setting gitcourse.graph.position.
 *
 * Graph beside ("side")
 * Lesson mode                       Exercise mode
 * ┌────────────────┬────────┐       ┌──────────┬─────────┬────────┐
 * │ slides     (1) │ graph  │       │ editor   │ desafio │ graph  │
 * │                │   (2)  │       │   (1)    │   (2)   │   (3)  │
 * └────────────────┴────────┘       └──────────┴─────────┴────────┘
 *
 * Graph below ("below")
 * ┌─────────────────────────┐       ┌───────────────┬─────────┐
 * │ slides            (1)   │       │ editor (1)    │ desafio │
 * ├─────────────────────────┤       │               │   (2)   │
 * │ graph             (2)   │       ├───────────────┴─────────┤
 * └─────────────────────────┘       │ graph             (3)   │
 *                                   └─────────────────────────┘
 * Without the graph: slides alone; editor | desafio.
 */

const vscode = require('vscode');

const LAYOUTS = {
  lesson: { orientation: 0, groups: [{}] },
  exercise: { orientation: 0, groups: [{ size: 0.54 }, { size: 0.46 }] },
  lessonExpanded_side: { orientation: 0, groups: [{ size: .35 }, { size: .65 }] },
  exerciseExpanded_side: { orientation: 0, groups: [{ size: .2 }, { size: .25 }, { size: .55 }] },
  lessonExpanded_below: { orientation: 1, groups: [{ size: .35 }, { size: .65 }] },
  exerciseExpanded_below: { orientation: 1, groups: [{ size: .35, groups: [{ size: .5 }, { size: .5 }] }, { size: .65 }] },
  lessonGraph_side: { orientation: 0, groups: [{ size: 0.64 }, { size: 0.36 }] },
  exerciseGraph_side: { orientation: 0, groups: [{ size: 0.35 }, { size: 0.39 }, { size: 0.26 }] },
  lessonGraph_below: { orientation: 1, groups: [{ size: 0.7 }, { size: 0.3 }] },
  exerciseGraph_below: { orientation: 1, groups: [{ size: 0.66, groups: [{ size: 0.58 }, { size: 0.42 }] }, { size: 0.34 }] },
};

/** @returns {'side'|'below'} */
function graphPosition() {
  return vscode.workspace.getConfiguration('gitcourse').get('graph.position') === 'below' ? 'below' : 'side';
}

/** Column of each panel in a layout (the same in both graph positions). */
function columns(mode, graph) {
  if (mode === 'lesson') return { lesson: vscode.ViewColumn.One, graph: graph ? vscode.ViewColumn.Two : null, editor: vscode.ViewColumn.One };
  return { editor: vscode.ViewColumn.One, lesson: vscode.ViewColumn.Two, graph: graph ? vscode.ViewColumn.Three : null };
}

/** @param {'lesson'|'exercise'} mode @param {boolean} graph */
async function applyLayout(mode, graph, expanded = false) {
  const key = graph ? `${mode}${expanded ? 'Expanded' : 'Graph'}_${graphPosition()}` : mode;
  await vscode.commands.executeCommand('vscode.setEditorLayout', LAYOUTS[key]);
  return columns(mode, graph);
}

module.exports = { applyLayout, columns, graphPosition };
