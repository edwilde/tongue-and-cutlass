# Tongue and Cutlass

A pirate fighting game for the browser where the insults do the damage. Pick one
of twelve pirates, trade insults and comebacks, and drive your rival back three steps.

![A practice bout: a trainee pirate trades insults with a bucket-headed training machine, and each comeback that lands or misses moves the fighters along the room](docs/walkthrough.gif)

It is an original game in the insult-swordfighting tradition of 1990s point-and-click
adventures, with the structure of an arcade fighter. The pirates, places, art, music and
all 416 insults and comebacks were made for it.

## Play

Play it in a browser at <https://edwilde.github.io/tongue-and-cutlass/>.

To run it locally you need Node 20 or later, with nothing to install or build.

```bash
npm start
```

Then open <http://localhost:8017>. Set `PORT` to use another port. Opening `index.html`
straight from disk does not work, because browsers block JavaScript modules there.

## How it works

- One pirate throws an insult. The other has a few seconds to pick the comeback that fits.
- The right comeback drives the attacker back a step and wins the next insult. A wrong or
  late one drives the defender back.
- The last reply on the list is a playground one, such as "I am rubber, you are glue", and it
  fits any insult. The first time in a fight it holds your ground. After that it costs a step.
- Where the pirates stand is the score. Three steps back from the middle loses the fight, and
  every exchange won takes a step back again.
- There are 16 subjects, such as ships, singing and courage. Each pirate has their own insult
  and comeback for every one, so what you learn as one pirate has to be recognised in
  another's words.
- Every exchange builds flair. Enough of it buys a signature move, such as blotting out words
  or halving the time to answer.
- The logbook records the insults you have heard and what beat them. It is stored in your browser.

| Mode | What it is |
|---|---|
| Arcade | Eleven rivals in a row, with the hardest last |
| Two players | Take turns on one device |
| Practice | Endless bouts against the Bickering Engine, a parrot-powered training machine that borrows everybody's insults and shows the comeback you missed |

| Control | Keys |
|---|---|
| Choose | Mouse, touch, number keys, or arrows and Enter |
| Signature move | S, before choosing an insult |
| Skip speech | Space or click |
| Pause | Escape, or the Pause button |

## Code

| Path | Contents |
|---|---|
| `js/engine.js` | The rules, with no drawing or timers |
| `js/data/` | Pirates and the phrasebook |
| `js/art/` | Fighters and rooms, drawn in code. Each room is painted once, then reduced to a small dithered palette |
| `js/data/tunes.js` | Five reggae tunes: melodies, chords, bass riffs and drum patterns |
| `js/band.js` | The instruments that play them |
| `js/audio.js` | Sound effects and the music player |
| `js/main.js` | Screens, input and match flow |

Run the tests with `npm test`.

To add a pirate, add an entry to `js/data/pirates.js`, 16 insult and comeback pairs to
`js/data/lines.js`, and a look to `js/art/fighter.js`.

## Publish

The site is static. GitHub Pages serves it from the root of `main` without a workflow, so merging to `main` publishes it.

The picture shown when the link is shared is `docs/share-card.png`. To change it, run
`npm start`, edit `docs/share-card.html`, and take a 1200 by 630 screenshot of
<http://localhost:8017/docs/share-card.html>.

To record the walkthrough again, run `npm start`, then `node scripts/record-walkthrough.mjs`. It
needs ffmpeg and Playwright with Chromium. If `playwright-core` is not installed where Node can find it,
set `PLAYWRIGHT` to its path.

## Credits

The typeface is [Pixelify Sans](https://github.com/eifetx/Pixelify-Sans), used under the
[SIL Open Font License](fonts/OFL.txt).
