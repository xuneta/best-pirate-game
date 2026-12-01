// cannons.js — broadsides, cannonballs, splashes and the aiming arc the player
// sees drawn on the water before every shot.

import { PLAYER, ENEMY } from './config.js';
import { clamp, dist } from './random.js';

export function makeArsenal() {
  return { balls: [], splashes: [], smokes: [] };
}

/** The firing cone: where a volley aimed at (tx, ty) will actually fly. */
export function aimCone(ship, tx, ty) {
  const aim = Math.atan2(ty - ship.y, tx - ship.x);
  const spread = 0.34; // radians across the whole volley
  return { aim, spread };
}

/** Fire a broadside of N balls fanned across the aim cone. Returns balls fired. */
export function fireBroadside(arsenal, ship, tx, ty, opts) {
  const { aim, spread } = aimCone(ship, tx, ty);
  const n = opts.balls;
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1) - 0.5;
    const a = aim + t * spread;
    const speed = 520 + (Math.random() - 0.5) * 60;
    arsenal.balls.push({
      x: ship.x + Math.cos(a) * 34,
      y: ship.y + Math.sin(a) * 34,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      life: 1.15,
      from: ship.kind,
      damage: opts.damage,
      arc: 0,
    });
  }
  for (let i = 0; i < 4; i++) {
    arsenal.smokes.push({
      x: ship.x + (Math.random() - 0.5) * 30,
      y: ship.y + (Math.random() - 0.5) * 30,
      r: 6 + Math.random() * 8,
      life: 0.9,
    });
  }
  return n;
}

export function updateArsenal(arsenal, ships, world, dt, onHit) {
  for (const b of arsenal.balls) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vx *= (1 - 0.35 * dt);
    b.vy *= (1 - 0.35 * dt);
    b.life -= dt;
    b.arc += dt;
    // A ball hits any ship that is not its own side.
    for (const s of ships) {
      if (s.kind === b.from || s.hull <= 0) continue;
      if (dist(b.x, b.y, s.x, s.y) < 30) {
        s.hull -= b.damage;
        s.flash = 0.25;
        b.life = 0;
        arsenal.splashes.push({ x: b.x, y: b.y, r: 10, life: 0.5, hit: true });
        onHit(b.from, s, b.damage);
        break;
      }
    }
    if (b.life <= 0 && !arsenal.splashes.some((sp) => sp.x === b.x && sp.y === b.y)) {
      arsenal.splashes.push({ x: b.x, y: b.y, r: 7, life: 0.45, hit: false });
    }
  }
  arsenal.balls = arsenal.balls.filter((b) => b.life > 0);
  for (const sp of arsenal.splashes) { sp.r += 42 * dt; sp.life -= dt; }
  arsenal.splashes = arsenal.splashes.filter((sp) => sp.life > 0);
  for (const sm of arsenal.smokes) { sm.r += 26 * dt; sm.life -= dt; }
  arsenal.smokes = arsenal.smokes.filter((sm) => sm.life > 0);
}

/** Cooldown for the player's guns: a full crew reloads noticeably faster. */
export function playerCooldown(ship) {
  const crewFactor = clamp(1.25 - ship.crew * 0.02, 0.7, 1.25);
  return PLAYER.cannonCooldown * crewFactor;
}
