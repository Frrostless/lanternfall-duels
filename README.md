# lanternfall-duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Frrostless/lanternfall-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Frrostless/lanternfall-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

LANTERNFALL is a lane-duelling card game: every card either duelist plays lights one shared lantern, and the sixth lantern flares the table for 1 damage to every creature — so the last cheap card is a weapon. It holds 72 cards in 6 suits, 8 rival keepers, a 12-duel campaign with 18 relics, a draft mode and an endless ladder.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

## How it plays

- Three lanes, one creature per lane per side. Guard creatures must be attacked first; Swift creatures attack the turn they land; Venom, Drain, Splash, Shield, Echo, Kindle and Freeze bend every trade.
- Energy grows by 1 each turn to 9. Click a card, then a glowing lane or target; click a ready creature, then what it attacks. Keys 1–9 select cards, Enter ends the turn.
- Modes: Campaign (12 duels, relic and card rewards, a deck that grows), Quick Duel against any of the 8 keepers, Draft (18 picks, then a 5-duel ladder), and Endless Ladder.
- The rival AI reads the lantern count: sharp keepers hold cheap cards rather than flare their own fragile board, and rush a flare onto yours.

## Verify it

```sh
node test/engine.test.mjs        # 476 rule assertions + 360 bot duels
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=zdvp762r&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
