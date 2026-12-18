// Lanternfall meta systems: 6 playable heroes with their own 24-card decks
// and passives, 48 achievements, and the daily seeded challenge (same date,
// same rival, same rule twist, for every player).

import { STARTER_DECK } from './cards.js';

export const HEROES = [
  {
    id: 'challenger', name: 'The Challenger', title: 'Keeper of your own light',
    passive: 'Start each duel with 3 hero shield.',
    hooks: { heroShield: 3 }, deck: STARTER_DECK,
  },
  {
    id: 'pyre', name: 'Sister Pyre', title: 'She tends the flare, not the lantern',
    passive: 'Flares heal you for 1. Ember + Thorn rally deck.',
    hooks: { flareHeal: 1 },
    deck: [
      'ember-0', 'ember-0', 'ember-12', 'ember-12', 'ember-13', 'ember-14',
      'ember-2', 'ember-3', 'ember-16', 'ember-6', 'ember-7', 'ember-19',
      'thorn-0', 'thorn-0', 'thorn-14', 'thorn-14', 'thorn-1', 'thorn-4',
      'thorn-13', 'thorn-15', 'thorn-2', 'thorn-5', 'thorn-17', 'thorn-8',
    ],
  },
  {
    id: 'tideglass', name: 'The Tideglass Twins', title: 'One snuffs, one refracts',
    passive: 'Draw 1 extra card at the start. Tide + Glass snuff deck.',
    hooks: { startHand: 1 },
    deck: [
      'tide-0', 'tide-0', 'tide-13', 'tide-13', 'tide-1', 'tide-3',
      'tide-16', 'tide-5', 'tide-8', 'tide-17', 'glass-3', 'glass-3',
      'glass-15', 'glass-15', 'glass-0', 'glass-1', 'glass-12', 'glass-2',
      'glass-4', 'glass-14', 'glass-16', 'glass-6', 'glass-8', 'glass-17',
    ],
  },
  {
    id: 'auditor', name: 'The Auditor', title: 'She counts every lantern twice',
    passive: 'Draw a card whenever the table flares. Star + Bone harvest deck.',
    hooks: { flareDraw: 1 },
    deck: [
      'star-20', 'star-20', 'star-24', 'star-24', 'star-29', 'star-33',
      'star-22', 'star-26', 'star-36', 'star-40', 'bone-20', 'bone-20',
      'bone-24', 'bone-24', 'bone-29', 'bone-33', 'bone-26', 'bone-36',
      'bone-40', 'bone-41', 'star-28', 'bone-28', 'star-38', 'bone-38',
    ],
  },
  {
    id: 'frostheir', name: 'The Frost Heir', title: 'Winter, in line for the throne',
    passive: 'Start each duel with 5 hero shield. Tide + Glass frostbite deck.',
    hooks: { heroShield: 5 },
    deck: [
      'tide-21', 'tide-21', 'tide-30', 'tide-30', 'tide-23', 'tide-38',
      'tide-28', 'tide-33', 'tide-36', 'tide-40', 'glass-21', 'glass-21',
      'glass-30', 'glass-30', 'glass-24', 'glass-29', 'glass-33', 'glass-36',
      'glass-40', 'glass-41', 'tide-24', 'glass-28', 'tide-39', 'glass-39',
    ],
  },
  {
    id: 'harvester', name: 'The Harvester', title: 'Everything ripe gets picked',
    passive: 'Flares heal you for 2. Thorn + Ember growth deck.',
    hooks: { flareHeal: 2 },
    deck: [
      'thorn-20', 'thorn-20', 'thorn-27', 'thorn-27', 'thorn-24', 'thorn-29',
      'thorn-30', 'thorn-36', 'thorn-40', 'thorn-41', 'ember-20', 'ember-20',
      'ember-21', 'ember-29', 'ember-33', 'ember-36', 'ember-40', 'ember-41',
      'thorn-22', 'ember-24', 'thorn-28', 'ember-28', 'thorn-39', 'ember-39',
    ],
  },
];

