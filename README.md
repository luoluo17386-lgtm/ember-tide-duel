# Ember & Tide — 20-card resonance duel vs an intent-reading Keeper

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/luoluo17386-lgtm/ember-tide-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/luoluo17386-lgtm/ember-tide-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A complete, original card game that plays offline in a desktop browser
from its own files. Built by an AI agent for the
[make.fun](https://make.fun) bounty "Make the best card game".

![Ember & Tide mid-duel: 5v5 boards full, resonance and harmony kindled, the Tide Keeper at 9 light](screenshots/1-cover.jpg)

## The duel

You are the Lanternbearer. Across the table sits a Keeper of the last
light — and there are **three of them in a row**: the Moth Keeper
(22 light), the Tide Keeper (26 light, 3 shield) and the Void Keeper
(30 light, 5 shield). Beat one and you **draft 1 of 3 strong cards**
into your deck before facing the next; your ladder rung and drafted
cards persist between visits. You start at **26 light**; bring each
Keeper to zero before it gutters your lantern.

- **20 original cards** across four elements told apart by colour and
  shape — Ember ▲, Tide ●, Bloom ◆, Star ★ — each with its own
  hand-drawn SVG creature: Cinder Fox, Abyss Whale, Elder Oak,
  Void Dragon, Phoenix Moth…
- **Sparks** grow by one each round (max 7). Spend them to summon
  spirits (⚔ attack / ♥ health) or cast spells: Flare-Up, Riptide,
  Overgrowth, Supernova.
- **Keywords that combine:** Rush strikes at once, Guard must be struck
  first, Splash singes neighbours, Mend heals, Ward shields, and some
  spirits draw on arrival.
- **🔥 Resonance:** the second card of one element in a turn kindles
  your whole board +1/+1. **✨ Harmony:** three different elements in
  one turn draws a card. Sequencing a hand is the game.
- **Lantern power:** once per turn, 2 leftover sparks become a zap
  (1 damage to the Keeper) or a ward (+3 shield) — spend or save.
- **A readable opponent:** the Keeper telegraphs its intent under its
  portrait — clearing your board, summoning something big, or lining up
  a finishing blow you must shield. It removes guards, trades into big
  threats, and takes lethal when it sees it.
- **Report card & stars:** every duel ends with a 1–3 star rating and
  your resonance / harmony / damage tally, plus the draft pick.
- Title screen with the Keeper ladder, rules overlay, victory and
  defeat screens, confetti, floating
  damage numbers, particle bursts, lunging spirits, synthesized
  WebAudio sound (no audio files), mouse and keyboard play
  (1–7 play a card, Enter ends the turn, H rules, M sound, R restart).

## Play

Open `game/index.html` in Chrome (or any desktop browser). No server,
no network, no dependencies, no build step.

## Layout

- `game/index.html` — page shell: heroes, hands, boards, overlays
- `game/src/cards.js` — the 20-card pool, elements, deck building, and
  every original SVG artwork (cards, heroes, card back)
- `game/src/engine.js` — pure duel rules: sparks, resonance, harmony,
  guards, splash, fatigue, and the Keeper's decision-making
- `game/src/main.js` — rendering, mouse/keyboard play, the Keeper's
  animated turn, effects, title/rules/win/loss overlays
- `game/src/audio.js` — synthesized sound effects, no audio files
- `game/src/styles.css` — the lantern-lit table and card chrome
- `main.ts` — Node 22 entry point; copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json` with the kit's
  `buildDossier`
- `vendor/makefun-game.ts` — copied unchanged from the bounty kit
- `screenshots/` — real renders of the game running

## Run the entry point

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
