// Lanternfall controller: screens, duel interaction, campaign/draft/endless
// modes, keyboard play, and seeded screenshot states (?shot=table|title|win|loss).

import { CARDS, CARD_BY_ID, SUITS, STARTER_DECK } from './cards.js';
import { RIVALS, CAMPAIGN, RELICS } from './rivals.js';
import { HEROES, ACHIEVEMENTS, evaluateAchievements, dailyChallenge } from './meta.js';
import {
  makeRng, shuffle, buildDeck, newGame, playCard, attack, endTurn,
  aiTakeTurn, canPlay, targetKind, legalAttackTargets,
} from './engine.js';
import { cardHtml, creatureHtml, cardBackHtml, heroHtml, lanternTrackHtml, keywordHelpHtml, suitIcon } from './ui.js';
import { sfx, setMuted, isMuted } from './audio.js';

const app = document.getElementById('app');
const fx = document.getElementById('fx-layer');
const params = new URLSearchParams(location.search);
const rng = makeRng(Number(params.get('seed')) || (Date.now() % 2147483647));

const G = {
  screen: 'title',
  duel: null,          // {state, rival, mode, place, streak}
  selectedHand: -1,
  selectedAttacker: -1,
  busy: false,
  campaign: loadCampaign(),
  meta: loadMeta(),
  heroId: 'challenger',
  draft: null,
  collectionSuit: 'all',
  pick: null,          // {kind:'relic'|'card', options:[...]}
  lastResult: null,
};

G.heroId = G.meta.heroId || 'challenger';

function loadCampaign() {
  try {
    const raw = localStorage.getItem('lanternfall-campaign-v1');
    if (raw) return JSON.parse(raw);
  } catch { /* fresh start */ }
  return { node: 0, deck: [...STARTER_DECK], relics: [], wins: 0 };
}
function saveCampaign() {
  try { localStorage.setItem('lanternfall-campaign-v1', JSON.stringify(G.campaign)); } catch { /* private mode */ }
}
function loadMeta() {
  try {
    const raw = localStorage.getItem('lanternfall-meta-v2');
    if (raw) return JSON.parse(raw);
  } catch { /* fresh start */ }
  return {
    unlocked: [], heroId: 'challenger',
    stats: { duels: 0, wins: 0, flares: 0, damage: 0, cards: 0, bestStreak: 0,
      streak: 0, campaignNode: 0, dailyWins: 0, draftWins: 0, perfectWins: 0, bossWins: 0 },
  };
}
function saveMeta() {
  try { localStorage.setItem('lanternfall-meta-v2', JSON.stringify(G.meta)); } catch { /* private mode */ }
}
function currentHero() { return HEROES.find((h) => h.id === G.heroId) || HEROES[0]; }
function todayStr() { return new Date().toISOString().slice(0, 10); }
function hooksFromRelics(relicIds) {
  const hooks = {};
  for (const id of relicIds) {
    const relic = RELICS.find((r) => r.id === id);
    if (!relic) continue;
    for (const [k, v] of Object.entries(relic.hook)) {
      hooks[k] = k === 'flareAt' ? v : (hooks[k] || 0) + v;
    }
  }
  return hooks;
}

// ---------- fx ----------
function floatText(anchorEl, text, cls = '') {
  if (!anchorEl) return;
  const r = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `float-num ${cls}`;
  el.textContent = text;
  el.style.left = `${r.left + r.width / 2 - 20}px`;
  el.style.top = `${r.top - 6}px`;
  fx.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}
function flareFlash() {
  const el = document.createElement('div');
  el.className = 'flare-flash';
  fx.appendChild(el);
  setTimeout(() => el.remove(), 950);
  sfx.flare();
}
function confetti() {
  const colors = ['#f2c14e', '#e4572e', '#2ec4b6', '#8b5cf6', '#57cc7a'];
  for (let i = 0; i < 70; i++) {
    const el = document.createElement('div');
    el.className = 'confetti';
    el.style.left = `${rng() * 100}vw`;
    el.style.background = colors[i % colors.length];
    el.style.animationDuration = `${1.8 + rng() * 1.6}s`;
    el.style.animationDelay = `${rng() * 0.7}s`;
    fx.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }
}

// ---------- duel setup ----------
function startDuel({ rival, mode, playerDeck, relics = [], bonusHp = 0, place = '', streak = 0, extraHooks = {} }) {
  const hooks = hooksFromRelics(relics);
  for (const src of [currentHero().hooks, extraHooks]) {
    for (const [k, v] of Object.entries(src)) {
      hooks[k] = k === 'flareAt' ? v : (hooks[k] || 0) + v;
    }
  }
  const state = newGame({
    rng,
    playerDeck,
    rivalDeck: buildDeck(rival.suits, rng),
    rivalHp: rival.hp + bonusHp,
    hooks,
    bossRule: rival.boss || null,
  });
  G.duel = { state, rival, mode, place, streak, relics, playerDeck };
  G.selectedHand = -1;
  G.selectedAttacker = -1;
  G.screen = 'duel';
  sfx.draw();
  render();
}

