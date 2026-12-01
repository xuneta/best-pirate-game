// render.js — everything the eye sees: the charted sea, the ships under sail,
// the cannon arc drawn on the water, and the parchment minimap.

import { WORLD, VIEW, PLAYER, ENEMY } from './config.js';
import { aimCone } from './cannons.js';

export function drawSea(ctx, world, cam, time) {
  // Deep-water gradient.
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#0e6d94');
  g.addColorStop(0.5, '#0a5578');
  g.addColorStop(1, '#084a68');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Faint chart grid, as if drawn on the sea itself.
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  const grid = 210;
  const ox = -(cam.x % grid);
  const oy = -(cam.y % grid);
  ctx.beginPath();
  for (let x = ox; x < VIEW.width; x += grid) { ctx.moveTo(x, 0); ctx.lineTo(x, VIEW.height); }
  for (let y = oy; y < VIEW.height; y += grid) { ctx.moveTo(0, y); ctx.lineTo(VIEW.width, y); }
  ctx.stroke();

  // Drifting wave crests.
  ctx.strokeStyle = 'rgba(190,235,255,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const w of world.waves) {
    const sx = w.x - cam.x;
    const sy = w.y - cam.y;
    if (sx < -80 || sx > VIEW.width + 80 || sy < -20 || sy > VIEW.height + 20) continue;
    const bob = Math.sin(time * 1.4 + w.phase) * 3;
    ctx.moveTo(sx - w.len / 2, sy + bob);
    ctx.quadraticCurveTo(sx, sy + bob - 5, sx + w.len / 2, sy + bob);
  }
  ctx.stroke();

  // Compass rose, fixed to the world at the chart's heart.
  drawCompassRose(ctx, 2100 - cam.x, 1500 - cam.y, time);
}

function drawCompassRose(ctx, x, y, time) {
  if (x < -160 || x > VIEW.width + 160 || y < -160 || y > VIEW.height + 160) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 90, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.sin(time * 0.2) * 0.02;
    const len = i % 2 === 0 ? 90 : 62;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -98);
  ctx.restore();
}

