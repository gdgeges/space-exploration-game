// Lantern Reach - chart building.
// Turns a seed into the Ember Veil: seven worlds, three anomalies, the
// Vesper Anchorage and three depths of starfield, all placed for good
// routes - near enough to chain, far enough that fuel is a decision.

import { ANOMALY_DEFS, CHART_H, CHART_W, STATION, WORLD_DEFS } from './config.js';
import { Rng } from './random.js';

function placeOnChart(rng, gx, gy, jitter) {
  return {
    x: gx * CHART_W + rng.range(-jitter, jitter),
    y: gy * CHART_H + rng.range(-jitter, jitter),
  };
}

export function buildChart(seed) {
  const rng = new Rng(seed);

  const worlds = WORLD_DEFS.map((def) => {
    const p = placeOnChart(rng, def.gx, def.gy, 90);
    return {
      ...def,
      x: p.x,
      y: p.y,
      surveyed: false,
      tollPaid: false,
      scanProgress: 0,
      seedPhase: rng.range(0, Math.PI * 2),
    };
  });

  const anomalies = ANOMALY_DEFS.map((def) => {
    const p = placeOnChart(rng, def.gx, def.gy, 120);
    return { ...def, x: p.x, y: p.y, claimed: false, phase: rng.range(0, Math.PI * 2) };
  });

  const sp = placeOnChart(rng, STATION.gx, STATION.gy, 40);
  const station = { ...STATION, x: sp.x, y: sp.y };

  // Three parallax star layers, denser far away and smaller there.
  const starLayers = [0.25, 0.5, 1].map((parallax, layer) => {
    const count = [240, 170, 110][layer];
    const stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng.range(0, CHART_W),
        y: rng.range(0, CHART_H),
        r: rng.range(0.6, layer === 2 ? 2.2 : 1.4),
        tw: rng.range(0, Math.PI * 2),
        bright: rng.range(0.35, 1),
      });
    }
    return { parallax, stars };
  });

  // Soft nebula washes, fixed hues of ember and violet.
  const nebulae = [];
  const hues = [
    [242, 140, 75],
    [154, 106, 224],
    [70, 120, 180],
    [194, 69, 45],
  ];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: rng.range(0, CHART_W),
      y: rng.range(0, CHART_H),
      r: rng.range(340, 760),
      color: hues[i % hues.length],
      alpha: rng.range(0.05, 0.11),
    });
  }

  return { seed, worlds, anomalies, station, starLayers, nebulae };
}

export function worldById(chart, id) {
  return chart.worlds.find((w) => w.id === id) || null;
}

export function nearestWorld(chart, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const w of chart.worlds) {
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < bestD) {
      bestD = d;
      best = w;
    }
  }
  return { world: best, distance: bestD };
}
