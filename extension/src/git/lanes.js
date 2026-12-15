// @ts-check
'use strict';
/**
 * Lane layout for the commit graph.
 *
 * Input: commits in display order, newest first, every child before its parents
 * (git log --date-order or --topo-order guarantees this).
 *
 * Each commit gets a column. Each child → parent edge travels down one lane: a commit's
 * first parent continues in the commit's own lane; other parents (merges) use the lane
 * that already expects that parent, or a new lane. When several lanes expect the same
 * commit, they converge into the leftmost one.
 *
 * Output coordinates are in grid units (row, column); the webview scales them.
 */

/**
 * @typedef {{ h: string, p: string[] }} CommitLike
 * @typedef {{ col: number, color: number }} Row
 * @typedef {{ fromRow: number, fromCol: number, lane: number, toRow: number, toCol: number, color: number, merge: boolean, open: boolean }} Edge
 */

/**
 * @param {CommitLike[]} commits
 * @returns {{ rows: Row[], edges: Edge[], width: number }}
 */
function layout(commits) {
  /** @type {(string|null)[]} */
  const lanes = [];
  /** @type {number[]} */
  const laneColor = [];
  let nextColor = 0;
  let width = 0;
  /** @type {Row[]} */
  const rows = [];
  /** @type {Edge[]} */
  const edges = [];
  /** @type {Map<string, {fromRow: number, fromCol: number, lane: number, color: number, merge: boolean}[]>} */
  const pending = new Map();

  const freeLane = () => {
    const j = lanes.indexOf(null);
    return j === -1 ? lanes.length : j;
  };

  commits.forEach((c, i) => {
    let col = lanes.indexOf(c.h);
    if (col === -1) {
      col = freeLane();
      lanes[col] = c.h;
      laneColor[col] = nextColor++;
    }
    rows.push({ col, color: laneColor[col] });
    width = Math.max(width, col + 1);

    for (const e of pending.get(c.h) || []) {
      edges.push({ ...e, toRow: i, toCol: col, open: false });
    }
    pending.delete(c.h);
    for (let j = 0; j < lanes.length; j++) if (j !== col && lanes[j] === c.h) lanes[j] = null;

    if (!c.p.length) lanes[col] = null;
    c.p.forEach((parent, k) => {
      let lane;
      if (k === 0) {
        lane = col;
        lanes[col] = parent;
      } else {
        lane = lanes.indexOf(parent);
        if (lane === -1) {
          lane = freeLane();
          lanes[lane] = parent;
          laneColor[lane] = nextColor++;
        }
      }
      width = Math.max(width, lane + 1);
      const list = pending.get(parent) || [];
      list.push({ fromRow: i, fromCol: col, lane, color: laneColor[lane], merge: k > 0 });
      pending.set(parent, list);
    });
  });

  // Parents outside the visible history: the edge runs to the bottom edge.
  for (const list of pending.values()) {
    for (const e of list) edges.push({ ...e, toRow: rows.length, toCol: e.lane, open: true });
  }
  return { rows, edges, width };
}

module.exports = { layout };
