# LANTERNFALL — the 6th card anyone plays burns every creature alive: 120 cards, 4 rule-breaking bosses among 12 keepers, 18-duel campaign, 30 relics, daily seeds, 24 achievements

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Frrostless/lanternfall-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Frrostless/lanternfall-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

LANTERNFALL is a lane-duelling card game: every card either duelist plays lights one shared lantern, and the sixth lantern flares the table for 1 damage to every creature — so the cheapest card on the table is a weapon, and playing into a flare is a gift. It holds 120 cards in 6 suits with 12 keywords (Rally grows on flares, Thorns bite back, Pierce carries through), 12 rival keepers whose last 4 are bosses that break the opening rules (pre-lit lanterns, a Guard already in play, a flare at 5 lanterns, shield plus an extra card), an 18-duel campaign with 30 relics, 3 playable heroes with their own decks and passives, a daily seeded challenge, 24 achievements, a draft mode and an endless ladder.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

## How it plays

- Three lanes, one creature per lane per side. Guard creatures must be attacked first; Swift creatures attack the turn they land; Venom, Drain, Splash, Shield, Echo, Kindle, Freeze, Rally, Thorns and Pierce bend every trade. Ignite and Snuff spells move the lantern count itself.
- Energy grows by 1 each turn to 9. Click a card, then a glowing lane or target; click a ready creature, then what it attacks. Keys 1–9 select cards, Enter ends the turn.
- Modes: Campaign (18 duels ending in the 4 bosses, relic and card rewards, a deck that grows), Quick Duel against any of the 12 keepers, Daily Seed (same rival and rule twist for everyone each day), Draft (18 picks from the 120, then a 5-duel ladder), and Endless Ladder. Pick 1 of 3 heroes, each with a 24-card deck and a passive; 24 achievements track flares survived, bosses broken and roads lit.
- The rival AI reads the lantern count: sharp keepers hold cheap cards rather than flare their own fragile board, and rush a flare onto yours.

## Verify it

```sh
node test/engine.test.mjs        # 777 rule assertions + 520 bot duels
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=zdvp762r&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
