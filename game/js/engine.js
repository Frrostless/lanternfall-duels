// Lanternfall rules engine: pure logic, no DOM. The UI and the test suite
// both drive this module, so a duel plays identically in browser and in Node.
//
// The governing rule: every card either player plays lights one shared
// lantern. When the sixth lantern lights, the table FLARES — every creature
// takes 1 damage and the lanterns go dark. Cheap cards are therefore never
// free: the last cheap card before a flare is a weapon, and playing into a
// flare you cannot survive is a gift to your opponent.

import { CARDS, CARD_BY_ID, TOKENS } from './cards.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Build a 24-card deck leaning on two suits, curve-weighted toward cheap cards.
export function buildDeck(suits, rng) {
  const pool = CARDS.filter((c) => suits.includes(c.suit));
  const weighted = [];
  for (const c of pool) {
    const w = c.cost <= 2 ? 4 : c.cost <= 4 ? 3 : c.cost <= 6 ? 2 : 1;
    for (let i = 0; i < w; i++) weighted.push(c.id);
  }
  const deck = [];
  const counts = {};
  while (deck.length < 24) {
    const id = weighted[Math.floor(rng() * weighted.length)];
    counts[id] = (counts[id] || 0) + 1;
    if (counts[id] <= 2) deck.push(id);
  }
  return deck;
}

function freshPlayer(deckIds, hp, rng) {
  return {
    hp, maxHp: hp, shield: 0,
    energy: 0, maxEnergy: 0,
    deck: shuffle(deckIds, rng), hand: [], fatigue: 0,
    lanes: [null, null, null],
  };
}

export function newGame(opts) {
  const rng = opts.rng;
  const hooks = opts.hooks || {};
  const me = freshPlayer(opts.playerDeck, 30 + (hooks.maxHp || 0), rng);
  const foe = freshPlayer(opts.rivalDeck, opts.rivalHp || 30, rng);
  me.shield = hooks.heroShield || 0;
  const state = {
    players: [me, foe],
    active: 0, turn: 1, lanterns: 0,
    flareAt: hooks.flareAt || 6, flareDamage: 1,
    hooks, log: [], winner: null, cardsPlayed: [0, 0],
    firstFreeUsed: false, firstSwiftUsed: false, surviveUsed: false,
    stats: { flares: 0, damageDealt: [0, 0], creaturesLost: [0, 0] },
  };
  drawCards(state, 0, 4 + (hooks.startHand || 0));
  drawCards(state, 1, 5);
  // Boss opening rules: the last 4 keepers break the opening in one way each.
  const boss = opts.bossRule || null;
  if (boss && boss.kind === 'flareAt') state.flareAt = boss.amount;
  state.lanterns = Math.min(
    (hooks.startLanterns || 0) + (boss && boss.kind === 'lanterns' ? boss.amount : 0)
      + (boss && boss.kind === 'lanternShield' ? 2 : 0),
    state.flareAt - 1);
  if (boss && boss.kind === 'guardToken') {
    foe.lanes[1] = makeCreature(TOKENS.bellWarden, state, 1);
    foe.lanes[1].summonedThisTurn = false;
  }
  if (boss && boss.kind === 'shieldHand') {
    foe.shield += boss.amount;
    drawCards(state, 1, 1);
  }
  if (boss && boss.kind === 'flareDamage') state.flareDamage = boss.amount;
  if (boss && boss.kind === 'foeEnergy') foe.maxEnergy += boss.amount;
  if (boss && boss.kind === 'frostToken') {
    foe.lanes[1] = makeCreature(TOKENS.frostWarden, state, 1);
    foe.lanes[1].summonedThisTurn = false;
  }
  if (boss && boss.kind === 'lanternShield') {
    foe.shield += boss.amount;
    drawCards(state, 1, 1);
  }
  startTurn(state, 0);
  if (hooks.startEnergy) me.energy += hooks.startEnergy;
  logLine(state, state.lanterns > 0
    ? `${state.lanterns} lantern${state.lanterns === 1 ? ' is' : 's are'} already lit. ${state.flareAt} lit lanterns flare the table.`
    : `The lanterns are dark. ${state.flareAt} lit lanterns flare the table.`);
  if (boss) logLine(state, boss.text);
  return state;
}

export function logLine(state, text) {
  state.log.push(text);
  if (state.log.length > 60) state.log.shift();
}

