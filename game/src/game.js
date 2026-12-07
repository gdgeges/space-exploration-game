// Lantern Reach - the simulation.
// Ship, resources, the eight-day clock, autopilot steering, surveying,
// docking and trade. No DOM here: input arrives as an Input-shaped
// object and sound leaves through the Sound rig, so the selftest can
// fly the whole game headlessly through the same code paths.

import {
  CHART_H, CHART_W, DAY_LIMIT, DAY_SECONDS, DOCK_RANGE, PICKUP_RANGE,
  PRICES, SCAN_RANGE, SCAN_SECONDS, SHIP, VIEW_H, VIEW_W, VICTORY_LINE,
} from './config.js';
import { buildChart, nearestWorld } from './world.js';
import { clamp } from './random.js';

export class Game {
  constructor(seed, sound) {
    this.sound = sound || null;
    this.reset(seed);
  }

  reset(seed) {
    this.chart = buildChart(seed);
    const st = this.chart.station;
    this.ship = { x: st.x, y: st.y - 90, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false };
    this.fuel = SHIP.startFuel;
    this.hull = SHIP.startHull;
    this.credits = SHIP.startCredits;
    this.data = 0;
    this.dayTime = 0;
    this.mode = 'title';
    this.loseReason = null;
    this.target = null;
    this.scan = null;
    this.showChart = false;
    this.log = [];
    this.warnCooldown = 0;
    this.uiButtons = [];
    this.camera = { x: 0, y: 0 };
    this.updateCamera();
    this.addLog('SS Lantern berthed at Vesper Anchorage. Seven worlds wait.');
  }

  get day() {
    return Math.min(DAY_LIMIT, Math.floor(this.dayTime / DAY_SECONDS) + 1);
  }

  get surveyedCount() {
    return this.chart.worlds.filter((w) => w.surveyed).length;
  }

  addLog(text) {
    this.log.push({ day: this.day, text });
    if (this.log.length > 40) this.log.shift();
  }

  updateCamera() {
    this.camera.x = clamp(this.ship.x - VIEW_W / 2, 0, Math.max(0, CHART_W - VIEW_W));
    this.camera.y = clamp(this.ship.y - VIEW_H / 2, 0, Math.max(0, CHART_H - VIEW_H));
  }

  setCourseToWorld(world) {
    this.target = { kind: 'world', ref: world, x: world.x, y: world.y, label: world.name };
    this.addLog(`Course set: ${world.name}.`);
  }

  setCourseToStation() {
    const st = this.chart.station;
    this.target = { kind: 'station', ref: st, x: st.x, y: st.y, label: st.name };
    this.addLog(`Course set: ${st.name}.`);
  }

  // The arrival steering the whole game leans on: wanted speed shrinks
  // with distance, thrust follows the velocity error, so the ship
  // settles into range instead of orbiting its target forever.
  autopilotSteer(dt) {
    const t = this.target;
    const dx = t.x - this.ship.x;
    const dy = t.y - this.ship.y;
    const dist = Math.hypot(dx, dy);
    const arriveRadius = t.kind === 'world' ? t.ref.radius + 42 : DOCK_RANGE - 12;
    if (dist <= arriveRadius) {
      // Station-keeping: kill nearly all velocity so arrival means
      // staying arrived, not coasting a quarter-mile past the mark.
      this.ship.vx *= 0.2;
      this.ship.vy *= 0.2;
      if (t.kind === 'station') {
        this.dock();
      } else {
        this.addLog(`Arrived at ${t.label}. Hold position and scan (E).`);
        this.target = null;
      }
      return;
    }
    const wanted = clamp(dist * 0.6, SHIP.autoMinSpeed, SHIP.autoMaxSpeed);
    const wvx = (dx / dist) * wanted;
    const wvy = (dy / dist) * wanted;
    const evx = wvx - this.ship.vx;
    const evy = wvy - this.ship.vy;
    const emag = Math.hypot(evx, evy);
    if (emag > 4 && this.fuel > 0) {
      this.ship.angle = Math.atan2(evy, evx);
      const thrust = clamp(emag / 60, 0.25, 1);
      this.burn(dt, thrust);
      this.ship.vx += Math.cos(this.ship.angle) * SHIP.accel * thrust * dt;
      this.ship.vy += Math.sin(this.ship.angle) * SHIP.accel * thrust * dt;
      this.ship.thrusting = true;
    }
  }

  burn(dt, throttle) {
    this.fuel = Math.max(0, this.fuel - SHIP.burnPerSecond * throttle * dt);
  }

