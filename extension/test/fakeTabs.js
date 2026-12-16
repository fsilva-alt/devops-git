'use strict';
// The recording fake of the editor's tabs (src/editorTabs.js is the VS Code one): tabs are their
// TabInfo plus `pinned`, and every pin and close is logged. Not a suite: run.js only loads *.test.js.

function fakeTabs() {
  const fake = {
    /** [kind, tab] for every pin and close, in order. */
    log: /** @type {[string, any][]} */ ([]),
    /** The tabs open now, in order. */
    open: /** @type {any[]} */ ([]),
    /** A tab appears in the editor (opened by the course, the student or Git). */
    add(info) {
      const tab = { pinned: false, ...info };
      fake.open.push(tab);
      return tab;
    },
    pinned: () => fake.open.filter((t) => t.pinned),
    io: {
      tabs: () => [...fake.open],
      info: (tab) => tab,
      async pin(tab) {
        tab.pinned = true;
        fake.log.push(['pin', tab]);
      },
      async panelTab(viewType) { return fake.open.find((t) => t.viewType === viewType) || null; },
      async close(tabs) {
        for (const tab of tabs) {
          fake.open.splice(fake.open.indexOf(tab), 1);
          fake.log.push(['close', tab]);
        }
        return true;
      },
    },
  };
  return fake;
}

module.exports = { fakeTabs };