export function drawCards(state, side, n) {
  const p = state.players[side];
  for (let i = 0; i < n; i++) {
    if (p.deck.length === 0) {
      p.fatigue += 1;
      damageHero(state, side, p.fatigue, 'fatigue');
      logLine(state, `${side === 0 ? 'You' : 'Rival'} draw from an empty deck: ${p.fatigue} fatigue.`);
    } else if (p.hand.length < 9) {
      p.hand.push(p.deck.pop());
    } else {
      p.deck.pop();
      logLine(state, 'A card burns away — hand is full.');
    }
  }
}

export function startTurn(state, side) {
  const p = state.players[side];
  state.active = side;
  p.maxEnergy = Math.min(9, p.maxEnergy + 1);
  p.energy = p.maxEnergy;
  for (const c of p.lanes) {
    if (!c) continue;
    if (c.frozen > 0) { c.frozen -= 1; c.ready = false; }
    else c.ready = true;
    c.summonedThisTurn = false;
    if (c.keywords.includes('growth')) {
      c.atk += 1; c.hp += 1; c.maxHp += 1;
      logLine(state, `${c.name} grows to ${c.atk}/${c.hp}.`);
    }
  }
  if (side === 0 && state.hooks.turnHeal) healHero(state, 0, state.hooks.turnHeal);
  if (!(state.turn === 1 && side === 0)) drawCards(state, side, 1);
}

export function endTurn(state) {
  if (state.winner !== null) return;
  const next = 1 - state.active;
  if (next === 0) state.turn += 1;
  startTurn(state, next);
}

function makeCreature(card, state, side) {
  const bonusHp = side === 0 ? (state.hooks.creatureHp || 0) : 0;
  const bonusAtk = side === 0 ? (state.hooks.creatureAtk || 0) : 0;
  return {
    cardId: card.id, name: card.name, suit: card.suit,
    atk: card.atk + bonusAtk, hp: card.hp + bonusHp, maxHp: card.hp + bonusHp,
    keywords: [...card.keywords], text: card.text,
    ready: card.keywords.includes('swift'),
    shieldUp: card.keywords.includes('shield'),
    frozen: 0, summonedThisTurn: true,
  };
}

export function damageCreature(state, side, lane, amount, source) {
  const p = state.players[side];
  const c = p.lanes[lane];
  if (!c || amount <= 0) return 0;
  if (c.shieldUp) {
    c.shieldUp = false;
    logLine(state, `${c.name}'s shield shatters instead of taking ${amount}.`);
    return 0;
  }
  if (c.keywords.includes('bulwark')) {
    amount = Math.max(0, amount - 1);
    if (amount === 0) { logLine(state, `${c.name}'s bulwark shrugs the hit off.`); return 0; }
  }
  c.hp -= amount;
  if (source && source.venom && c.hp > 0) c.hp = 0;
  if (c.hp <= 0) {
    p.lanes[lane] = null;
    state.stats.creaturesLost[side] += 1;
    logLine(state, `${c.name} falls.`);
  }
  return amount;
}

export function damageHero(state, side, amount, source) {
  const p = state.players[side];
  if (amount <= 0 || state.winner !== null) return 0;
  const absorbed = Math.min(p.shield, amount);
  p.shield -= absorbed;
  const dealt = amount - absorbed;
  p.hp -= dealt;
  if (side === 1) state.stats.damageDealt[0] += dealt;
  if (p.hp <= 0) {
    if (side === 0 && state.hooks.survive && !state.surviveUsed) {
      state.surviveUsed = true;
      p.hp = 1;
      logLine(state, 'The Last Match flares — you survive at 1 health!');
    } else {
      p.hp = Math.min(p.hp, 0);
      state.winner = 1 - side;
      logLine(state, side === 0 ? 'Your last lantern goes out.' : 'The rival\'s last lantern goes out.');
    }
  }
  return dealt;
}

export function healHero(state, side, amount) {
  const p = state.players[side];
  p.hp = Math.min(p.maxHp, p.hp + amount);
}

