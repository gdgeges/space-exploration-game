// Lantern Reach - tuning, prices and the fixed facts of the Ember Veil.
// Every number the rest of the game reads lives here, so a balance pass
// touches one file and the selftest can reason about the same values.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const CHART_W = 4400;
export const CHART_H = 2800;

export const DAY_SECONDS = 80;          // one day of the eight-day clock
export const DAY_LIMIT = 8;

export const SHIP = {
  accel: 150,                           // px per second^2 under thrust
  turnRate: 3.1,                        // radians per second
  drag: 0.22,                           // velocity fraction shed per second
  radius: 11,
  startFuel: 100,
  fuelMax: 100,
  startHull: 100,
  hullMax: 100,
  startCredits: 120,
  burnPerSecond: 1.7,                   // fuel spent while the drive burns
  autoMaxSpeed: 250,                    // autopilot cruise cap
  autoMinSpeed: 24,                     // autopilot arrival crawl
};

export const SCAN_RANGE = 200;          // start a survey scan inside this
export const SCAN_SECONDS = 2.6;        // hold position this long to finish
export const DOCK_RANGE = 120;          // drift this close to dock
export const PICKUP_RANGE = 64;         // fly this close to claim an anomaly

export const PRICES = {
  fuelPerUnit: 1.2,
  repairPerUnit: 2.0,
  toll: 25,                             // The Tollkeeper's one-time toll
};

// The seven worlds of the Ember Veil. gx/gy are chart grid cells (0..1)
// the generator jitters with the seeded rng; everything else is fixed so
// seed 7 always deals the same hand the screenshots were taken from.
export const WORLD_DEFS = [
  {
    id: 'cinderwash', name: 'Cinderwash', gx: 0.16, gy: 0.24, radius: 64,
    colors: ['#ffd9a0', '#f28c4b', '#8a3b12'], value: 55, hazard: 'heat',
    blurb: 'A slag world still cooling, its seas made of glass.',
    find: 'Glass deltas charted: fused rivers running to a black shore.',
  },
  {
    id: 'pale-choir', name: 'Pale Choir', gx: 0.44, gy: 0.12, radius: 52,
    colors: ['#eef7ff', '#a8c8e8', '#4a6a96'], value: 70, hazard: null,
    blurb: 'Ice plains that ring, faintly, when the wind crosses them.',
    find: 'The ice sings in chords. Recorded three full verses of it.',
  },
  {
    id: 'verdant-hollow', name: 'Verdant Hollow', gx: 0.72, gy: 0.28, radius: 70,
    colors: ['#d8ffb0', '#5da653', '#1e4d26'], value: 65, hazard: null,
    blurb: 'A green bowl of a world, forests wall to wall.',
    find: 'Canopy unbroken for nine hundred miles. Something nests in it.',
  },
  {
    id: 'tollkeeper', name: 'The Tollkeeper', gx: 0.88, gy: 0.55, radius: 46,
    colors: ['#ffe9a8', '#c9a227', '#6e5410'], value: 90, hazard: 'toll',
    ring: true,
    blurb: 'A ringed vault world. Its beacon asks a toll of every guest.',
    find: 'Vault strata mapped. The toll buys a very thorough welcome.',
  },
  {
    id: 'hollow-light', name: 'Hollow Light', gx: 0.58, gy: 0.52, radius: 56,
    colors: ['#f0dcff', '#9a6ae0', '#3d1e6e'], value: 80, hazard: null,
    blurb: 'A violet world lit from inside by something patient.',
    find: 'The light inside answers the scan pulse, politely, in kind.',
  },
  {
    id: 'rust-field', name: 'Rust Field', gx: 0.30, gy: 0.68, radius: 60,
    colors: ['#ffc4a3', '#b3562f', '#571f0e'], value: 75, hazard: 'rust',
    blurb: 'A wreck-strewn desert. Its grit eats unshielded hulls.',
    find: 'Wreck field catalogued: forty-one hulls, none of them ours.',
  },
  {
    id: 'quiet-ember', name: 'Quiet Ember', gx: 0.80, gy: 0.84, radius: 50,
    colors: ['#ffb3a3', '#c2452d', '#5e1408'], value: 60, hazard: null,
    blurb: 'A small red world, warm as a banked fire, saying nothing.',
    find: 'Ember crust stable. It keeps its own counsel, and now ours.',
  },
];

export const ANOMALY_DEFS = [
  {
    id: 'cold-ember', name: 'Cold Ember', gx: 0.36, gy: 0.42, kind: 'fuel',
    amount: 30, text: 'Cold Ember claimed: a sealed fuel cache, +30 fuel.',
  },
  {
    id: 'choir-signal', name: 'Choir Signal', gx: 0.62, gy: 0.72, kind: 'data',
    amount: 35, text: 'Choir Signal decoded: raw survey data worth 35 credits.',
  },
  {
    id: 'ghost-wreck', name: 'Ghost Wreck', gx: 0.10, gy: 0.82, kind: 'hull',
    amount: 25, text: 'Ghost Wreck stripped: spare plating fitted, +25 hull.',
  },
];

export const STATION = { name: 'Vesper Anchorage', gx: 0.50, gy: 0.92, radius: 34 };

export const VICTORY_LINE = 'THE VEIL IS CHARTED';
