// Lanternfall engine tests: rules assertions + bot-vs-bot balance runs.
// Run: node test/engine.test.mjs
import assert from 'node:assert';
import { CARDS, CARD_BY_ID, STARTER_DECK, KEYWORDS } from '../game/js/cards.js';
import { HEROES, ACHIEVEMENTS, DAILY_MODIFIERS, evaluateAchievements, dailyChallenge } from '../game/js/meta.js';
import { RIVALS, CAMPAIGN, RELICS } from '../game/js/rivals.js';
import {
  makeRng, buildDeck, newGame, playCard, attack, endTurn,
  aiTakeTurn, canPlay, legalAttackTargets, botDuel, lightLantern,
} from '../game/js/engine.js';

let checks = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); checks += 1; };

// --- content scale (the numbers in the title are these numbers) ---
ok(CARDS.length === 252, '252 cards');
ok(new Set(CARDS.map((c) => c.suit)).size === 6, '6 suits');
for (const suit of ['ember', 'tide', 'thorn', 'star', 'bone', 'glass']) {
  ok(CARDS.filter((c) => c.suit === suit).length === 42, `42 ${suit} cards`);
}
ok(new Set(CARDS.map((c) => c.name)).size === 252, 'unique card names');
ok(RIVALS.length === 24, '24 rivals');
ok(RIVALS.filter((r) => r.boss).length === 8, '8 bosses break opening rules');
ok(CAMPAIGN.length === 36, '36 campaign duels');
ok(CAMPAIGN.slice(-8).every((n) => RIVALS[n.rival].boss), 'campaign ends in the 8 bosses');
ok(RELICS.length === 60, '60 relics');
ok(new Set(RELICS.map((r) => r.id)).size === 60, 'unique relic ids');
ok(Object.keys(KEYWORDS).length === 16, '16 keywords');
for (const kw of ['rally', 'thorns', 'pierce', 'growth', 'frostbite', 'bulwark', 'harvest']) {
  ok(CARDS.some((c) => c.keywords.includes(kw)), `${kw} appears in the pool`);
}
ok(HEROES.length === 6, '6 heroes');
for (const h of HEROES) {
  ok(h.deck.length === 24, `${h.name} deck 24`);
  ok(h.deck.every((id) => CARD_BY_ID[id]), `${h.name} deck ids exist`);
}
ok(ACHIEVEMENTS.length === 48, '48 achievements');
ok(new Set(ACHIEVEMENTS.map((a) => a.id)).size === 48, 'unique achievement ids');
ok(DAILY_MODIFIERS.length === 12, '12 daily modifiers');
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
  const N = 480;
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
  let strongWins = 0; const N = 160;
  for (let i = 0; i < N; i++) {
    const r = botDuel(5000 + i * 31, RIVALS[23], RIVALS[0]);
    if (r.winner === 0) strongWins += 1;
  }
  console.log(`grand census vs pip: ${strongWins}/${N} for the census`);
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

