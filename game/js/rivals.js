// The 12 lantern-keepers you duel (the last 4 are bosses who break the
// opening rules), the 18-duel campaign road, and 30 relics.
// Each rival favours two suits; skill is the AI mistake rate (lower is sharper).

export const RIVALS = [
  { id: 'pip',    name: 'Pip the Lamplighter', title: 'Keeper of the First Street', suits: ['ember', 'glass'], hp: 24, skill: 0.45, faceBias: 0.3, hue: '#e4572e', taunt: 'Mind the puddles. Mind me more.' },
  { id: 'moss',   name: 'Mother Moss',         title: 'Warden of the Green Gate',   suits: ['thorn', 'tide'],  hp: 27, skill: 0.38, faceBias: 0.15, hue: '#3fa34d', taunt: 'The garden decides who passes.' },
  { id: 'sable',  name: 'Sable Undertaker',    title: 'Keeper of Quiet Rows',       suits: ['bone', 'star'],   hp: 28, skill: 0.33, faceBias: 0.2, hue: '#c9b458', taunt: 'I have measured you already.' },
  { id: 'vera',   name: 'Captain Vera Vane',   title: 'Admiral of the Ninth Wave',  suits: ['tide', 'ember'],  hp: 30, skill: 0.28, faceBias: 0.45, hue: '#2e86e4', taunt: 'The tide does not negotiate.' },
  { id: 'oriel',  name: 'Oriel the Astronomer',title: 'Reader of Falling Stars',    suits: ['star', 'glass'],  hp: 30, skill: 0.24, faceBias: 0.25, hue: '#8b5cf6', taunt: 'I saw this duel in the sky last winter.' },
  { id: 'bram',   name: 'Bram Bellows',        title: 'Foreman of the Great Kiln',  suits: ['ember', 'bone'],  hp: 33, skill: 0.2,  faceBias: 0.5, hue: '#e4572e', taunt: 'Everything burns at the right temperature.' },
  { id: 'isolde', name: 'Isolde of Glass',     title: 'Keeper of the Lighthouse',   suits: ['glass', 'thorn'], hp: 34, skill: 0.15, faceBias: 0.3, hue: '#2ec4b6', taunt: 'Look closely. Which of me is real?' },
  { id: 'yara',   name: 'Yara of the Ash Market', title: 'Broker of Burnt Lanterns', suits: ['ember', 'thorn'], hp: 35, skill: 0.12, faceBias: 0.4, hue: '#e4572e', taunt: 'Everything here has already burned once.' },
  { id: 'saint',  name: 'The Flare Saint',     title: 'Who Prays at the Sixth Lantern', suits: ['ember', 'star'], hp: 36, skill: 0.10, faceBias: 0.45, hue: '#f2992e', taunt: 'Half the table is already burning. Kneel.', boss: { kind: 'lanterns', amount: 3, text: 'BOSS RULE: starts with 3 lanterns already lit.' } },
  { id: 'widow',  name: 'Widow of the Ninth Bell', title: 'Keeper of the Tolling Rows', suits: ['bone', 'glass'], hp: 37, skill: 0.09, faceBias: 0.25, hue: '#c9b458', taunt: 'The bell has already rung for you.', boss: { kind: 'guardToken', amount: 1, text: 'BOSS RULE: starts with a 2/6 Guard Bell Warden in play.' } },
  { id: 'king',   name: 'King of the Snuffed Court', title: 'Who Shortened the Night', suits: ['bone', 'thorn'], hp: 38, skill: 0.08, faceBias: 0.3, hue: '#8b5cf6', taunt: 'In my court, five lanterns are quite enough.', boss: { kind: 'flareAt', amount: 5, text: 'BOSS RULE: the table flares at 5 lanterns, not 6.' } },
  { id: 'warden', name: 'The Last Warden',     title: 'Who Lights the Final Lantern', suits: ['star', 'bone'], hp: 40, skill: 0.06, faceBias: 0.35, hue: '#f2c14e', taunt: 'Six lanterns. Then we see.', boss: { kind: 'shieldHand', amount: 8, text: 'BOSS RULE: starts with 8 shield and an extra card.' } },
];

// Campaign: 3 acts of 6 duels, ending in the 4 rule-breaking bosses.
// Rival index + bonus hero health per node.
export const CAMPAIGN = [
  { rival: 0, bonusHp: 0,  place: 'Lantern Street' },
  { rival: 1, bonusHp: 0,  place: 'The Green Gate' },
  { rival: 0, bonusHp: 4,  place: 'Cinder Market' },
  { rival: 2, bonusHp: 2,  place: 'Quiet Rows' },
  { rival: 3, bonusHp: 0,  place: 'Harbour of Bells' },
  { rival: 1, bonusHp: 6,  place: 'The Drowned Garden' },
  { rival: 4, bonusHp: 2,  place: 'Observatory Steps' },
  { rival: 3, bonusHp: 6,  place: 'The Ninth Wave' },
  { rival: 5, bonusHp: 0,  place: 'The Great Kiln' },
  { rival: 6, bonusHp: 2,  place: 'Hall of Mirrors' },
  { rival: 7, bonusHp: 0,  place: 'The Ash Market' },
  { rival: 2, bonusHp: 8,  place: 'The Tolling Rows' },
  { rival: 5, bonusHp: 6,  place: 'Cathedral of Ribs' },
  { rival: 6, bonusHp: 6,  place: 'The Lighthouse Stairs' },
  { rival: 8, bonusHp: 0,  place: 'Chapel of the Sixth Lantern' },
  { rival: 9, bonusHp: 0,  place: 'The Ninth Bell' },
  { rival: 10, bonusHp: 0, place: 'The Snuffed Court' },
  { rival: 11, bonusHp: 0, place: 'The Final Lantern' },
];

