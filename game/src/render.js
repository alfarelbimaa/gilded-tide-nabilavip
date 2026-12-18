// Rendering: the whole table as DOM, so every card value, suit glyph,
// cost and life total stays crisp and readable at thumbnail size.
import { SUITS, LANES, favouredSuit, laneBounty, lanePower, UNIQUES, KEYWORDS } from './cards.js';
import { laneTotals, MAX_ROUNDS, RIVALS } from './state.js';
import { sableIntent } from './ai.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Painted scene per school: wave crests, a rising sun, bamboo, a moon
// over rooftops — with a torii / keep silhouette so every card reads as
// a place, not a pattern, even at thumbnail size.
function artSvg(card) {
  const suit = SUITS[card.suit];
  const scene = {
    wave: '<path d="M0 34 Q15 18 30 34 T60 34 T90 34 T120 34 V48 H0 Z" fill="#0b5e6b"/><path d="M0 40 Q15 28 30 40 T60 40 T90 40 T120 40 V48 H0 Z" fill="#19c2c2" opacity=".75"/><circle cx="88" cy="14" r="8" fill="#fff3c4"/>',
    sun: '<circle cx="60" cy="26" r="15" fill="#ffb52e"/><circle cx="60" cy="26" r="21" fill="none" stroke="#ffd580" stroke-width="3" stroke-dasharray="5 6"/><path d="M0 48 L34 30 L58 42 L84 28 L120 48 Z" fill="#5e2a10"/>',
    leaf: '<path d="M18 48 V8 M42 48 V4 M66 48 V10 M90 48 V6 M110 48 V14" stroke="#1d6b38" stroke-width="7"/><path d="M18 16 q14-8 20 2 M66 14 q14-8 20 2 M42 22 q-14-8-20 2" stroke="#58d977" stroke-width="4" fill="none"/>',
    moon: '<circle cx="86" cy="15" r="11" fill="#fff3c4"/><circle cx="92" cy="12" r="10" fill="#2c1850"/><path d="M0 48 L20 34 H44 L58 44 L76 32 H104 L120 44 V48 Z" fill="#170b33"/><rect x="30" y="38" width="5" height="5" fill="#ffd580"/><rect x="84" y="38" width="5" height="5" fill="#ffd580"/>',
  }[suit.shape];
  const torii = '<path d="M38 48 V26 M82 48 V26 M30 22 H90 M34 30 H86" stroke="#c8102e" stroke-width="5" fill="none"/>';
  return `<svg viewBox="0 0 120 48" preserveAspectRatio="none" aria-hidden="true">${scene}${card.value >= 7 ? torii : ''}<text x="8" y="20" font-size="17" fill="#fff8e6" font-weight="bold">${suit.glyph}</text></svg>`;
}

export function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const pips = suit.glyph.repeat(Math.min(4, Math.ceil(card.value / 2)));
  return `<article class="card suit-${card.suit} ${card.court ? 'court' : ''} ${card.rare ? 'rare' : ''} ${opts.cls || ''}"
      style="--suit:${suit.color};--deep:${suit.deep}" ${opts.attrs || ''}
      aria-label="${esc(card.title)}, ${suit.name}, value ${card.value}, cost ${card.cost}">
    <header><b class="value">${card.value}</b><span class="glyph">${suit.glyph}</span>
      <span class="cost" title="Energy cost">${'◆'.repeat(card.cost)}</span></header>
    <div class="art art-${suit.shape}">${artSvg(card)}</div>
    <h3>${esc(card.title)}</h3>
    <p class="suitline">${suit.name}${card.rare ? ' · ★ RARE' : ` · ${pips}`}</p>
    ${card.keyword ? `<p class="keyword">${esc(KEYWORDS[card.keyword])}</p>`
      : card.effect ? `<p class="effect">${esc(card.effect.text)}</p>` : '<p class="effect dim">Combo piece</p>'}
  </article>`;
}
const backHtml = i => `<div class="card back" style="--i:${i}"><span>⛩</span><small>CRIMSON<br>RONIN</small><span>⚔</span></div>`;

function lifeBar(d, cls) {
  const pct = Math.max(0, Math.min(100, d.life / (d.maxLife || 30) * 100));
  return `<div class="duelist ${cls}">
    <div class="avatar">${cls === 'foe' ? esc(d.glyph || '黒') : '浪'}</div>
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
      : winning === 'theirs' ? `⚔ RIVAL LEADS · ${t.theirs - t.mine} DMG` : 'TIED LANE';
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
        aria-label="${lane.name}, favoured suit ${fav.name}, ${bounty.label}, your power ${t.mine}, rival power ${t.theirs}">
      <div class="lane-head"><span>${lane.icon} ${lane.name}</span>
        <span class="fav" style="--suit:${fav.color}">${fav.glyph} ${fav.name} +2</span></div>
      <div class="bounty">${bounty.icon} ${bounty.label}</div>
      <div class="lane-side foe-side">${state.foeLanes[i].map(c => cardHtml(c, { cls: 'small flip' })).join('') || '<div class="slot">Rival</div>'}</div>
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
      <div class="roundbox"><span class="gametitle">⛩ CRIMSON RONIN ⚔</span><b>Round ${state.round} / ${MAX_ROUNDS}</b>
        <span class="score">Score — You ${state.you.lanesWon} : ${state.foe.lanesWon} ${esc(state.foe.name)}</span>
        <span class="energy">Energy ${'◆'.repeat(state.energy)}${'◇'.repeat(Math.max(0, 4 - state.energy))}</span></div>
      ${lifeBar(state.you, 'you')}
    </header>
    <section class="foe-row"><span class="rowlabel">${esc(state.foe.name)}'s hand · ${state.foe.hand.length} cards · deck ${state.foe.deck.length}</span>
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
        <div class="btn-row"><button id="help-btn">How to play (H)</button><button id="codex-btn">Codex (C)</button>
        <button id="restart-btn">New duel (R)</button></div>
        <p class="keys">Keys 1–5 pick a card · Q W E choose a lane · Enter ends the round</p>
        <div class="log">${state.log.slice(0, 2).map(l => `<p>${esc(l)}</p>`).join('')}</div>
      </aside>
    </section>
    ${ui.overlay || ''}
  </div>`;
}

