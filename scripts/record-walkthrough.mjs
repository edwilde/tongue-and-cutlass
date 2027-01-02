/**
 * Record docs/walkthrough.gif from the running game.
 * Needs ffmpeg and a copy of playwright-core with Chromium: PLAYWRIGHT=/path/to/playwright-core node scripts/record-walkthrough.mjs
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright-core');
const url = process.env.URL ?? 'http://localhost:8017/';
const out = fileURLToPath(new URL('../docs/walkthrough.gif', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'walkthrough-'));
/** Seconds of game time in each frame, and how long each frame shows for. */
const STEP = 0.2;
const SHOW = { speech: 0.5, other: 0.2 };
/** Seconds to leave each kind of list on screen, with the pick highlighted for the last part. */
const READ = { insults: 5, comebacks: 9, mark: 1.5 };
const EXCHANGES = 2;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
await page.addInitScript(() => {
  let now = 0;
  let waiting = [];
  let seed = 11;
  performance.now = () => now;
  window.requestAnimationFrame = (f) => waiting.push(f);
  Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  /** Step the game clock on, running the frames that fall due. */
  window.advance = async (seconds) => {
    for (let left = seconds; left > 0.001; left -= 0.05) {
      now += 50;
      const due = waiting;
      waiting = [];
      for (const f of due) f(now);
      await new Promise((r) => setTimeout(r));
    }
  };
});
await page.goto(url);
await page.evaluate(() => document.fonts.ready);

const list = [];
/** Save one frame and move the game on. */
async function frame() {
  const file = join(dir, `${String(list.length).padStart(4, '0')}.png`);
  await page.evaluate((s) => window.advance(s), STEP);
  await page.screenshot({ path: file });
  const talking = await page.evaluate(() => !document.getElementById('speech').hidden && !document.querySelector('.choice'));
  list.push(`file '${file}'\nduration ${talking ? SHOW.speech : SHOW.other}`);
}
/** Record for some seconds. */
const record = async (seconds) => { for (let t = 0; t < seconds - 0.001; t += STEP) await frame(); };

await record(1.6);
await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent === 'Practice').click());
await page.evaluate(() => document.querySelectorAll('.card')[9].focus());
await record(3);
await page.evaluate(() => document.querySelectorAll('.card')[9].click());

const LINES = (await import('../js/data/lines.js')).LINES;
const subjects = new Map(Object.values(LINES).flatMap((set) => Object.entries(set).flatMap(([k, pair]) => pair.map((text) => [text, k]))));
for (let done = 0; done < EXCHANGES;) {
  await frame();
  const state = await page.evaluate(() => ({ options: [...document.querySelectorAll('.choice')].map((b) => b.children[1].textContent), speech: document.getElementById('speech').hidden ? null : document.getElementById('speech').textContent, next: document.querySelector('#panel .main') !== null }));
  if (state.next) { await record(4); await page.evaluate(() => document.querySelector('#panel .main').click()); done++; continue; }
  if (!state.options.length) continue;
  const pick = state.speech ? state.options.findIndex((text) => subjects.get(text) === subjects.get(state.speech)) : 0;
  await record((state.speech ? READ.comebacks : READ.insults) - READ.mark);
  await page.evaluate((i) => document.querySelectorAll('.choice')[i].focus(), pick);
  await record(READ.mark);
  await page.evaluate((i) => document.querySelectorAll('.choice')[i].click(), pick);
  for (let quiet = 0; quiet < 1;) {
    await frame();
    const over = await page.evaluate(() => document.querySelector('.choice, #panel .main') !== null);
    if (over) { quiet = 1; done++; }
  }
}
await record(2);
await browser.close();

writeFileSync(join(dir, 'list.txt'), `${list.join('\n')}\n`);
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), '-vsync', 'vfr', '-vf', 'split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', out]);
rmSync(dir, { recursive: true });
