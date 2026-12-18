// Lanternfall card pool: 72 original cards, 6 suits of 12.
// Tuple shape: [name, cost, attack, health, keywords, rulesText, effect]
// attack/health are null for spells. effect is [kind, amount] for spells and
// targeted battlecries; kinds are resolved in engine.js resolveEffect().

export const SUITS = {
  ember: { name: 'Ember', color: '#e4572e', deep: '#7a2410', glyph: 'M12 2 C15 7 19 9 19 14 a7 7 0 1 1 -14 0 C5 9 9 7 12 2 Z' },
  tide:  { name: 'Tide',  color: '#2e86e4', deep: '#123f6e', glyph: 'M2 15 C6 10 10 10 14 15 C18 20 22 20 22 15 L22 20 L2 20 Z M12 3 C15 7 17 9 17 12 a5 5 0 1 1 -10 0 C7 9 9 7 12 3 Z' },
  thorn: { name: 'Thorn', color: '#3fa34d', deep: '#17451f', glyph: 'M12 2 L15 10 L22 8 L16 14 L20 21 L12 16 L4 21 L8 14 L2 8 L9 10 Z' },
  star:  { name: 'Star',  color: '#8b5cf6', deep: '#3b1d7a', glyph: 'M12 2 L14.5 9 L22 9.5 L16 14 L18 21.5 L12 17.5 L6 21.5 L8 14 L2 9.5 L9.5 9 Z' },
  bone:  { name: 'Bone',  color: '#c9b458', deep: '#5e5116', glyph: 'M7 4 a4 4 0 1 1 4 6 L13 14 a4 4 0 1 1 -6 -4 Z M17 20 a4 4 0 1 0 -4 -6 L11 10 a4 4 0 1 0 6 4 Z' },
  glass: { name: 'Glass', color: '#2ec4b6', deep: '#0d4f49', glyph: 'M12 2 L20 9 L12 22 L4 9 Z M4 9 L20 9 M12 2 L8.5 9 L12 22 L15.5 9' },
};

export const KEYWORDS = {
  guard:  'Guard — enemies must attack this first.',
  swift:  'Swift — can attack the turn it is played.',
  venom:  'Venom — destroys any creature it damages.',
  drain:  'Drain — heals your hero for the damage it deals.',
  splash: 'Splash — also deals 1 to creatures in neighbouring lanes.',
  shield: 'Shield — ignores the first damage it takes.',
  echo:   'Echo — draw a card when played.',
  kindle: 'Kindle — gain 1 energy when played.',
  freeze: 'Freeze — the target cannot attack next turn.',
};

