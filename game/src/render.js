// Lantern Reach - rendering.
// Everything the player sees: parallax starfield and nebulae, gradient
// worlds with one clear silhouette each, the Anchorage, the Lantern,
// HUD, log, chart view and the title / docked / end overlays. World
// labels are culled to the viewport (with a margin) so off-screen
// worlds cost nothing and clutter nothing.

import {
  CHART_H, CHART_W, DAY_LIMIT, DOCK_RANGE, PRICES, SCAN_RANGE, SHIP, VIEW_H, VIEW_W, VICTORY_LINE,
} from './config.js';
import { clamp } from './random.js';

const FONT = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawWorldBody(ctx, w, t) {
  const [light, mid, dark] = w.colors;
  const g = ctx.createRadialGradient(
    w.x - w.radius * 0.35, w.y - w.radius * 0.35, w.radius * 0.15,
    w.x, w.y, w.radius,
  );
  g.addColorStop(0, light);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
  ctx.fill();

  // Terminator shade and a soft rim.
  ctx.fillStyle = 'rgba(4,6,18,0.28)';
  ctx.beginPath();
  ctx.arc(w.x + w.radius * 0.22, w.y + w.radius * 0.18, w.radius * 0.94, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(w.x, w.y, w.radius - 1, 0, Math.PI * 2);
  ctx.stroke();

  // Surface bands, clipped to the disc, drifting slowly with time.
  ctx.save();
  ctx.beginPath();
  ctx.arc(w.x, w.y, w.radius - 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  const drift = (t * 4 + w.seedPhase * 20) % (w.radius * 2);
  for (let i = -1; i < 3; i++) {
    const by = w.y - w.radius + i * w.radius * 0.7 + drift * 0.4;
    ctx.fillRect(w.x - w.radius, by, w.radius * 2, w.radius * 0.16);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(w.x - w.radius, w.y + w.radius * 0.3, w.radius * 2, w.radius * 0.22);
  ctx.restore();

  if (w.ring) {
    ctx.strokeStyle = 'rgba(255,233,168,0.75)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, w.radius * 1.55, w.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,233,168,0.30)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y, w.radius * 1.55, w.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawStation(ctx, st, t) {
  ctx.save();
  ctx.translate(st.x, st.y);
  // Docking ring.
  ctx.strokeStyle = 'rgba(140,220,255,0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.arc(0, 0, DOCK_RANGE, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Spokes and hub.
  ctx.rotate(t * 0.05);
  ctx.strokeStyle = '#9fb6cc';
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(st.radius + 16, 0);
    ctx.stroke();
    ctx.fillStyle = '#cfd9e6';
    ctx.fillRect(st.radius + 8, -6, 16, 12);
    ctx.restore();
  }
  ctx.rotate(-t * 0.05);
  const g = ctx.createRadialGradient(-8, -8, 4, 0, 0, st.radius);
  g.addColorStop(0, '#f4f8ff');
  g.addColorStop(0.6, '#8fa8c4');
  g.addColorStop(1, '#42536b');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, st.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, ship, t) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 12 + Math.sin(t * 41) * 4;
    const fg = ctx.createLinearGradient(-10, 0, -10 - flick, 0);
    fg.addColorStop(0, 'rgba(255,220,150,0.95)');
    fg.addColorStop(0.4, 'rgba(255,140,60,0.8)');
    fg.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-10, 5);
    ctx.lineTo(-10 - flick, 0);
    ctx.lineTo(-10, -5);
    ctx.closePath();
    ctx.fill();
  }
  const g = ctx.createLinearGradient(0, -10, 0, 10);
  g.addColorStop(0, '#f7fbff');
  g.addColorStop(0.5, '#b9c9dc');
  g.addColorStop(1, '#5d718c');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-8, 9);
  ctx.lineTo(-12, 4);
  ctx.lineTo(-12, -4);
  ctx.lineTo(-8, -9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,16,28,0.65)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(5, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAnomaly(ctx, a, t) {
  if (a.claimed) return;
  const pulse = 1 + Math.sin(t * 2.4 + a.phase) * 0.18;
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(t * 0.7 + a.phase);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = 'rgba(150,240,255,0.9)';
  ctx.fillStyle = 'rgba(150,240,255,0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(9, 0);
  ctx.lineTo(0, 13);
  ctx.lineTo(-9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = 'rgba(190,245,255,0.85)';
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(a.name, a.x, a.y - 22);
}

function drawBackdrop(ctx, chart, camX, camY, t, scale) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const n of chart.nebulae) {
    const nx = (n.x - camX * 0.4) * scale;
    const ny = (n.y - camY * 0.4) * scale;
    const nr = n.r * scale;
    if (nx + nr < 0 || ny + nr < 0 || nx - nr > VIEW_W || ny - nr > VIEW_H) continue;
    const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
    const [r, gg, b] = n.color;
    g.addColorStop(0, `rgba(${r},${gg},${b},${n.alpha})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(nx - nr, ny - nr, nr * 2, nr * 2);
  }
  for (const layer of chart.starLayers) {
    for (const s of layer.stars) {
      const sx = (s.x - camX * layer.parallax) * scale;
      const sy = (s.y - camY * layer.parallax) * scale;
      if (sx < -4 || sy < -4 || sx > VIEW_W + 4 || sy > VIEW_H + 4) continue;
      const tw = 0.65 + 0.35 * Math.sin(t * 1.7 + s.tw);
      ctx.fillStyle = `rgba(230,238,255,${(s.bright * tw).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function bar(ctx, x, y, w, h, frac, color, label, value) {
  ctx.fillStyle = 'rgba(10,16,30,0.72)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.01) {
    roundRect(ctx, x + 2, y + 2, (w - 4) * clamp(frac, 0, 1), h - 4, 3);
    ctx.fill();
  }
  ctx.fillStyle = '#e8eef7';
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${value}`, x + 8, y + h - 5);
}

function drawHud(ctx, game) {
  // Top strip.
  ctx.fillStyle = 'rgba(6,10,22,0.78)';
  ctx.fillRect(0, 0, VIEW_W, 46);
  ctx.fillStyle = '#ffd98a';
  ctx.font = `bold 17px ${SERIF}`;
  ctx.textAlign = 'left';
  ctx.fillText('SS LANTERN', 16, 29);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = '#aebdd2';
  ctx.fillText('Ember Veil survey', 128, 29);

  // Day pips.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#aebdd2';
  ctx.font = `12px ${FONT}`;
  ctx.fillText(`DAY ${game.day} OF ${DAY_LIMIT}`, 400, 20);
  for (let i = 0; i < DAY_LIMIT; i++) {
    ctx.fillStyle = i < game.day ? '#ffd98a' : 'rgba(255,217,138,0.22)';
    ctx.beginPath();
    ctx.arc(362 + i * 19, 34, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#e8eef7';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(`WORLDS CHARTED ${game.surveyedCount} / 7`, 640, 29);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd98a';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(`${Math.round(game.credits)} CREDITS`, 1090, 29);
  ctx.fillStyle = '#9fe8ff';
  ctx.fillText(`DATA ${Math.round(game.data)}`, 1252, 29);
  ctx.textAlign = 'left';

  bar(ctx, 16, VIEW_H - 58, 250, 20, game.fuel / SHIP.fuelMax, game.fuel < 25 ? '#e5533d' : '#57b6e8', 'FUEL', Math.round(game.fuel));
  bar(ctx, 16, VIEW_H - 32, 250, 20, game.hull / SHIP.hullMax, game.hull < 30 ? '#e5533d' : '#7dd069', 'HULL', Math.round(game.hull));

  // Log panel, bottom right: the record of what was found.
  const lines = game.log.slice(-6);
  const lh = 17;
  const pw = 470;
  const ph = lines.length * lh + 16;
  const px = VIEW_W - pw - 14;
  const py = VIEW_H - ph - 12;
  ctx.fillStyle = 'rgba(6,10,22,0.72)';
  roundRect(ctx, px, py, pw, ph, 6);
  ctx.fill();
  ctx.font = `12.5px ${FONT}`;
  lines.forEach((entry, i) => {
    ctx.fillStyle = i === lines.length - 1 ? '#f2f6fc' : '#93a5bd';
    ctx.fillText(`Day ${entry.day} - ${entry.text}`, px + 12, py + 20 + i * lh);
  });

  // Context hint, bottom centre.
  ctx.textAlign = 'center';
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = 'rgba(220,232,248,0.85)';
  let hint = 'W thrust - A/D turn - click a world for autopilot - E scan / dock - M chart';
  if (game.scan) hint = `Scanning ${game.scan.world.name} - hold position...`;
  else if (game.mode === 'docked') hint = 'Docked: F buy fuel - R repair hull - E cast off';
  ctx.fillText(hint, VIEW_W / 2, VIEW_H - 14);
  ctx.textAlign = 'left';
}

function drawFlight(ctx, game, t) {
  const cam = game.camera;
  drawBackdrop(ctx, game.chart, cam.x, cam.y, t, 1);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  // Autopilot course line.
  if (game.target) {
    ctx.strokeStyle = 'rgba(159,232,255,0.4)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.moveTo(game.ship.x, game.ship.y);
    ctx.lineTo(game.target.x, game.target.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(159,232,255,0.85)';
    ctx.beginPath();
    ctx.arc(game.target.x, game.target.y, 16 + Math.sin(t * 3) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  drawStation(ctx, game.chart.station, t);

  const viewL = cam.x - 190;
  const viewR = cam.x + VIEW_W + 190;
  const viewT = cam.y - 120;
  const viewB = cam.y + VIEW_H + 120;
  for (const w of game.chart.worlds) {
    // Scan ring first, under the planet.
    const d = Math.hypot(w.x - game.ship.x, w.y - game.ship.y);
    if (!w.surveyed && d < SCAN_RANGE + 160) {
      ctx.strokeStyle = game.scan && game.scan.world === w ? 'rgba(127,255,190,0.9)' : 'rgba(127,255,190,0.30)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w.x, w.y, SCAN_RANGE, 0, Math.PI * 2);
      ctx.stroke();
      if (game.scan && game.scan.world === w) {
        ctx.strokeStyle = '#7fffbe';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(w.x, w.y, SCAN_RANGE, -Math.PI / 2, -Math.PI / 2 + w.scanProgress * Math.PI * 2);
        ctx.stroke();
      }
    }
    drawWorldBody(ctx, w, t);
    if (w.surveyed) {
      ctx.strokeStyle = '#7fffbe';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Label culling: only worlds near the viewport earn a name.
    if (w.x > viewL && w.x < viewR && w.y > viewT && w.y < viewB) {
      ctx.textAlign = 'center';
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillStyle = w.surveyed ? '#7fffbe' : '#eef4fc';
      ctx.fillText(w.name, w.x, w.y - w.radius - 16);
      ctx.font = `12px ${FONT}`;
      ctx.fillStyle = 'rgba(200,214,235,0.8)';
      ctx.fillText(w.surveyed ? 'CHARTED' : w.blurb, w.x, w.y + w.radius + 22);
    }
  }

  for (const a of game.chart.anomalies) drawAnomaly(ctx, a, t);
  drawShip(ctx, game.ship, t);
  ctx.restore();

  // Station label (always, it is home).
  const st = game.chart.station;
  const sx = st.x - cam.x;
  const sy = st.y - cam.y;
  if (sx > -80 && sx < VIEW_W + 80 && sy > -60 && sy < VIEW_H + 60) {
    ctx.textAlign = 'center';
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillStyle = '#9fd8ff';
    ctx.fillText(st.name, sx, sy - st.radius - 26);
  }

  // Edge arrows toward uncharted worlds and home. Labels sit on dark
  // pills and are nudged apart so two off-screen marks never print on
  // top of each other.
  const markers = [];
  for (const w of game.chart.worlds) {
    if (!w.surveyed) markers.push({ x: w.x - cam.x, y: w.y - cam.y, color: 'rgba(255,217,138,0.9)', label: w.name });
  }
  markers.push({ x: sx, y: sy, color: 'rgba(159,216,255,0.9)', label: 'Vesper Anchorage' });
  const placed = [];
  ctx.font = `11px ${FONT}`;
  for (const mk of markers) {
    if (mk.x >= 30 && mk.x <= VIEW_W - 30 && mk.y >= 60 && mk.y <= VIEW_H - 40) continue;
    const cx = clamp(mk.x, 30, VIEW_W - 30);
    let cy = clamp(mk.y, 60, VIEW_H - 40);
    const ang = Math.atan2(mk.y - cy, mk.x - cx);
    const labelW = ctx.measureText(mk.label).width + 12;
    for (let tries = 0; tries < 6; tries++) {
      const hit = placed.some((p) => Math.abs(p.x - cx) < (p.w + labelW) / 2 && Math.abs(p.y - cy) < 15);
      if (!hit) break;
      cy = clamp(cy + 17, 60, VIEW_H - 40);
    }
    placed.push({ x: cx, y: cy, w: labelW });
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = mk.color;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-6, 6);
    ctx.lineTo(-6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(5,8,18,0.78)';
    roundRect(ctx, cx - labelW / 2, cy + 8, labelW, 15, 4);
    ctx.fill();
    ctx.fillStyle = mk.color;
    ctx.fillText(mk.label, cx, cy + 20);
  }
  ctx.textAlign = 'left';
}

function drawChart(ctx, game, t) {
  drawBackdrop(ctx, game.chart, 0, 0, t, 0.28);
  const m = 46;
  const sx = (VIEW_W - m * 2) / CHART_W;
  const sy = (VIEW_H - m * 2 - 30) / CHART_H;
  const s = Math.min(sx, sy);
  const ox = (VIEW_W - CHART_W * s) / 2;
  const oy = (VIEW_H - CHART_H * s) / 2 + 12;
  ctx.strokeStyle = 'rgba(159,216,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox, oy, CHART_W * s, CHART_H * s);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = `bold 16px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.fillText('EMBER VEIL - SURVEY CHART', VIEW_W / 2, 30);

  const px = (x) => ox + x * s;
  const py = (y) => oy + y * s;
  for (const w of game.chart.worlds) {
    ctx.fillStyle = w.colors[1];
    ctx.beginPath();
    ctx.arc(px(w.x), py(w.y), Math.max(5, w.radius * s), 0, Math.PI * 2);
    ctx.fill();
    if (w.surveyed) {
      ctx.strokeStyle = '#7fffbe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px(w.x), py(w.y), Math.max(7, w.radius * s + 3), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#eef4fc';
    ctx.font = `12px ${FONT}`;
    ctx.fillText(w.name, px(w.x), py(w.y) - Math.max(8, w.radius * s) - 5);
  }
  for (const a of game.chart.anomalies) {
    if (a.claimed) continue;
    ctx.fillStyle = '#96f0ff';
    ctx.fillRect(px(a.x) - 3, py(a.y) - 3, 6, 6);
  }
  const st = game.chart.station;
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(px(st.x), py(st.y), 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = `12px ${FONT}`;
  ctx.fillText(st.name, px(st.x), py(st.y) - 12);
  // The ship, blinking.
  if (Math.sin(t * 4) > -0.4) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px(game.ship.x), py(game.ship.y), 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(220,232,248,0.8)';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('M or click to return to flight', VIEW_W / 2, VIEW_H - 12);
  ctx.textAlign = 'left';
}

function panel(ctx, w, h) {
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(5,8,18,0.82)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.5)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  return { x, y };
}

function drawTitle(ctx, game) {
  const { x, y } = panel(ctx, 640, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a';
  ctx.font = `bold 54px ${SERIF}`;
  ctx.fillText('LANTERN REACH', VIEW_W / 2, y + 84);
  ctx.fillStyle = '#dbe7f5';
  ctx.font = `17px ${FONT}`;
  ctx.fillText('Chart the seven worlds of the Ember Veil before the eighth day ends.', VIEW_W / 2, y + 126);
  ctx.fillStyle = '#93a5bd';
  ctx.font = `14.5px ${FONT}`;
  ctx.fillText('Fly by hand or click a world and let the autopilot steer.', VIEW_W / 2, y + 162);
  ctx.fillText('Scan each world, sell the data at Vesper Anchorage, mind the fuel.', VIEW_W / 2, y + 186);
  ctx.fillStyle = '#7fffbe';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('Press ENTER to cast off', VIEW_W / 2, y + 244);
  ctx.textAlign = 'left';
  void x;
}

function drawDocked(ctx, game) {
  const { y } = panel(ctx, 560, 320);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fd8ff';
  ctx.font = `bold 26px ${SERIF}`;
  ctx.fillText('VESPER ANCHORAGE', VIEW_W / 2, y + 52);
  ctx.fillStyle = '#dbe7f5';
  ctx.font = `15px ${FONT}`;
  ctx.fillText(`Credits ${Math.round(game.credits)} - Fuel ${Math.round(game.fuel)}/${SHIP.fuelMax} - Hull ${Math.round(game.hull)}/${SHIP.hullMax}`, VIEW_W / 2, y + 92);
  ctx.fillStyle = '#93a5bd';
  ctx.font = `14.5px ${FONT}`;
  ctx.fillText(`[F] Take on fuel, 10 at a time - ${PRICES.fuelPerUnit} credits a unit`, VIEW_W / 2, y + 140);
  ctx.fillText(`[R] Yard repairs, 10 at a time - ${PRICES.repairPerUnit} credits a unit`, VIEW_W / 2, y + 170);
  ctx.fillText('[E] Cast off and fly', VIEW_W / 2, y + 200);
  ctx.fillStyle = '#ffd98a';
  ctx.font = `14.5px ${FONT}`;
  ctx.fillText(`Worlds charted: ${game.surveyedCount} of 7 - Day ${game.day} of ${DAY_LIMIT}`, VIEW_W / 2, y + 252);
  ctx.fillText('The clock does not stop for dockside errands.', VIEW_W / 2, y + 278);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, game) {
  const won = game.mode === 'won';
  const { y } = panel(ctx, 620, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7fffbe' : '#e5533d';
  ctx.font = `bold 38px ${SERIF}`;
  const headline = won ? VICTORY_LINE : game.loseReason === 'wrecked' ? 'THE LANTERN IS LOST' : game.loseReason === 'stranded' ? 'ADRIFT IN THE VEIL' : 'RECALLED TO PORT';
  ctx.fillText(headline, VIEW_W / 2, y + 76);
  ctx.fillStyle = '#dbe7f5';
  ctx.font = `16px ${FONT}`;
  ctx.fillText(`Worlds charted: ${game.surveyedCount} of 7`, VIEW_W / 2, y + 122);
  ctx.fillText(`Days flown: ${game.day} of ${DAY_LIMIT} - Credits in hand: ${Math.round(game.credits)}`, VIEW_W / 2, y + 150);
  ctx.fillStyle = '#93a5bd';
  ctx.font = `14.5px ${FONT}`;
  const last = game.log[game.log.length - 1];
  if (last) ctx.fillText(last.text, VIEW_W / 2, y + 196);
  ctx.fillStyle = '#7fffbe';
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('Press ENTER to fly the Veil again', VIEW_W / 2, y + 252);
  ctx.textAlign = 'left';
}

export function render(ctx, game, t) {
  if (game.showChart && game.mode !== 'title') {
    drawChart(ctx, game, t);
  } else {
    drawFlight(ctx, game, t);
  }
  drawHud(ctx, game);
  if (game.mode === 'title') drawTitle(ctx, game);
  if (game.mode === 'docked') drawDocked(ctx, game);
  if (game.mode === 'won' || game.mode === 'lost') drawEnd(ctx, game);
}