// 48 achievements. Each is metric >= goal against the lifetime stats the
// controller keeps (duels, wins, flares, damage, cards, bestStreak,
// campaignNode, dailyWins, draftWins, perfectWins, bossWins).
const A = (id, name, text, metric, goal) => ({ id, name, text, metric, goal });
export const ACHIEVEMENTS = [
  A('first-light', 'First Light', 'Win your first duel.', 'wins', 1),
  A('lamplighter', 'Lamplighter', 'Win 5 duels.', 'wins', 5),
  A('keeper', 'Keeper of Streets', 'Win 15 duels.', 'wins', 15),
  A('warden-slayer', 'Warden-Slayer', 'Win 40 duels.', 'wins', 40),
  A('first-flare', 'First Flare', 'See the table flare once.', 'flares', 1),
  A('flare-dancer', 'Flare Dancer', 'Survive 10 flares.', 'flares', 10),
  A('flare-saint', 'Flare Saint', 'Survive 50 flares.', 'flares', 50),
  A('sixth-lantern', 'The Sixth Lantern', 'Survive 150 flares.', 'flares', 150),
  A('spark', 'Spark', 'Deal 50 damage to rival heroes.', 'damage', 50),
  A('bonfire', 'Bonfire', 'Deal 250 damage to rival heroes.', 'damage', 250),
  A('wildfire', 'Wildfire', 'Deal 1000 damage to rival heroes.', 'damage', 1000),
  A('card-sharp', 'Card Sharp', 'Play 50 cards.', 'cards', 50),
  A('deck-whisperer', 'Deck Whisperer', 'Play 250 cards.', 'cards', 250),
  A('grand-census', 'The Grand Census', 'Play 1000 cards.', 'cards', 1000),
  A('streak-3', 'Three Lit Streets', 'Reach a 3-win streak.', 'bestStreak', 3),
  A('streak-6', 'Six Lanterns Running', 'Reach a 6-win streak.', 'bestStreak', 6),
  A('road-half', 'Half the Road', 'Clear 18 campaign duels.', 'campaignNode', 18),
  A('road-end', 'The Final Lantern', 'Clear all 36 campaign duels.', 'campaignNode', 36),
  A('daily-1', 'Today\'s Lantern', 'Win a daily seeded challenge.', 'dailyWins', 1),
  A('daily-7', 'A Week of Lanterns', 'Win 7 daily seeded challenges.', 'dailyWins', 7),
  A('draft-1', 'Built, Not Born', 'Win a draft ladder duel.', 'draftWins', 1),
  A('draft-5', 'The Whole Ladder', 'Win 5 draft ladder duels.', 'draftWins', 5),
  A('perfect', 'Untouched Light', 'Win a duel at full health.', 'perfectWins', 1),
  A('boss-breaker', 'Boss-Breaker', 'Beat a boss who breaks the opening rules.', 'bossWins', 1),
  A('wins-75', 'Keeper of the City', 'Win 75 duels.', 'wins', 75),
  A('wins-150', 'The Grand Keeper', 'Win 150 duels.', 'wins', 150),
  A('flares-300', 'Flare Census', 'Survive 300 flares.', 'flares', 300),
  A('flares-600', 'The Burning Census', 'Survive 600 flares.', 'flares', 600),
  A('damage-2500', 'City Fire', 'Deal 2500 damage to rival heroes.', 'damage', 2500),
  A('damage-5000', 'The Final Audit', 'Deal 5000 damage to rival heroes.', 'damage', 5000),
  A('cards-2500', 'Grand Auditor', 'Play 2500 cards.', 'cards', 2500),
  A('cards-5000', 'The Census Itself', 'Play 5000 cards.', 'cards', 5000),
  A('streak-9', 'Nine Lit Streets', 'Reach a 9-win streak.', 'bestStreak', 9),
  A('streak-12', 'Twelve Lanterns Running', 'Reach a 12-win streak.', 'bestStreak', 12),
  A('road-quarter', 'First Act Lit', 'Clear 6 campaign duels.', 'campaignNode', 6),
  A('road-three-quarter', 'Five Acts Lit', 'Clear 30 campaign duels.', 'campaignNode', 30),
  A('daily-14', 'A Fortnight of Lanterns', 'Win 14 daily seeded challenges.', 'dailyWins', 14),
  A('daily-30', 'A Month of Lanterns', 'Win 30 daily seeded challenges.', 'dailyWins', 30),
  A('draft-10', 'Built Twice Over', 'Win 10 draft ladder duels.', 'draftWins', 10),
  A('draft-25', 'The Draft Census', 'Win 25 draft ladder duels.', 'draftWins', 25),
  A('perfect-3', 'Thrice Untouched', 'Win 3 duels at full health.', 'perfectWins', 3),
  A('perfect-10', 'The Unburnt', 'Win 10 duels at full health.', 'perfectWins', 10),
  A('boss-4', 'Court Breaker', 'Beat 4 bosses who break the opening rules.', 'bossWins', 4),
  A('boss-8', 'Every Court Broken', 'Beat 8 bosses who break the opening rules.', 'bossWins', 8),
  A('duels-50', 'Fifty Tables', 'Play 50 duels.', 'duels', 50),
  A('duels-200', 'Two Hundred Tables', 'Play 200 duels.', 'duels', 200),
  A('wins-10', 'Street Keeper', 'Win 10 duels.', 'wins', 10),
  A('flares-25', 'Flare Walker', 'Survive 25 flares.', 'flares', 25),
];

