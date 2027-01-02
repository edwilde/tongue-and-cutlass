import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PIRATES } from '../js/data/pirates.js';

const SITE = 'https://edwilde.github.io/tongue-and-cutlass/';
/** Read a file from the project root. */
const file = (path) => readFileSync(new URL(`../${path}`, import.meta.url));
const html = file('index.html').toString();
/** Read the content of a meta tag by its name or property. */
const meta = (key) => html.match(new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`))?.[1];
const data = JSON.parse(html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);

/** Check the canonical, Open Graph and structured data addresses match the site. */
test('every address on the page names the same site', () => {
  assert.equal(html.match(/<link rel="canonical" href="([^"]*)"/)?.[1], SITE);
  assert.equal(meta('og:url'), SITE);
  assert.equal(data.url, SITE);
});

/** Check the share image is a PNG of the declared size. */
test('the share image exists at the size the page declares', () => {
  const url = meta('og:image');
  assert.equal(data.image, url);
  assert.ok(url.startsWith(SITE));
  const png = file(url.slice(SITE.length));
  assert.equal(png.toString('latin1', 1, 4), 'PNG');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [Number(meta('og:image:width')), Number(meta('og:image:height'))]);
});

/** Check both descriptions give the number of pirates in the roster. */
test('the descriptions count the pirates correctly', () => {
  for (const text of [meta('description'), data.description]) assert.equal(Number(text.match(/(\d+) pirates/)?.[1]), PIRATES.length);
});
