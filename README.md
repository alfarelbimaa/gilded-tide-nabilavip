# gilded-tide-nabilavip

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/alfarelbimaa/gilded-tide-nabilavip/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/alfarelbimaa/gilded-tide-nabilavip/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Gilded Tide — Duel of the Sunken Court** is an original lane-duel card game in the
browser. Four suits (Tide ≈, Solar ☀, Verdant ❧, Umbral ☾), three lanes whose favoured
suit rotates every round, and Captain Sable, an opponent whose intent you can read and
counter. Spend 4 energy a round placing cards; matched pairs, runs, same-suit resonance
and court cards (heal, shield, draw, sap) turn a weak hand into a winning tide.
Every lane also carries a rotating bounty — heal 2, +3 shield, draw 1, or +2
damage — claimed by whoever takes that lane, and Sable plays for the bounties
too. Select a card and each lane previews your new power, the combo it makes,
and whether it flips the lane; a landed combo banners across the table. The
stronger side of each lane deals the difference as damage — sink Sable's 30 life, or
lead after seven rounds. Title, table, victory and defeat screens; mouse and keyboard
(1–5 pick a card, Q/W/E choose a lane, Enter ends the round, H help, R new duel);
synthesized WebAudio sound, no assets, no network requests.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step: `game/index.html` plus its CSS and ES modules are the whole game.
`node main.ts` (with `MAKEFUN_OUTPUT_DIR=out`) writes the hand-in: game, screenshots
and `dossier.json`. Screenshot states live at `?shot=table|title|win|loss`.

Source is split by job: `game/src/cards.js` (suits, deck, lane power and combos),
`state.js` (duel rules), `ai.js` (Captain Sable), `render.js` (the table),
`audio.js` (synthesized sound), `main.js` (input and turn flow).

---

<sub>Entered on [make.fun](https://make.fun/?ref=3pzfwdbc&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