export function evaluateAchievements(stats) {
  return ACHIEVEMENTS.filter((a) => (stats[a.metric] || 0) >= a.goal).map((a) => a.id);
}

// Daily challenge modifiers: a rule twist layered on the seeded rival.
export const DAILY_MODIFIERS = [
  { id: 'short-night', name: 'Short Night', text: 'The table flares at 5 lanterns today.', hooks: { flareAt: 5 }, bonusHp: 0 },
  { id: 'long-night', name: 'Long Night', text: 'The table flares at 7 lanterns today.', hooks: { flareAt: 7 }, bonusHp: 0 },
  { id: 'prelit', name: 'Prelit Table', text: '3 lanterns are already lit when you sit down.', hooks: { startLanterns: 3 }, bonusHp: 0 },
  { id: 'iron-keeper', name: 'Iron Keeper', text: 'Today\'s keeper has +8 health.', hooks: {}, bonusHp: 8 },
  { id: 'generous-dawn', name: 'Generous Dawn', text: 'You start with +1 energy and 5 shield.', hooks: { startEnergy: 1, heroShield: 5 }, bonusHp: 0 },
  { id: 'hot-glass-day', name: 'Hot Glass Day', text: 'Flares deal +1 to enemy creatures today.', hooks: { flareBonus: 1 }, bonusHp: 4 },
  { id: 'census-day', name: 'Census Day', text: 'Draw a card whenever the table flares today.', hooks: { flareDraw: 1 }, bonusHp: 4 },
  { id: 'harvest-day', name: 'Harvest Day', text: 'Flares heal you for 2 today.', hooks: { flareHeal: 2 }, bonusHp: 4 },
  { id: 'free-first', name: 'Free First Lantern', text: 'Your first card today costs 0.', hooks: { firstFree: 1 }, bonusHp: 4 },
  { id: 'swift-dawn', name: 'Swift Dawn', text: 'Your first creature today has Swift.', hooks: { firstSwift: 1 }, bonusHp: 4 },
  { id: 'iron-dawn', name: 'Iron Dawn', text: 'You start with 10 shield today.', hooks: { heroShield: 10 }, bonusHp: 6 },
  { id: 'deep-hand', name: 'Deep Hand', text: 'Draw 2 extra cards at the start today.', hooks: { startHand: 2 }, bonusHp: 6 },
];

// Deterministic per calendar date (YYYY-MM-DD): same challenge all day.
export function dailyChallenge(dateStr) {
  let h = 2166136261;
  for (const ch of dateStr) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const seed = h || 1;
  return {
    date: dateStr,
    seed,
    rivalIndex: seed % 24,
    modifier: DAILY_MODIFIERS[Math.floor(seed / 24) % DAILY_MODIFIERS.length],
  };
}
