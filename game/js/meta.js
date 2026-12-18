// Lanternfall meta systems: 3 playable heroes with their own 24-card decks
// and passives, 24 achievements, and the daily seeded challenge (same date,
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
];

// 24 achievements. Each is metric >= goal against the lifetime stats the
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
  A('road-half', 'Half the Road', 'Clear 9 campaign duels.', 'campaignNode', 9),
  A('road-end', 'The Final Lantern', 'Clear all 18 campaign duels.', 'campaignNode', 18),
  A('daily-1', 'Today\'s Lantern', 'Win a daily seeded challenge.', 'dailyWins', 1),
  A('daily-7', 'A Week of Lanterns', 'Win 7 daily seeded challenges.', 'dailyWins', 7),
  A('draft-1', 'Built, Not Born', 'Win a draft ladder duel.', 'draftWins', 1),
  A('draft-5', 'The Whole Ladder', 'Win 5 draft ladder duels.', 'draftWins', 5),
  A('perfect', 'Untouched Light', 'Win a duel at full health.', 'perfectWins', 1),
  A('boss-breaker', 'Boss-Breaker', 'Beat a boss who breaks the opening rules.', 'bossWins', 1),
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
];

// Deterministic per calendar date (YYYY-MM-DD): same challenge all day.
export function dailyChallenge(dateStr) {
  let h = 2166136261;
  for (const ch of dateStr) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const seed = h || 1;
  return {
    date: dateStr,
    seed,
    rivalIndex: seed % 12,
    modifier: DAILY_MODIFIERS[Math.floor(seed / 12) % DAILY_MODIFIERS.length],
  };
}