// Lighting a lantern may flare the table. Returns true if it flared.
export function lightLantern(state, side) {
  state.lanterns += 1;
  if (state.lanterns < state.flareAt) return false;
  state.lanterns = 0;
  state.stats.flares += 1;
  logLine(state, `FLARE! The ${state.flareAt}th lantern ignites the table.`);
  for (let s = 0; s < 2; s++) {
    const dmg = state.flareDamage + (s === 1 ? (state.hooks.flareBonus || 0) : 0);
    for (let lane = 0; lane < 3; lane++) damageCreature(state, s, lane, dmg);
  }
  for (let s = 0; s < 2; s++) {
    for (const c of state.players[s].lanes) {
      if (c && c.keywords.includes('rally')) {
        c.atk += 1;
        logLine(state, `${c.name} rallies in the flare (+1 attack).`);
      }
    }
  }
  if (state.hooks.flareHeal) healHero(state, 0, state.hooks.flareHeal);
  if (state.hooks.flareShield) state.players[0].shield += state.hooks.flareShield;
  if (state.hooks.flareDraw) drawCards(state, 0, state.hooks.flareDraw);
  return true;
}

// What target does a card need? 'lane' | 'any' | 'creature' | 'enemyCreature'
// | 'ownCreature' | 'none'
export function targetKind(card) {
  if (card.type === 'creature') return 'lane';
  if (!card.effect) return 'none';
  switch (card.effect.kind) {
    case 'dmg': case 'drainBolt': case 'dmgDraw': case 'dmgIgnite': return 'any';
    case 'freeze': case 'dmgFreeze': case 'freezeShield': case 'shatter': return 'enemyCreature';
    case 'buff': return 'ownCreature';
    default: return 'none';
  }
}

export function canPlay(state, side, handIndex) {
  if (state.winner !== null || state.active !== side) return false;
  const p = state.players[side];
  const card = CARD_BY_ID[p.hand[handIndex]];
  if (!card) return false;
  const cost = side === 0 && state.hooks.firstFree && !state.firstFreeUsed ? 0 : card.cost;
  if (cost > p.energy) return false;
  const kind = targetKind(card);
  if (kind === 'lane') return p.lanes.some((c) => c === null);
  if (kind === 'enemyCreature') return state.players[1 - side].lanes.some(Boolean);
  if (kind === 'ownCreature') return p.lanes.some(Boolean);
  return true;
}

// target: lane index for creatures; {side, lane} or {side, hero:true} for spells.
export function playCard(state, side, handIndex, target) {
  if (!canPlay(state, side, handIndex)) return { ok: false, reason: 'cannot play' };
  const p = state.players[side];
  const card = CARD_BY_ID[p.hand[handIndex]];
  const free = side === 0 && state.hooks.firstFree && !state.firstFreeUsed;
  p.energy -= free ? 0 : card.cost;
  if (free) state.firstFreeUsed = true;
  p.hand.splice(handIndex, 1);
  state.cardsPlayed[side] += 1;
  let flared = false;

  if (card.type === 'creature') {
    const lane = typeof target === 'number' ? target : p.lanes.findIndex((c) => c === null);
    if (lane < 0 || p.lanes[lane]) return { ok: false, reason: 'lane occupied' };
    const creature = makeCreature(card, state, side);
    if (side === 0 && state.hooks.firstSwift && !state.firstSwiftUsed) {
      creature.ready = true;
      state.firstSwiftUsed = true;
    }
    p.lanes[lane] = creature;
    logLine(state, `${side === 0 ? 'You play' : 'Rival plays'} ${card.name} (${card.atk}/${card.hp}) in lane ${lane + 1}.`);
    if (card.effect && card.effect.kind === 'freezeOnPlay') {
      const foeLanes = state.players[1 - side].lanes;
      const idx = foeLanes.findIndex(Boolean);
      if (idx >= 0) { foeLanes[idx].frozen = 1; logLine(state, `${foeLanes[idx].name} is frozen.`); }
    }
  } else {
    logLine(state, `${side === 0 ? 'You cast' : 'Rival casts'} ${card.name}.`);
    resolveEffect(state, side, card, target);
  }

  if (card.keywords.includes('echo')) drawCards(state, side, 1);
  if (card.keywords.includes('kindle')) p.energy += 1;
  if (side === 0 && state.hooks.boneHeal && card.suit === 'bone') healHero(state, 0, state.hooks.boneHeal);
  flared = lightLantern(state, side);
  return { ok: true, flared, card };
}

function spellDamage(state, side, amount) {
  return amount + (side === 0 ? (state.hooks.spellBonus || 0) : 0);
}

