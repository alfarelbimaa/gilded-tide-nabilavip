// The four suits of the Sunken Court. Each suit is told apart by colour,
// shape and name, never by text alone: a teal wave, a gold sun, a green
// leaf and a violet moon. A suit is strong in its own lane (+2 power).

export const SUITS = {
  tide:    { id: 'tide',    name: 'Wave',    glyph: '≈', shape: 'wave', color: '#19c2c2', deep: '#0b5e6b', court: 'Wave Sage' },
  solar:   { id: 'solar',   name: 'Flame',   glyph: '☀', shape: 'sun',  color: '#ffb52e', deep: '#8a5410', court: 'Flame Herald' },
  verdant: { id: 'verdant', name: 'Leaf', glyph: '✿', shape: 'leaf', color: '#58d977', deep: '#1d6b38', court: 'Leaf Warden' },
  umbral:  { id: 'umbral',  name: 'Moon',  glyph: '☾', shape: 'moon', color: '#b78cff', deep: '#4b2a86', court: 'Moon Oracle' },
};
export const SUIT_IDS = Object.keys(SUITS);

// The three lanes of the table. The favoured suit rotates every round, so
// where a card belongs keeps changing and a hand must be re-read each turn.
export const LANES = [
  { id: 'torii', name: 'Torii Gate', icon: '⛩' },
  { id: 'grove',  name: 'Bamboo Grove',  icon: '✿' },
  { id: 'keep',   name: 'Castle Keep',   icon: '♜' },
];
export function favouredSuit(laneIndex, round) {
  return SUIT_IDS[(laneIndex + round - 1) % SUIT_IDS.length];
}

// Lane bounties: every lane carries a prize each round, claimed by
// whoever takes that lane. The prize rotates, so a lane you would
// normally concede can suddenly be worth a court card — and your rival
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
  { value: 2, cost: 1, title: 'Ashigaru' },
  { value: 3, cost: 1, title: 'Spearman' },
  { value: 4, cost: 2, title: 'Archer' },
  { value: 5, cost: 2, title: 'Duelist' },
  { value: 6, cost: 2, title: 'Swordmaster' },
  { value: 7, cost: 3, title: 'Ronin' },
  { value: 8, cost: 3, title: 'Warlord' },
];
// Court cards carry an effect as well as power: heal, shield, draw, sap.
const COURT_EFFECTS = {
  tide:    { kind: 'draw',   text: 'Draw a card' },
  solar:   { kind: 'heal',   text: 'Heal 3 life' },
  verdant: { kind: 'shield', text: 'Gain 4 shield' },
  umbral:  { kind: 'sap',    text: 'Sap rival lane −3' },
};

// Twelve named keyword blades (three per school) take the pool to 48.
// Pierce cuts for +2, Rally +3 beside a partner, Echo +2 beside its
// own school, Swift draws on arrival, Guard raises 2 shield on arrival.
export const KEYWORDS = {
  Pierce: '⚔ Pierce +2 power', Rally: '⚑ Rally +3 with a partner',
  Echo: '◎ Echo +2 with own school', Swift: '➶ Swift: draw on arrival',
  Guard: '⛨ Guard: +2 shield on arrival',
};
export const UNIQUES = [
  { suit: 'tide', value: 6, cost: 2, title: 'Yuki Waveblade', keyword: 'Pierce' },
  { suit: 'tide', value: 4, cost: 1, title: 'Sora Tide Archer', keyword: 'Swift' },
  { suit: 'tide', value: 8, cost: 3, title: 'Mizuchi Serpent', keyword: 'Echo' },
  { suit: 'solar', value: 6, cost: 2, title: 'Ren Emberfang', keyword: 'Pierce' },
  { suit: 'solar', value: 5, cost: 2, title: 'Akane Flame Dancer', keyword: 'Rally' },
  { suit: 'solar', value: 8, cost: 3, title: 'Hinode Phoenix', keyword: 'Echo' },
  { suit: 'verdant', value: 5, cost: 2, title: 'Hana Leafguard', keyword: 'Guard' },
  { suit: 'verdant', value: 6, cost: 2, title: 'Kaito Thornbow', keyword: 'Pierce' },
  { suit: 'verdant', value: 8, cost: 3, title: 'Mori the Ancient', keyword: 'Rally' },
  { suit: 'umbral', value: 6, cost: 2, title: 'Yoru Moonblade', keyword: 'Pierce' },
  { suit: 'umbral', value: 4, cost: 1, title: 'Tsuki Shadow', keyword: 'Swift' },
  { suit: 'umbral', value: 8, cost: 3, title: 'Kage Nightlord', keyword: 'Echo' },
];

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
    for (const u of UNIQUES.filter(u => u.suit === suit)) {
      deck.push({ id: nextId++, suit, value: u.value, cost: u.cost,
        title: u.title, court: false, effect: null, keyword: u.keyword, rare: true });
    }
    // A second low card per suit keeps cheap combo pieces in the deck.
    deck.push({ id: nextId++, suit, value: 3, cost: 1, court: false,
      title: `${SUITS[suit].name} Ashigaru`, effect: null });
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
  for (const c of cards) {
    if (c.keyword === 'Pierce') { power += 2; notes.push('⚔ Pierce +2'); }
    if (c.keyword === 'Rally' && cards.length === 2) { power += 3; notes.push('⚑ Rally +3'); }
    if (c.keyword === 'Echo' && cards.length === 2 && cards[0].suit === cards[1].suit) { power += 2; notes.push('◎ Echo +2'); }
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