function duelFinished() {
  const { state, mode, rival } = G.duel;
  const won = state.winner === 0;
  G.lastResult = {
    won, mode, rival,
    turns: state.turn, flares: state.stats.flares,
    damage: state.stats.damageDealt[0], cards: state.cardsPlayed[0],
    hpLeft: Math.max(0, state.players[0].hp),
  };
  if (won) { sfx.win(); confetti(); } else sfx.lose();
  if (!G.duel.countedMeta) {
    G.duel.countedMeta = true;
    const st = G.meta.stats;
    st.duels += 1;
    st.flares += state.stats.flares;
    st.damage += state.stats.damageDealt[0];
    st.cards += state.cardsPlayed[0];
    if (won) {
      st.wins += 1;
      st.streak += 1;
      st.bestStreak = Math.max(st.bestStreak, st.streak);
      if (mode === 'daily') st.dailyWins += 1;
      if (mode === 'draft') st.draftWins += 1;
      if (rival.boss) st.bossWins += 1;
      if (state.players[0].hp >= state.players[0].maxHp) st.perfectWins += 1;
    } else st.streak = 0;
    st.campaignNode = Math.max(st.campaignNode, G.campaign.node + (mode === 'campaign' && won ? 1 : 0));
    const nowUnlocked = evaluateAchievements(st);
    G.lastResult.newAchievements = nowUnlocked.filter((id) => !G.meta.unlocked.includes(id));
    G.meta.unlocked = nowUnlocked;
    saveMeta();
  }
  if (mode === 'campaign' && won && !G.duel.counted) {
    G.duel.counted = true;
    G.campaign.node = Math.min(G.campaign.node + 1, CAMPAIGN.length);
    G.campaign.wins += 1;
    saveCampaign();
  }
  G.screen = 'end';
  render();
}

function afterAction(before) {
  const { state } = G.duel;
  render();
  const foeEl = document.querySelector('[data-hero="foe"]');
  const meEl = document.querySelector('[data-hero="me"]');
  if (state.players[1].hp < before.foeHp) floatText(foeEl, `-${before.foeHp - state.players[1].hp}`);
  if (state.players[0].hp < before.meHp) floatText(meEl, `-${before.meHp - state.players[0].hp}`);
  if (state.stats.flares > before.flares) flareFlash();
  if (state.winner !== null) {
    G.busy = true;
    setTimeout(() => { G.busy = false; duelFinished(); }, 1100);
  }
}
function snapshot() {
  const s = G.duel.state;
  return { foeHp: s.players[1].hp, meHp: s.players[0].hp, flares: s.stats.flares };
}

// ---------- duel interaction ----------
function onHandCard(index) {
  const { state } = G.duel;
  if (G.busy || state.active !== 0 || state.winner !== null) return;
  if (!canPlay(state, 0, index)) { sfx.error(); return; }
  const card = CARD_BY_ID[state.players[0].hand[index]];
  G.selectedAttacker = -1;
  if (targetKind(card) === 'none') {
    const before = snapshot();
    const res = playCard(state, 0, index, null);
    if (res.ok) { sfx.spell(); if (res.flared) sfx.lantern(6); else sfx.lantern(state.lanterns); }
    G.selectedHand = -1;
    afterAction(before);
  } else {
    G.selectedHand = G.selectedHand === index ? -1 : index;
    sfx.click();
    render();
  }
}

function onLane(side, lane) {
  const { state } = G.duel;
  if (G.busy || state.active !== 0 || state.winner !== null) return;
  // Playing a selected card into / at this lane.
  if (G.selectedHand >= 0) {
    const card = CARD_BY_ID[state.players[0].hand[G.selectedHand]];
    const kind = targetKind(card);
    const before = snapshot();
    let res = null;
    if (kind === 'lane' && side === 0 && !state.players[0].lanes[lane]) {
      res = playCard(state, 0, G.selectedHand, lane);
    } else if ((kind === 'enemyCreature' && side === 1 && state.players[1].lanes[lane])
      || (kind === 'ownCreature' && side === 0 && state.players[0].lanes[lane])
      || (kind === 'any' && state.players[side].lanes[lane])) {
      res = playCard(state, 0, G.selectedHand, { side, lane });
    }
    if (res && res.ok) {
      sfx.play();
      if (!res.flared) sfx.lantern(state.lanterns);
      G.selectedHand = -1;
      afterAction(before);
    } else sfx.error();
    return;
  }
  // Selecting / using an attacker.
  if (side === 0) {
    const c = state.players[0].lanes[lane];
    if (c && c.ready && c.atk > 0) {
      G.selectedAttacker = G.selectedAttacker === lane ? -1 : lane;
      sfx.click();
      render();
    }
    return;
  }
  if (G.selectedAttacker >= 0) {
    const before = snapshot();
    const res = attack(state, 0, G.selectedAttacker, { side: 1, lane });
    if (res.ok) { sfx.attack(); G.selectedAttacker = -1; afterAction(before); }
    else sfx.error();
  }
}

function onHero(side) {
  const { state } = G.duel;
  if (G.busy || state.active !== 0 || state.winner !== null) return;
  const before = snapshot();
  if (G.selectedHand >= 0) {
    const card = CARD_BY_ID[state.players[0].hand[G.selectedHand]];
    if (targetKind(card) === 'any') {
      const res = playCard(state, 0, G.selectedHand, { side, hero: true });
      if (res.ok) { sfx.spell(); G.selectedHand = -1; afterAction(before); return; }
    }
    sfx.error();
    return;
  }
  if (side === 1 && G.selectedAttacker >= 0) {
    const res = attack(state, 0, G.selectedAttacker, { side: 1, hero: true });
    if (res.ok) { sfx.attack(); G.selectedAttacker = -1; afterAction(before); }
    else sfx.error();
  }
}

