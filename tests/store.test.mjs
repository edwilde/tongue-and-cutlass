import test from 'node:test';
import assert from 'node:assert/strict';
import { PIRATES } from '../js/data/pirates.js';
import { clearedCount, save } from '../js/store.js';

/** Check a finished ladder counts only for pirates who are on the roster. */
test('ladders finished by pirates no longer on the roster are not counted', () => {
  const before = save.cleared;
  try {
    save.cleared = ['quill', 'nobody', 'kitty'];
    assert.equal(clearedCount(PIRATES), 2);
  } finally {
    save.cleared = before;
  }
});
