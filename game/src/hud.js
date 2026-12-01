// hud.js — the DOM panels around the canvas: gold, crew & cargo, the wind rose,
// toasts, and the port trading table.

import { CARGO, HIRE_COST, REPAIR_COST, REPAIR_AMOUNT, SAIL_LEVELS, PLAYER, WIN_GOLD, windName } from './config.js';
import { cargoWeight } from './ships.js';

export function makeHud() {
  const $ = (id) => document.getElementById(id);
  const els = {
    gold: $('stat-gold'), score: $('stat-score'), ships: $('stat-ships'),
    day: $('stat-day'), hull: $('hull-fill'),
    windArrow: $('wind-arrow'), windName: $('wind-name'), windSpeed: $('wind-speed'),
    crew: $('crew-count'), sail: $('sail-state'), ammo: $('ammo-count'),
    rum: $('cargo-rum'), spice: $('cargo-spice'), silk: $('cargo-silk'),
    total: $('cargo-total'), toast: $('toast'),
    portPanel: $('port-panel'), portName: $('port-name'),
    tradeBody: $('trade-body'), portNote: $('port-note'),
  };
  let toastTimer = 0;

  function toast(msg, ms = 2600) {
    els.toast.textContent = msg;
    els.toast.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { els.toast.style.opacity = '0'; }, ms);
  }

  function refresh(player, world, day, paused) {
    els.gold.innerHTML = `🪙 Gold <b>${player.gold}</b> / ${WIN_GOLD}`;
    els.score.innerHTML = `★ Score <b>${player.score}</b>`;
    els.ships.innerHTML = `💀 Sunk <b>${player.sunk}</b>`;
    els.day.innerHTML = `Day <b>${day}</b>${paused ? ' ⏸' : ''}`;
    els.hull.style.width = `${Math.max(0, player.hull / PLAYER.maxHull * 100)}%`;
    els.windName.textContent = windName(world.wind.angle);
    els.windSpeed.textContent = Math.round(world.wind.speed);
    els.windArrow.style.transform = `rotate(${world.wind.angle}rad)`;
    els.crew.textContent = `${player.crew} / ${PLAYER.maxCrew}`;
    els.sail.textContent = SAIL_LEVELS[player.sail];
    els.ammo.textContent = `${player.ammo}`;
    els.rum.textContent = `${player.cargo.rum}`;
    els.spice.textContent = `${player.cargo.spice}`;
    els.silk.textContent = `${player.cargo.silk}`;
    els.total.textContent = `${cargoWeight(player)} / ${PLAYER.holdCapacity} ⚖️`;
  }

  function openPort(port, player, onTrade) {
    els.portPanel.classList.remove('hidden');
    els.portName.textContent = port.name.toUpperCase();
    els.portNote.textContent = `Buy low here, sell high at another port. A full hold slows your ship.`;
    const rows = Object.keys(CARGO).map((key) => {
      const buy = port.prices[key];
      const sell = Math.max(1, Math.round(buy * 0.85));
      return `<tr>
        <td>${CARGO[key].label}</td>
        <td><b>${buy}g</b></td><td><b>${sell}g</b></td><td>${player.cargo[key]}</td>
        <td>
          <button data-buy="${key}" ${player.gold < buy || cargoWeight(player) + CARGO[key].weight > PLAYER.holdCapacity ? 'disabled' : ''}>Buy</button>
          <button data-sell="${key}" ${player.cargo[key] === 0 ? 'disabled' : ''}>Sell</button>
        </td>
      </tr>`;
    }).join('');
    els.tradeBody.innerHTML = rows;
    els.tradeBody.querySelectorAll('[data-buy]').forEach((b) =>
      b.addEventListener('click', () => onTrade('buy', b.dataset.buy)));
    els.tradeBody.querySelectorAll('[data-sell]').forEach((b) =>
      b.addEventListener('click', () => onTrade('sell', b.dataset.sell)));
  }

  function closePort() {
    els.portPanel.classList.add('hidden');
  }

  function wirePortButtons(onHire, onRepair, onLeave) {
    $('btn-hire').textContent = `👥 Hire crew — ${HIRE_COST}g`;
    $('btn-repair').textContent = `🔧 Repair hull — ${REPAIR_COST}g (+${REPAIR_AMOUNT})`;
    $('btn-hire').onclick = onHire;
    $('btn-repair').onclick = onRepair;
    $('btn-leave').onclick = onLeave;
  }

  function setPortNote(msg) { els.portNote.textContent = msg; }

  return { refresh, toast, openPort, closePort, wirePortButtons, setPortNote };
}
