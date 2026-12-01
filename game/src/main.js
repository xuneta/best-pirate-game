// main.js — Salt & Powder: the game loop, the states (title, sailing, port,
// game over), the raiders, the trading, and the staged scenes screenshots use.

import { WORLD, VIEW, PLAYER, ENEMY, CARGO, HIRE_COST, REPAIR_COST, REPAIR_AMOUNT, WIN_GOLD } from './config.js';
import { buildWorld, updateWind, nearestPort, pickSpawn } from './world.js';
import { mulberry32, range, clamp, dist } from './random.js';
import { makePlayerShip, makeEnemyShip, updatePlayerShip, updateEnemyShip, cargoWeight } from './ships.js';
import { makeArsenal, fireBroadside, updateArsenal, playerCooldown } from './cannons.js';
import { drawSea, drawWorld, drawShip, drawCannonArc, drawArsenal, drawMinimap } from './render.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { makeHud } from './hud.js';

const canvas = document.getElementById('sea');
const ctx = canvas.getContext('2d');
const minimap = document.getElementById('minimap');
const hud = makeHud();
const input = makeInput(canvas);
const audio = makeAudio();

const rng = mulberry32(20261130);
const world = buildWorld(20261130);
const player = makePlayerShip(pickSpawn(rng, world));
const arsenal = makeArsenal();

let enemies = [];
let state = 'title';       // title | play | port | over
let paused = false;
let frozen = false;        // staged screenshot: render a frozen moment
let time = 0;
let day = 1;
let elapsed = 0;
let respawnTimer = 6;
let enemyNameIdx = 0;
let dockedPort = null;

const cam = { x: player.x - VIEW.width / 2, y: player.y - VIEW.height / 2 };

function spawnEnemy() {
  const name = ENEMY.names[enemyNameIdx % ENEMY.names.length];
  enemyNameIdx++;
  // Sail in from beyond the horizon, off the player's bow quarter.
  const a = rng() * Math.PI * 2;
  const d = 950;
  const x = clamp(player.x + Math.cos(a) * d, 120, WORLD.width - 120);
  const y = clamp(player.y + Math.sin(a) * d, 120, WORLD.height - 120);
  enemies.push(makeEnemyShip(name, x, y));
  hud.toast(`⚠️ Enemy sail on the horizon — the ${name}!`);
}

function playerFire() {
  if (player.cooldown > 0 || player.ammo < PLAYER.cannonBalls) {
    if (player.ammo < PLAYER.cannonBalls) hud.toast('Out of powder — dock at a port to restock!');
    return;
  }
  const wx = cam.x + input.mouseX;
  const wy = cam.y + input.mouseY;
  fireBroadside(arsenal, player, wx, wy, { balls: PLAYER.cannonBalls, damage: PLAYER.cannonDamage });
  player.ammo -= PLAYER.cannonBalls;
  player.cooldown = playerCooldown(player);
  audio.cannon();
}

function enemyFire(ship, tx, ty) {
  fireBroadside(arsenal, ship, tx, ty, { balls: 3, damage: ENEMY.cannonDamage });
  audio.cannon();
}

function onBallHit(from, target, damage) {
  audio.hit();
  if (from === 'player' && target.kind === 'enemy') {
    player.score += damage;
    if (target.hull <= 0) sinkEnemy(target);
  }
  if (from === 'enemy' && target.kind === 'player') {
    if (player.hull <= 0) endGame(false);
  }
}

function sinkEnemy(ship) {
  enemies = enemies.filter((e) => e !== ship);
  player.sunk += 1;
  player.gold += ENEMY.bounty;
  player.score += 100 + ENEMY.bounty;
  audio.sink();
  hud.toast(`💀 The ${ship.name} goes down! +${ENEMY.bounty} gold salvage`);
  // Her cargo spills into the sea as a fresh treasure.
  world.treasures.push({ x: ship.x, y: ship.y, taken: false, gold: 40, bob: 0 });
  if (player.gold >= WIN_GOLD) endGame(true);
}

function openPort(port) {
  state = 'port';
  dockedPort = port;
  player.ammo = Math.max(player.ammo, PLAYER.startAmmo);
  hud.openPort(port, player, onTrade);
  hud.wirePortButtons(onHire, onRepair, leavePort);
  hud.setPortNote('Powder restocked free at every port. Buy low, sell high at another port.');
  audio.dock();
}

function leavePort() {
  hud.closePort();
  state = 'play';
  dockedPort = null;
}