function onEndTurn() {
  const { state, rival } = G.duel;
  if (G.busy || state.active !== 0 || state.winner !== null) return;
  G.selectedHand = -1;
  G.selectedAttacker = -1;
  endTurn(state);
  G.busy = true;
  render();
  setTimeout(() => {
    const before = snapshot();
    const events = aiTakeTurn(state, 1, rival, rng);
    if (events.some((e) => e.flared)) { /* flare fx in afterAction */ }
    if (state.winner === null) endTurn(state);
    G.busy = false;
    sfx.draw();
    afterAction(before);
  }, 750);
}

// ---------- screens ----------
function titleScreen() {
  const fanIds = ['ember-41', 'glass-41', 'star-41', 'thorn-41', 'bone-41', 'tide-41'];
  const fan = fanIds.map((id, i) =>
    `<div style="transform:rotate(${(i - 2.5) * 7}deg) translateY(${Math.abs(i - 2.5) * 9}px)">${cardHtml(CARD_BY_ID[id], { small: true })}</div>`).join('');
  const daily = dailyChallenge(todayStr());
  const dailyRival = RIVALS[daily.rivalIndex];
  const heroes = HEROES.map((h) =>
    `<button class="hero-pick ${G.heroId === h.id ? 'on' : ''}" data-action="hero" data-id="${h.id}" title="${h.passive}">${h.name}</button>`).join('');
  return `<div class="screen title-screen">
    <h1 class="logo">✦ LANTERNFALL ✦</h1>
    <p class="governance">Every card either duelist plays lights one <b>shared lantern</b> —
      the <b>6th card anyone plays burns every creature alive</b>. So the cheapest card
      on the table is a weapon, and <b>8 of the 24 keepers break the opening rules</b>.</p>
    <div class="count-chips">
      <div class="chip">252 <span>cards</span></div>
      <div class="chip">16 <span>keywords</span></div>
      <div class="chip">24 <span>keepers · 8 bosses</span></div>
      <div class="chip">36 <span>campaign duels</span></div>
      <div class="chip">60 <span>relics</span></div>
      <div class="chip">48 <span>achievements</span></div>
      <div class="chip">6 <span>heroes</span></div>
      <div class="chip">7 <span>modes</span></div>
    </div>
    <div class="hero-row"><span class="hint">Play as:</span>${heroes}
      <span class="hint">${currentHero().passive}</span></div>
    <div class="mode-grid">
      <button class="mode-card" data-action="campaign"><span class="big">🗺️</span><h3>Campaign</h3>
        <p>Climb the 36-duel road through 8 rule-breaking bosses. Win relics and cards; your deck grows. ${G.campaign.node > 0 ? `Progress: duel ${Math.min(G.campaign.node + 1, 36)}/36.` : ''}</p></button>
      <button class="mode-card" data-action="quick"><span class="big">⚔️</span><h3>Quick Duel</h3>
        <p>Pick any of the 24 lantern-keepers — 8 bosses included — and duel now.</p></button>
      <button class="mode-card" data-action="daily"><span class="big">📅</span><h3>Daily Seed</h3>
        <p>Today (${daily.date}): <b>${dailyRival.name}</b>. ${daily.modifier.name} — ${daily.modifier.text}</p></button>
      <button class="mode-card" data-action="draft"><span class="big">🃏</span><h3>Draft</h3>
        <p>Draft 24 cards from the 252, one pick of three at a time, then climb a 7-duel ladder.</p></button>
      <button class="mode-card" data-action="bossrush"><span class="big">👑</span><h3>Boss Rush</h3>
        <p>All 8 rule-breaking bosses, back to back. One deck, no mercy, double flares and frozen openings included.</p></button>
      <button class="mode-card" data-action="sealed"><span class="big">🎲</span><h3>Sealed</h3>
        <p>Open a random 24-card deck from the 252 and climb a 7-duel ladder with whatever fate dealt you.</p></button>
      <button class="mode-card" data-action="endless"><span class="big">♾️</span><h3>Endless Ladder</h3>
        <p>Keep winning and the 24 keepers keep getting stronger. How long is your streak?</p></button>
      <button class="mode-card" data-action="achievements"><span class="big">🏆</span><h3>Achievements</h3>
        <p>${G.meta.unlocked.length}/48 unlocked. Flares survived, bosses broken, roads lit.</p></button>
    </div>
    <div class="menu-row">
      <button class="btn ghost" data-action="collection">Card Collection (252)</button>
      <button class="btn ghost" data-action="help">How to Play</button>
      <button class="btn ghost" data-action="mute">${isMuted() ? '🔇 Sound Off' : '🔊 Sound On'}</button>
    </div>
    <div class="title-fan">${fan}</div>
  </div>`;
}

function achievementsScreen() {
  const items = ACHIEVEMENTS.map((a) => {
    const on = G.meta.unlocked.includes(a.id);
    const cur = Math.min(G.meta.stats[a.metric] || 0, a.goal);
    return `<div class="ach ${on ? 'on' : ''}"><span class="ach-icon">${on ? '🏆' : '🔒'}</span>
      <div><b>${a.name}</b><p>${a.text}</p><small>${cur}/${a.goal}</small></div></div>`;
  }).join('');
  return `<div class="screen" style="justify-content:flex-start">
    <h1 class="logo" style="font-size:46px">Achievements — ${G.meta.unlocked.length}/48</h1>
    <div class="ach-grid">${items}</div>
    <div class="menu-row"><button class="btn ghost" data-action="title">Back</button></div>
  </div>`;
}

