// Lantern Reach - boot and the frame loop.
// Reads the page query (?seed=, ?shot=, ?selftest=1), builds the game,
// translates clicks into courses, and runs a fixed-step simulation so
// play, shots and the selftest all see the same deterministic world.

import { VIEW_H, VIEW_W } from './config.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { runSelftest } from './selftest.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');
const selftest = params.get('selftest') === '1';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const quiet = Boolean(shotName) || selftest;
const sound = new Sound(!quiet);
const game = new Game(seed, sound);
const input = new Input();
if (!quiet) input.attach(canvas);
window.__game = game;

function handleClicks() {
  if (game.mode !== 'flight' || game.showChart) return;
  for (const click of input.clicks) {
    const wx = click.x + game.camera.x;
    const wy = click.y + game.camera.y;
    const st = game.chart.station;
    if (Math.hypot(st.x - wx, st.y - wy) <= st.radius + 34) {
      game.setCourseToStation();
      continue;
    }
    for (const w of game.chart.worlds) {
      if (Math.hypot(w.x - wx, w.y - wy) <= w.radius + 30) {
        game.setCourseToWorld(w);
        break;
      }
    }
  }
}

if (selftest) {
  const result = runSelftest();
  const out = document.getElementById('selftest-output');
  out.textContent = [...result.lines, result.summary].join('\n');
  document.title = result.summary;
  render(ctx, game, 0);
  window.__SELFTEST__ = result.summary;
} else if (shotName) {
  stageShot(game, shotName);
  // A few frozen frames at a fixed clock: the render is deterministic.
  for (let i = 0; i < 3; i++) render(ctx, game, 1.25);
  window.__SHOT_READY = true;
} else {
  window.addEventListener('pointerdown', () => sound.unlock(), { once: true });
  window.addEventListener('keydown', () => sound.unlock(), { once: true });
  let last = performance.now();
  let acc = 0;
  const STEP = 1000 / 60;
  const frame = (now) => {
    acc += Math.min(250, now - last);
    last = now;
    while (acc >= STEP) {
      handleClicks();
      game.update(STEP / 1000, input);
      input.endFrame();
      acc -= STEP;
    }
    render(ctx, game, now / 1000);
    window.requestAnimationFrame(frame);
  };
  window.requestAnimationFrame(frame);
}
