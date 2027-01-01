# Tongue and Cutlass

A pirate fighting game for the browser where the insults do the damage. Pick one
of ten pirates, trade insults and comebacks, and win two rounds out of three.

![A fight in progress: the player picks a pirate, throws an insult, and the two fighters trade blows as each comeback lands or misses](docs/walkthrough.gif)

It is an original game in the insult-swordfighting tradition of 1990s point-and-click
adventures, with the structure of an arcade fighter. The pirates, places, art, music and
all 320 lines were made for it.

## Play

Needs Node 20 or later. There is nothing to install or build.

```bash
npm start
```

Then open <http://localhost:8017>. Set `PORT` to use another port. Opening `index.html`
straight from disk does not work, because browsers block JavaScript modules there.

## How it works

- One pirate throws an insult. The other has a few seconds to pick the comeback that fits.
- The right comeback wounds the attacker and wins the next insult. A wrong or late one
  wounds the defender.
- There are 16 subjects, such as ships, singing and courage. Each pirate has their own insult
  and comeback for every one, so what you learn as one pirate has to be recognised in
  another's words.
- Winning several exchanges in a row adds damage. A full flair bar buys a signature move,
  such as blotting out words or halving the time to answer.
- The logbook records the insults you have heard and what beat them. It is stored in your browser.

| Mode | What it is |
|---|---|
| Arcade | Nine rivals in a row, with the hardest last |
| Two players | Take turns on one device |
| Practice | Nobody is knocked out, and misses show the right comeback |

| Control | Keys |
|---|---|
| Choose | Mouse, touch, number keys, or arrows and Enter |
| Signature move | S, before choosing an insult |
| Skip speech | Space or click |
| Pause | Escape |

## Code

| Path | Contents |
|---|---|
| `js/engine.js` | The rules, with no drawing or timers |
| `js/data/` | Pirates and the phrasebook |
| `js/art/` | Fighters and stages, drawn in code |
| `js/audio.js` | Sound effects and generated tunes |
| `js/main.js` | Screens, input and match flow |

Run the tests with `npm test`.

To add a pirate, add an entry to `js/data/pirates.js`, 16 insult and comeback pairs to
`js/data/lines.js`, and a look to `js/art/fighter.js`.

## Publish

The site is static, so GitHub Pages can serve it from the root of `main` without a workflow.

## Credits

The typeface is [Pixelify Sans](https://github.com/eifetx/Pixelify-Sans), used under the
[SIL Open Font License](fonts/OFL.txt).
