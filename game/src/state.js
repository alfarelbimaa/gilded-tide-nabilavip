// Duel state and rules. You and your rival each hold 30 life and a
// hand of five. Every round you spend 4 energy placing cards into three
// lanes (two per side); your rival answers, then each lane is scored: the
// stronger side deals the difference as damage and takes the lane point.
// Seven rounds at most — sink the Captain, or lead on life and lanes.

import { buildDeck, lanePower, laneBounty, LANES } from './cards.js';

export const MAX_ROUNDS = 7;
export const START_LIFE = 30;
export const ENERGY = 4;

export function seededRng(seedText) {
  let h = 2166136261;
  for (const ch of String(seedText)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}

function duelist(name, deck) {
  return { name, life: START_LIFE, maxLife: START_LIFE, glyph: '✦', shield: 0, deck, hand: [], discard: [], lanesWon: 0 };
}
export const RIVALS = [
  { name: 'Yuki the Fox', glyph: '狐', life: 26, rank: 'Gatekeeper', style: 'swift and sly — read her intent' },
  { name: 'Daichi Stonehand', glyph: '石', life: 30, rank: 'Castle Captain', style: 'holds lanes, claims every bounty' },
  { name: 'Shogun Kurogane', glyph: '黒', life: 34, rank: 'Final Boss', style: '34 life — bring your best combos' },
];
export function createGame(seed = 'crimson-ronin', rivalIndex = 1) {
  const rng = seededRng(seed);
  const you = duelist('You', buildDeck(rng));
  const rival = RIVALS[rivalIndex] || RIVALS[1];
  const foe = duelist(rival.name, buildDeck(rng));
  foe.life = rival.life; foe.maxLife = rival.life; foe.glyph = rival.glyph; foe.rank = rival.rank;
  for (let i = 0; i < 5; i++) { draw(you); draw(foe); }
  return { seed, rivalIndex, combos: 0, round: 1, phase: 'title', you, foe, energy: ENERGY,
    lanes: [[], [], []], foeLanes: [[], [], []], sap: [0, 0, 0], foeSap: [0, 0, 0],
    log: ['Two decks are dealt at the castle gate.'], banner: null,
    lastResult: null, winner: null, playedThisRound: 0 };
}
export function draw(d) {
  if (!d.deck.length) { d.deck = d.discard; d.discard = []; }
  if (d.deck.length && d.hand.length < 7) d.hand.push(d.deck.pop());
}
export function canPlay(state, card, lane) {
  return state.phase === 'play' && card.cost <= state.energy && state.lanes[lane].length < 2;
}
// Place one of your cards; court effects fire at once so the table reacts.
export function playCard(state, cardId, lane) {
  const i = state.you.hand.findIndex(c => c.id === cardId);
  if (i < 0) return null;
  const card = state.you.hand[i];
  if (!canPlay(state, card, lane)) return null;
  state.you.hand.splice(i, 1);
  state.lanes[lane].push(card);
  state.energy -= card.cost;
  state.playedThisRound++;
  applyEffect(state, state.you, state.foe, card, lane, state.sap);
  // A combo landing is the duel's big moment: banner it across the
  // table with the new lane score, so both players read the swing.
  const combo = lanePower(state.lanes[lane], lane, state.round).notes
    .filter(n => /pair|Run|resonance|Court|Pierce|Rally|Echo/.test(n));
  if (combo.length) state.combos++;
  const t = laneTotals(state, lane);
  state.banner = combo.length
    ? `✦ ${combo.join(' + ').toUpperCase()} — ${LANES[lane].name} ${t.mine} : ${t.theirs}`
    : null;
  state.log.unshift(`You play ${card.title} (${card.value}) to lane ${lane + 1}.`);
  return card;
}
export function applyEffect(state, self, rival, card, lane, sapAgainstRival) {
  if (card.keyword === 'Swift') draw(self);
  if (card.keyword === 'Guard') self.shield += 2;
  if (!card.effect) return;
  if (card.effect.kind === 'heal') self.life = Math.min(START_LIFE, self.life + 3);
  if (card.effect.kind === 'shield') self.shield += 4;
  if (card.effect.kind === 'draw') draw(self);
  if (card.effect.kind === 'sap') sapAgainstRival[lane] += 3;
}
export function laneTotals(state, lane) {
  const mine = lanePower(state.lanes[lane], lane, state.round);
  const theirs = lanePower(state.foeLanes[lane], lane, state.round);
  return { mine: Math.max(0, mine.power - state.foeSap[lane]), mineNotes: mine.notes,
           theirs: Math.max(0, theirs.power - state.sap[lane]), theirsNotes: theirs.notes };
}
// The lane winner claims its bounty on top of the damage: heal,
// shield, a drawn card, or 2 extra damage through the rival's shield.
function claimBounty(state, winner, rival, lane) {
  const bounty = laneBounty(lane, state.round);
  if (bounty.kind === 'heal') winner.life = Math.min(START_LIFE, winner.life + 2);
  if (bounty.kind === 'shield') winner.shield += 3;
  if (bounty.kind === 'draw') draw(winner);
  if (bounty.kind === 'sap') damage(rival, 2);
  return ` ${winner.name} claim${winner.name === 'You' ? '' : 's'} the bounty and ${bounty.text}.`;
}
function damage(d, amount) {
  const blocked = Math.min(d.shield, amount);
  d.shield -= blocked;
  d.life -= (amount - blocked);
  return amount - blocked;
}
// Score all three lanes, deal damage, then either end the duel or deal
// the next round: hands refill, energy returns, favoured suits rotate.
export function resolveRound(state) {
  const results = [];
  for (let lane = 0; lane < 3; lane++) {
    const t = laneTotals(state, lane);
    let text = 'Lane held — no damage.';
    if (t.mine > t.theirs) {
      const dealt = damage(state.foe, t.mine - t.theirs);
      state.you.lanesWon++; text = `You take the lane, ${dealt} damage to ${state.foe.name}.`;
      text += claimBounty(state, state.you, state.foe, lane);
    } else if (t.theirs > t.mine) {
      const dealt = damage(state.you, t.theirs - t.mine);
      state.foe.lanesWon++; text = `${state.foe.name} takes the lane, ${dealt} damage to you.`;
      text += claimBounty(state, state.foe, state.you, lane);
    }
    results.push({ lane, ...t, text });
    state.you.discard.push(...state.lanes[lane]);
    state.foe.discard.push(...state.foeLanes[lane]);
  }
  state.lastResult = results;
  state.banner = null;
  state.lanes = [[], [], []]; state.foeLanes = [[], [], []];
  state.sap = [0, 0, 0]; state.foeSap = [0, 0, 0];
  if (state.foe.life <= 0 || state.you.life <= 0 || state.round >= MAX_ROUNDS) {
    state.phase = 'over';
    state.winner = state.foe.life <= 0 ? 'you'
      : state.you.life <= 0 ? 'foe'
      : state.you.life !== state.foe.life ? (state.you.life > state.foe.life ? 'you' : 'foe')
      : state.you.lanesWon >= state.foe.lanesWon ? 'you' : 'foe';
    return results;
  }
  state.round++;
  state.energy = ENERGY;
  state.playedThisRound = 0;
  while (state.you.hand.length < 5) draw(state.you);
  while (state.foe.hand.length < 5) draw(state.foe);
  state.phase = 'play';
  return results;
}
