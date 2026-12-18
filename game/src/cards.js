// The four suits of the Sunken Court. Each suit is told apart by colour,
// shape and name, never by text alone: a teal wave, a gold sun, a green
// leaf and a violet moon. A suit is strong in its own lane (+2 power).

export const SUITS = {
  tide:    { id: 'tide',    name: 'Tide',    glyph: '≈', shape: 'wave', color: '#19c2c2', deep: '#0b5e6b', court: 'Tidecaller' },
  solar:   { id: 'solar',   name: 'Solar',   glyph: '☀', shape: 'sun',  color: '#ffb52e', deep: '#8a5410', court: 'Sun Herald' },
  verdant: { id: 'verdant', name: 'Verdant', glyph: '✿', shape: 'leaf', color: '#58d977', deep: '#1d6b38', court: 'Thorn Warden' },
  umbral:  { id: 'umbral',  name: 'Umbral',  glyph: '☾', shape: 'moon', color: '#b78cff', deep: '#4b2a86', court: 'Moon Oracle' },
};
export const SUIT_IDS = Object.keys(SUITS);

// The three lanes of the table. The favoured suit rotates every round, so
// where a card belongs keeps changing and a hand must be re-read each turn.
export const LANES = [
  { id: 'harbour', name: 'Harbour Lane', icon: '⚓' },
  { id: 'garden',  name: 'Garden Lane',  icon: '✿' },
  { id: 'spire',   name: 'Spire Lane',   icon: '♜' },
];
export function favouredSuit(laneIndex, round) {
  return SUIT_IDS[(laneIndex + round - 1) % SUIT_IDS.length];
}

// Lane bounties: every lane carries a prize each round, claimed by
// whoever takes that lane. The prize rotates, so a lane you would
// normally concede can suddenly be worth a court card — and Sable
// knows it too. Heal, shield, draw, or sap the rival's strongest lane.
export const BOUNTIES = [
  { kind: 'heal',   icon: '♥', label: 'Bounty: heal 2',    text: 'heals 2 life' },
  { kind: 'shield', icon: '⛨', label: 'Bounty: +3 shield', text: 'gains 3 shield' },
  { kind: 'draw',   icon: '✦', label: 'Bounty: draw 1',    text: 'draws a card' },
  { kind: 'sap',    icon: '☾', label: 'Bounty: +2 damage', text: 'deals 2 extra damage' },
];
export function laneBounty(laneIndex, round) {
  return BOUNTIES[(laneIndex + round * 2) % BOUNTIES.length];
}

const RANKS = [
  { value: 2, cost: 1, title: 'Deckhand' },
  { value: 3, cost: 1, title: 'Lantern Keeper' },
  { value: 4, cost: 2, title: 'Chartmaker' },
  { value: 5, cost: 2, title: 'Bell Ringer' },
  { value: 6, cost: 2, title: 'Storm Diver' },
  { value: 7, cost: 3, title: 'Gilded Duelist' },
  { value: 8, cost: 3, title: 'Champion' },
];
// Court cards carry an effect as well as power: heal, shield, draw, sap.
const COURT_EFFECTS = {
  tide:    { kind: 'draw',   text: 'Draw a card' },
  solar:   { kind: 'heal',   text: 'Heal 3 life' },
  verdant: { kind: 'shield', text: 'Gain 4 shield' },
  umbral:  { kind: 'sap',    text: 'Sap rival lane −3' },
};

let nextId = 1;
export function buildDeck(rng) {
  const deck = [];
  for (const suit of SUIT_IDS) {
    for (const rank of RANKS) {
      deck.push({ id: nextId++, suit, value: rank.value, cost: rank.cost,
        title: `${SUITS[suit].name} ${rank.title}`, court: false, effect: null });
    }
    deck.push({ id: nextId++, suit, value: 9, cost: 3, court: true,
      title: SUITS[suit].court, effect: COURT_EFFECTS[suit] });
    // A second low card per suit keeps cheap combo pieces in the deck.
    deck.push({ id: nextId++, suit, value: 3, cost: 1, court: false,
      title: `${SUITS[suit].name} Deckhand`, effect: null });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Power of one side of a lane, with every combo named so the table can
// show *why* a lane is winning: suit favour, a matched pair, a run, and
// two cards of one suit resonating.
export function lanePower(cards, laneIndex, round) {
  const notes = [];
  let power = cards.reduce((sum, c) => sum + c.value, 0);
  const favoured = favouredSuit(laneIndex, round);
  for (const c of cards) {
    if (c.suit === favoured) { power += 2; notes.push(`${SUITS[c.suit].glyph} favoured +2`); }
  }
  if (cards.length === 2) {
    const [a, b] = cards;
    if (a.value === b.value) { power += 3; notes.push('Matched pair +3'); }
    if (Math.abs(a.value - b.value) === 1) { power += 2; notes.push('Run +2'); }
    if (a.suit === b.suit) { power += 2; notes.push(`${SUITS[a.suit].name} resonance +2`); }
    if (a.court || b.court) { power += 1; notes.push('Court presence +1'); }
  }
  return { power, notes };
}
