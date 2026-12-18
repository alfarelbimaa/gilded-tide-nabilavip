// your rival's brain: readable, counterable, not random. She reads
// your lanes, defends the lane she is losing by the smallest margin,
// presses a lane she can win cheaply, saves court cards for a swing,
// and hoards a cheap card rather than overpaying into a lost lane.
// Her intent line tells you her plan before she plays — counter it.

import { lanePower, laneBounty, LANES } from './cards.js';
import { applyEffect, ENERGY } from './state.js';

export function sableIntent(state) {
  const threats = [0, 1, 2].map(l => lanePower(state.lanes[l], l, state.round).power);
  const worst = threats.indexOf(Math.max(...threats));
  if (state.round >= 6) return `${state.foe.name}: “The last rounds decide it. I hold nothing back.”`;
  if (Math.max(...threats) >= 12) return `${state.foe.name} eyes lane ${worst + 1}: “That lane will not stand.”`;
  if (state.foe.life <= 12) return `${state.foe.name} guards their life total and plays for shield and time.`;
  return `${state.foe.name} spreads their hand, hunting favoured schools and pairs.`;
}

// Choose and place your rival's cards for the round. Returns the plays made,
// in order, so the table can flip them one at a time.
export function sableTurn(state) {
  const plays = [];
  let energy = ENERGY;
  const foe = state.foe;
  const score = (card, lane) => {
    const before = lanePower(state.foeLanes[lane], lane, state.round).power;
    const after = lanePower([...state.foeLanes[lane], card], lane, state.round).power;
    const yours = lanePower(state.lanes[lane], lane, state.round).power;
    let s = (after - before) * 2 - card.cost;
    if (before <= yours && after > yours) {
      s += 9;                                              // flip a lane
      const b = laneBounty(lane, state.round).kind;        // ...and claim its bounty
      s += b === 'sap' ? 3 : b === 'draw' ? 2.5 : 2;
      if (b === 'heal' && foe.life <= 14) s += 3;
      if (b === 'shield' && foe.life <= 14) s += 2;
    }
    if (after === yours) s += 4;                            // deny damage
    if (before > yours + 4) s -= 8;                         // already won: waste
    if (card.court && state.round < 3) s -= 3;              // save the court
    if (card.effect?.kind === 'heal' && foe.life > 24) s -= 4;
    if (card.effect?.kind === 'shield' && foe.life <= 14) s += 5;
    return s;
  };
  for (;;) {
    let best = null;
    for (const card of foe.hand) {
      if (card.cost > energy) continue;
      for (let lane = 0; lane < 3; lane++) {
        if (state.foeLanes[lane].length >= 2) continue;
        const s = score(card, lane);
        if (!best || s > best.s) best = { card, lane, s };
      }
    }
    if (!best || best.s < 1) break;
    foe.hand.splice(foe.hand.indexOf(best.card), 1);
    state.foeLanes[best.lane].push(best.card);
    energy -= best.card.cost;
    applyEffect(state, foe, state.you, best.card, best.lane, state.foeSap);
    const combo = lanePower(state.foeLanes[best.lane], best.lane, state.round).notes
      .filter(n => /pair|Run|resonance|Court|Pierce|Rally|Echo/.test(n));
    if (combo.length) state.banner =
      `⚔ ${state.foe.name.toUpperCase()}: ${combo.join(' + ').toUpperCase()} — ${LANES[best.lane].name}`;
    plays.push(best);
    state.log.unshift(`${state.foe.name} plays ${best.card.title} (${best.card.value}) to lane ${best.lane + 1}.`);
  }
  return plays;
}
