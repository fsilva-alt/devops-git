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
    /** The student closes a tab (its ×): not logged, the course didn't do it. */
    closeByStudent(tab) { fake.open.splice(fake.open.indexOf(tab), 1); },
    pinned: () => fake.open.filter((t) => t.pinned),
    /** The notifications on screen, by text: how to answer each. */
    notifications: /** @type {Map<string, (button: string|undefined) => void>} */ (new Map()),
    /** Answers the newest notification (the button's label, or undefined when dismissed). */
    answer: /** @type {(button: string|undefined) => void} */ (() => { throw new Error('nenhum aviso na tela'); }),
    io: {
      tabs: () => [...fake.open],
      info: (tab) => tab,
      async pin(tab) {
        tab.pinned = true;
        fake.log.push(['pin', tab]);
      },
      async panelTab(viewType) { return fake.open.find((t) => t.viewType === viewType) || null; },
      async reveal(tab) { fake.log.push(['reveal', tab]); },
      async save(tab) { fake.log.push(['save', tab]); },
      // Like VS Code, a notification with the same text replaces the one on screen, which then
      // resolves as dismissed (undefined).
      ask(text, button) {
        fake.log.push(['ask', { text, button }]);
        const shown = fake.notifications.get(text);
        if (shown) shown(undefined);
        return new Promise((resolve) => {
          fake.notifications.set(text, resolve);
          fake.answer = resolve;
        });
      },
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