// 30 relics. hook values are read by engine.newGame / flare resolution.
export const RELICS = [
  { id: 'brass-key',   name: 'Brass Key',        text: '+4 max hero health.', hook: { maxHp: 4 } },
  { id: 'oil-flask',   name: 'Oil Flask',        text: 'Start each duel with +1 energy.', hook: { startEnergy: 1 } },
  { id: 'wide-pockets',name: 'Wide Pockets',     text: 'Draw 1 extra card at the start.', hook: { startHand: 1 } },
  { id: 'iron-shutter',name: 'Iron Shutter',     text: 'Start with 6 hero shield.', hook: { heroShield: 6 } },
  { id: 'second-wick', name: 'Second Wick',      text: 'The flare needs 7 lanterns instead of 6.', hook: { flareAt: 7 } },
  { id: 'hot-glass',   name: 'Hot Glass',        text: 'Flares deal +1 damage to enemy creatures only.', hook: { flareBonus: 1 } },
  { id: 'pilgrim-boots',name: 'Pilgrim Boots',   text: '+2 max health, heal 2 after each win.', hook: { maxHp: 2, healOnWin: 2 } },
  { id: 'ledger-page', name: 'Ledger Page',      text: 'Draw a card whenever a flare happens.', hook: { flareDraw: 1 } },
  { id: 'cinder-ring', name: 'Cinder Ring',      text: 'Your first card each duel costs 0.', hook: { firstFree: 1 } },
  { id: 'tide-pearl',  name: 'Tide Pearl',       text: 'Start with +1 energy and 3 shield.', hook: { startEnergy: 1, heroShield: 3 } },
  { id: 'thorn-crown', name: 'Thorn Crown',      text: 'Your creatures have +0/+1.', hook: { creatureHp: 1 } },
  { id: 'star-chart',  name: 'Star Chart',       text: 'Draw 1 extra card at the start, +2 health.', hook: { startHand: 1, maxHp: 2 } },
  { id: 'bone-chime',  name: 'Bone Chime',       text: 'Heal 1 whenever you play a Bone card.', hook: { boneHeal: 1 } },
  { id: 'prism-lens',  name: 'Prism Lens',       text: 'Your spells deal +1 damage.', hook: { spellBonus: 1 } },
  { id: 'ember-heart', name: 'Ember Heart',      text: 'Your hero heals 1 at the start of your turn.', hook: { turnHeal: 1 } },
  { id: 'glass-slipper',name: 'Glass Slipper',   text: 'Your first creature each duel has Swift.', hook: { firstSwift: 1 } },
  { id: 'wardens-bell',name: "Warden's Bell",    text: '+6 max health. Flares heal you for 2.', hook: { maxHp: 6, flareHeal: 2 } },
  { id: 'flare-lens',  name: 'Flare Lens',       text: 'Your creatures have +1 attack.', hook: { creatureAtk: 1 } },
  { id: 'ashen-umbrella', name: 'Ashen Umbrella', text: 'Flares give you 3 hero shield.', hook: { flareShield: 3 } },
  { id: 'prelit-match', name: 'The Prelit Match', text: 'Start each duel with 2 lanterns already lit.', hook: { startLanterns: 2 } },
  { id: 'bell-rope',   name: 'Bell Rope',        text: '+2 max health. Draw a card whenever a flare happens.', hook: { maxHp: 2, flareDraw: 1 } },
  { id: 'kiln-heart',  name: 'Kiln Heart',       text: 'Start with +1 energy. Heal 1 at the start of your turn.', hook: { startEnergy: 1, turnHeal: 1 } },
  { id: 'mirror-mail', name: 'Mirror Mail',      text: 'Start with 6 shield. Your creatures have +0/+1.', hook: { heroShield: 6, creatureHp: 1 } },
  { id: 'star-map',    name: 'Star Map',         text: 'Draw 1 extra card at the start. Your spells deal +1.', hook: { startHand: 1, spellBonus: 1 } },
  { id: 'bone-charm',  name: 'Bone Lantern Charm', text: 'Heal 2 whenever you play a Bone card.', hook: { boneHeal: 2 } },
  { id: 'thorn-diadem', name: 'Thorn Diadem',    text: 'Your creatures have +0/+2.', hook: { creatureHp: 2 } },
  { id: 'tide-clock',  name: 'Tide Clock',       text: 'The flare needs 7 lanterns. Draw 1 extra card.', hook: { flareAt: 7, startHand: 1 } },
  { id: 'ember-crown', name: 'Ember Crown',      text: '+2 max health. Your first card each duel costs 0.', hook: { maxHp: 2, firstFree: 1 } },
  { id: 'glass-heart', name: 'Glass Heart',      text: 'Start with 4 shield. Once per duel, survive lethal at 1.', hook: { heroShield: 4, survive: 1 } },
  { id: 'last-match',  name: 'The Last Match',   text: 'Once per duel, survive lethal damage at 1 health.', hook: { survive: 1 } },
];