function helpScreen() {
  return `<div class="screen"><div class="panel">
    <h2>How to Play</h2>
    <p>Reduce the rival keeper from their life total to <b>0</b> before they do the same to you.
    You gain 1 energy each turn (up to 9) and draw a card. Click a card in hand, then click a
    glowing lane or target. Click a ready creature (green glow), then click what it attacks.
    A <b>Guard</b> creature must be attacked before anything behind it.</p>
    <ul>
      <li><b>The lantern rule:</b> every card played lights a shared lantern. At six, the table
      <b>flares</b>: every creature takes 1 damage and the lanterns go dark. Time your cheap
      cards to flare a fragile enemy board — or hold them so you do not flare your own.</li>
      <li>Creatures cannot attack the turn they are played unless they have <b>Swift</b>.
      <b>Rally</b> creatures grow when the table flares, <b>Thorns</b> bite attackers back,
      and <b>Pierce</b> carries excess damage into the hero.</li>
      <li>8 of the 24 keepers are <b>bosses who break the opening rules</b>: pre-lit lanterns,
      a Guard already in play, a flare at 5 lanterns, shield plus an extra card, flares that
      deal 2, a Frostbite Guard, a 2-energy head start, or the Grand Census itself.</li>
      <li><b>Growth</b> creatures swell each turn, <b>Frostbite</b> freezes what it bites,
      <b>Bulwark</b> shrugs off 1 damage from every hit, and <b>Harvest</b> heals you when it kills.</li>
      <li>Six <b>heroes</b> bring their own 24-card decks and passives; the <b>Daily Seed</b>
      deals everyone the same rival and rule twist each day; 48 <b>achievements</b> track it all.
      Seven modes: Campaign, Quick Duel, Daily Seed, Draft, Boss Rush, Sealed, Endless.</li>
      <li>Keys: <kbd>1</kbd>–<kbd>9</kbd> select a card, <kbd>Enter</kbd> end turn, <kbd>Esc</kbd> cancel.</li>
    </ul>
    <div class="kw-grid">${keywordHelpHtml()}</div>
    <div class="menu-row"><button class="btn" data-action="title">Back</button></div>
  </div></div>`;
}

function rivalsScreen() {
  const cards = RIVALS.map((r, i) => `
    <button class="mode-card" data-action="duel-rival" data-i="${i}">
      <span class="big" style="color:${r.hue}">✦</span>
      <h3>${r.name}</h3>
      <p><i>${r.title}</i><br>♥ ${r.hp} · ${r.suits.map((s) => SUITS[s].name).join(' + ')}<br>“${r.taunt}”${r.boss ? `<br><b style="color:var(--bad)">${r.boss.text}</b>` : ''}</p>
    </button>`).join('');
  return `<div class="screen">
    <h1 class="logo" style="font-size:52px">Choose Your Keeper</h1>
    <p class="governance">Twenty-four rivals, twenty-four temperaments. Eight are bosses who break the opening rules.</p>
    <div class="mode-grid">${cards}</div>
    <div class="menu-row"><button class="btn ghost" data-action="title">Back</button></div>
  </div>`;
}

function campaignScreen() {
  const c = G.campaign;
  const nodes = CAMPAIGN.map((node, i) => {
    const cls = i < c.node ? 'done' : i === c.node ? 'current' : '';
    const icon = i < c.node ? '✓' : i === CAMPAIGN.length - 1 ? '✦' : '🕯️';
    return `${i ? '<div class="road-link"></div>' : ''}<div class="node ${cls}" title="${node.place} — ${RIVALS[node.rival].name}">${icon}<small>${i + 1}</small></div>`;
  }).join('');
  const done = c.node >= CAMPAIGN.length;
  const next = done ? null : CAMPAIGN[c.node];
  const rival = next ? RIVALS[next.rival] : null;
  const relics = c.relics.map((id) => `<span class="relic-tag">✦ ${RELICS.find((r) => r.id === id).name}</span>`).join(' ');
  return `<div class="screen">
    <h1 class="logo" style="font-size:52px">The Lantern Road</h1>
    <p class="governance">36 duels, 6 acts, 8 rule-breaking bosses, one final census. ${done ? 'You have lit them all.' : `Next: <b>${next.place}</b> — ${rival.name}, ${rival.title} (♥ ${rival.hp + next.bonusHp}).`}</p>
    <div class="road">${nodes}</div>
    <p class="hint">Deck: ${c.deck.length} cards · Relics: ${c.relics.length}/60 · Duels won: ${c.wins}</p>
    <div class="relic-row" style="justify-content:center;margin-top:8px">${relics || '<span class="hint">No relics yet — win a duel to claim one.</span>'}</div>
    <div class="menu-row">
      ${done ? '' : `<button class="btn" data-action="campaign-duel">Duel ${c.node + 1}: ${next.place}</button>`}
      <button class="btn ghost" data-action="campaign-reset">Restart Campaign</button>
      <button class="btn ghost" data-action="title">Back</button>
    </div>
  </div>`;
}

