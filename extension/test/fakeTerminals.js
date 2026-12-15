'use strict';
// The recording fake of the terminal adapter (src/terminal.js is the VS Code one): bashes that only
// record what happened to them. Not a suite: run.js only loads *.test.js.

/**
 * @param {{ log?: any[], exits?: boolean }} [opts] `log` receives every event ([kind, dir]: create,
 *   show, close, and exited when a bash the course closed exits), in order, also shared with the
 *   test's own events; with `exits: false` a closed bash never exits (it hangs and VS Code never
 *   reports it closed)
 */
function fakeTerminals({ log = [], exits = true } = {}) {
  /** @type {Set<(bash: any) => void>} */
  const listeners = new Set();
  const closed = (bash) => { for (const fn of [...listeners]) fn(bash); };
  const fake = {
    log,
    /** Every bash created, in order. */
    bashes: /** @type {{ dir: string, closed: boolean, exitStatus: number|undefined, focused: boolean[] }[]} */ ([]),
    /** The bash on screen: the last one shown. */
    screen: /** @type {any} */ (null),
    /** Where the panel's "+" opens a terminal. */
    plus: /** @type {string|null} */ (null),
    /** The bashes not closed yet. */
    running: () => fake.bashes.filter((b) => !b.closed),
    /** Subscriptions to the close event still open. */
    listeners,
    /** The student closes a bash (trash icon, `exit`). */
    closeByStudent(bash) {
      bash.closed = true;
      closed(bash);
    },
    /** The bash ended with an error: VS Code keeps it on screen, without a close event. */
    crash(bash) { bash.exitStatus = 1; },
    io: {
      create(dir) {
        const bash = { dir, closed: false, exitStatus: undefined, focused: [] };
        fake.bashes.push(bash);
        log.push(['create', dir]);
        return bash;
      },
      show(bash, focus) {
        fake.screen = bash;
        bash.focused.push(focus);
        log.push(['show', bash.dir]);
      },
      close(bash) {
        bash.closed = true;
        log.push(['close', bash.dir]);
        if (exits) {
          setImmediate(() => {
            log.push(['exited', bash.dir]);
            closed(bash);
          });
        }
      },
      exited: (bash) => bash.exitStatus !== undefined,
      onClosed(fn) {
        listeners.add(fn);
        return { dispose: () => { listeners.delete(fn); } };
      },
      async pointPlus(dir) { fake.plus = dir; },
    },
  };
  return fake;
}

module.exports = { fakeTerminals };
