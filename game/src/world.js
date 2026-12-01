// world.js — the charted sea: islands, ports, reefs, drifting treasure and the
// wind that decides how fast any sail moves.

import { WORLD, PORTS, TREASURE, WIND } from './config.js';
import { mulberry32, range, pick } from './random.js';

export function buildWorld(seed) {
  const rng = mulberry32(seed);

  const islands = [
    { x: 1500, y: 1050, r: 210, name: 'Isle of Gulls' },
    { x: 2350, y: 2100, r: 260, name: 'Dead Man’s Rock' },
    { x: 1150, y: 2350, r: 170, name: 'Turtle Back' },
    { x: 3050, y: 1850, r: 190, name: 'Widow’s Teeth' },
    { x: 2050, y: 3150, r: 230, name: 'Cannonball Cay' },
    { x: 3150, y: 2900, r: 150, name: 'Smuggler’s Rest' },
  ];

  const reefs = [];
  for (let i = 0; i < 16; i++) {
    const x = range(rng, 200, WORLD.width - 200);
    const y = range(rng, 200, WORLD.height - 200);
    if (islands.some((is) => Math.hypot(is.x - x, is.y - y) < is.r + 160)) continue;
    if (PORTS.some((p) => Math.hypot(p.x - x, p.y - y) < 260)) continue;
    reefs.push({ x, y, r: range(rng, 26, 52) });
  }

  const treasures = [];
  for (let i = 0; i < TREASURE.count; i++) {
    const x = range(rng, 300, WORLD.width - 300);
    const y = range(rng, 300, WORLD.height - 300);
    if (islands.some((is) => Math.hypot(is.x - x, is.y - y) < is.r + 120)) { i--; continue; }
    treasures.push({
      x, y, taken: false,
      gold: Math.round(range(rng, TREASURE.goldMin, TREASURE.goldMax)),
      bob: range(rng, 0, Math.PI * 2),
    });
  }

  return {
    seed,
    islands,
    reefs,
    treasures,
    ports: PORTS.map((p) => ({ ...p })),
    wind: {
      angle: range(rng, 0, Math.PI * 2),
      speed: range(rng, WIND.minSpeed, WIND.maxSpeed),
      timer: WIND.shiftEvery,
    },
    // decorative wave crests drifting across the sea
    waves: Array.from({ length: 90 }, () => ({
      x: range(rng, 0, WORLD.width),
      y: range(rng, 0, WORLD.height),
      len: range(rng, 26, 70),
      phase: range(rng, 0, Math.PI * 2),
      speed: range(rng, 4, 12),
    })),
  };
}

export function updateWind(world, dt, rng) {
  const w = world.wind;
  w.timer -= dt;
  if (w.timer <= 0) {
    w.timer = WIND.shiftEvery;
    w.angle += range(rng, -WIND.maxShift, WIND.maxShift);
    w.speed = Math.max(WIND.minSpeed, Math.min(WIND.maxSpeed,
      w.speed + range(rng, -4, 4)));
  }
  for (const wave of world.waves) {
    wave.x += Math.cos(w.angle) * wave.speed * dt;
    wave.y += Math.sin(w.angle) * wave.speed * dt;
    if (wave.x < 0) wave.x += WORLD.width;
    if (wave.x > WORLD.width) wave.x -= WORLD.width;
    if (wave.y < 0) wave.y += WORLD.height;
    if (wave.y > WORLD.height) wave.y -= WORLD.height;
  }
}

/** Wind help: +1 with the wind at your back, -1 dead into it. */
export function windFactor(windAngle, heading) {
  return Math.cos(heading - windAngle);
}

/** True when a point is on dry land or a reef (ships may not sail there). */
export function hitsLand(world, x, y, margin) {
  for (const is of world.islands) {
    if (Math.hypot(is.x - x, is.y - y) < is.r + margin) return true;
  }
  for (const rf of world.reefs) {
    if (Math.hypot(rf.x - x, rf.y - y) < rf.r + margin) return true;
  }
  return false;
}

export function nearestPort(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const p of world.ports) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { best = p; bestD = d; }
  }
  return best;
}

export function pickSpawn(rng, world) {
  // A clear patch of open water near Port Kestrel for the player's first sail.
  for (let tries = 0; tries < 40; tries++) {
    const x = 620 + range(rng, -260, 260);
    const y = 900 + range(rng, -120, 260);
    if (!hitsLand(world, x, y, 60)) return { x, y };
  }
  return { x: 620, y: 980 };
}