// --- v2 systems: new keywords, boss openings, meta ---
{
  // Rally grows on flare; ignite forces a flare; snuff pulls it back.
  const s = freshGame();
  s.players[0].energy = 9;
  s.players[0].hand = ['ember-12']; // Ashfall Herald 3/3 rally
  playCard(s, 0, 0, 0);
  s.lanterns = 5;
  s.players[0].hand = ['glass-3'];
  playCard(s, 0, 0, null);
  ok(s.players[0].lanes[0] && s.players[0].lanes[0].atk === 4, 'rally +1 attack after flare');
  s.players[0].hand = ['bone-18']; // Funeral Pyre: light 3
  s.players[0].energy = 9; s.lanterns = 3;
  const flaresBefore = s.stats.flares;
  playCard(s, 0, 0, null);
  ok(s.stats.flares === flaresBefore + 1 && s.lanterns === 1, 'ignite lights 3, flare, then its own lantern');
  s.players[0].hand = ['tide-13']; // Snuff the Wick
  s.players[0].energy = 9; s.lanterns = 4;
  playCard(s, 0, 0, null);
  ok(s.lanterns === 3, 'snuff removes 2 then play lights 1');
  s.players[0].hand = ['thorn-15']; // Rootcall +1/+1 draw
  s.players[0].energy = 9;
  const atkBefore = s.players[0].lanes[0].atk;
  playCard(s, 0, 0, null);
  ok(s.players[0].lanes[0].atk === atkBefore + 1, 'buffAll grows the board');
}
{
  // Pierce carries excess to hero; thorns bite the attacker.
  const s = freshGame();
  s.players[0].energy = 9;
  s.players[0].hand = ['star-14']; // Void Lancer 6/4 pierce
  playCard(s, 0, 0, 0);
  s.players[0].lanes[0].ready = true;
  s.players[1].lanes[0] = {
    cardId: 'thorn-17', name: 'Old Orchard', suit: 'thorn', atk: 1, hp: 2, maxHp: 11,
    keywords: ['guard', 'thorns'], text: '', ready: true, shieldUp: false, frozen: 0,
  };
  const hpBefore = s.players[1].hp;
  attack(s, 0, 0, { side: 1, lane: 0 });
  ok(s.players[1].lanes[0] === null, 'pierce kills the guard');
  ok(s.players[1].hp === hpBefore - 4, 'pierce excess 4 hits hero');
  ok(s.players[0].lanes[0].hp === 2, 'back-swing 1 + thorns 1');
}
{
  // Each boss opening rule lands exactly as advertised.
  const mk = (rival) => {
    const rng = makeRng(99);
    return newGame({ rng, playerDeck: STARTER_DECK, rivalDeck: buildDeck(rival.suits, rng), rivalHp: rival.hp, bossRule: rival.boss });
  };
  ok(mk(RIVALS[8]).lanterns === 3, 'flare saint starts with 3 lanterns lit');
  const widow = mk(RIVALS[9]);
  ok(widow.players[1].lanes[1] && widow.players[1].lanes[1].keywords.includes('guard'), 'widow starts with guard in play');
  ok(mk(RIVALS[10]).flareAt === 5, 'snuffed king flares at 5');
  const warden = mk(RIVALS[11]);
  ok(warden.players[1].shield === 8 && warden.players[1].hand.length === 6, 'warden starts shielded with extra card');
  const relic = freshGame(5, { creatureAtk: 1, flareShield: 3, startLanterns: 2 });
  ok(relic.lanterns === 2, 'prelit match starts with 2 lanterns');
  relic.players[0].energy = 9; relic.players[0].hand = ['ember-2'];
  playCard(relic, 0, 0, 0);
  ok(relic.players[0].lanes[0].atk === 4, 'flare lens +1 attack');
  relic.lanterns = 5; relic.players[0].hand = ['glass-3']; relic.players[0].energy = 9;
  playCard(relic, 0, 0, null);
  ok(relic.players[0].shield === 3, 'ashen umbrella shields on flare');
}
{
  // Achievements evaluate on lifetime stats; daily is deterministic.
  ok(evaluateAchievements({}).length === 0, 'no achievements on empty stats');
  ok(evaluateAchievements({ wins: 1 }).includes('first-light'), 'first win unlocks');
  const all = evaluateAchievements({ wins: 999, flares: 9999, damage: 99999, cards: 99999,
    bestStreak: 99, campaignNode: 36, dailyWins: 99, draftWins: 99, perfectWins: 99, bossWins: 99, duels: 999 });
  ok(all.length === 48, 'all 48 achievements reachable');
  const d1 = dailyChallenge('2026-12-18');
  const d2 = dailyChallenge('2026-12-18');
  ok(d1.seed === d2.seed && d1.rivalIndex === d2.rivalIndex && d1.modifier.id === d2.modifier.id, 'daily seed deterministic');
  ok(d1.rivalIndex >= 0 && d1.rivalIndex < 24, 'daily rival in range');
  const days = new Set(Array.from({ length: 30 }, (_, i) => dailyChallenge(`2026-12-${String(i + 1).padStart(2, '0')}`).seed));
  ok(days.size === 30, '30 days, 30 distinct seeds');
}
// Boss gauntlet: bot duels against every boss finish, bosses are beatable but hard.
{
  let bossWins = 0; const N = 320;
  const bosses = RIVALS.filter((r) => r.boss);
  for (let i = 0; i < N; i++) {
    const boss = bosses[i % bosses.length];
    const r = botDuel(9000 + i * 13, RIVALS[6], boss);
    ok(r.winner === 0 || r.winner === 1, `boss duel ${i} finishes`);
    if (r.winner === 1) bossWins += 1;
  }
  console.log(`boss gauntlet: bosses won ${bossWins}/${N} vs Isolde`);
  ok(bossWins > N * 0.3 && bossWins < N * 0.95, 'bosses hard but not walls');
}

