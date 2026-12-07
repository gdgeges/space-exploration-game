// Lantern Reach - screenshot staging.
// Each shot is a real scene of the game, set up through the game's own
// code paths (teleport, set course, scan) at seed 7 and then frozen, so
// the maker's screenshots are honest renders of the shipped game.

import { SCAN_SECONDS } from './config.js';
import { fakeInput } from './input.js';
import { worldById } from './world.js';

function step(game, seconds) {
  const input = fakeInput();
  const dt = 1 / 30;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) game.update(dt, input);
}

function parkBeside(game, world, gap) {
  game.ship.x = world.x + world.radius + gap;
  game.ship.y = world.y;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.ship.angle = Math.PI;
  game.updateCamera();
}

function surveyWorld(game, world) {
  parkBeside(game, world, 90);
  game.startScan(world);
  // The scan needs SCAN_SECONDS of held position; step a margin past it.
  step(game, SCAN_SECONDS + 0.4);
}

export function stageShot(game, name) {
  game.showChart = false;
  if (name === 'cover') {
    // Title over a living scene: the Lantern holding off Verdant Hollow.
    const hollow = worldById(game.chart, 'verdant-hollow');
    parkBeside(game, hollow, 300);
    game.ship.angle = -0.5;
    game.addLog('Vesper Anchorage confirms the charter: seven worlds, eight days.');
    game.addLog('First mark on the chart: Verdant Hollow, dead ahead.');
    game.updateCamera();
    return;
  }
  game.mode = 'flight';
  if (name === 'flight') {
    // Close approach on Verdant Hollow: the world fills the right of
    // the frame, the Lantern rides her course line toward it.
    const hollow = worldById(game.chart, 'verdant-hollow');
    game.ship.x = hollow.x - 430;
    game.ship.y = hollow.y + 130;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.setCourseToWorld(hollow);
    step(game, 1.2); // autopilot spools up; the drive flame is lit
    game.updateCamera();
    return;
  }
  if (name === 'survey') {
    const choir = worldById(game.chart, 'pale-choir');
    surveyWorld(game, choir);
    parkBeside(game, choir, 120);
    game.addLog('Holding off Pale Choir. The ice is still singing.');
    game.updateCamera();
    return;
  }
  if (name === 'victory') {
    for (const w of game.chart.worlds) surveyWorld(game, w);
    game.updateCamera();
    return;
  }
  // Unknown shot name: fall back to the cover staging.
  stageShot(game, 'cover');
}
