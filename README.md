# LANTERNFALL — the 6th card anyone plays burns every creature alive: 252 cards, 8 rule-breaking bosses among 24 keepers, 36-duel campaign, 60 relics, 6 heroes, 48 achievements, 7 modes

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Frrostless/lanternfall-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Frrostless/lanternfall-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

LANTERNFALL is a lane-duelling card game: every card either duelist plays lights one shared lantern, and the sixth lantern flares the table for 1 damage to every creature — so the cheapest card on the table is a weapon, and playing into a flare is a gift. It holds 252 cards in 6 suits with 16 keywords (Rally grows on flares, Growth swells every turn, Frostbite freezes what it bites, Bulwark shrugs off hits, Harvest heals on kills), 24 rival keepers of whom 8 are bosses that break the opening rules (pre-lit lanterns, a Guard already in play, a flare at 5 lanterns, shield plus an extra card, flares that deal 2, a Frostbite Guard, a 2-energy head start, and the Grand Census), a 36-duel campaign with 60 relics, 6 playable heroes with their own decks and passives, a daily seeded challenge, 48 achievements, and 7 modes.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

## How it plays

- Three lanes, one creature per lane per side. Guard creatures must be attacked first; Swift creatures attack the turn they land; Venom, Drain, Splash, Shield, Echo, Kindle, Freeze, Rally, Thorns, Pierce, Growth, Frostbite, Bulwark and Harvest bend every trade. Ignite, Snuff and Tax spells move the lantern count itself.
- Energy grows by 1 each turn to 9. Click a card, then a glowing lane or target; click a ready creature, then what it attacks. Keys 1–9 select cards, Enter ends the turn.
- Modes: Campaign (36 duels ending in the 8 bosses, relic and card rewards, a deck that grows), Quick Duel against any of the 24 keepers, Daily Seed (same rival and rule twist for everyone each day), Draft (24 picks from the 252, then a 7-duel ladder), Boss Rush (all 8 bosses back to back), Sealed (random 24-card deck, 7-duel ladder), and Endless Ladder. Pick 1 of 6 heroes, each with a 24-card deck and a passive; 48 achievements track flares survived, bosses broken and roads lit.
- The rival AI reads the lantern count: sharp keepers hold cheap cards rather than flare their own fragile board, and rush a flare onto yours.

## Verify it

```sh
node test/engine.test.mjs        # rule assertions + bot duels (counts printed)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=zdvp762r&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