  startScan(world) {
    if (world.surveyed) {
      this.addLog(`${world.name} is already charted.`);
      return false;
    }
    const d = Math.hypot(world.x - this.ship.x, world.y - this.ship.y);
    if (d > SCAN_RANGE) {
      this.addLog(`Too far to scan ${world.name}. Close to ${SCAN_RANGE} first.`);
      return false;
    }
    if (world.hazard === 'toll' && !world.tollPaid) {
      if (this.credits >= PRICES.toll) {
        this.credits -= PRICES.toll;
        world.tollPaid = true;
        this.addLog(`The Tollkeeper takes its toll: ${PRICES.toll} credits.`);
        if (this.sound) this.sound.coin();
      } else {
        this.addLog(`The Tollkeeper wants ${PRICES.toll} credits. The scan stays shut.`);
        if (this.sound) this.sound.alarm();
        return false;
      }
    }
    this.scan = { world, t: 0 };
    this.addLog(`Scanning ${world.name}...`);
    if (this.sound) this.sound.ping();
    return true;
  }

  finishScan() {
    const world = this.scan.world;
    world.surveyed = true;
    world.scanProgress = 1;
    this.data += world.value;
    this.scan = null;
    this.addLog(world.find);
    this.addLog(`Survey data banked: +${world.value} credits of data (${this.surveyedCount}/7 worlds).`);
    if (this.sound) this.sound.discovery();
    if (this.surveyedCount === this.chart.worlds.length) {
      this.mode = 'won';
      this.addLog(`${VICTORY_LINE}. All seven worlds charted.`);
    }
  }

  dock() {
    this.mode = 'docked';
    this.target = null;
    this.scan = null;
    this.ship.vx = 0;
    this.ship.vy = 0;
    if (this.sound) this.sound.clunk();
    if (this.data > 0) {
      this.addLog(`Survey data sold at Vesper Anchorage: +${this.data} credits.`);
      this.credits += this.data;
      this.data = 0;
      if (this.sound) this.sound.coin();
    } else {
      this.addLog('Docked at Vesper Anchorage.');
    }
  }

  undock() {
    this.mode = 'flight';
    this.ship.y = this.chart.station.y - 90;
    this.ship.vy = -30;
    this.addLog('Cast off from Vesper Anchorage.');
  }

  buyFuel() {
    const want = Math.min(10, SHIP.fuelMax - this.fuel);
    if (want <= 0) {
      this.addLog('Tanks already full.');
      return;
    }
    const affordable = Math.floor(this.credits / PRICES.fuelPerUnit);
    const amount = Math.min(want, affordable);
    if (amount <= 0) {
      this.addLog('Not enough credits for fuel.');
      if (this.sound) this.sound.alarm();
      return;
    }
    this.fuel += amount;
    this.credits -= Math.round(amount * PRICES.fuelPerUnit);
    this.addLog(`Took on ${amount} fuel. Tanks at ${Math.round(this.fuel)}.`);
    if (this.sound) this.sound.coin();
  }

  buyRepair() {
    const want = Math.min(10, SHIP.hullMax - this.hull);
    if (want <= 0) {
      this.addLog('Hull already whole.');
      return;
    }
    const affordable = Math.floor(this.credits / PRICES.repairPerUnit);
    const amount = Math.min(want, affordable);
    if (amount <= 0) {
      this.addLog('Not enough credits for repairs.');
      if (this.sound) this.sound.alarm();
      return;
    }
    this.hull += amount;
    this.credits -= Math.round(amount * PRICES.repairPerUnit);
    this.addLog(`Yard crews patched the hull by ${amount}. Hull at ${Math.round(this.hull)}.`);
    if (this.sound) this.sound.coin();
  }

  claimAnomaly(a) {
    a.claimed = true;
    if (a.kind === 'fuel') this.fuel = Math.min(SHIP.fuelMax, this.fuel + a.amount);
    if (a.kind === 'hull') this.hull = Math.min(SHIP.hullMax, this.hull + a.amount);
    if (a.kind === 'data') this.data += a.amount;
    this.addLog(a.text);
    if (this.sound) this.sound.discovery();
  }

  lose(reason) {
    this.mode = 'lost';
    this.loseReason = reason;
    if (this.sound) this.sound.alarm();
    if (reason === 'wrecked') this.addLog('Hull failure. The Lantern breaks up in the Veil.');
    if (reason === 'stranded') this.addLog('Tanks dry, no way home. The Lantern drifts, silent.');
    if (reason === 'recalled') this.addLog('Day eight spent. The Anchorage recalls the Lantern, her chart unfinished.');
  }

