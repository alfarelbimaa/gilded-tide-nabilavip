// Rendering: the whole table as DOM, so every card value, suit glyph,
// cost and life total stays crisp and readable at thumbnail size.
import { SUITS, LANES, favouredSuit, laneBounty, lanePower } from './cards.js';
import { laneTotals, MAX_ROUNDS } from './state.js';
import { sableIntent } from './ai.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const pips = suit.glyph.repeat(Math.min(4, Math.ceil(card.value / 2)));
  return `<article class="card suit-${card.suit} ${card.court ? 'court' : ''} ${opts.cls || ''}"
      style="--suit:${suit.color};--deep:${suit.deep}" ${opts.attrs || ''}
      aria-label="${esc(card.title)}, ${suit.name}, value ${card.value}, cost ${card.cost}">
    <header><b class="value">${card.value}</b><span class="glyph">${suit.glyph}</span>
      <span class="cost" title="Energy cost">${'◆'.repeat(card.cost)}</span></header>
    <div class="art art-${suit.shape}"><span>${suit.glyph}</span></div>
    <h3>${esc(card.title)}</h3>
    <p class="suitline">${suit.name} · ${pips}</p>
    ${card.effect ? `<p class="effect">${esc(card.effect.text)}</p>` : '<p class="effect dim">Combo piece</p>'}
  </article>`;
}
const backHtml = i => `<div class="card back" style="--i:${i}"><span>≈☀</span><small>GILDED<br>TIDE</small><span>❧☾</span></div>`;

function lifeBar(d, cls) {
  const pct = Math.max(0, Math.min(100, d.life / 30 * 100));
  return `<div class="duelist ${cls}">
    <div class="avatar">${cls === 'foe' ? '♠' : '✦'}</div>
    <div class="dmeta"><b>${esc(d.name)}</b>
      <div class="lifebar"><i style="width:${pct}%"></i></div>
      <span class="lifetext"><b class="lifenum">♥ ${Math.max(0, d.life)}</b> life${d.shield ? ` · ⛨ ${d.shield} shield` : ''} · lanes won <b>${d.lanesWon}</b></span>
    </div></div>`;
}

export function renderTable(state, ui) {
  const foeHand = state.foe.hand.map((_, i) => backHtml(i)).join('');
  const selected = state.you.hand.find(c => c.id === ui.selected);
  const lanes = LANES.map((lane, i) => {
    const t = laneTotals(state, i);
    const fav = SUITS[favouredSuit(i, state.round)];
    const bounty = laneBounty(i, state.round);
    const winning = t.mine > t.theirs ? 'mine' : t.theirs > t.mine ? 'theirs' : 'tied';
    const verdict = winning === 'mine' ? `★ YOU LEAD · ${t.mine - t.theirs} DMG`
      : winning === 'theirs' ? `☾ SABLE LEADS · ${t.theirs - t.mine} DMG` : 'TIED LANE';
    const chips = [...t.mineNotes.map(n => `<span class="chip mine-chip">${esc(n)}</span>`),
                   ...t.theirsNotes.map(n => `<span class="chip foe-chip">${esc(n)}</span>`)].join('');
    // Combo preview: with a card selected, every lane shows exactly
    // what playing it there would do — new power, combo, flip or not.
    let preview = '';
    if (selected && state.lanes[i].length < 2 && selected.cost <= state.energy) {
      const hypo = lanePower([...state.lanes[i], selected], i, state.round);
      const combo = hypo.notes.filter(n => /pair|Run|resonance|Court/.test(n));
      const flips = t.mine <= t.theirs && hypo.power > t.theirs;
      preview = `<div class="preview ${flips ? 'flips' : ''}">▶ play here → <b>${hypo.power}</b>${
        combo.length ? ` · ${esc(combo.join(' + '))}` : ''}${flips ? ' · FLIPS LANE!' : ''}</div>`;
    }
    return `<section class="lane ${winning}" data-lane="${i}" tabindex="0"
        aria-label="${lane.name}, favoured suit ${fav.name}, ${bounty.label}, your power ${t.mine}, Sable power ${t.theirs}">
      <div class="lane-head"><span>${lane.icon} ${lane.name}</span>
        <span class="fav" style="--suit:${fav.color}">${fav.glyph} ${fav.name} +2</span></div>
      <div class="bounty">${bounty.icon} ${bounty.label}</div>
      <div class="lane-side foe-side">${state.foeLanes[i].map(c => cardHtml(c, { cls: 'small flip' })).join('') || '<div class="slot">Sable</div>'}</div>
      <div class="lane-score"><b class="mine">${t.mine}</b><span class="verdict ${winning}">${verdict}</span><b class="theirs">${t.theirs}</b></div>
      <div class="lane-notes">${chips || '<span class="chip dim-chip">Play a card here</span>'}</div>
      ${preview}
      <div class="lane-side">${state.lanes[i].map(c => cardHtml(c, { cls: 'small' })).join('') || '<div class="slot">Your card</div>'}</div>
      <div class="lane-key">${'QWE'[i]}</div>
    </section>`;
  }).join('');
  const hand = state.you.hand.map((c, i) => cardHtml(c, {
    cls: `hand-card ${ui.selected === c.id ? 'selected' : ''} ${c.cost > state.energy ? 'unaffordable' : ''}`,
    attrs: `data-card="${c.id}" tabindex="0" role="button" title="Select, then click a lane (key ${i + 1})"`,
  })).join('');
  return `
  <div class="table">
    <header class="topbar">
      ${lifeBar(state.foe, 'foe')}
      <div class="roundbox"><span class="gametitle">✦ GILDED TIDE ✦</span><b>Round ${state.round} / ${MAX_ROUNDS}</b>
        <span class="score">Score — You ${state.you.lanesWon} : ${state.foe.lanesWon} Sable</span>
        <span class="energy">Energy ${'◆'.repeat(state.energy)}${'◇'.repeat(Math.max(0, 4 - state.energy))}</span></div>
      ${lifeBar(state.you, 'you')}
    </header>
    <section class="foe-row"><span class="rowlabel">Captain Sable's hand · ${state.foe.hand.length} cards · deck ${state.foe.deck.length}</span>
      <div class="foe-hand">${foeHand}</div>
      <p class="intent">${esc(sableIntent(state))}</p></section>
    <div class="banner ${state.banner ? 'lit' : ''}">${state.banner ? esc(state.banner)
      : 'Combos: matched pair +3 · run +2 · resonance +2 · court +1 · favoured suit +2'}</div>
    <section class="lanes">${lanes}</section>
    <section class="hand-row">
      <div class="hand">${hand || '<p class="empty">Hand empty — end the round.</p>'}</div>
      <aside class="controls">
        <p class="message">${esc(ui.message)}</p>
        <button id="end-turn" class="primary">End round ⏎</button>
        <div class="btn-row"><button id="help-btn">How to play (H)</button>
        <button id="restart-btn">New duel (R)</button></div>
        <p class="keys">Keys 1–5 pick a card · Q W E choose a lane · Enter ends the round</p>
        <div class="log">${state.log.slice(0, 2).map(l => `<p>${esc(l)}</p>`).join('')}</div>
      </aside>
    </section>
    ${ui.overlay || ''}
  </div>`;
}