function draftScreen() {
  const d = G.draft;
  const picks = d.options.map((id) =>
    cardHtml(CARD_BY_ID[id], { data: `data-action="draft-pick" data-id="${id}"` })).join('');
  const suitCounts = {};
  for (const id of d.picked) suitCounts[CARD_BY_ID[id].suit] = (suitCounts[CARD_BY_ID[id].suit] || 0) + 1;
  const summary = Object.entries(suitCounts).map(([s, n]) => `${SUITS[s].name} ×${n}`).join(' · ') || 'nothing yet';
  return `<div class="screen">
    <h1 class="logo" style="font-size:52px">Draft — Pick ${d.picked.length + 1} of 24</h1>
    <p class="governance">Take one card. Then climb a 7-duel ladder with what you built. Drafted so far: <b>${summary}</b></p>
    <div class="pick-row">${picks}</div>
    <div class="menu-row"><button class="btn ghost" data-action="title">Abandon Draft</button></div>
  </div>`;
}

function pickScreen() {
  const p = G.pick;
  if (p.kind === 'relic') {
    const options = p.options.map((id) => {
      const r = RELICS.find((x) => x.id === id);
      return `<button class="relic-pick" data-action="pick-relic" data-id="${id}">
        <span class="icon">✦</span><h3>${r.name}</h3><p>${r.text}</p></button>`;
    }).join('');
    return `<div class="screen">
      <h1 class="logo" style="font-size:52px">Claim a Relic</h1>
      <p class="governance">One of 60 relics joins your campaign for good. Choose well.</p>
      <div class="pick-row">${options}</div></div>`;
  }
  const options = p.options.map((id) =>
    cardHtml(CARD_BY_ID[id], { data: `data-action="pick-card" data-id="${id}"` })).join('');
  return `<div class="screen">
    <h1 class="logo" style="font-size:52px">Add a Card</h1>
    <p class="governance">One card joins your campaign deck (${G.campaign.deck.length} cards and growing).</p>
    <div class="pick-row">${options}</div></div>`;
}

function collectionScreen() {
  const suits = ['all', ...Object.keys(SUITS)];
  const filters = suits.map((s) =>
    `<button class="filter-btn ${G.collectionSuit === s ? 'on' : ''}" data-action="filter" data-suit="${s}">${s === 'all' ? 'All 252' : SUITS[s].name}</button>`).join('');
  const cards = CARDS
    .filter((c) => G.collectionSuit === 'all' || c.suit === G.collectionSuit)
    .map((c) => cardHtml(c, { small: true })).join('');
  return `<div class="screen" style="justify-content:flex-start">
    <h1 class="logo" style="font-size:46px">The 252 Cards</h1>
    <div class="filter-row" style="margin-top:12px">${filters}</div>
    <div class="collection">${cards}</div>
    <div class="menu-row"><button class="btn ghost" data-action="title">Back</button></div>
  </div>`;
}

