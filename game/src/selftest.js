// Lantern Reach - the selftest.
// Twenty-two checks that fly the real game headlessly: chart building,
// flight physics, autopilot arrival, scanning, trade, hazards and all
// three endings. Prints SELFTEST PASS only when every check holds.

import { DAY_LIMIT, DAY_SECONDS, DOCK_RANGE, PRICES, SCAN_RANGE, SCAN_SECONDS } from './config.js';
import { Game } from './game.js';
import { fakeInput } from './input.js';
import { buildChart } from './world.js';

function step(game, seconds, input) {
  const dt = 1 / 30;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) {
    game.update(dt, input || fakeInput());
  }
}

function parkBeside(game, world, gap) {
  game.ship.x = world.x + world.radius + gap;
  game.ship.y = world.y;
  game.ship.vx = 0;
  game.ship.vy = 0;
}

function surveyWorld(game, world) {
  parkBeside(game, world, 90);
  game.startScan(world);
  step(game, SCAN_SECONDS + 0.4);
}

export function runSelftest() {
  const lines = [];
  let passed = 0;
  const check = (name, ok) => {
    lines.push(`${ok ? 'ok' : 'FAIL'} - ${name}`);
    if (ok) passed++;
  };

  // The chart.
  const chart = buildChart(7);
  check('chart holds exactly seven worlds', chart.worlds.length === 7);
  check('chart holds exactly three anomalies', chart.anomalies.length === 3);
  check('chart holds Vesper Anchorage', chart.station && chart.station.name === 'Vesper Anchorage');
  const again = buildChart(7);
  const other = buildChart(8);
  check(
    'the seed deals the chart: same seed same Veil, new seed a new one',
    chart.worlds.every((w, i) => w.x === again.worlds[i].x && w.y === again.worlds[i].y)
      && chart.worlds.some((w, i) => w.x !== other.worlds[i].x || w.y !== other.worlds[i].y),
  );

  // The ship at berth.
  const g = new Game(7, null);
  check('ship starts berthed by the Anchorage, tanks full', g.mode === 'title' && g.fuel === 100 && Math.hypot(g.ship.x - chart.station.x, g.ship.y - chart.station.y) < 200);
  g.mode = 'flight';

  // Flight physics.
  const thrustInput = fakeInput();
  thrustInput.keys.add('w');
  const speedBefore = Math.hypot(g.ship.vx, g.ship.vy);
  step(g, 0.5, thrustInput);
  check('thrust builds speed and burns fuel', Math.hypot(g.ship.vx, g.ship.vy) > speedBefore + 10 && g.fuel < 100);
  const fastSpeed = Math.hypot(g.ship.vx, g.ship.vy);
  step(g, 1.5);
  check('drag bleeds speed with the drive off', Math.hypot(g.ship.vx, g.ship.vy) < fastSpeed);

  // Autopilot.
  const g2 = new Game(7, null);
  g2.mode = 'flight';
  const target = g2.chart.worlds[1];
  const d0 = Math.hypot(target.x - g2.ship.x, target.y - g2.ship.y);
  g2.setCourseToWorld(target);
  step(g2, 3);
  const d1 = Math.hypot(target.x - g2.ship.x, target.y - g2.ship.y);
  check('autopilot closes on its world', d1 < d0 - 100);
  step(g2, 45);
  const dArr = Math.hypot(target.x - g2.ship.x, target.y - g2.ship.y);
  check('autopilot arrives inside scan range and lets go', g2.target === null && dArr <= SCAN_RANGE);

  // Surveying.
  const g3 = new Game(7, null);
  g3.mode = 'flight';
  const w0 = g3.chart.worlds[0];
  parkBeside(g3, w0, 90);
  check('scan starts inside range', g3.startScan(w0) === true);
  step(g3, SCAN_SECONDS + 0.4);
  check('a held scan charts the world', w0.surveyed === true);
  check('survey banks the world data value', g3.data === w0.value);
  check('a charted world refuses a second scan', g3.startScan(w0) === false);

  // Trade at the Anchorage.
  const creditsBefore = g3.credits;
  g3.ship.x = g3.chart.station.x;
  g3.ship.y = g3.chart.station.y - DOCK_RANGE + 30;
  g3.ship.vx = 0;
  g3.ship.vy = 0;
  const dockInput = fakeInput();
  dockInput.pressed.add('e');
  g3.update(1 / 30, dockInput);
  check('docking sells the banked data', g3.mode === 'docked' && g3.data === 0 && g3.credits === creditsBefore + w0.value);
  g3.fuel = 50;
  const creditsAtDock = g3.credits;
  g3.buyFuel();
  check('fuel is bought at the listed price', g3.fuel === 60 && g3.credits === creditsAtDock - Math.round(10 * PRICES.fuelPerUnit));
  g3.hull = 50;
  const creditsAtYard = g3.credits;
  g3.buyRepair();
  check('repairs are bought at the listed price', g3.hull === 60 && g3.credits === creditsAtYard - Math.round(10 * PRICES.repairPerUnit));

  // Anomalies.
  const g4 = new Game(7, null);
  g4.mode = 'flight';
  g4.fuel = 50;
  const cache = g4.chart.anomalies.find((a) => a.kind === 'fuel');
  g4.ship.x = cache.x;
  g4.ship.y = cache.y;
  step(g4, 0.2);
  check('flying through an anomaly claims its bonus', cache.claimed === true && g4.fuel === 80);

  // The clock.
  const g5 = new Game(7, null);
  g5.mode = 'flight';
  step(g5, DAY_SECONDS + 1);
  check('the day counter turns over', g5.day === 2);

  // The three endings.
  const g6 = new Game(7, null);
  g6.mode = 'flight';
  const cinder = g6.chart.worlds[0];
  g6.hull = 0.4;
  g6.ship.x = cinder.x + cinder.radius + 20;
  g6.ship.y = cinder.y;
  step(g6, 1.2);
  check('a burned-out hull is a wreck', g6.mode === 'lost' && g6.loseReason === 'wrecked');

  const g7 = new Game(7, null);
  g7.mode = 'flight';
  g7.fuel = 0;
  g7.ship.x = 200;
  g7.ship.y = 200;
  g7.ship.vx = 0;
  g7.ship.vy = 0;
  step(g7, 0.2);
  check('dry tanks far from port leave her stranded', g7.mode === 'lost' && g7.loseReason === 'stranded');

  const g8 = new Game(7, null);
  g8.mode = 'flight';
  g8.dayTime = DAY_LIMIT * DAY_SECONDS - 0.5;
  step(g8, 1);
  check('the eighth sunset recalls the ship', g8.mode === 'lost' && g8.loseReason === 'recalled');

  const g9 = new Game(7, null);
  g9.mode = 'flight';
  for (const w of g9.chart.worlds) surveyWorld(g9, w);
  check('charting all seven worlds wins the game', g9.mode === 'won' && g9.surveyedCount === 7);

  const total = lines.length;
  const summary = passed === total ? `SELFTEST PASS ${passed}/${total}` : `SELFTEST FAIL ${passed}/${total}`;
  return { passed, total, summary, lines };
}