export function resolveEffect(state, side, card, target) {
  const foe = 1 - side;
  const amt = card.effect.amount;
  const hitTarget = (amount) => {
    if (!target) return;
    if (target.hero) damageHero(state, target.side, amount, 'spell');
    else damageCreature(state, target.side, target.lane, amount);
  };
  switch (card.effect.kind) {
    case 'dmg': hitTarget(spellDamage(state, side, amt)); break;
    case 'drainBolt':
      hitTarget(spellDamage(state, side, amt));
      healHero(state, side, amt);
      break;
    case 'dmgAll':
      for (let l = 0; l < 3; l++) damageCreature(state, foe, l, spellDamage(state, side, amt));
      break;
    case 'dmgAllBoth':
      for (let s = 0; s < 2; s++) for (let l = 0; l < 3; l++) damageCreature(state, s, l, spellDamage(state, side, amt));
      break;
    case 'wave':
      for (let l = 0; l < 3; l++) damageCreature(state, foe, l, spellDamage(state, side, amt));
      drawCards(state, side, 2);
      break;
    case 'freeze': case 'freezeShield': {
      const c = target && state.players[foe].lanes[target.lane];
      if (c) { c.frozen = 1; c.ready = false; logLine(state, `${c.name} is frozen solid.`); }
      if (card.effect.kind === 'freeze') drawCards(state, side, 1);
      else state.players[side].shield += amt;
      break;
    }
    case 'dmgFreeze': {
      const c = target && state.players[foe].lanes[target.lane];
      if (c) { c.frozen = 1; c.ready = false; }
      hitTarget(spellDamage(state, side, amt));
      break;
    }
    case 'shatter': {
      const c = target && state.players[foe].lanes[target.lane];
      if (c && c.hp <= amt) damageCreature(state, foe, target.lane, 99);
      else if (c) damageCreature(state, foe, target.lane, 1);
      break;
    }
    case 'buff': {
      const c = target && state.players[side].lanes[target.lane];
      if (c) { c.atk += amt; c.hp += amt; c.maxHp += amt; logLine(state, `${c.name} grows to ${c.atk}/${c.hp}.`); }
      break;
    }
    case 'heal': healHero(state, side, amt); drawCards(state, side, 1); break;
    case 'veil': state.players[side].shield += amt; drawCards(state, side, 1); break;
    case 'stoke': state.players[side].energy += amt; drawCards(state, side, 1); break;
    case 'draw': drawCards(state, side, amt); break;
    case 'summon': case 'summonMirror': {
      const token = card.effect.kind === 'summon' ? TOKENS.boneLantern : TOKENS.mirrorImage;
      let placed = 0;
      for (let l = 0; l < 3 && placed < 2; l++) {
        if (!state.players[side].lanes[l]) {
          state.players[side].lanes[l] = makeCreature(token, state, side);
          placed += 1;
        }
      }
      logLine(state, `${placed} ${token.name}${placed === 1 ? '' : 's'} take the table.`);
      break;
    }
    case 'dmgDraw':
      hitTarget(spellDamage(state, side, amt));
      drawCards(state, side, 1);
      break;
    case 'ignite': case 'igniteDraw':
      for (let i = 0; i < amt && state.winner === null; i++) lightLantern(state, side);
      if (card.effect.kind === 'igniteDraw') drawCards(state, side, 1);
      break;
    case 'snuff':
      state.lanterns = Math.max(0, state.lanterns - amt);
      logLine(state, `${amt} lantern${amt === 1 ? '' : 's'} snuffed. ${state.lanterns}/${state.flareAt} lit.`);
      drawCards(state, side, 1);
      break;
    case 'snuffShield':
      state.lanterns = Math.max(0, state.lanterns - amt);
      state.players[side].shield += amt + 1;
      logLine(state, `The stars go dark. ${state.lanterns}/${state.flareAt} lanterns lit.`);
      break;
    case 'buffAll': case 'buffAllDraw':
      for (const c of state.players[side].lanes) {
        if (c) { c.atk += amt; c.hp += amt; c.maxHp += amt; }
      }
      logLine(state, `Every friendly creature grows +${amt}/+${amt}.`);
      if (card.effect.kind === 'buffAllDraw') drawCards(state, side, 1);
      break;
    case 'waveFreeze':
      for (let l = 0; l < 3; l++) {
        const c = state.players[foe].lanes[l];
        if (c) { c.frozen = 1; c.ready = false; }
        damageCreature(state, foe, l, spellDamage(state, side, amt));
      }
      break;
    case 'dmgAllBothDraw':
      for (let s2 = 0; s2 < 2; s2++) for (let l = 0; l < 3; l++) damageCreature(state, s2, l, spellDamage(state, side, amt));
      drawCards(state, side, 1);
      break;
    case 'summonHeal': {
      let placed = 0;
      for (let l = 0; l < 3 && placed < 2; l++) {
        if (!state.players[side].lanes[l]) {
          state.players[side].lanes[l] = makeCreature(TOKENS.boneLantern, state, side);
          placed += 1;
        }
      }
      healHero(state, side, amt);
      logLine(state, `${placed} Bone Lantern${placed === 1 ? '' : 's'} rattle awake.`);
      break;
    }
    case 'dmgIgnite':
      hitTarget(spellDamage(state, side, amt));
      if (state.winner === null) lightLantern(state, side);
      break;
    case 'igniteBuff':
      for (let i = 0; i < amt && state.winner === null; i++) lightLantern(state, side);
      for (const c of state.players[side].lanes) if (c) c.atk += 1;
      break;
    case 'summonStoke': case 'summonDraw': {
      let placed = 0;
      for (let l = 0; l < 3 && placed < 2; l++) {
        if (!state.players[side].lanes[l]) {
          state.players[side].lanes[l] = makeCreature(TOKENS.boneLantern, state, side);
          placed += 1;
        }
      }
      if (card.effect.kind === 'summonStoke') state.players[side].energy += amt;
      else drawCards(state, side, 1);
      break;
    }
    case 'tax': damageHero(state, foe, spellDamage(state, side, amt), 'spell'); drawCards(state, side, 1); break;
    case 'taxHeal':
      damageHero(state, foe, spellDamage(state, side, amt), 'spell');
      healHero(state, side, amt);
      break;
    case 'taxSnuff':
      damageHero(state, foe, spellDamage(state, side, amt), 'spell');
      state.lanterns = Math.max(0, state.lanterns - 1);
      break;
    case 'snuffTax':
      state.lanterns = Math.max(0, state.lanterns - amt);
      damageHero(state, foe, spellDamage(state, side, 2), 'spell');
      break;
    case 'audit':
      for (let s2 = 0; s2 < 2; s2++) for (let l = 0; l < 3; l++) damageCreature(state, s2, l, spellDamage(state, side, amt));
      drawCards(state, side, 2);
      break;
    case 'auditHeal':
      for (let l = 0; l < 3; l++) damageCreature(state, foe, l, spellDamage(state, side, amt));
      healHero(state, side, 5);
      break;
    case 'freezeAll':
      for (let l = 0; l < 3; l++) {
        const c = state.players[foe].lanes[l];
        if (c) { c.frozen = 1; c.ready = false; }
      }
      drawCards(state, side, 1);
      break;
    case 'snuffHeal':
      state.lanterns = Math.max(0, state.lanterns - amt);
      healHero(state, side, 4);
      break;
    case 'snuffDraw':
      state.lanterns = Math.max(0, state.lanterns - amt);
      drawCards(state, side, 2);
      break;
    case 'mendAll':
      healHero(state, side, amt);
      for (const c of state.players[side].lanes) if (c) c.hp = Math.min(c.maxHp, c.hp + amt);
      break;
    case 'harvestBuff':
      for (const c of state.players[side].lanes) {
        if (c) { c.atk += amt; c.hp += amt; c.maxHp += amt; }
      }
      healHero(state, side, 3);
      break;
    case 'vault':
      drawCards(state, side, amt);
      state.players[side].shield += amt;
      break;
    case 'drawTax':
      drawCards(state, side, amt);
      damageHero(state, foe, 1, 'spell');
      break;
    case 'mirrorDraw': {
      let placed = 0;
      for (let l = 0; l < 3 && placed < 2; l++) {
        if (!state.players[side].lanes[l]) {
          state.players[side].lanes[l] = makeCreature(TOKENS.mirrorImage, state, side);
          placed += 1;
        }
      }
      drawCards(state, side, 1);
      break;
    }
    default: break;
  }
}

