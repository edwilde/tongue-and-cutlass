import test from 'node:test';
import assert from 'node:assert/strict';
import { Fighter, portrait } from '../js/art/fighter.js';

/** Make a canvas that copies other canvases only when `flush` is called, as Safari may. */
function lateCanvas() {
  const queue = [];
  const node = { width: 0, height: 0, pixels: '' };
  const ctx = {
    save() {}, restore() {}, translate() {}, scale() {}, fillRect() {},
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
    putImageData: (img) => { node.pixels = Buffer.from(img.data).toString('latin1'); },
    drawImage: (source) => queue.push(source),
  };
  node.getContext = () => ctx;
  node.flush = () => queue.map((source) => source.pixels);
  return node;
}

let realDocument;
/** Stand in a document that makes late-copying canvases. */
test.beforeEach(() => {
  realDocument = globalThis.document;
  globalThis.document = { createElement: lateCanvas };
});
/** Put the document back as it was. */
test.afterEach(() => {
  if (realDocument === undefined) delete globalThis.document;
  else globalThis.document = realDocument;
});

/** Check two fighters drawn in one frame keep their own looks when copies happen late. */
test('fighters in one frame do not share a picture', () => {
  const stage = lateCanvas();
  for (const [id, side] of [['leech', 0], ['otto', 1]]) new Fighter(id, side, 100).draw(stage.getContext(), 128);
  const [a, b] = stage.flush();
  assert.match(a, /[^\0]/);
  assert.notEqual(a, b);
});

/** Check the pirate cards keep their own looks when copies happen late. */
test('pirate cards do not share a picture', () => {
  const cards = ['leech', 'otto'].map((id) => { const c = lateCanvas(); portrait(c, id); return c; });
  const [[a], [b]] = cards.map((c) => c.flush());
  assert.match(a, /[^\0]/);
  assert.notEqual(a, b);
});