function onTrade(kind, key) {
  const port = dockedPort;
  if (!port) return;
  const buy = port.prices[key];
  const sell = Math.max(1, Math.round(buy * 0.85));
  if (kind === 'buy') {
    if (player.gold < buy) { hud.setPortNote('Not enough gold for that.'); return; }
    if (cargoWeight(player) + CARGO[key].weight > PLAYER.holdCapacity) {
      hud.setPortNote('Your hold is full — sell something first.');
      return;
    }
    player.gold -= buy;
    player.cargo[key] += 1;
    audio.coin();
    hud.setPortNote(`Bought 1 ${CARGO[key].label} for ${buy}g.`);
  } else {
    if (player.cargo[key] === 0) return;
    player.cargo[key] -= 1;
    player.gold += sell;
    player.score += Math.max(0, sell - buy);
    audio.coin();
    hud.setPortNote(`Sold 1 ${CARGO[key].label} for ${sell}g.`);
  }
  hud.openPort(port, player, onTrade);
  if (player.gold >= WIN_GOLD) { leavePort(); endGame(true); }
}

function onHire() {
  if (player.crew >= PLAYER.maxCrew) { hud.setPortNote('Your crew is full.'); return; }
  if (player.gold < HIRE_COST) { hud.setPortNote('Not enough gold to hire.'); return; }
  player.gold -= HIRE_COST;
  player.crew += 1;
  audio.coin();
  hud.setPortNote(`A new hand joins the crew! (${player.crew}/${PLAYER.maxCrew})`);
  hud.openPort(dockedPort, player, onTrade);
}

function onRepair() {
  if (player.hull >= PLAYER.maxHull) { hud.setPortNote('Hull is already sound.'); return; }
  if (player.gold < REPAIR_COST) { hud.setPortNote('Not enough gold for repairs.'); return; }
  player.gold -= REPAIR_COST;
  player.hull = Math.min(PLAYER.maxHull, player.hull + REPAIR_AMOUNT);
  audio.dock();
  hud.setPortNote(`Carpenters patch the hull (+${REPAIR_AMOUNT}).`);
  hud.openPort(dockedPort, player, onTrade);
}

function endGame(won) {
  state = 'over';
  hud.closePort();
  const end = document.getElementById('end-screen');
  document.getElementById('end-title').textContent = won
    ? '🏴‍☠️ A LEGEND RETIRES RICH'
    : '🌊 THE SEA CLAIMS ANOTHER';
  document.getElementById('end-stats').innerHTML =
    `Captain of the <b>Sea Gull</b> — <b>${player.gold}</b> gold · <b>${player.sunk}</b> ships sunk · ` +
    `<b>${player.score}</b> score · Day <b>${day}</b>${won ? '<br>The taverns will sing of this voyage.' : '<br>The crew swims for the nearest shore.'}`;
  end.classList.remove('hidden');
}

function update(dt) {
  time += dt;
  elapsed += dt;
  day = 1 + Math.floor(elapsed / 60);
  updateWind(world, dt, rng);

  if (state === 'play') {
    updatePlayerShip(player, input, world, dt);

    // Enemy raiders sail in over time, up to three at once.
    respawnTimer -= dt;
    if (respawnTimer <= 0 && enemies.length < ENEMY.maxAlive) {
      respawnTimer = ENEMY.respawnDelay;
      spawnEnemy();
    }
    for (const e of [...enemies]) updateEnemyShip(e, player, world, dt, enemyFire);

    // Keep ships from sailing through each other.
    for (const e of enemies) {
      const d = dist(player.x, player.y, e.x, e.y);
      if (d < 64 && d > 0.01) {
        const push = (64 - d) / 2;
        const a = Math.atan2(player.y - e.y, player.x - e.x);
        player.x += Math.cos(a) * push;
        player.y += Math.sin(a) * push;
        e.x -= Math.cos(a) * push;
        e.y -= Math.sin(a) * push;
      }
    }

    // Treasure on the swell.
    for (const t of world.treasures) {
      if (!t.taken && dist(player.x, player.y, t.x, t.y) < 46) {
        t.taken = true;
        player.gold += t.gold;
        player.score += t.gold;
        audio.coin();
        hud.toast(`🗝️ Treasure hauled aboard! +${t.gold} gold`);
        if (player.gold >= WIN_GOLD) { endGame(true); return; }
      }
    }

    // Cannon fire from the mouse.
    if (input.clicked) playerFire();

    // Docking.
    if (input.dockKey) {
      const port = nearestPort(world, player.x, player.y, 170);
      if (port) openPort(port);
      else hud.toast('No port near — sail to a red-roofed town on the chart.');
    }
  }

  updateArsenal(arsenal, [player, ...enemies], world, dt, onBallHit);

  // Camera follows the Sea Gull.
  cam.x = clamp(player.x - VIEW.width / 2, 0, WORLD.width - VIEW.width);
  cam.y = clamp(player.y - VIEW.height / 2, 0, WORLD.height - VIEW.height);

  if (input.muteKey) {
    const m = audio.toggleMute();
    hud.toast(m ? '🔇 Sound off' : '🔊 Sound on');
  }
  if (input.pauseKey && state === 'play') {
    paused = !paused;
    hud.toast(paused ? '⏸ Paused — P to resume' : '⛵ Under way!');
  }
  input.clicked = false;
  input.dockKey = false;
  input.muteKey = false;
  input.pauseKey = false;
}