// Legal attack targets for a ready creature: Guard creatures must be attacked
// first; otherwise any enemy creature or the enemy hero.
export function legalAttackTargets(state, side) {
  const foe = state.players[1 - side];
  const guards = [];
  foe.lanes.forEach((c, lane) => { if (c && c.keywords.includes('guard')) guards.push(lane); });
  if (guards.length) return guards.map((lane) => ({ side: 1 - side, lane }));
  const targets = [];
  foe.lanes.forEach((c, lane) => { if (c) targets.push({ side: 1 - side, lane }); });
  targets.push({ side: 1 - side, hero: true });
  return targets;
}

export function attack(state, side, lane, target) {
  if (state.winner !== null || state.active !== side) return { ok: false };
  const attacker = state.players[side].lanes[lane];
  if (!attacker || !attacker.ready || attacker.atk <= 0) return { ok: false, reason: 'not ready' };
  const legal = legalAttackTargets(state, side);
  const isLegal = legal.some((t) => t.hero === target.hero && t.lane === target.lane);
  if (!isLegal) return { ok: false, reason: 'guard blocks' };
  attacker.ready = false;
  const foe = 1 - side;
  let dealt = 0;
  if (target.hero) {
    dealt = damageHero(state, foe, attacker.atk, 'attack');
    logLine(state, `${attacker.name} strikes the ${foe === 0 ? 'your' : 'rival'} hero for ${attacker.atk}.`);
  } else {
    const defender = state.players[foe].lanes[target.lane];
    const defName = defender.name;
    const defAtk = defender.atk;
    const defHpBefore = defender.hp;
    const defThorns = defender.keywords.includes('thorns');
    dealt = damageCreature(state, foe, target.lane, attacker.atk,
      attacker.keywords.includes('venom') ? { venom: true } : null);
    logLine(state, `${attacker.name} attacks ${defName} for ${attacker.atk}.`);
    // Pierce: damage past the defender's health carries into the hero.
    if (attacker.keywords.includes('pierce') && !state.players[foe].lanes[target.lane]
        && attacker.atk > defHpBefore) {
      const excess = attacker.atk - defHpBefore;
      damageHero(state, foe, excess, 'pierce');
      logLine(state, `${attacker.name} pierces through for ${excess} to the hero.`);
    }
    // Defender strikes back if it survives (or even as it falls, it was there).
    damageCreature(state, side, lane, defAtk,
      defender.keywords.includes('venom') ? { venom: true } : null);
    if (defThorns && state.players[side].lanes[lane]) {
      damageCreature(state, side, lane, 1);
      logLine(state, `${defName}'s thorns bite back for 1.`);
    }
    if (attacker.keywords.includes('frostbite') && state.players[foe].lanes[target.lane]) {
      state.players[foe].lanes[target.lane].frozen = 1;
      state.players[foe].lanes[target.lane].ready = false;
      logLine(state, `${defName} is frostbitten and frozen.`);
    }
    if (attacker.keywords.includes('harvest') && !state.players[foe].lanes[target.lane]) {
      healHero(state, side, 3);
      logLine(state, `${attacker.name} harvests the fall (+3 health).`);
    }
  }
  if (attacker.keywords.includes('splash')) {
    for (const l of [lane - 1, lane + 1]) {
      if (l >= 0 && l < 3) damageCreature(state, foe, l, 1);
    }
  }
  if (attacker.keywords.includes('drain') && dealt > 0) healHero(state, side, dealt);
  return { ok: true, dealt };
}