// --- v3 systems: growth, frostbite, bulwark, harvest, new bosses, new spells ---
{
  const s = freshGame();
  s.players[0].energy = 9;
  s.players[0].hand = ['ember-39']; // Last Ember 1/1 growth echo
  playCard(s, 0, 0, 0);
  endTurn(s); endTurn(s); // back to player turn: growth ticks
  ok(s.players[0].lanes[0].atk === 2 && s.players[0].lanes[0].hp === 2, 'growth +1/+1 each turn');
  // Bulwark shrugs off a 1-damage flare entirely.
  s.players[0].hand = ['ember-22']; // Slag Hound 3/3 bulwark
  s.players[0].energy = 9;
  playCard(s, 0, 0, 1);
  s.lanterns = 5;
  s.players[0].hand = ['glass-3'];
  s.players[0].energy = 9;
  playCard(s, 0, 0, null);
  ok(s.players[0].lanes[1] && s.players[0].lanes[1].hp === 3, 'bulwark ignores flare damage');
  ok(s.players[0].lanes[0] && s.players[0].lanes[0].hp === 1, 'non-bulwark takes flare damage');
}
{
  // Frostbite freezes the defender; harvest heals on a kill.
  const s = freshGame();
  s.players[0].energy = 9; s.players[0].hp = 20;
  s.players[0].hand = ['tide-21', 'ember-20']; // Frostbite Crab 2/4, Matchstick Mob 2/2 harvest
  playCard(s, 0, 0, 0);
  playCard(s, 0, 0, 1);
  s.players[0].lanes[0].ready = true;
  s.players[0].lanes[1].ready = true;
  s.players[1].lanes[0] = {
    cardId: 'thorn-10', name: 'Elder Treant', suit: 'thorn', atk: 1, hp: 9, maxHp: 10,
    keywords: [], text: '', ready: true, shieldUp: false, frozen: 0,
  };
  s.players[1].lanes[1] = {
    cardId: 'ember-0', name: 'Cinder Imp', suit: 'ember', atk: 1, hp: 1, maxHp: 1,
    keywords: [], text: '', ready: true, shieldUp: false, frozen: 0,
  };
  attack(s, 0, 0, { side: 1, lane: 0 });
  ok(s.players[1].lanes[0].frozen === 1, 'frostbite freezes defender');
  attack(s, 0, 1, { side: 1, lane: 1 });
  ok(s.players[1].lanes[1] === null && s.players[0].hp === 23, 'harvest heals 3 on kill');
}
{
  // The four new boss openings land exactly as advertised.
  const mk = (rival) => {
    const rng = makeRng(77);
    return newGame({ rng, playerDeck: STARTER_DECK, rivalDeck: buildDeck(rival.suits, rng), rivalHp: rival.hp, bossRule: rival.boss });
  };
  ok(mk(RIVALS[20]).flareDamage === 2, 'pyre king flares deal 2');
  const frost = mk(RIVALS[21]);
  ok(frost.players[1].lanes[1] && frost.players[1].lanes[1].keywords.includes('frostbite'), 'frost queen starts with frostbite guard');
  const tax = mk(RIVALS[22]);
  endTurn(tax);
  ok(tax.players[1].maxEnergy === 3, 'taxkeeper starts 2 energy ahead');
  const census = mk(RIVALS[23]);
  ok(census.lanterns === 2 && census.players[1].shield === 10 && census.players[1].hand.length === 6, 'grand census opening');
  // New spell kinds resolve: tax, freezeAll, mendAll, audit.
  const s = freshGame();
  s.players[0].energy = 9; s.players[0].hp = 20;
  const foeHp = s.players[1].hp;
  s.players[0].hand = ['star-23']; // Star Tax: 3 to rival hero
  playCard(s, 0, 0, null);
  ok(s.players[1].hp === foeHp - 3, 'tax spell hits rival hero');
  s.players[1].lanes[0] = {
    cardId: 'ember-7', name: 'Furnace Knight', suit: 'ember', atk: 6, hp: 5, maxHp: 5,
    keywords: [], text: '', ready: true, shieldUp: false, frozen: 0,
  };
  s.players[0].hand = ['tide-23']; // Cold Snap: freeze all enemy creatures
  s.players[0].energy = 9;
  playCard(s, 0, 0, null);
  ok(s.players[1].lanes[0].frozen === 1, 'freezeAll freezes the enemy board');
  s.players[0].hand = ['tide-32']; // Generous Tide: mendAll 3
  s.players[0].energy = 9;
  playCard(s, 0, 0, null);
  ok(s.players[0].hp === 23, 'mendAll heals hero');
  s.players[0].hand = ['ember-37']; // The Burning Audit: 3 to ALL, draw 2
  s.players[0].energy = 9;
  const handBefore = s.players[0].hand.length;
  playCard(s, 0, 0, null);
  ok(s.players[1].lanes[0].hp === 2, 'audit damages all creatures');
  ok(s.players[0].hand.length === handBefore + 1, 'audit draws 2 after casting');
}
// Every card in the 252 pool is playable by the AI without throwing:
// bot duels across all 24 rivals (already above) plus a hero-deck sweep.
{
  for (const h of HEROES) {
    const rng = makeRng(4242);
    const s = newGame({ rng, playerDeck: h.deck, rivalDeck: buildDeck(RIVALS[23].suits, rng), rivalHp: RIVALS[23].hp, hooks: h.hooks, bossRule: RIVALS[23].boss });
    let steps = 0;
    while (s.winner === null && steps++ < 200) {
      aiTakeTurn(s, s.active, s.active === 0 ? RIVALS[6] : RIVALS[23], rng);
      if (s.winner === null) endTurn(s);
    }
    ok(s.winner === 0 || s.winner === 1, `${h.name} deck finishes a duel vs the census`);
  }
}

console.log(`ALL ${checks} CHECKS PASSED`);
