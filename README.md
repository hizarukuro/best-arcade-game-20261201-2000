# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/hizarukuro/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/hizarukuro/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Deep Haul** — a dusk-sea trawler arcade game. Steer the boat, dive the net on its rope, and scoop fish in three depth bands: the deeper a fish swims, the more it pays (10 / 25 / 50, and 150 for a rare golden fish). Surface with a loaded net to bank the haul bonus — but every jellyfish that touches the net tears it, and three torn nets end the day. Waves climb every 35 seconds: more fish, faster fish, more jellies. One rule learned in ten seconds; the deep water is where the score and the danger both live.

The game is plain static files under `game/` (no build step, no network), drawn and simulated in vanilla JavaScript split by job: `sea.js` runs the world, `draw.js` paints it, `controls.js` reads keyboard and mouse, `sound.js` synthesizes the WebAudio sounds, and `scenes.js` replays seeded games for the screenshots.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
# hand the entry in with: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built with make.fun — referral code c23ct4sn

---

<sub>Entered on [make.fun](https://make.fun/?ref=c23ct4sn&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
