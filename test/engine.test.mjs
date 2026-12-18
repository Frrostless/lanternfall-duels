// Lanternfall engine tests: rules assertions + bot-vs-bot balance runs.
// Run: node test/engine.test.mjs
import assert from 'node:assert';
import { CARDS, CARD_BY_ID, STARTER_DECK } from '../game/js/cards.js';
import { RIVALS, CAMPAIGN, RELICS } from '../game/js/rivals.js';
import {
  makeRng, buildDeck, newGame, playCard, attack, endTurn,
  aiTakeTurn, canPlay, legalAttackTargets, botDuel, lightLantern,
} from '../game/js/engine.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks += 1; };

// --- content scale (the numbers in the title are these numbers) ---
ok(CARDS.length === 72, '72 cards');
ok(new Set(CARDS.map((c) => c.suit)).size === 6, '6 suits');
for (const suit of ['ember', 'tide', 'thorn', 'star', 'bone', 'glass']) {
  ok(CARDS.filter((c) => c.suit === suit).length === 12, `12 ${suit} cards`);
}
ok(new Set(CARDS.map((c) => c.name)).size === 72, 'unique card names');
ok(RIVALS.length === 8, '8 rivals');
ok(CAMPAIGN.length === 12, '12 campaign duels');
ok(RELICS.length === 18, '18 relics');
ok(STARTER_DECK.length === 24, '24-card starter deck');
ok(STARTER_DECK.every((id) => CARD_BY_ID[id]), 'starter ids exist');
for (const c of CARDS) {
  ok(c.cost >= 1 && c.cost <= 9, `${c.name} cost in range`);
  if (c.type === 'creature') ok(c.atk >= 1 && c.hp >= 1, `${c.name} stats positive`);
  else ok(c.effect, `${c.name} spell has effect`);
}
for (const r of RIVALS) {
  const deck = buildDeck(r.suits, makeRng(7));
  ok(deck.length === 24, `${r.name} deck 24`);
  const counts = {};
  deck.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
  ok(Math.max(...Object.values(counts)) <= 2, `${r.name} max 2 copies`);
}

// --- a fresh duel ---
function freshGame(seed = 42, hooks = {}) {
  const rng = makeRng(seed);
  return newGame({
    rng, playerDeck: STARTER_DECK,
    rivalDeck: buildDeck(RIVALS[3].suits, rng), rivalHp: RIVALS[3].hp, hooks,
  });
}
{
  const s = freshGame();
  ok(s.players[0].hand.length === 4, 'opening hand 4');
  ok(s.players[1].hand.length === 5, 'second player hand 5');
  ok(s.players[0].energy === 1 && s.players[0].maxEnergy === 1, 'turn 1 energy');
  ok(s.lanterns === 0 && s.flareAt === 6, 'lanterns dark, flare at 6');
  endTurn(s);
  ok(s.active === 1 && s.players[1].hand.length === 6, 'rival draws');
  endTurn(s);
  ok(s.turn === 2 && s.players[0].maxEnergy === 2 && s.players[0].hand.length === 5, 'turn 2 grows');
}

// --- playing a creature lights a lantern; swift can attack, others cannot ---
{
  const s = freshGame();
  s.players[0].energy = 9; s.players[0].maxEnergy = 9;
  s.players[0].hand = ['ember-0', 'ember-2']; // Cinder Imp (swift), Coal Hound
  ok(canPlay(s, 0, 0), 'imp playable');
  const res = playCard(s, 0, 0, 1);
  ok(res.ok && s.lanterns === 1, 'playing lights a lantern');
  ok(s.players[0].lanes[1].ready, 'swift ready immediately');
  const atk = attack(s, 0, 1, { side: 1, hero: true });
  ok(atk.ok && s.players[1].hp === RIVALS[3].hp - 2, 'swift hits face for 2');
  playCard(s, 0, 0, 0);
  ok(!s.players[0].lanes[0].ready, 'non-swift has summoning sickness');
  ok(!attack(s, 0, 0, { side: 1, hero: true }).ok, 'sick creature cannot attack');
}

// --- the sixth lantern flares: 1 to every creature, lanterns reset ---
{
  const s = freshGame();
  s.players[0].energy = 9;
  s.players[0].hand = ['glass-3', 'glass-3', 'glass-3', 'glass-3', 'glass-3', 'glass-3'];
  // Refraction x6, but hand cap/draws interfere; place fragile creatures first.
  s.players[0].hand = ['ember-0'];
  playCard(s, 0, 0, 0); // 2/1 imp, lantern 1
  s.lanterns = 5;
  s.players[0].hand = ['glass-3'];
  s.players[0].energy = 9;
  const res = playCard(s, 0, 0, null); // sixth lantern
  ok(res.flared, 'sixth card flares');
  ok(s.lanterns === 0, 'lanterns reset after flare');
  ok(s.players[0].lanes[0] === null, 'flare kills the 2/1 imp');
  ok(s.stats.flares === 1, 'flare counted');
}