function duelScreen() {
  const { state, rival, mode, place, streak, relics } = G.duel;
  const me = state.players[0];
  const foe = state.players[1];
  const myTurn = state.active === 0 && state.winner === null && !G.busy;

  const selectedCard = G.selectedHand >= 0 ? CARD_BY_ID[me.hand[G.selectedHand]] : null;
  const selKind = selectedCard ? targetKind(selectedCard) : null;
  const attackTargets = G.selectedAttacker >= 0 ? legalAttackTargets(state, 0) : [];

  const laneCell = (side, lane) => {
    const c = state.players[side].lanes[lane];
    let cls = '';
    if (selKind === 'lane' && side === 0 && !c) cls = 'lane-choice';
    if (c && selKind === 'enemyCreature' && side === 1) cls = 'targetable';
    if (c && selKind === 'ownCreature' && side === 0) cls = 'lane-choice';
    if (c && selKind === 'any') cls = 'targetable';
    if (c && side === 1 && attackTargets.some((t) => t.lane === lane)) cls = 'targetable';
    if (c && side === 0 && myTurn && c.ready && c.atk > 0 && G.selectedHand < 0) cls += ' ready-glow';
    if (c && side === 0 && G.selectedAttacker === lane) cls += ' selected';
    const inner = c
      ? creatureHtml(c, { cls, data: `data-action="lane" data-side="${side}" data-lane="${lane}"` })
      : `<div class="slot ${cls}" data-action="lane" data-side="${side}" data-lane="${lane}">${selKind === 'lane' && side === 0 ? 'play here' : `lane ${lane + 1}`}</div>`;
    return `<div class="lane-cell">${inner}</div>`;
  };

  const foeHeroCls = (selKind === 'any' || attackTargets.some((t) => t.hero)) ? 'targetable' : '';
  const meHeroCls = selKind === 'any' ? 'targetable' : '';
  const oppHand = foe.hand.map(() => cardBackHtml()).join('');
  const hand = me.hand.map((id, i) => {
    const card = CARD_BY_ID[id];
    const playable = myTurn && canPlay(state, 0, i);
    const cls = `${playable ? 'playable' : 'unplayable'} ${G.selectedHand === i ? 'selected' : ''}`;
    return cardHtml(card, { cls, data: `data-action="hand" data-i="${i}"` });
  }).join('');

  const log = state.log.slice(-14).map((line) =>
    `<div class="${line.startsWith('FLARE') ? 'flare-line' : ''}">${line}</div>`).join('');
  const relicTags = (relics || []).map((id) =>
    `<span class="relic-tag">✦ ${RELICS.find((r) => r.id === id).name}</span>`).join('');
  const modeLabel = mode === 'campaign' ? `Campaign · ${place}`
    : mode === 'draft' ? `Draft Ladder · Duel ${streak + 1}/7`
    : mode === 'bossrush' ? `Boss Rush · Boss ${streak + 1}/8`
    : mode === 'sealed' ? `Sealed Ladder · Duel ${streak + 1}/7`
    : mode === 'endless' ? `Endless Ladder · Streak ${streak}`
    : mode === 'daily' ? `Daily Seed · ${place}`
    : 'Quick Duel';
  const banner = state.winner !== null ? (state.winner === 0 ? 'Victory!' : 'Defeat')
    : G.busy ? `${rival.name} is thinking…`
    : myTurn ? 'Your turn' : 'Rival turn';
  const hint = selectedCard
    ? (selKind === 'lane' ? `Choose a lane for ${selectedCard.name}.`
      : `Choose a target for ${selectedCard.name}. <kbd>Esc</kbd> cancels.`)
    : G.selectedAttacker >= 0 ? 'Choose what it attacks. Guard creatures must be attacked first.'
    : 'Click a card to play it. Click a glowing creature to attack. Every card lights a lantern.';

  return `<div class="duel">
    <div class="table">
      <div class="hero-row">
        ${heroHtml(foe, rival.name, rival.title, rival.hue, { cls: foeHeroCls, data: 'data-action="hero" data-side="1" data-hero="foe"', icon: '✦' })}
        <div class="opp-hand">${oppHand}</div>
      </div>
      <div class="lanes">${[0, 1, 2].map((l) => laneCell(1, l)).join('')}</div>
      ${lanternTrackHtml(state.lanterns, state.flareAt)}
      <div class="lanes">${[0, 1, 2].map((l) => laneCell(0, l)).join('')}</div>
      <div class="hero-row">
        ${heroHtml(me, `You, ${currentHero().name}`, currentHero().title, '#f2c14e', { cls: meHeroCls, data: 'data-action="hero" data-side="0" data-hero="me"', icon: '🕯️' })}
        <div class="deck-count" style="margin-left:auto">${modeLabel} · Turn ${state.turn}</div>
      </div>
      <div class="hand">${hand || '<div class="hint">Your hand is empty.</div>'}</div>
    </div>
    <aside class="side">
      <div class="turn-banner">${banner}<span class="sub">“${rival.taunt}”</span></div>
      <button class="btn" data-action="end-turn" ${myTurn ? '' : 'disabled'}>End Turn ⏎</button>
      <div class="hint">${hint}</div>
      ${relicTags ? `<h3>Relics</h3><div class="relic-row">${relicTags}</div>` : ''}
      <h3>Duel Log</h3>
      <div class="log">${log}</div>
      <button class="btn ghost" data-action="concede">Concede</button>
    </aside>
  </div>`;
}

function endScreen() {
  const r = G.lastResult;
  const fan = ['ember-41', 'star-41', 'glass-41'].map((id) => cardHtml(CARD_BY_ID[id], { small: true })).join('');
  const newAch = (r.newAchievements || []).map((id) => {
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    return a ? `<div class="chip">🏆 ${a.name}</div>` : '';
  }).join('');
  let nextButtons = '';
  if (r.mode === 'campaign') {
    nextButtons = r.won
      ? `<button class="btn" data-action="campaign-reward">Claim Your Reward</button>`
      : `<button class="btn" data-action="campaign">Back to the Road</button>`;
  } else if (r.mode === 'draft') {
    nextButtons = r.won && G.duel.streak < 6
      ? `<button class="btn" data-action="draft-next">Next Ladder Duel</button>`
      : `<button class="btn" data-action="draft">Draft Again</button>`;
  } else if (r.mode === 'bossrush') {
    nextButtons = r.won && G.duel.streak < 7
      ? `<button class="btn" data-action="bossrush-next">Next Boss (${G.duel.streak + 2}/8)</button>`
      : `<button class="btn" data-action="bossrush">Boss Rush Again</button>`;
  } else if (r.mode === 'sealed') {
    nextButtons = r.won && G.duel.streak < 6
      ? `<button class="btn" data-action="sealed-next">Next Sealed Duel</button>`
      : `<button class="btn" data-action="sealed">Open a New Sealed Deck</button>`;
  } else if (r.mode === 'endless') {
    nextButtons = r.won
      ? `<button class="btn" data-action="endless-next">Streak ${G.duel.streak + 1} — Keep Going</button>`
      : `<button class="btn" data-action="endless">New Ladder</button>`;
  } else if (r.mode === 'daily') {
    nextButtons = `<button class="btn" data-action="daily">Retry Today's Seed</button>`;
  } else {
    nextButtons = `<button class="btn" data-action="quick">Duel Again</button>`;
  }
  return `<div class="screen end-screen">
    <div class="end-title ${r.won ? 'win' : 'lose'}">${r.won ? '✦ VICTORY ✦' : 'THE LIGHT FADES'}</div>
    <p class="governance">${r.won
      ? `${r.rival.name} bows and steps aside. The road brightens.`
      : `${r.rival.name} keeps the lantern — this time. Shuffle up and return.`}</p>
    <div class="end-stats">
      <div class="stat-box"><b>${r.turns}</b><span>turns</span></div>
      <div class="stat-box"><b>${r.flares}</b><span>flares</span></div>
      <div class="stat-box"><b>${r.damage}</b><span>damage dealt</span></div>
      <div class="stat-box"><b>${r.cards}</b><span>cards played</span></div>
      <div class="stat-box"><b>${r.hpLeft}</b><span>health left</span></div>
    </div>
    ${newAch ? `<div class="count-chips">${newAch}</div>` : ''}
    <div class="title-fan" style="height:150px">${fan}</div>
    <div class="menu-row">${nextButtons}<button class="btn ghost" data-action="title">Title Screen</button></div>
  </div>`;
}

