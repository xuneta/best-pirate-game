// ships.js — the ships themselves: the player's Sea Gull and the raiders that
// hunt it. Sailing, helm, wind, cargo weight and crew all shape the speed.

import { PLAYER, ENEMY, CARGO, WORLD } from './config.js';
import { clamp, angleLerp, dist } from './random.js';
import { hitsLand as landHit, windFactor as wf } from './world.js';

export function makePlayerShip(spawn) {
  return {
    kind: 'player',
    name: PLAYER.name,
    x: spawn.x, y: spawn.y,
    angle: -Math.PI / 2,   // pointing north, out of Port Kestrel
    speed: 0,
    sail: 1,               // 0 bare poles, 1 half sail, 2 full sail
    hull: PLAYER.maxHull,
    crew: PLAYER.startCrew,
    gold: PLAYER.startGold,
    ammo: PLAYER.startAmmo,
    cargo: { rum: 0, spice: 0, silk: 0 },
    score: 0,
    sunk: 0,
    cooldown: 0,
    flash: 0,              // hit flash timer
    wake: [],
  };
}

export function makeEnemyShip(name, x, y) {
  return {
    kind: 'enemy',
    name,
    x, y,
    angle: Math.random() * Math.PI * 2,
    speed: 0,
    hull: ENEMY.maxHull,
    cooldown: 1 + Math.random(),
    flash: 0,
    wake: [],
    state: 'hunt',
  };
}

export function cargoWeight(ship) {
  let w = 0;
  for (const key of Object.keys(CARGO)) w += ship.cargo[key] * CARGO[key].weight;
  return w;
}

export function cargoCount(ship) {
  return ship.cargo.rum + ship.cargo.spice + ship.cargo.silk;
}

/** Top speed after wind, sails, cargo load and crew are all counted. */
export function shipTopSpeed(ship, wind, isPlayer) {
  const base = isPlayer ? PLAYER.maxSpeed : ENEMY.maxSpeed;
  const sailFrac = isPlayer ? [0, 0.55, 1][ship.sail] : 0.9;
  const windBoost = 1 + 0.35 * wf(wind.angle, ship.angle);
  const loadPenalty = isPlayer ? Math.max(0.55, 1 - cargoWeight(ship) * 0.012) : 1;
  const crewBonus = isPlayer ? 1 + (ship.crew - 10) * 0.008 : 1;
  return base * sailFrac * windBoost * loadPenalty * crewBonus;
}

export function updatePlayerShip(ship, input, world, dt) {
  // Helm: A/D swing the bow; W/S raise and lower the sails.
  if (input.left) ship.angle -= PLAYER.turnRate * dt * (0.5 + ship.speed / PLAYER.maxSpeed);
  if (input.right) ship.angle += PLAYER.turnRate * dt * (0.5 + ship.speed / PLAYER.maxSpeed);
  if (input.sailUp) ship.sail = 2;
  if (input.sailDown) ship.sail = 0;
  if (!input.sailUp && !input.sailDown) ship.sail = 1;

  const top = shipTopSpeed(ship, world.wind, true);
  if (ship.sail === 0) {
    ship.speed = Math.max(0, ship.speed - 60 * dt);
  } else {
    ship.speed += PLAYER.accel * dt;
    if (ship.speed > top) ship.speed = Math.max(top, ship.speed - 90 * dt);
  }
  ship.speed = clamp(ship.speed, 0, PLAYER.maxSpeed * 1.4);

  const nx = ship.x + Math.cos(ship.angle) * ship.speed * dt;
  const ny = ship.y + Math.sin(ship.angle) * ship.speed * dt;
  if (!landHit(world, nx, ny, 26)) {
    ship.x = clamp(nx, 40, WORLD.width - 40);
    ship.y = clamp(ny, 40, WORLD.height - 40);
  } else {
    ship.speed *= 0.4; // scrape along the shore
  }
  ship.cooldown = Math.max(0, ship.cooldown - dt);
  ship.flash = Math.max(0, ship.flash - dt);
  pushWake(ship, dt);
}

export function updateEnemyShip(ship, player, world, dt, fireAt) {
  const d = dist(ship.x, ship.y, player.x, player.y);
  const toPlayer = Math.atan2(player.y - ship.y, player.x - ship.x);
  let want = toPlayer;
  // Keep a broadside distance: close in from afar, then circle the prey.
  if (d > ENEMY.fireRange) want = toPlayer;
  else want = toPlayer + Math.PI / 2.4;
  ship.angle = angleLerp(ship.angle, want, clamp(ENEMY.turnRate * dt, 0, 1));

  const top = shipTopSpeed(ship, world.wind, false);
  ship.speed += 60 * dt;
  if (ship.speed > top) ship.speed = top;
  const nx = ship.x + Math.cos(ship.angle) * ship.speed * dt;
  const ny = ship.y + Math.sin(ship.angle) * ship.speed * dt;
  if (!landHit(world, nx, ny, 24)) {
    ship.x = clamp(nx, 40, WORLD.width - 40);
    ship.y = clamp(ny, 40, WORLD.height - 40);
  } else {
    ship.angle += Math.PI * 0.7;
    ship.speed *= 0.5;
  }
  ship.cooldown = Math.max(0, ship.cooldown - dt);
  ship.flash = Math.max(0, ship.flash - dt);
  pushWake(ship, dt);

  // Fire a broadside when the player is abeam and in range.
  if (ship.cooldown <= 0 && d < ENEMY.fireRange && d > 90) {
    const abeam = Math.abs(Math.sin(toPlayer - ship.angle));
    if (abeam > 0.55) {
      ship.cooldown = ENEMY.cannonCooldown;
      fireAt(ship, player.x, player.y);
    }
  }
}

function pushWake(ship, dt) {
  ship.wakeTimer = (ship.wakeTimer ?? 0) - dt;
  if (ship.speed > 30 && ship.wakeTimer <= 0) {
    ship.wakeTimer = 0.09;
    ship.wake.push({ x: ship.x, y: ship.y, a: ship.angle + Math.PI, life: 1 });
  }
  for (const w of ship.wake) w.life -= dt * 0.7;
  ship.wake = ship.wake.filter((w) => w.life > 0);
  if (ship.wake.length > 26) ship.wake.splice(0, ship.wake.length - 26);
}
