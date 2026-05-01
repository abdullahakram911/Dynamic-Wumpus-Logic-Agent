
import { WumpusWorld } from './js/world.js';
import { WumpusAgent } from './js/agent.js';
import { UI } from './js/ui.js';
import './style.css';

let world = null;
let agent = null;
let ui = null;
let autoRunInterval = null;

function init() {
  ui = new UI();

  document.getElementById('new-game-btn').addEventListener('click', newGame);
  document.getElementById('step-btn').addEventListener('click', stepAgent);
  document.getElementById('auto-btn').addEventListener('click', toggleAutoRun);
  document.getElementById('reset-btn').addEventListener('click', resetGame);
  document.getElementById('reveal-btn').addEventListener('click', toggleReveal);

  newGame();
}

function newGame() {
  stopAutoRun();
  const rows = clamp(parseInt(document.getElementById('rows-input').value) || 4, 3, 15);
  const cols = clamp(parseInt(document.getElementById('cols-input').value) || 4, 3, 15);

  world = new WumpusWorld(rows, cols);
  agent = new WumpusAgent(world);

  ui.renderGrid(world, agent);
  ui.renderMetrics(agent.getState());
  document.getElementById('log').innerHTML = '';
  ui.log(`New ${rows}×${cols} game started. Agent at (0,0).`);

  const p = agent.lastPercepts;
  if (p) {
    ui.log(`Percepts at (0,0): ${fmtPercepts(p)}`);
  }

  enableButtons(true);
}

function stepAgent() {
  if (!agent || !agent.alive || agent.won || agent.stuck) return;

  const result = agent.step();
  ui.renderGrid(world, agent);
  ui.renderMetrics(agent.getState());

  if (result.done) {
    stopAutoRun();
    if (result.reason === 'dead') {
      ui.log('Agent fell into a hazard and died!');
    } else if (result.reason === 'won') {
      ui.log('Agent found the gold! Victory!');
    } else {
      ui.log('Agent is stuck — no safe cells reachable.');
    }
    enableButtons(false);
  } else {
    const pos = result.position;
    ui.log(`👣 Moved to (${pos.r},${pos.c}). Percepts: ${fmtPercepts(result.percepts)}. Inferences: ${result.inferenceSteps}`);
  }
}

function toggleAutoRun() {
  if (autoRunInterval) {
    stopAutoRun();
  } else {
    const speed = clamp(parseInt(document.getElementById('speed-input').value) || 500, 100, 3000);
    autoRunInterval = setInterval(() => {
      if (!agent || !agent.alive || agent.won || agent.stuck) {
        stopAutoRun();
        return;
      }
      stepAgent();
    }, speed);
    document.getElementById('auto-btn').textContent = '⏸ Pause';
    document.getElementById('auto-btn').classList.add('active');
  }
}

function stopAutoRun() {
  if (autoRunInterval) {
    clearInterval(autoRunInterval);
    autoRunInterval = null;
  }
  const btn = document.getElementById('auto-btn');
  if (btn) {
    btn.textContent = 'Auto Run';
    btn.classList.remove('active');
  }
}

function resetGame() {
  stopAutoRun();
  if (world) {
    agent = new WumpusAgent(world);
    ui.renderGrid(world, agent);
    ui.renderMetrics(agent.getState());
    document.getElementById('log').innerHTML = '';
    ui.log('Agent reset on same grid.');
    enableButtons(true);
  }
}

function toggleReveal() {
  if (!agent) return;
  agent.revealed = !agent.revealed;
  ui.renderGrid(world, agent);
  const btn = document.getElementById('reveal-btn');
  btn.textContent = agent.revealed ? ' Hide' : ' Reveal';
}

function enableButtons(enabled) {
  document.getElementById('step-btn').disabled = !enabled;
}

function fmtPercepts(p) {
  if (!p) return 'None';
  const parts = [];
  if (p.breeze) parts.push(' Breeze');
  if (p.stench) parts.push(' Stench');
  if (p.glitter) parts.push(' Glitter');
  return parts.length > 0 ? parts.join(', ') : 'None';
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

document.addEventListener('DOMContentLoaded', init);
