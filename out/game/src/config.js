// Every tuning number, colour and mission in one place. Speeds are in knots-ish
// game units (1 unit = 1 metre); altitudes in metres; angles in radians.

export const FIELD = { width: 1280, height: 720 };

/** Fixed simulation step: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Sea level, and the size of the world square the player flies in. */
export const WORLD = {
  size: 5200,
  seaLevel: 0,
  /** Soft wall: beyond this the wind pushes the plane back. */
  bound: 2400,
};

export const PLANE = {
  /** Cruise throttle holds about 62 knots; full throttle about 118. */
  minSpeed: 34,
  cruiseSpeed: 62,
  maxSpeed: 118,
  /** Knots per second gained or lost. */
  accel: 26,
  drag: 0.22,
  /** Pitch and roll rates at full stick, radians per second. */
  pitchRate: 0.55,
  rollRate: 1.9,
  /** How fast bank turns the nose, radians per second per radian of bank. */
  turnRate: 0.55,
  /** Below this speed the wing stops flying and the nose drops. */
  stallSpeed: 40,
  /** Landing is safe below this vertical speed (m/s) on a runway. */
  safeSink: 7,
  /** Take-off speed: wheels leave the ground above this. */
  rotateSpeed: 52,
  fuelCapacity: 100,
  /** Fuel units per second at full throttle, scaled by throttle. */
  fuelBurn: 0.55,
  /** Fuel units per second while the engine idles on the ground. */
  fuelIdle: 0.05,
};

export const WIND = { base: 4, gust: 3 };

export const RING = {
  radius: 26,
  points: 100,
  timeBonus: 12,
};

export const LANDING = { points: 250, refuel: 100 };

export const PALETTE = {
  skyDay: '#7ec8e3',
  skyDusk: '#e8935a',
  sea: '#1d6f8f',
  seaDeep: '#155a75',
  sand: '#e8d9a0',
  grass: '#4f9e4d',
  grassDry: '#8aa653',
  rock: '#7d7668',
  volcano: '#4a3f3a',
  lava: '#ff6a2a',
  runway: '#3a3f46',
  runwayLine: '#f2f2e8',
  planeBody: '#e8543f',
  planeWing: '#f2f2e8',
  planeGlass: '#9fd8ef',
  ring: '#ffd23f',
  ringNext: '#ffb03a',
  hud: '#eef6f8',
  hudDim: '#b9d2d8',
  hudWarn: '#ffb03a',
  hudBad: '#ff5a4e',
  panel: 'rgba(8, 24, 34, 0.72)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'langit-nusantara-best';

/** Missions: same engine, different rings, strips, time and weather. */
export const MISSIONS = [
  {
    id: 'cincin',
    name: 'Latihan Cincin',
    brief: 'Terbang melewati 8 cincin emas di atas kepulauan. Jaga kecepatan, jangan sampai kehabisan bahan bakar.',
    rings: 8,
    timeLimit: 240,
    wind: 1.0,
    dusk: false,
    startOnRunway: true,
    landings: [],
  },
  {
    id: 'pos',
    name: 'Antar Pos',
    brief: 'Antar pos ke dua landasan pulau: mendarat di Karang lalu di Api, dan lewati 5 cincin di perjalanan.',
    rings: 5,
    timeLimit: 300,
    wind: 1.2,
    dusk: false,
    startOnRunway: true,
    landings: ['karang', 'api'],
  },
  {
    id: 'senja',
    name: 'Senja Berangin',
    brief: 'Sepuluh cincin di senja berangin. Angin kencang, waktu singkat, bahan bakar menipis — terbanglah dengan rapi.',
    rings: 10,
    timeLimit: 210,
    wind: 2.2,
    dusk: true,
    startOnRunway: true,
    landings: [],
  },
];

/** Island definitions: centre, radius, peak height, and what sits on them. */
export const ISLANDS = [
  { id: 'merdeka', name: 'Pulau Merdeka', x: 0, z: 0, radius: 900, peak: 150, runway: true },
  { id: 'karang', name: 'Pulau Karang', x: -1450, z: -1050, radius: 560, peak: 95, runway: true },
  { id: 'api', name: 'Pulau Api', x: 1500, z: 1150, radius: 640, peak: 260, volcano: true, runway: true },
];
