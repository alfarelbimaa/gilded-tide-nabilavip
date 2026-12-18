# gilded-tide-nabilavip

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/alfarelbimaa/gilded-tide-nabilavip/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/alfarelbimaa/gilded-tide-nabilavip/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Crimson Ronin — 48-Card Samurai Lane Duel** is an original lane-duel
card game in the browser. Four schools (Wave ≈, Flame ☀, Leaf ✿, Moon ☾),
three lanes (Torii Gate, Bamboo Grove, Castle Keep) whose favoured school
rotates every round, and a campaign ladder of three rival daimyo — Yuki
the Fox (26 life), Daichi Stonehand (30), Shogun Kurogane (34) — whose
intent you can read and counter; defeats are remembered between visits.
The 48-card pool holds 36 school cards plus **12 named keyword blades**:
Pierce (+2 power), Rally (+3 beside a partner), Echo (+2 beside its own
school), Swift (draw on arrival) and Guard (+2 shield on arrival), all
listed in the in-game Codex (C). Spend 4 energy a round placing cards;
matched pairs, runs, same-school resonance and court cards (heal, shield,
draw, sap) turn a weak hand into a winning strike. Every lane also
carries a rotating bounty — heal 2, +3 shield, draw 1, or +2 damage —
claimed by whoever takes that lane, and your rival plays for the
bounties too. Select a card and each lane previews your new power, the
combo it makes, and whether it flips the lane; a landed combo banners
across the table. The stronger side of each lane deals the difference as
damage — sink your rival's life, or lead after seven rounds. Title with
rival ladder, table, codex, help, victory (with honours: lanes, combos,
life left) and defeat screens; mouse and keyboard (1–5 pick a card,
Q/W/E choose a lane, Enter ends the round, H help, C codex, R new duel);
synthesized WebAudio sound, painted SVG card scenes, no assets, no
network requests.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step: `game/index.html` plus its CSS and ES modules are the whole game.
`node main.ts` (with `MAKEFUN_OUTPUT_DIR=out`) writes the hand-in: game, screenshots
and `dossier.json`. Screenshot states live at `?shot=table|title|codex|win|loss`.

Source is split by job: `game/src/cards.js` (schools, 48-card pool, keyword
blades, lane power and combos), `state.js` (duel rules, rival ladder),
`ai.js` (the rival's readable brain), `render.js` (the table, title ladder,
codex), `audio.js` (synthesized sound), `main.js` (input and turn flow).

---

<sub>Entered on [make.fun](https://make.fun/?ref=3pzfwdbc&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
