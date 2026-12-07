# space-exploration-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/gdgeges/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/gdgeges/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Lantern Reach** - a space exploration game in plain static files. You fly the survey ship SS Lantern across the Ember Veil, a seeded star chart of seven original worlds - Cinderwash, Pale Choir, Verdant Hollow, The Tollkeeper, Hollow Light, Rust Field and Quiet Ember - plus three anomalies and one patient space station, Vesper Anchorage. Thrust and drift by hand, or click a world and let the autopilot's arrival steering settle you into scan range. Hold a survey scan to chart each world and bank its data, sell the data at the Anchorage, and spend the credits on fuel and hull plate. Heat off Cinderwash and the grit of the Rust Field eat careless hulls, the Tollkeeper takes a toll, and the whole chart must be finished inside eight days: run dry and you drift, burn up and you wreck, dawdle and you are recalled. Chart all seven worlds to win.

The game is `game/` - open `game/index.html` in a desktop browser and play with keyboard and mouse, no build step and no network. `game/src/` splits the work by job: `config.js` (tuning and the worlds), `random.js` (the seeded rng), `world.js` (chart building), `input.js`, `audio.js` (synthesized WebAudio), `game.js` (the simulation), `render.js`, `shots.js` (screenshot staging) and `selftest.js` (a 22-check headless playtest, open `game/index.html?selftest=1&seed=7`). `main.ts` hands the entry in: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored library in `vendor/`.

## Run it

```sh
node serve.ts --port 8099
```

then open http://localhost:8099 in a desktop browser. Fly with W / A / D or the arrow keys, click a world for autopilot, E to scan or dock, M for the full chart.

---

<sub>Entered on [make.fun](https://make.fun/?ref=gdgeges&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