export function titleOverlay() {
  return `<div class="overlay title-screen"><div class="panel">
    <p class="kicker">DUEL OF THE SUNKEN COURT</p>
    <h1>GILDED TIDE</h1>
    <p class="tagline">Four suits. Three lanes. One drowned crown.<br>
    Outplay Captain Sable card by card — pairs, runs and favoured suits
    turn a weak hand into a winning tide.<br>Claim lane bounties — heal, shield, draw — before Sable does.</p>
    <div class="suit-row">${Object.values(SUITS).map(s =>
      `<span class="suit-chip" style="--suit:${s.color}">${s.glyph} ${s.name}</span>`).join('')}</div>
    <button id="start-btn" class="primary big">⚔ &nbsp;Begin the duel</button>
    <p class="keys">Mouse or keyboard · 7 rounds · 30 life each · no two tides alike</p>
  </div></div>`;
}
export function helpOverlay() {
  return `<div class="overlay"><div class="panel help">
    <h2>How the tide is won</h2>
    <ul>
      <li><b>Play:</b> each round you have ◆◆◆◆ energy. Click a card, then a lane (two cards per side, per lane).</li>
      <li><b>Favoured suit:</b> each lane favours one suit for +2 power — and the favour rotates every round.</li>
      <li><b>Combos:</b> matched pair +3 · run of two +2 · same-suit resonance +2 · court presence +1.</li>
      <li><b>Court cards</b> (value 9) also heal, shield, draw, or sap a rival lane.</li>
      <li><b>Lane bounties:</b> every lane carries a prize — heal, shield, draw or +2 damage — claimed by whoever takes that lane. Prizes rotate each round.</li>
      <li><b>Combo preview:</b> select a card and each lane shows your new power, the combo it makes, and whether it flips the lane.</li>
      <li><b>Score:</b> Sable answers, then the stronger side of each lane deals the difference as damage and claims the bounty.</li>
      <li><b>Win:</b> sink Sable's 30 life, or lead on life after round ${MAX_ROUNDS}. Read her intent — she defends what you threaten.</li>
    </ul>
    <button id="close-help" class="primary">Back to the table</button>
  </div></div>`;
}
export function overOverlay(state) {
  const won = state.winner === 'you';
  return `<div class="overlay ${won ? 'win-screen' : 'loss-screen'}"><div class="panel">
    <p class="kicker">${won ? 'THE CROWN RISES' : 'THE TIDE TAKES ITS DUE'}</p>
    <h1>${won ? '🏆 VICTORY' : '🌊 DEFEAT'}</h1>
    <p class="tagline">${won
      ? 'Captain Sable lowers her colours. The Sunken Court is yours — every lane, every tide.'
      : 'Sable keeps the drowned crown this time. Shuffle, read her intent, and duel again.'}</p>
    <div class="final-score">
      <span>You<br><b>♥ ${Math.max(0, state.you.life)}</b><small>${state.you.lanesWon} lanes</small></span>
      <span class="vs">—</span>
      <span>Sable<br><b>♥ ${Math.max(0, state.foe.life)}</b><small>${state.foe.lanesWon} lanes</small></span>
    </div>
    <button id="again-btn" class="primary big">${won ? 'Defend the crown' : 'Duel again'} (R)</button>
  </div></div>`;
}
