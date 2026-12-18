// Rendering helpers: card faces, heroes, the lantern track.
// Suit colour + shape + name together, never text alone.

import { SUITS, KEYWORDS } from './cards.js';

export function suitStyle(suit) {
  const s = SUITS[suit];
  return `--suit:${s.color};--suit-deep:${s.deep}`;
}

export function suitIcon(suit, size = 52) {
  const s = SUITS[suit];
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="${s.glyph}" fill="#fff7e0" stroke="rgba(0,0,0,.35)" stroke-width="0.7"/></svg>`;
}

export function keywordLine(keywords) {
  if (!keywords.length) return '';
  return `<div class="kw">${keywords.join(' · ')}</div>`;
}

// A card in hand / collection / draft. opts: {cls, data, small}
export function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const stats = card.type === 'creature'
    ? `<div class="stats"><div class="badge atk">${card.atk}</div><div class="badge hp">${card.hp}</div></div>`
    : '';
  return `<div class="card ${card.type} ${opts.small ? 'small' : ''} ${opts.cls || ''}" style="${suitStyle(card.suit)}" ${opts.data || ''} title="${card.name} — ${card.text}">
    <div class="suit-band">${suit.name}</div>
    <div class="cost">${card.cost}</div>
    <div class="art">${suitIcon(card.suit)}</div>
    <div class="name">${card.name}</div>
    ${keywordLine(card.keywords)}
    <div class="text">${card.text}</div>
    ${stats}
  </div>`;
}

// A creature standing in a lane, with current (possibly damaged) stats.
export function creatureHtml(creature, opts = {}) {
  const suit = SUITS[creature.suit];
  const hurt = creature.hp < creature.maxHp ? ' hurt' : '';
  const frozen = creature.frozen > 0 ? ' frozen' : '';
  const shield = creature.shieldUp ? ' ⛨' : '';
  return `<div class="card creature ${opts.cls || ''}${frozen}" style="${suitStyle(creature.suit)}" ${opts.data || ''} title="${creature.name} — ${creature.text}${creature.frozen > 0 ? ' Frozen.' : ''}">
    <div class="suit-band">${suit.name}${shield}</div>
    <div class="art">${suitIcon(creature.suit)}</div>
    <div class="name">${creature.name}</div>
    ${keywordLine(creature.keywords)}
    <div class="text">${creature.frozen > 0 ? '❄ Frozen' : creature.text}</div>
    <div class="stats"><div class="badge atk">${creature.atk}</div><div class="badge hp${hurt}">${creature.hp}</div></div>
  </div>`;
}

export function cardBackHtml(cls = '') {
  return `<div class="card back ${cls}"><div class="lantern-mark">✦</div></div>`;
}

export function heroHtml(player, name, title, hue, opts = {}) {
  const pips = Array.from({ length: 9 }, (_, i) =>
    `<div class="pip ${i < player.energy ? 'full' : ''}"></div>`).join('');
  const shield = player.shield > 0 ? `<div class="shield-pill">⛨ ${player.shield}</div>` : '';
  return `<div class="hero ${opts.cls || ''}" ${opts.data || ''}>
    <div class="portrait" style="background:radial-gradient(circle at 35% 30%, ${hue}, #14384a 130%)">${opts.icon || '✦'}</div>
    <div class="who"><b>${name}</b><span>${title}</span></div>
    <div class="life">${player.hp}<small>/${player.maxHp}</small></div>
    ${shield}
    <div class="energy" title="Energy">${pips}<span>${player.energy}/${player.maxEnergy}</span></div>
    <div class="deck-count">Deck ${player.deck.length}</div>
  </div>`;
}

export function lanternTrackHtml(lanterns, flareAt) {
  const lamps = Array.from({ length: flareAt }, (_, i) => {
    const lit = i < lanterns ? ' lit' : '';
    const next = i === lanterns && lanterns === flareAt - 1 ? ' next' : '';
    return `<div class="lantern${lit}${next}">✦</div>`;
  }).join('');
  const warn = lanterns === flareAt - 1
    ? '<span class="label" style="color:var(--bad)">next card flares!</span>'
    : `<span class="label">${lanterns}/${flareAt} lanterns</span>`;
  return `<div class="lantern-track"><span class="label">Flare</span>${lamps}${warn}</div>`;
}

export function keywordHelpHtml() {
  return Object.entries(KEYWORDS)
    .map(([k, v]) => `<div><b style="color:var(--brass);text-transform:capitalize">${k}</b> — ${v.split('—')[1].trim()}</div>`)
    .join('');
}