function render() {
  const screens = {
    title: titleScreen, help: helpScreen, rivals: rivalsScreen,
    campaign: campaignScreen, draft: draftScreen, pick: pickScreen,
    collection: collectionScreen, duel: duelScreen, end: endScreen,
    achievements: achievementsScreen,
  };
  app.innerHTML = (screens[G.screen] || titleScreen)();
  const log = app.querySelector('.log');
  if (log) log.scrollTop = log.scrollHeight;
}

// ---------- mode flows ----------
function startCampaignDuel() {
  const node = CAMPAIGN[G.campaign.node];
  startDuel({
    rival: RIVALS[node.rival], mode: 'campaign', place: node.place,
    playerDeck: G.campaign.deck, relics: G.campaign.relics, bonusHp: node.bonusHp,
  });
}
function campaignReward() {
  const unowned = RELICS.filter((r) => !G.campaign.relics.includes(r.id));
  if (unowned.length && G.campaign.node < CAMPAIGN.length) {
    G.pick = { kind: 'relic', options: shuffle(unowned, rng).slice(0, 3).map((r) => r.id) };
  } else {
    G.pick = { kind: 'card', options: shuffle(CARDS, rng).slice(0, 3).map((c) => c.id) };
  }
  G.screen = 'pick';
  render();
}
function startDraft() {
  G.draft = { picked: [], options: draftOptions() };
  G.screen = 'draft';
  render();
}
function draftOptions() {
  return shuffle(CARDS.filter((c) => c.cost <= 7), rng).slice(0, 3).map((c) => c.id);
}
function draftLadderDuel(streak) {
  const rival = { ...RIVALS[Math.min(streak + 2, RIVALS.length - 1)] };
  const deck = [...G.draft.picked];
  const fillers = shuffle(STARTER_DECK, rng);
  while (deck.length < 24) deck.push(fillers[deck.length % fillers.length]);
  startDuel({ rival, mode: 'draft', playerDeck: deck, streak, bonusHp: streak * 2 });
}
const BOSS_RUSH = [8, 9, 10, 11, 20, 21, 22, 23];
function bossRushDuel(streak) {
  startDuel({ rival: RIVALS[BOSS_RUSH[streak]], mode: 'bossrush', playerDeck: currentHero().deck, streak });
}
function sealedDeck() {
  const pool = shuffle(CARDS.filter((c) => c.cost <= 8), rng);
  const deck = [];
  const counts = {};
  for (const c of pool) {
    if (deck.length >= 24) break;
    counts[c.id] = (counts[c.id] || 0) + 1;
    if (counts[c.id] <= 2) deck.push(c.id);
  }
  return deck;
}
function sealedDuel(streak, deck) {
  const rival = { ...RIVALS[Math.min(streak * 3 + 2, RIVALS.length - 1)] };
  startDuel({ rival, mode: 'sealed', playerDeck: deck || G.sealedDeck || sealedDeck(), streak, bonusHp: streak * 2 });
}
function endlessDuel(streak) {
  const base = RIVALS[streak % RIVALS.length];
  const rival = { ...base, hp: base.hp + Math.floor(streak / RIVALS.length) * 4 + streak, skill: Math.max(0.05, base.skill - streak * 0.02) };
  startDuel({ rival, mode: 'endless', playerDeck: currentHero().deck, streak });
}
function dailyDuel() {
  const daily = dailyChallenge(todayStr());
  startDuel({
    rival: RIVALS[daily.rivalIndex], mode: 'daily',
    playerDeck: currentHero().deck, bonusHp: daily.modifier.bonusHp,
    place: `${daily.date} · ${daily.modifier.name}`, extraHooks: daily.modifier.hooks,
  });
}