function render() {
  drawSea(ctx, world, cam, time);
  drawWorld(ctx, world, cam);
  if (state === 'play' || state === 'port') {
    const wx = cam.x + input.mouseX;
    const wy = cam.y + input.mouseY;
    const armed = state === 'play' && !paused && player.cooldown <= 0 && player.ammo >= PLAYER.cannonBalls;
    drawCannonArc(ctx, player, wx, wy, PLAYER.cannonRange, armed, cam);
  }
  for (const e of enemies) drawShip(ctx, e, cam, time);
  drawShip(ctx, player, cam, time);
  drawArsenal(ctx, arsenal, cam);
  drawMinimap(minimap, world, player, enemies);
  hud.refresh(player, world, day, paused);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!frozen && !paused) update(dt);
  else if (!frozen) { input.clicked = false; input.dockKey = false; input.muteKey = false; input.pauseKey = false; }
  render();
  requestAnimationFrame(loop);
}

document.getElementById('btn-sail').addEventListener('click', () => {
  document.getElementById('title-screen').classList.add('hidden');
  state = 'play';
  audio.unlock();
  audio.dock();
  hud.toast('⛵ The Sea Gull puts to sea — mind the wind!');
  spawnEnemy();
});
document.getElementById('btn-again').addEventListener('click', () => window.location.reload());

// ---- Staged scenes: ?shot=N renders a real moment of the game for screenshots.
function stageShot(n) {
  document.getElementById('title-screen').classList.add('hidden');
  state = 'play';
  if (n === 1) {
    // Cover: title screen over the open sea.
    document.getElementById('title-screen').classList.remove('hidden');
    state = 'title';
    player.x = 2100; player.y = 1500; player.angle = -0.6;
    return;
  }
  if (n === 2) {
    // Open-sea chase: full sail, wind at the back, enemy on the horizon, arc drawn.
    player.x = 2100; player.y = 1500; player.angle = -0.5;
    player.sail = 2; player.speed = 150;
    player.gold = 1250; player.score = 340; player.sunk = 2;
    player.cargo = { rum: 6, spice: 3, silk: 2 };
    player.crew = 17; player.ammo = 30;
    enemies.push(makeEnemyShip('Crimson Eel', 2450, 1290));
    input.press('KeyW'); // hold full sail through the staged sail
    simulate(2.2);
    // Aim the arc at the raider where she actually is, then fire.
    const eel = enemies[0];
    input.mouseX = eel.x - cam.x;
    input.mouseY = eel.y - cam.y;
    playerFire();
    simulate(0.3);
    player.cooldown = 0; // re-arm so the cannon arc shows in the shot
    frozen = true;
    return;
  }
  if (n === 3) {
    // Docked at Port Kestrel with the crew & cargo panel and the trading table.
    player.x = 700; player.y = 780; player.angle = 0.4;
    player.gold = 486; player.score = 210; player.sunk = 1;
    player.cargo = { rum: 8, spice: 4, silk: 1 };
    player.crew = 16; player.hull = 82;
    enemies.push(makeEnemyShip('Storm Crow', 1500, 1300));
    simulate(1.5);
    frozen = true;
    openPort(world.ports[0]);
    return;
  }
  if (n === 4) {
    // Close broadside duel: smoke, splashes, a raider reeling with low hull.
    player.x = 2100; player.y = 1900; player.angle = -1.2;
    player.sail = 2; player.speed = 140;
    player.gold = 980; player.score = 620; player.sunk = 3;
    player.cargo = { rum: 2, spice: 5, silk: 3 };
    player.crew = 18; player.ammo = 25;
    const foe = makeEnemyShip('Black Widow', 2320, 1730);
    foe.hull = 45; // reeling, but alive for the shot
    enemies.push(foe);
    input.press('KeyW'); // hold full sail through the staged sail
    simulate(1.0);
    // Aim the arc at the raider where she actually is, then fire.
    input.mouseX = foe.x - cam.x;
    input.mouseY = foe.y - cam.y;
    playerFire();
    simulate(0.35);
    player.cooldown = 0; // re-arm so the cannon arc shows in the shot
    frozen = true;
  }
}

function simulate(seconds) {
  const step = 1 / 60;
  let left = seconds;
  while (left > 0) {
    update(step);
    left -= step;
  }
}

const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam) {
  stageShot(parseInt(shotParam, 10) || 1);
  render();
  requestAnimationFrame(loop);
} else {
  requestAnimationFrame(loop);
}