// ---- AI -----------------------------------------------------------------
// Greedy value play with a mistake rate. Reads the lantern count: a sharp
// rival avoids lighting the last lantern when its own board is fragile, and
// rushes a cheap card to flare a fragile player board.

export function cardValue(card) {
  if (card.type === 'creature') {
    return card.atk * 1.1 + card.hp + card.keywords.length * 1.2;
  }
  return card.cost * 2 + 1;
}

export function aiTakeTurn(state, side, rival, rng) {
  const events = [];
  const p = state.players[side];
  const foe = state.players[1 - side];
  let guard = 0;
  while (state.winner === null && guard++ < 12) {
    const playable = p.hand.map((id, i) => ({ id, i, card: CARD_BY_ID[id] }))
      .filter(({ i }) => canPlay(state, side, i));
    if (!playable.length) break;
    playable.sort((a, b) => cardValue(b.card) - cardValue(a.card));
    let pick = playable[0];
    if (rng() < rival.skill) pick = playable[Math.floor(rng() * playable.length)];

    // Lantern awareness: about to flare with a fragile own board -> hold
    // cheap cards if a bigger play exists; flare a fragile foe board -> go.
    const ownFragile = p.lanes.filter((c) => c && c.hp <= 1).length;
    const foeFragile = foe.lanes.filter((c) => c && c.hp <= 1).length;
    if (state.lanterns === state.flareAt - 1 && ownFragile > foeFragile
        && pick.card.cost <= 2 && playable.length > 1 && rng() > rival.skill) {
      const bigger = playable.find((x) => x.card.cost > 2);
      if (bigger) pick = bigger;
      else break;
    }

    const kind = targetKind(pick.card);
    let target = null;
    if (kind === 'lane') {
      // Prefer a lane facing a weak enemy, else an empty opposing lane.
      let bestLane = -1; let bestScore = -Infinity;
      p.lanes.forEach((c, lane) => {
        if (c) return;
        const opp = foe.lanes[lane];
        const score = !opp ? 3 : (pick.card.atk >= opp.hp ? 5 : 1);
        if (score > bestScore) { bestScore = score; bestLane = lane; }
      });
      target = bestLane;
    } else if (kind === 'any') {
      const amt = pick.card.effect.amount;
      const killable = foe.lanes.findIndex((c) => c && c.hp <= amt && !c.shieldUp);
      if (killable >= 0) target = { side: 1 - side, lane: killable };
      else if (foe.hp <= amt + 2 || rng() < rival.faceBias) target = { side: 1 - side, hero: true };
      else {
        const biggest = foe.lanes.reduce((bi, c, l) => (c && (bi < 0 || c.atk > foe.lanes[bi].atk) ? l : bi), -1);
        target = biggest >= 0 ? { side: 1 - side, lane: biggest } : { side: 1 - side, hero: true };
      }
    } else if (kind === 'enemyCreature') {
      const biggest = foe.lanes.reduce((bi, c, l) => (c && (bi < 0 || c.atk > foe.lanes[bi].atk) ? l : bi), -1);
      target = { side: 1 - side, lane: biggest };
    } else if (kind === 'ownCreature') {
      const biggest = p.lanes.reduce((bi, c, l) => (c && (bi < 0 || c.atk > p.lanes[bi].atk) ? l : bi), -1);
      target = { side, lane: biggest };
    }
    const res = playCard(state, side, pick.i, target);
    if (!res.ok) break;
    events.push({ type: 'play', card: pick.card, flared: res.flared });
  }

  // Attacks: favourable trades first, then face unless a Guard stands.
  for (let lane = 0; lane < 3 && state.winner === null; lane++) {
    const c = p.lanes[lane];
    if (!c || !c.ready || c.atk <= 0) continue;
    const targets = legalAttackTargets(state, side);
    const creatureTargets = targets.filter((t) => !t.hero);
    let chosen = null;
    const lethal = foe.hp + foe.shield <= c.atk && targets.some((t) => t.hero);
    if (lethal) chosen = { side: 1 - side, hero: true };
    else {
      const goodTrade = creatureTargets.find((t) => {
        const d = foe.lanes[t.lane];
        return d && c.atk >= d.hp && (d.atk < c.hp || d.atk >= 5);
      });
      if (goodTrade && rng() > rival.skill) chosen = goodTrade;
      else if (targets.some((t) => t.hero) && rng() < 0.35 + rival.faceBias) chosen = { side: 1 - side, hero: true };
      else if (creatureTargets.length) chosen = creatureTargets[Math.floor(rng() * creatureTargets.length)];
      else chosen = targets[0];
    }
    if (chosen) {
      const res = attack(state, side, lane, chosen);
      if (res.ok) events.push({ type: 'attack', lane, target: chosen });
    }
  }
  return events;
}

// Full bot-vs-bot duel for balance tests. Returns the winner (0 or 1).
export function botDuel(seed, rivalA, rivalB, hooks = {}) {
  const rng = makeRng(seed);
  const state = newGame({
    rng,
    playerDeck: buildDeck(rivalA.suits, rng),
    rivalDeck: buildDeck(rivalB.suits, rng),
    rivalHp: rivalB.hp,
    hooks,
    bossRule: rivalB.boss || null,
  });
  state.players[0].hp = state.players[0].maxHp = rivalA.hp + (hooks.maxHp || 0);
  let steps = 0;
  while (state.winner === null && steps++ < 200) {
    const side = state.active;
    aiTakeTurn(state, side, side === 0 ? rivalA : rivalB, rng);
    if (state.winner === null) endTurn(state);
  }
  return { winner: state.winner, turns: state.turn, flares: state.stats.flares };
}
