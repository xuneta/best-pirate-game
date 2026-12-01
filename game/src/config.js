// config.js — every tunable number and name of Salt & Powder, in one place.

export const WORLD = { width: 4200, height: 4200 };

export const VIEW = { width: 1280, height: 800 };

export const WIN_GOLD = 5000;

export const PLAYER = {
  name: 'Sea Gull',
  maxHull: 100,
  maxCrew: 20,
  startCrew: 14,
  startGold: 120,
  startAmmo: 40,
  holdCapacity: 30,
  turnRate: 1.9,        // radians per second at full helm
  accel: 26,            // px/s^2 while sails are up
  maxSpeed: 175,        // px/s before wind and load modifiers
  drag: 0.55,           // water drag per second
  cannonRange: 430,
  cannonCooldown: 1.15, // seconds, before crew bonus
  cannonBalls: 5,       // balls per broadside
  cannonDamage: 9,
};

export const ENEMY = {
  names: ['Crimson Eel', 'Black Widow', 'Salt Vulture', 'Widow’s Grin', 'Storm Crow'],
  maxHull: 55,
  maxSpeed: 132,
  turnRate: 1.5,
  cannonRange: 360,
  cannonCooldown: 2.4,
  cannonDamage: 7,
  sightRange: 780,
  fireRange: 350,
  bounty: 90,           // gold for sinking one
  respawnDelay: 14,     // seconds before a new raider sails in
  maxAlive: 3,
};

export const CARGO = {
  rum:   { label: '🍺 Rum',   weight: 1, base: 18 },
  spice: { label: '🌶️ Spice', weight: 2, base: 42 },
  silk:  { label: '🧵 Silk',  weight: 1, base: 65 },
};

export const PORTS = [
  { name: 'Port Kestrel', x: 620,  y: 620,  prices: { rum: 14, spice: 38, silk: 58 } },
  { name: 'Rum Cay',      x: 3560, y: 900,  prices: { rum: 26, spice: 47, silk: 71 } },
  { name: 'Saltspire',    x: 3300, y: 3480, prices: { rum: 20, spice: 34, silk: 82 } },
  { name: 'Gullhaven',    x: 760,  y: 3420, prices: { rum: 22, spice: 52, silk: 60 } },
];

export const HIRE_COST = 15;
export const REPAIR_COST = 20;
export const REPAIR_AMOUNT = 30;

export const WIND = {
  minSpeed: 6,          // knots
  maxSpeed: 18,
  shiftEvery: 22,       // seconds between wind shifts
  maxShift: 0.9,        // radians the wind can veer at once
};

export const TREASURE = {
  count: 9,
  goldMin: 25,
  goldMax: 70,
};

export const SAIL_LEVELS = ['Bare poles', 'Half sail', 'Full sail'];

export const COMPASS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];

export function windName(angle) {
  // angle 0 = east, measured clockwise in screen space (y down).
  const idx = Math.round(((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 4)) % 8;
  return COMPASS[idx];
}