const RAW = {
  ember: [
    ['Cinder Imp', 1, 2, 1, ['swift'], 'It arrives already running.'],
    ['Spark Sprite', 1, 1, 2, ['echo'], 'A small light, a quick idea.'],
    ['Coal Hound', 2, 3, 2, [], 'Loyal to whoever feeds the fire.'],
    ['Ash Archer', 2, 2, 3, ['splash'], 'Every arrow lands twice.'],
    ['Ember Volley', 2, null, null, [], 'Deal 2 damage to any target.', ['dmg', 2]],
    ['Stoke the Kiln', 1, null, null, [], 'Gain 2 energy. Draw a card.', ['stoke', 2]],
    ['Kiln Golem', 4, 4, 6, ['guard'], 'Built to stand in doorways.'],
    ['Furnace Knight', 5, 6, 5, [], 'Sworn to the last warm room.'],
    ['Magma Serpent', 6, 7, 5, ['venom'], 'One bite is a verdict.'],
    ['Soot Veil', 2, null, null, [], 'Your hero gains 5 shield. Draw a card.', ['veil', 5]],
    ['Cinder Phoenix', 7, 7, 7, ['swift', 'drain'], 'It remembers every fire.'],
    ['Bellows Giant', 8, 9, 9, ['splash'], 'The whole valley hears it breathe.'],
  ],
  tide: [
    ['Puddle Sprite', 1, 1, 3, ['echo'], 'Mostly enthusiasm.'],
    ['Reef Crab', 2, 2, 4, ['guard'], 'The reef, walking.'],
    ['Current Dancer', 2, 3, 2, ['swift'], 'Faster than the riverbed.'],
    ['Fog Lantern', 2, null, null, [], 'Freeze an enemy creature. Draw a card.', ['freeze', 1]],
    ['Tidal Surge', 3, null, null, [], 'Deal 2 damage to all enemy creatures.', ['dmgAll', 2]],
    ['Harbour Seal', 3, 3, 4, ['drain'], 'It naps on warm docks and bad decisions.'],
    ['Kelp Warden', 4, 3, 7, ['guard'], 'Slow, green, immovable.'],
    ['Storm Petrel', 4, 5, 3, ['swift'], 'It outflies the weather it brings.'],
    ['Deep Lanternfish', 5, 5, 6, ['echo'], 'Its light shows you one more card.'],
    ['Undertow', 4, null, null, [], 'Deal 4 damage to a creature and freeze it.', ['dmgFreeze', 4]],
    ['Leviathan Calf', 7, 8, 8, [], 'Still growing. Still polite.'],
    ['The Ninth Wave', 8, null, null, [], 'Deal 4 damage to all enemy creatures. Draw 2.', ['wave', 4]],
  ],
  thorn: [
    ['Seedling Scout', 1, 1, 2, ['kindle'], 'It pays for its own sunlight.'],
    ['Briar Pup', 2, 2, 3, ['venom'], 'Pet at your own risk.'],
    ['Mossback Turtle', 3, 2, 7, ['guard'], 'A hill that occasionally moves.'],
    ['Pollen Cloud', 2, null, null, [], 'Heal your hero for 6. Draw a card.', ['heal', 6]],
    ['Thorn Archer', 3, 4, 3, ['splash'], 'The hedge shoots back.'],
    ['Grove Keeper', 4, 4, 5, ['echo'], 'Knows where everything is buried.'],
    ['Bramble Wall', 4, 1, 9, ['guard'], 'It does not chase. It waits.'],
    ['Wildgrowth', 3, null, null, [], 'Give a friendly creature +3/+3.', ['buff', 3]],
    ['Stag of First Light', 5, 6, 6, ['swift'], 'Dawn, with antlers.'],
    ['Venomvine', 5, 5, 5, ['venom', 'drain'], 'The garden fights back.'],
    ['Elder Treant', 7, 7, 10, ['guard'], 'Older than the road. Patient as winter.'],
    ['Heartwood Colossus', 9, 10, 12, ['splash'], 'The forest, standing up.'],
  ],
  star: [
    ['Comet Kitten', 1, 2, 1, ['swift'], 'Nine lives, all in a hurry.'],
    ['Omen Reader', 2, 2, 2, ['echo'], 'She reads the sky like a ledger.'],
    ['Moonlit Duelist', 3, 4, 3, ['shield'], 'First strike is a courtesy.'],
    ['Starfall', 3, null, null, [], 'Deal 3 damage to any target.', ['dmg', 3]],
    ['Astral Scribe', 3, 2, 4, ['echo', 'kindle'], 'Writes tomorrow in pencil.'],
    ['Nebula Whale', 5, 5, 7, [], 'It sings in frequencies of blue.'],
    ['Eclipse Herald', 5, 6, 5, ['freeze'], 'When it arrives, the light pauses.', ['freezeOnPlay', 1]],
    ['Void Cartographer', 4, 4, 4, ['drain'], 'Maps places that are not there yet.'],
    ['Supernova', 6, null, null, [], 'Deal 3 damage to ALL creatures.', ['dmgAllBoth', 3]],
    ['Constellation Wolf', 6, 7, 6, ['swift'], 'A shape the night agreed on.'],
    ['The Astronomer', 7, 6, 8, ['echo'], 'She has seen this duel before.'],
    ['Eventide Dragon', 9, 10, 10, ['swift', 'splash'], 'Dusk, arriving all at once.'],
  ],
  bone: [
    ['Grave Moth', 1, 1, 1, ['echo'], 'Drawn to older lights.'],
    ['Skeleton Porter', 2, 2, 3, [], 'Still carrying someone\'s luggage.'],
    ['Crypt Hound', 2, 3, 2, ['venom'], 'It guards the quiet places.'],
    ['Marrow Feast', 2, null, null, [], 'Deal 2 damage to any target. Heal 2.', ['drainBolt', 2]],
    ['Bone Warden', 4, 3, 6, ['guard', 'shield'], 'The gate remembers him.'],
    ['Grave Robber', 3, 3, 3, ['kindle'], 'Finders, keepers, energy.'],
    ['Wailing Cart', 4, 5, 4, ['splash'], 'You hear it before you see it.'],
    ['Ossuary Knight', 5, 5, 6, ['drain'], 'His oath outlived him.'],
    ['Raise the Lanterns', 4, null, null, [], 'Summon two 2/2 Bone Lanterns.', ['summon', 2]],
    ['Plague Piper', 6, 6, 5, ['venom', 'splash'], 'The tune is the warning.'],
    ['The Undertaker', 7, 7, 8, ['drain', 'guard'], 'Everyone meets him eventually.'],
    ['Cathedral of Ribs', 8, 6, 12, ['guard'], 'A building that decided to walk.'],
  ],
  glass: [
    ['Prism Sprite', 1, 1, 2, ['shield'], 'Hard to hit what bends light.'],
    ['Shard Dancer', 2, 3, 2, ['swift'], 'Every step is a reflection.'],
    ['Mirror Knight', 3, 3, 4, ['shield'], 'His shield shows you yourself.'],
    ['Refraction', 1, null, null, [], 'Draw 2 cards.', ['draw', 2]],
    ['Glass Archer', 3, 4, 2, ['splash'], 'Arrows of frozen light.'],
    ['Frost Pane', 2, null, null, [], 'Freeze an enemy creature. Gain 3 hero shield.', ['freezeShield', 3]],
    ['Crystal Golem', 5, 5, 7, ['shield'], 'It rings when struck.'],
    ['Shatter', 4, null, null, [], 'Destroy a creature with 4 or less health.', ['shatter', 4]],
    ['Lighthouse Keeper', 4, 3, 6, ['echo', 'guard'], 'Keeps the light. Keeps the door.'],
    ['Prism Dragon', 7, 8, 7, ['shield', 'swift'], 'A rainbow with opinions.'],
    ['Hall of Mirrors', 5, null, null, [], 'Summon two 3/3 Mirror Images.', ['summonMirror', 3]],
    ['The Glass Leviathan', 9, 11, 9, ['shield'], 'Transparent, enormous, patient.'],
  ],
};