// --- guard must be attacked first; venom kills; shield absorbs; drain heals ---
{
  const s = freshGame();
  s.players[0].energy = 9;
  s.players[0].hand = ['ember-7']; // Furnace Knight 6/5
  playCard(s, 0, 0, 0);
  s.players[0].lanes[0].ready = true;
  s.players[1].lanes[2] = {
    cardId: 'thorn-10', name: 'Elder Treant', suit: 'thorn', atk: 7, hp: 10, maxHp: 10,
    keywords: ['guard'], text: '', ready: true, shieldUp: false, frozen: 0,
  };
  const targets = legalAttackTargets(s, 0);
  ok(targets.length === 1 && targets[0].lane === 2, 'only the guard is targetable');
  ok(!attack(s, 0, 0, { side: 1, hero: true }).ok, 'cannot go face past guard');
  const res = attack(s, 0, 0, { side: 1, lane: 2 });
  ok(res.ok && s.players[1].lanes[2].hp === 4, 'guard takes 6');
  ok(s.players[0].lanes[0] === null, 'attacker dies to 7 back-swing');
}
{
  const s = freshGame();
  s.players[0].energy = 9;
  s.players[0].hand = ['bone-2']; // Crypt Hound 3/2 venom
  playCard(s, 0, 0, 0);
  s.players[0].lanes[0].ready = true;
  s.players[1].lanes[0] = {
    cardId: 'thorn-11', name: 'Heartwood Colossus', suit: 'thorn', atk: 10, hp: 12, maxHp: 12,
    keywords: ['splash'], text: '', ready: true, shieldUp: false, frozen: 0,
  };
  attack(s, 0, 0, { side: 1, lane: 0 });
  ok(s.players[1].lanes[0] === null, 'venom destroys the 12-health colossus');
}
{
  const s = freshGame();
  s.players[0].energy = 9;
  s.players[0].hand = ['star-3']; // Starfall, 3 damage any
  s.players[1].lanes[1] = {
    cardId: 'glass-6', name: 'Crystal Golem', suit: 'glass', atk: 5, hp: 7, maxHp: 7,
    keywords: ['shield'], text: '', ready: true, shieldUp: true, frozen: 0,
  };
  playCard(s, 0, 0, { side: 1, lane: 1 });
  ok(s.players[1].lanes[1].hp === 7 && !s.players[1].lanes[1].shieldUp, 'shield absorbs the spell');
}
{
  const s = freshGame();
  s.players[0].hp = 20;
  s.players[0].energy = 9;
  s.players[0].hand = ['ember-10']; // Cinder Phoenix 7/7 swift drain
  playCard(s, 0, 0, 2);
  attack(s, 0, 2, { side: 1, hero: true });
  ok(s.players[0].hp === 27, 'drain heals for damage dealt');
}

// --- freeze skips an attack; fatigue; lethal sets winner ---
{
  const s = freshGame();
  s.players[1].lanes[0] = {
    cardId: 'ember-7', name: 'Furnace Knight', suit: 'ember', atk: 6, hp: 5, maxHp: 5,
    keywords: [], text: '', ready: true, shieldUp: false, frozen: 0,
  };
  s.players[0].energy = 9;
  s.players[0].hand = ['tide-3']; // Fog Lantern: freeze + draw
  playCard(s, 0, 0, { side: 1, lane: 0 });
  endTurn(s); // rival turn starts: frozen creature stays unready
  ok(!s.players[1].lanes[0].ready, 'frozen creature cannot attack');
  endTurn(s); endTurn(s);
  ok(s.players[1].lanes[0].ready, 'thaws the turn after');
}
{
  const s = freshGame();
  s.players[1].hp = 3;
  s.players[0].energy = 9;
  s.players[0].hand = ['star-3'];
  playCard(s, 0, 0, { side: 1, hero: true });
  ok(s.winner === 0, 'lethal spell wins the duel');
}

// --- relic hooks ---
{
  const s = freshGame(9, { maxHp: 4, heroShield: 6, startHand: 1, flareAt: 7 });
  ok(s.players[0].maxHp === 34 && s.players[0].shield === 6, 'relic health+shield');
  ok(s.players[0].hand.length === 5, 'relic extra card');
  ok(s.flareAt === 7, 'second wick raises flare to 7');
  for (let i = 0; i < 6; i++) ok(!lightLantern(s, 0), `no flare at ${i + 1}/7`);
  ok(lightLantern(s, 0), 'flare at 7 with second wick');
}

// --- AI takes legal turns and bot duels always finish ---
{
  let totalTurns = 0; let totalFlares = 0; let firstWins = 0;
  const N = 240;
  for (let i = 0; i < N; i++) {
    const a = RIVALS[i % RIVALS.length];
    const b = RIVALS[(i * 3 + 1) % RIVALS.length];
    const r = botDuel(1000 + i * 17, a, b);
    ok(r.winner === 0 || r.winner === 1, `bot duel ${i} has a winner`);
    totalTurns += r.turns; totalFlares += r.flares;
    if (r.winner === 0) firstWins += 1;
  }
  console.log(`bot duels: ${N}, avg turns ${(totalTurns / N).toFixed(1)}, avg flares ${(totalFlares / N).toFixed(1)}, first-player wins ${firstWins}/${N}`);
  ok(totalTurns / N > 4 && totalTurns / N < 30, 'duel length sane');
  ok(totalFlares / N >= 1, 'flares actually happen');
}
// Sharper rivals should beat weaker ones more often than not.
{
  let strongWins = 0; const N = 120;
  for (let i = 0; i < N; i++) {
    const r = botDuel(5000 + i * 31, RIVALS[7], RIVALS[0]);
    if (r.winner === 0) strongWins += 1;
  }
  console.log(`warden vs pip: ${strongWins}/${N} for the warden`);
  ok(strongWins > N * 0.55, 'skill gradient is real');
}
// AI turn never throws and respects energy.
{
  const rng = makeRng(123);
  const s = freshGame(123);
  for (let t = 0; t < 30 && s.winner === null; t++) {
    aiTakeTurn(s, s.active, RIVALS[4], rng);
    ok(s.players[s.active].energy >= 0, 'energy never negative');
    if (s.winner === null) endTurn(s);
  }
  ok(true, 'ai turns complete');
}

console.log(`ALL ${checks} CHECKS PASSED`);