export function titleOverlay(cleared = 0) {
  const ladder = RIVALS.map((r, i) => `<button class="rival ${i < cleared ? 'cleared' : ''}" data-rival="${i}">
    <b>${r.glyph} ${esc(r.name)}</b><small>${r.rank} · ♥ ${r.life}${i < cleared ? ' · ✓ defeated' : ''}<br>${esc(r.style)}</small></button>`).join('');
  return `<div class="overlay title-screen"><div class="panel">
    <p class="kicker">48 CARDS · 12 KEYWORD BLADES · 3 RIVAL DAIMYO</p>
    <h1>CRIMSON RONIN</h1>
    <p class="tagline">Four schools. Three lanes. One castle to take.<br>
    Outplay your rival card by card — pairs, runs, Pierce and Rally blades
    turn a weak hand into a winning strike. Claim lane bounties before they do.</p>
    <div class="suit-row">${Object.values(SUITS).map(s =>
      `<span class="suit-chip" style="--suit:${s.color}">${s.glyph} ${s.name}</span>`).join('')}</div>
    <p class="ladder-label">⚔ CHOOSE YOUR RIVAL — campaign ladder ⚔</p>
    <div class="ladder">${ladder}</div>
    <p class="keys">Mouse or keyboard · 7 rounds · combo preview on every lane · codex (C)</p>
  </div></div>`;
}
export function codexOverlay() {
  const cards = UNIQUES.map((u, i) => cardHtml({ id: 900 + i, court: false, effect: null, rare: true, ...u }, { cls: 'small' })).join('');
  const legend = Object.entries(KEYWORDS).map(([k, v]) => `<span class="chip mine-chip">${esc(v)}</span>`).join(' ');
  return `<div class="overlay"><div class="panel codex">
    <p class="kicker">THE TWELVE KEYWORD BLADES</p>
    <h2>Codex — 48-card pool</h2>
    <div class="codex-grid">${cards}</div>
    <p class="legend">${legend}</p>
    <p class="keys">Plus 36 school cards: values 2–8 and a court card (9) per school — heal, shield, draw, sap.</p>
    <button id="close-help" class="primary">Back to the duel</button>
  </div></div>`;
}
export function helpOverlay() {
  return `<div class="overlay"><div class="panel help">
    <h2>How the castle is taken</h2>
    <ul>
      <li><b>Play:</b> each round you have ◆◆◆◆ energy. Click a card, then a lane (two cards per side, per lane).</li>
      <li><b>Favoured suit:</b> each lane favours one suit for +2 power — and the favour rotates every round.</li>
      <li><b>Combos:</b> matched pair +3 · run of two +2 · same-suit resonance +2 · court presence +1.</li>
      <li><b>Court cards</b> (value 9) also heal, shield, draw, or sap a rival lane.</li>
      <li><b>Lane bounties:</b> every lane carries a prize — heal, shield, draw or +2 damage — claimed by whoever takes that lane. Prizes rotate each round.</li>
      <li><b>Combo preview:</b> select a card and each lane shows your new power, the combo it makes, and whether it flips the lane.</li>
      <li><b>Score:</b> your rival answers, then the stronger side of each lane deals the difference as damage and claims the bounty.</li>
      <li><b>Keyword blades:</b> 12 named rares — Pierce +2, Rally +3 with a partner, Echo +2 with its school, Swift draws, Guard shields. See the Codex (C).</li>
      <li><b>Campaign:</b> three rival daimyo on the title ladder — Yuki (26♥), Daichi (30♥), Shogun Kurogane (34♥). Defeats are remembered.</li>
      <li><b>Win:</b> sink your rival's life, or lead on life after round ${MAX_ROUNDS}. Read their intent — they defend what you threaten.</li>
    </ul>
    <button id="close-help" class="primary">Back to the table</button>
  </div></div>`;
}
export function overOverlay(state) {
  const won = state.winner === 'you';
  return `<div class="overlay ${won ? 'win-screen' : 'loss-screen'}"><div class="panel">
    <p class="kicker">${won ? 'THE CASTLE FALLS' : 'THE GATE HOLDS'}</p>
    <h1>${won ? '🏆 VICTORY' : '⚔ DEFEAT'}</h1>
    <p class="tagline">${won
      ? `${esc(state.foe.name)} lowers their banner. The castle is yours — every lane, every school.`
      : `${esc(state.foe.name)} keeps the castle this time. Shuffle, read their intent, and duel again.`}</p>
    <div class="final-score">
      <span>You<br><b>♥ ${Math.max(0, state.you.life)}</b><small>${state.you.lanesWon} lanes</small></span>
      <span class="vs">—</span>
      <span>${esc(state.foe.name)}<br><b>♥ ${Math.max(0, state.foe.life)}</b><small>${state.foe.lanesWon} lanes</small></span>
    </div>
    <div class="honours"><span>🏅 Lanes taken <b>${state.you.lanesWon}</b></span><span>✦ Combos landed <b>${state.combos || 0}</b></span><span>♥ Life left <b>${Math.max(0, state.you.life)}</b></span></div>
    <button id="again-btn" class="primary big">${won ? 'Next rival / defend the castle' : 'Duel again'} (R)</button>
  </div></div>`;
}
