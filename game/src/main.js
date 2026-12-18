// Controller: input (mouse and keyboard), turn flow, and the staged
// screenshot states (?shot=title|table|win|loss&seed=…) which render
// real mid-duel tables through the same code as live play.
import { createGame, playCard, resolveRound } from './state.js';
import { sableTurn } from './ai.js';
import { renderTable, titleOverlay, helpOverlay, overOverlay } from './render.js';
import { sfx } from './audio.js';

const app = document.getElementById('app');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
let state = createGame(params.get('seed') || `tide-${Date.now()}`);
let ui = { selected: null, message: 'Pick a card, then a lane. Favoured suits earn +2.', overlay: titleOverlay() };
let busy = false;

function draw() {
  app.innerHTML = renderTable(state, ui);
  status.textContent = ui.message;
}
function say(message) { ui.message = message; draw(); }

function startDuel() {
  state = createGame(params.get('seed') || `tide-${Date.now()}`);
  state.phase = 'play';
  ui = { selected: null, overlay: '',
    message: 'Round 1 — spend ◆◆◆◆ across the lanes. Sable answers after you.' };
  sfx.flip(); draw();
}
function pick(cardId) {
  const card = state.you.hand.find(c => c.id === cardId);
  if (!card || busy || state.phase !== 'play') return;
  if (card.cost > state.energy) { say(`${card.title} costs ${'◆'.repeat(card.cost)} — not enough energy left.`); return; }
  ui.selected = ui.selected === cardId ? null : cardId;
  sfx.pick();
  say(ui.selected ? `${card.title} (${card.value}) chosen — now click a lane, or press Q, W or E.`
                  : 'Card put back. Pick another, or end the round.');
}
function place(lane) {
  if (busy || state.phase !== 'play') return;
  if (ui.selected == null) { say('Pick a card from your hand first (keys 1–5).'); return; }
  const card = playCard(state, ui.selected, lane);
  if (!card) { say('That lane is full, or the card costs too much.'); return; }
  ui.selected = null;
  if (card.court) sfx.combo(); else sfx.play();
  say(state.energy > 0
    ? `${card.title} lands in lane ${lane + 1}. Energy left: ${'◆'.repeat(state.energy) || 'none'}.`
    : 'Energy spent. End the round and face Sable\u2019s answer.');
}
function endRound() {
  if (busy || state.phase !== 'play') return;
  busy = true; ui.selected = null;
  const plays = sableTurn(state);
  say(plays.length ? `Sable answers with ${plays.length} card${plays.length > 1 ? 's' : ''}…`
                   : 'Sable holds her hand and lets the lanes speak.');
  sfx.flip();
  setTimeout(() => {
    const results = resolveRound(state);
    const summary = results.map(r => r.text).join(' ');
    if (state.phase === 'over') {
      ui.overlay = overOverlay(state);
      ui.message = summary;
      (state.winner === 'you' ? sfx.win : sfx.lose)();
    } else {
      ui.message = `${summary} Round ${state.round}: favoured suits have rotated.`;
      sfx.hit();
    }
    busy = false; draw();
  }, 950);
}

app.addEventListener('click', e => {
  if (e.target.id === 'start-btn' || e.target.id === 'again-btn' || e.target.id === 'restart-btn') return startDuel();
  if (e.target.id === 'end-turn') return endRound();
  if (e.target.id === 'help-btn') { ui.overlay = helpOverlay(); return draw(); }
  if (e.target.id === 'close-help') { ui.overlay = state.phase === 'title' ? titleOverlay() : ''; return draw(); }
  const cardEl = e.target.closest('[data-card]');
  if (cardEl) return pick(Number(cardEl.dataset.card));
  const laneEl = e.target.closest('[data-lane]');
  if (laneEl) return place(Number(laneEl.dataset.lane));
});
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'h') { ui.overlay = ui.overlay ? '' : helpOverlay(); return draw(); }
  if (k === 'r') return startDuel();
  if (state.phase === 'title' && (k === 'enter' || k === ' ')) return startDuel();
  if (state.phase !== 'play') return;
  if (k >= '1' && k <= '5') { const c = state.you.hand[Number(k) - 1]; if (c) pick(c.id); }
  else if (k === 'q') place(0);
  else if (k === 'w') place(1);
  else if (k === 'e') place(2);
  else if (k === 'enter') endRound();
});

// --- staged screenshot states: a real duel, arranged mid-story ---
function take(duelist, suit, value) {
  for (const pile of [duelist.hand, duelist.deck]) {
    const i = pile.findIndex(c => c.suit === suit && c.value === value);
    if (i >= 0) return pile.splice(i, 1)[0];
  }
  return duelist.deck.pop();
}
function stageTable() {
  state.phase = 'play'; state.round = 4;
  state.you.life = 24; state.foe.life = 16; state.you.shield = 4;
  state.you.lanesWon = 4; state.foe.lanesWon = 2; state.energy = 2;
  state.lanes = [
    [take(state.you, 'tide', 9), take(state.you, 'tide', 6)],
    [take(state.you, 'verdant', 8), take(state.you, 'verdant', 5)],
    [take(state.you, 'solar', 5)],
  ];
  state.foeLanes = [
    [take(state.foe, 'umbral', 6), take(state.foe, 'umbral', 4)],
    [take(state.foe, 'solar', 8)],
    [take(state.foe, 'solar', 7)],
  ];
  state.you.hand = [take(state.you, 'umbral', 9), take(state.you, 'tide', 5),
    take(state.you, 'solar', 3), take(state.you, 'verdant', 4), take(state.you, 'umbral', 7)];
  state.foe.hand = state.foe.hand.slice(0, 4);
  state.banner = '✦ TIDE RESONANCE +2 · COURT +1 — Harbour Lane 18 : 16';
  state.log = ['Sable plays Umbral Chartmaker (4) to lane 1.',
    'You play Tide Storm Diver (6) — resonance!',
    'Harbour bounty: heal 2. Spire bounty: draw 1.'];
  ui = { selected: state.you.hand[2].id, overlay: '',
    message: 'Solar Deckhand chosen — Spire flips 7 → 14 and claims draw 1. Play it (E)?' };
}
const shot = params.get('shot');
if (shot === 'table') stageTable();
else if (shot === 'win' || shot === 'loss') {
  stageTable();
  state.phase = 'over'; state.round = 7;
  state.winner = shot === 'win' ? 'you' : 'foe';
  state.you.life = shot === 'win' ? 17 : 0;
  state.foe.life = shot === 'win' ? 0 : 14;
  state.you.lanesWon = shot === 'win' ? 9 : 5;
  state.foe.lanesWon = shot === 'win' ? 5 : 9;
  ui.overlay = overOverlay(state);
  ui.message = shot === 'win' ? 'The final lane falls. Victory!' : 'The final lane falls to Sable.';
}
draw();