  update(dt, input) {
    if (this.mode === 'won' || this.mode === 'lost') {
      if (input.tapped('enter')) this.reset(this.chart.seed);
      return;
    }
    if (this.mode === 'title') {
      if (input.tapped('enter') || input.tapped(' ') || input.clicks.length > 0) {
        this.mode = 'flight';
        this.addLog('Underway. Click a world to set course, or fly her by hand.');
      }
      this.updateCamera();
      return;
    }

    this.dayTime += dt;
    if (this.dayTime >= DAY_LIMIT * DAY_SECONDS) {
      this.lose('recalled');
      return;
    }
    this.warnCooldown = Math.max(0, this.warnCooldown - dt);

    if (input.tapped('m')) this.showChart = !this.showChart;

    if (this.mode === 'docked') {
      if (input.tapped('f')) this.buyFuel();
      if (input.tapped('r')) this.buyRepair();
      if (input.tapped('e') || input.tapped('u') || input.tapped('escape')) this.undock();
      this.updateCamera();
      return;
    }

    // Flight.
    const ship = this.ship;
    ship.thrusting = false;
    const manualTurn = (input.down('a', 'arrowleft') ? -1 : 0) + (input.down('d', 'arrowright') ? 1 : 0);
    const manualThrust = input.down('w', 'arrowup');
    if (manualTurn !== 0 || manualThrust) this.target = null;
    if (manualTurn !== 0) ship.angle += manualTurn * SHIP.turnRate * dt;
    if (manualThrust && this.fuel > 0) {
      this.burn(dt, 1);
      ship.vx += Math.cos(ship.angle) * SHIP.accel * dt;
      ship.vy += Math.sin(ship.angle) * SHIP.accel * dt;
      ship.thrusting = true;
    }
    if (this.target) this.autopilotSteer(dt);

    const dragK = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= dragK;
    ship.vy *= dragK;
    ship.x = clamp(ship.x + ship.vx * dt, 20, CHART_W - 20);
    ship.y = clamp(ship.y + ship.vy * dt, 20, CHART_H - 20);

    // Survey scanning: hold inside range until the sweep completes.
    if (this.scan) {
      const w = this.scan.world;
      const d = Math.hypot(w.x - ship.x, w.y - ship.y);
      if (d > SCAN_RANGE + 30) {
        this.addLog(`Scan of ${w.name} broken off - out of range.`);
        this.scan = null;
        w.scanProgress = 0;
      } else {
        this.scan.t += dt;
        w.scanProgress = clamp(this.scan.t / SCAN_SECONDS, 0, 1);
        if (this.scan.t >= SCAN_SECONDS) this.finishScan();
      }
    } else if (input.tapped('e')) {
      const st = this.chart.station;
      const dStation = Math.hypot(st.x - ship.x, st.y - ship.y);
      if (dStation <= DOCK_RANGE) {
        this.dock();
      } else {
        const near = nearestWorld(this.chart, ship.x, ship.y);
        if (near.world) this.startScan(near.world);
      }
    }

    // Anomalies are claimed by flying through them.
    for (const a of this.chart.anomalies) {
      if (!a.claimed && Math.hypot(a.x - ship.x, a.y - ship.y) <= PICKUP_RANGE) {
        this.claimAnomaly(a);
      }
    }

    // Hazards: Cinderwash heat and the Rust Field's grit.
    for (const w of this.chart.worlds) {
      const d = Math.hypot(w.x - ship.x, w.y - ship.y);
      if (w.hazard === 'heat' && d < w.radius + 48) {
        this.hull -= 1.6 * dt;
        if (this.warnCooldown <= 0) {
          this.addLog('Heat warning: Cinderwash is cooking the hull.');
          this.warnCooldown = 6;
        }
      }
      if (w.hazard === 'rust' && d < w.radius + 74) {
        this.hull -= 2.0 * dt;
        if (this.warnCooldown <= 0) {
          this.addLog('Rust grit is scouring the hull. Do not linger.');
          this.warnCooldown = 6;
        }
      }
    }

    if (this.sound) this.sound.setHum(ship.thrusting, ship.thrusting ? 1 : 0);
    if (this.hull <= 0) {
      this.hull = 0;
      this.lose('wrecked');
      return;
    }
    const st = this.chart.station;
    const dStation = Math.hypot(st.x - ship.x, st.y - ship.y);
    if (this.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 6 && dStation > DOCK_RANGE) {
      this.lose('stranded');
      return;
    }
    this.updateCamera();
  }
}
