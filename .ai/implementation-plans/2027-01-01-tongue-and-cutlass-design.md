# Tongue and Cutlass: design and plan

An original browser game in the insult-swordfighting genre, structured like a
1990s arcade one-on-one fighter. Names, pirates, places, art, music and every
line are its own.

## Rules

- Best of three rounds, 99-second round clock that runs only while someone is choosing.
- The attacker picks one of four insults. The defender picks one of four comebacks.
- Right comeback: the attacker is hurt and the defender takes the initiative.
  Wrong or too slow: the defender is hurt and the attacker keeps going.
- Consecutive wins build a combo bonus. Exchanges fill a flair meter. A full
  meter buys the pirate's signature move, which bends the rules for one exchange.
- There are 16 subjects. Every pirate has their own insult and their own comeback
  for each: 10 x 16 x 2 = 320 lines. A comeback works when its subject matches.
  Comebacks avoid naming the subject, so matching takes thought or memory.
- The logbook records insults heard and the comeback that beat each one.

## Modes

Arcade ladder (nine opponents, boss last), two-player on one device, practice
(nobody is knocked out, misses reveal the right answer).

## Build

Plain ES modules, no dependencies, no build step.

1. `js/engine.js`: pure rules with an injected random source. Tested in Node.
2. `js/data/`: pirates, subjects and lines. Tested for completeness and uniqueness.
3. `js/art/`: fighters from a jointed rig and 12 stages, drawn in code at 480x270,
   then rim-lit by the stage's light and scaled up with hard pixels.
4. `js/audio.js`: synthesised effects and generated tunes.
5. `js/main.js`: screens, input and match flow.