export const CARDS = [];
for (const [suit, list] of Object.entries(RAW)) {
  list.forEach(([name, cost, atk, hp, keywords, text, effect], i) => {
    CARDS.push({
      id: `${suit}-${i}`,
      name, suit, cost,
      type: atk === null ? 'spell' : 'creature',
      atk, hp, keywords, text,
      effect: effect ? { kind: effect[0], amount: effect[1] } : null,
    });
  });
}
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// Tokens summoned by spells (not part of the 72-card pool).
export const TOKENS = {
  boneLantern: { id: 'token-bone', name: 'Bone Lantern', suit: 'bone', cost: 0, type: 'creature', atk: 2, hp: 2, keywords: [], text: 'It glows for the dead.', effect: null },
  mirrorImage: { id: 'token-mirror', name: 'Mirror Image', suit: 'glass', cost: 0, type: 'creature', atk: 3, hp: 3, keywords: ['shield'], text: 'Which one is real?', effect: null },
};

// Starter deck recipe: 24 cards, two copies of a 12-card core across suits.
export const STARTER_DECK = [
  'ember-0', 'ember-0', 'ember-2', 'ember-2', 'ember-4', 'ember-6',
  'tide-1', 'tide-1', 'tide-3', 'tide-5', 'tide-5', 'thorn-0',
  'thorn-2', 'thorn-4', 'thorn-4', 'star-0', 'star-3', 'star-3',
  'bone-2', 'bone-2', 'bone-4', 'glass-1', 'glass-3', 'glass-4',
];