// ---------- input ----------
app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const i = Number(el.dataset.i);
  switch (action) {
    case 'title': G.screen = 'title'; render(); break;
    case 'help': G.screen = 'help'; render(); break;
    case 'collection': G.screen = 'collection'; render(); break;
    case 'filter': G.collectionSuit = el.dataset.suit; render(); break;
    case 'mute': setMuted(!isMuted()); render(); break;
    case 'campaign': G.screen = 'campaign'; render(); break;
    case 'campaign-duel': startCampaignDuel(); break;
    case 'campaign-reset':
      G.campaign = { node: 0, deck: [...STARTER_DECK], relics: [], wins: 0 };
      saveCampaign(); render(); break;
    case 'campaign-reward': campaignReward(); break;
    case 'pick-relic':
      G.campaign.relics.push(el.dataset.id);
      saveCampaign();
      G.pick = { kind: 'card', options: shuffle(CARDS, rng).slice(0, 3).map((c) => c.id) };
      render(); break;
    case 'pick-card':
      G.campaign.deck.push(el.dataset.id);
      saveCampaign();
      G.screen = 'campaign'; render(); break;
    case 'quick': G.screen = 'rivals'; render(); break;
    case 'duel-rival':
      startDuel({ rival: RIVALS[i], mode: 'quick', playerDeck: currentHero().deck }); break;
    case 'daily': dailyDuel(); break;
    case 'achievements': G.screen = 'achievements'; render(); break;
    case 'hero':
      G.heroId = el.dataset.id; G.meta.heroId = G.heroId; saveMeta(); sfx.click(); render(); break;
    case 'draft': startDraft(); break;
    case 'draft-pick': {
      G.draft.picked.push(el.dataset.id);
      sfx.play();
      if (G.draft.picked.length >= 24) draftLadderDuel(0);
      else { G.draft.options = draftOptions(); render(); }
      break;
    }
    case 'draft-next': draftLadderDuel(G.duel.streak + 1); break;
    case 'bossrush': bossRushDuel(0); break;
    case 'bossrush-next': bossRushDuel(G.duel.streak + 1); break;
    case 'sealed': G.sealedDeck = sealedDeck(); sealedDuel(0, G.sealedDeck); break;
    case 'sealed-next': sealedDuel(G.duel.streak + 1, G.sealedDeck); break;
    case 'endless': endlessDuel(0); break;
    case 'endless-next': endlessDuel(G.duel.streak + 1); break;
    case 'hand': onHandCard(i); break;
    case 'lane': onLane(Number(el.dataset.side), Number(el.dataset.lane)); break;
    case 'hero': onHero(Number(el.dataset.side)); break;
    case 'end-turn': onEndTurn(); break;
    case 'concede':
      if (G.duel && G.duel.state.winner === null) {
        G.duel.state.winner = 1;
        duelFinished();
      }
      break;
    default: break;
  }
});

document.addEventListener('keydown', (event) => {
  if (G.screen !== 'duel') return;
  if (event.key === 'Enter') onEndTurn();
  else if (event.key === 'Escape') { G.selectedHand = -1; G.selectedAttacker = -1; render(); }
  else if (/^[1-9]$/.test(event.key)) {
    const idx = Number(event.key) - 1;
    if (idx < G.duel.state.players[0].hand.length) onHandCard(idx);
  }
});

// ---------- seeded screenshot states ----------
// Real renders of the game's own screens with a seeded mid-duel position,
// the same way the kit starter stages its shots.
function stageShot(kind) {
  if (kind === 'title') { G.screen = 'title'; render(); return; }
  const rival = RIVALS[10];
  startDuel({
    rival, mode: 'campaign', place: 'The Snuffed Court',
    playerDeck: STARTER_DECK, relics: ['flare-lens', 'ashen-umbrella', 'prelit-match'],
  });
  const s = G.duel.state;
  const put = (side, lane, id, hp, ready) => {
    const card = CARD_BY_ID[id];
    s.players[side].lanes[lane] = {
      cardId: id, name: card.name, suit: card.suit, atk: card.atk,
      hp, maxHp: card.hp, keywords: [...card.keywords], text: card.text,
      ready, shieldUp: card.keywords.includes('shield'), frozen: 0, summonedThisTurn: false,
    };
  };
  put(1, 0, 'glass-13', 5, true);   // Mirror Brute 5/6 thorns shield
  put(1, 1, 'thorn-17', 8, true);   // Old Orchard 4/11 guard thorns
  put(1, 2, 'star-18', 7, true);    // Supernova Herald 7/7 rally splash
  put(0, 0, 'ember-12', 3, true);   // Ashfall Herald 3/3 rally
  put(0, 1, 'glass-16', 5, true);   // Lantern Saint 3/5 rally guard
  put(0, 2, 'star-14', 4, true);    // Void Lancer 6/4 pierce
  s.players[0].hp = 24; s.players[0].maxHp = 34; s.players[0].shield = 3;
  s.players[1].hp = 17; s.players[1].maxHp = 38;
  s.players[0].energy = 6; s.players[0].maxEnergy = 7;
  s.players[1].energy = 0; s.players[1].maxEnergy = 7;
  s.players[0].hand = ['ember-14', 'bone-18', 'tide-13', 'thorn-15', 'star-16', 'glass-19'];
  s.players[1].hand = ['glass-0', 'thorn-1', 'star-2', 'bone-3', 'tide-2'];
  s.lanterns = 4; // boss court flares at 5: next card burns the table
  s.turn = 8;
  s.log = [
    'BOSS RULE: the table flares at 5 lanterns, not 6.',
    'King of the Snuffed Court plays Old Orchard (4/11) in lane 2.',
    'You play Ashfall Herald (3/3) in lane 1 — it rallies on flares.',
    'Four lanterns lit — the next card flares the table!',
  ];
  if (kind === 'win' || kind === 'loss') {
    s.winner = kind === 'win' ? 0 : 1;
    G.lastResult = {
      won: kind === 'win', mode: 'campaign', rival,
      turns: 11, flares: 4, damage: 36, cards: 17,
      hpLeft: kind === 'win' ? 14 : 0,
    };
    G.screen = 'end';
  }
  render();
}

const shot = params.get('shot');
if (shot) stageShot(shot);
else render();