export function drawWorld(ctx, world, cam) {
  // Reefs — pale shallows with a dark heart.
  for (const rf of world.reefs) {
    const sx = rf.x - cam.x, sy = rf.y - cam.y;
    if (sx < -90 || sx > VIEW.width + 90 || sy < -90 || sy > VIEW.height + 90) continue;
    ctx.fillStyle = 'rgba(64,190,170,0.35)';
    ctx.beginPath(); ctx.arc(sx, sy, rf.r + 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e6f66';
    ctx.beginPath(); ctx.arc(sx, sy, rf.r * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7fd8c8';
    ctx.beginPath(); ctx.arc(sx - rf.r * 0.3, sy - rf.r * 0.2, rf.r * 0.2, 0, Math.PI * 2); ctx.fill();
  }

  // Islands — sand ring, green heart, palms.
  for (const is of world.islands) {
    const sx = is.x - cam.x, sy = is.y - cam.y;
    if (sx < -is.r - 40 || sx > VIEW.width + is.r + 40 || sy < -is.r - 40 || sy > VIEW.height + is.r + 40) continue;
    ctx.fillStyle = '#e8cf8f';
    ctx.beginPath(); ctx.arc(sx, sy, is.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f9e4d';
    ctx.beginPath(); ctx.arc(sx, sy, is.r * 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2f7d3c';
    ctx.beginPath(); ctx.arc(sx - is.r * 0.25, sy + is.r * 0.15, is.r * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2f7d3c';
    ctx.beginPath(); ctx.arc(sx + is.r * 0.3, sy - is.r * 0.25, is.r * 0.26, 0, Math.PI * 2); ctx.fill();
    drawPalm(ctx, sx - is.r * 0.1, sy - is.r * 0.1);
    drawPalm(ctx, sx + is.r * 0.35, sy + is.r * 0.3);
    ctx.fillStyle = 'rgba(20,40,20,0.85)';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(is.name, sx, sy + is.r + 20);
  }

  // Ports — stone quay, rooftops, flag.
  for (const p of world.ports) {
    const sx = p.x - cam.x, sy = p.y - cam.y;
    if (sx < -160 || sx > VIEW.width + 160 || sy < -160 || sy > VIEW.height + 160) continue;
    ctx.fillStyle = '#b09a6a';
    ctx.beginPath(); ctx.arc(sx, sy, 74, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a6f3f';
    ctx.fillRect(sx - 52, sy - 30, 104, 60);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(sx - 44, sy - 30); ctx.lineTo(sx - 22, sy - 52); ctx.lineTo(sx, sy - 30);
    ctx.moveTo(sx + 4, sy - 30); ctx.lineTo(sx + 26, sy - 52); ctx.lineTo(sx + 48, sy - 30);
    ctx.fill();
    ctx.fillStyle = '#f4e8c8';
    ctx.fillRect(sx - 52, sy + 30, 104, 8);
    ctx.strokeStyle = '#5b4326';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx, sy - 52); ctx.lineTo(sx, sy - 92); ctx.stroke();
    ctx.fillStyle = '#ffd75e';
    ctx.beginPath();
    ctx.moveTo(sx, sy - 92); ctx.lineTo(sx + 26, sy - 85); ctx.lineTo(sx, sy - 78);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#12283a';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.name.toUpperCase(), sx, sy + 96);
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('— dock here : press E —', sx, sy + 114);
  }

  // Treasure chests bobbing on the swell.
  for (const t of world.treasures) {
    if (t.taken) continue;
    const sx = t.x - cam.x, sy = t.y - cam.y + Math.sin(t.bob) * 3;
    if (sx < -40 || sx > VIEW.width + 40 || sy < -40 || sy > VIEW.height + 40) continue;
    ctx.fillStyle = 'rgba(255,215,94,0.25)';
    ctx.beginPath(); ctx.arc(sx, sy, 26 + Math.sin(t.bob * 2) * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(sx - 13, sy - 9, 26, 18);
    ctx.fillStyle = '#c9a227';
    ctx.fillRect(sx - 13, sy - 3, 26, 4);
    ctx.fillRect(sx - 2, sy - 9, 4, 18);
    ctx.fillStyle = '#ffd75e';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', sx, sy - 14);
  }
}

function drawPalm(ctx, x, y) {
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.quadraticCurveTo(x + 3, y, x + 8, y - 10); ctx.stroke();
  ctx.strokeStyle = '#2f7d3c';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.55;
    ctx.beginPath();
    ctx.moveTo(x + 8, y - 10);
    ctx.quadraticCurveTo(x + 8 + Math.cos(a) * 12, y - 10 + Math.sin(a) * 8, x + 8 + Math.cos(a) * 20, y - 10 + Math.sin(a) * 14);
    ctx.stroke();
  }
}

/** The cannon arc: a dashed wedge on the water from the ship toward the aim. */
export function drawCannonArc(ctx, ship, aimX, aimY, range, armed, cam) {
  if (!armed) return;
  const { aim, spread } = aimCone(ship, aimX, aimY);
  const sx = ship.x - cam.x, sy = ship.y - cam.y;
  const ax = aimX - cam.x, ay = aimY - cam.y;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 215, 94, 0.16)';
  ctx.strokeStyle = '#ffd75e';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.arc(sx, sy, range, aim - spread / 2, aim + spread / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  // Range ring and aim point.
  ctx.beginPath(); ctx.arc(sx, sy, range, aim - spread / 2, aim + spread / 2); ctx.stroke();
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath(); ctx.arc(ax, ay, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd75e';
  ctx.beginPath(); ctx.arc(ax, ay, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

export function drawShip(ctx, ship, cam, time) {
  const sx = ship.x - cam.x, sy = ship.y - cam.y;
  if (sx < -120 || sx > VIEW.width + 120 || sy < -120 || sy > VIEW.height + 120) return;
  const isPlayer = ship.kind === 'player';
  const bob = Math.sin(time * 1.6 + ship.x * 0.01) * 2;

  // Wake foam.
  for (const w of ship.wake) {
    const wx = w.x - cam.x, wy = w.y - cam.y;
    ctx.fillStyle = `rgba(220,245,255,${0.22 * w.life})`;
    ctx.beginPath(); ctx.arc(wx, wy, 5 + (1 - w.life) * 8, 0, Math.PI * 2); ctx.fill();
  }

  ctx.save();
  ctx.translate(sx, sy + bob);
  ctx.rotate(ship.angle + Math.PI / 2);

  // Hull — long, dark, gold-trimmed; the enemy is black-and-crimson.
  ctx.fillStyle = isPlayer ? '#5b3a1e' : '#1d1d24';
  ctx.beginPath();
  ctx.moveTo(0, -42);
  ctx.quadraticCurveTo(16, -20, 15, 14);
  ctx.quadraticCurveTo(14, 38, 0, 44);
  ctx.quadraticCurveTo(-14, 38, -15, 14);
  ctx.quadraticCurveTo(-16, -20, 0, -42);
  ctx.fill();
  ctx.strokeStyle = isPlayer ? '#c9a227' : '#c0392b';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = isPlayer ? '#7a4a21' : '#2c2c38';
  ctx.fillRect(-11, -30, 22, 62);
  // Gun ports.
  ctx.fillStyle = '#111';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(-14, -18 + i * 18, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, -18 + i * 18, 2.6, 0, Math.PI * 2); ctx.fill();
  }

  // Sails — white with a red gull for the player, black with a crimson eel for raiders.
  const sailColor = isPlayer ? '#f7f2df' : '#23232e';
  const emblem = isPlayer ? '#c0392b' : '#e2483d';
  ctx.fillStyle = sailColor;
  ctx.strokeStyle = isPlayer ? '#8a6f3f' : '#000';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.quadraticCurveTo(24, -34, 20, -6);
  ctx.quadraticCurveTo(10, 2, 0, 0);
  ctx.quadraticCurveTo(-10, 2, -20, -6);
  ctx.quadraticCurveTo(-24, -34, 0, -58);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.quadraticCurveTo(18, 16, 14, 32);
  ctx.quadraticCurveTo(0, 38, -14, 32);
  ctx.quadraticCurveTo(-18, 16, 0, 6);
  ctx.fill(); ctx.stroke();
  // Mast + emblem.
  ctx.strokeStyle = '#4a2f14';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(0, 40); ctx.stroke();
  ctx.fillStyle = emblem;
  ctx.beginPath();
  if (isPlayer) {
    // A gull in flight.
    ctx.moveTo(-8, -34); ctx.quadraticCurveTo(0, -42, 8, -34);
    ctx.quadraticCurveTo(0, -30, -8, -34);
  } else {
    // A coiled eel.
    ctx.arc(0, -32, 7, 0, Math.PI * 2);
  }
  ctx.fill();
  // Stern flag.
  ctx.strokeStyle = '#4a2f14';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(0, 56); ctx.stroke();
  ctx.fillStyle = emblem;
  ctx.beginPath();
  ctx.moveTo(0, 40); ctx.lineTo(16, 44); ctx.lineTo(0, 49);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // Name + hull bar above the ship.
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillStyle = isPlayer ? '#ffe9a8' : '#ff9d9d';
  ctx.fillText(ship.name, sx, sy - 66);
  const maxHull = isPlayer ? PLAYER.maxHull : ENEMY.maxHull;
  const frac = Math.max(0, ship.hull / maxHull);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(sx - 26, sy - 60, 52, 6);
  ctx.fillStyle = frac > 0.5 ? '#5ec96a' : frac > 0.25 ? '#ffb13d' : '#e2483d';
  ctx.fillRect(sx - 26, sy - 60, 52 * frac, 6);
  if (ship.flash > 0) {
    ctx.fillStyle = `rgba(255,80,60,${ship.flash * 1.6})`;
    ctx.beginPath(); ctx.arc(sx, sy, 46, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawArsenal(ctx, arsenal, cam) {
  for (const sm of arsenal.smokes) {
    ctx.fillStyle = `rgba(220,220,220,${0.5 * sm.life})`;
    ctx.beginPath(); ctx.arc(sm.x - cam.x, sm.y - cam.y, sm.r, 0, Math.PI * 2); ctx.fill();
  }
  for (const sp of arsenal.splashes) {
    ctx.strokeStyle = sp.hit
      ? `rgba(255,180,80,${sp.life})`
      : `rgba(200,240,255,${sp.life * 1.4})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sp.x - cam.x, sp.y - cam.y, sp.r, 0, Math.PI * 2); ctx.stroke();
  }
  for (const b of arsenal.balls) {
    const h = Math.sin(Math.min(1, b.arc * 1.6) * Math.PI) * 16; // lobbed arc
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(b.x - cam.x, b.y - cam.y - h, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.arc(b.x - cam.x, b.y - cam.y, 4, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawMinimap(canvas, world, player, enemies) {
  const ctx = canvas.getContext('2d');
  const sx = canvas.width / WORLD.width;
  const sy = canvas.height / WORLD.height;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  // Parchment sea.
  ctx.fillStyle = '#e8d5a3';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(120,90,40,0.35)';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
  for (const is of world.islands) {
    ctx.fillStyle = '#3f9e4d';
    ctx.beginPath(); ctx.arc(is.x * sx, is.y * sy, Math.max(4, is.r * sx), 0, Math.PI * 2); ctx.fill();
  }
  for (const p of world.ports) {
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(p.x * sx - 3, p.y * sy - 3, 6, 6);
  }
  for (const t of world.treasures) {
    if (t.taken) continue;
    ctx.fillStyle = '#c9a227';
    ctx.font = 'bold 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✦', t.x * sx, t.y * sy + 3);
  }
  for (const e of enemies) {
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(e.x * sx, e.y * sy, 4, 0, Math.PI * 2); ctx.fill();
  }
  // The player: a gold ship marker with a ring.
  ctx.strokeStyle = '#7a5b00';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(player.x * sx, player.y * sy, 7, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#7a5b00';
  ctx.beginPath(); ctx.arc(player.x * sx, player.y * sy, 3.5, 0, Math.PI * 2); ctx.fill();
}
