import test from 'node:test';
import assert from 'node:assert/strict';
import { PIRATES } from '../js/data/pirates.js';
import { clearedCount, save } from '../js/store.js';

let before;
/** Keep the saved ladders so they can be put back. */
test.beforeEach(() => { before = save.cleared; });
/** Put the saved ladders back. */
test.afterEach(() => { save.cleared = before; });

/** Check a finished ladder counts only for pirates who are on the roster. */
test('ladders finished by pirates no longer on the roster are not counted', () => {
  save.cleared = ['quill', 'nobody', 'kitty'];
  assert.equal(clearedCount(PIRATES), 2);
});
