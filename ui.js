/**
 * UI Rendering Module
 * Handles grid visualization and metrics dashboard updates.
 */
export class UI {
  constructor() {
    this.gridContainer = document.getElementById('grid');
    this.logContainer = document.getElementById('log');
  }

  /** Render the grid with cell states, icons, and percepts */
  renderGrid(world, agent) {
    const state = agent.getState();
    this.gridContainer.innerHTML = '';
    this.gridContainer.style.gridTemplateColumns = `repeat(${world.cols}, 1fr)`;

    for (let r = 0; r < world.rows; r++) {
      for (let c = 0; c < world.cols; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        const key = `${r},${c}`;

        const isAgent = state.position.r === r && state.position.c === c;
        const isVisited = state.visited.has(key);
        const isSafe = state.safe.has(key);
        const isDangerous = state.dangerous.has(key);
        const gameOver = !state.alive || state.won || state.stuck;

        // Cell color class
        if (isDangerous) cell.classList.add('danger');
        else if (isSafe) cell.classList.add('safe');
        else cell.classList.add('unknown');

        if (isAgent) cell.classList.add('agent-cell');
        if (isVisited) cell.classList.add('visited');

        // Build cell content
        let icons = '';

        // Agent icon
        if (isAgent && state.alive) {
          icons += '<span class="icon agent-icon">🤖</span>';
        } else if (isAgent && !state.alive) {
          icons += '<span class="icon death-icon">💀</span>';
        }

        // Percept icons for visited cells
        if (isVisited && state.alive) {
          const p = world.getPercepts(r, c);
          if (p.breeze) icons += '<span class="icon percept-icon" title="Breeze">💨</span>';
          if (p.stench) icons += '<span class="icon percept-icon" title="Stench">🦨</span>';
          if (p.glitter) icons += '<span class="icon percept-icon" title="Glitter">✨</span>';
        }

        // Reveal hazards on game over or if agent.revealed
        if (gameOver || agent.revealed) {
          if (world.hasPit(r, c)) icons += '<span class="icon hazard-icon" title="Pit">🕳️</span>';
          if (world.hasWumpus(r, c)) icons += '<span class="icon hazard-icon" title="Wumpus">👹</span>';
          if (world.goldPos && r === world.goldPos.r && c === world.goldPos.c) {
            icons += '<span class="icon gold-icon" title="Gold">🏆</span>';
          }
        }

        // Confirmed hazards even during gameplay
        if (!gameOver && !agent.revealed && isDangerous) {
          if (!icons.includes('🕳️') && !icons.includes('👹')) {
            icons += '<span class="icon hazard-icon">⚠️</span>';
          }
        }

        // Coordinate
        icons += `<span class="cell-coord">${r},${c}</span>`;

        cell.innerHTML = icons;
        this.gridContainer.appendChild(cell);
      }
    }
  }

  /** Update the metrics dashboard */
  renderMetrics(state) {
    this._setText('inference-steps', state.inferenceSteps.toLocaleString());
    this._setText('last-step-inferences', state.lastStepInferences.toLocaleString());

    const percText = this._formatPercepts(state.percepts);
    this._setText('current-percepts', percText);
    this._setText('cells-explored', `${state.visitedCount} / ${state.totalCells}`);
    this._setText('kb-clauses', state.kbClauseCount.toLocaleString());
    this._setText('move-count', state.moveCount);

    // Safe / Dangerous counts
    this._setText('safe-count', state.safe.size);
    this._setText('danger-count', state.dangerous.size);

    // Status
    let statusText = '🟢 Exploring';
    let statusClass = 'status-alive';
    if (!state.alive) { statusText = '💀 Dead'; statusClass = 'status-dead'; }
    else if (state.won) { statusText = '🏆 Gold Found!'; statusClass = 'status-won'; }
    else if (state.stuck) { statusText = '🚫 Stuck'; statusClass = 'status-stuck'; }

    const el = document.getElementById('agent-status');
    if (el) {
      el.textContent = statusText;
      el.className = `metric-value ${statusClass}`;
    }

    // Progress bar
    const pct = Math.round((state.visitedCount / state.totalCells) * 100);
    const bar = document.getElementById('explore-bar');
    if (bar) bar.style.width = `${pct}%`;
  }

  /** Append a log entry */
  log(message) {
    if (!this.logContainer) return;
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    const time = new Date().toLocaleTimeString();
    entry.innerHTML = `<span class="log-time">[${time}]</span> ${message}`;
    this.logContainer.prepend(entry);

    // Keep max 50 entries
    while (this.logContainer.children.length > 50) {
      this.logContainer.removeChild(this.logContainer.lastChild);
    }
  }

  _setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  _formatPercepts(p) {
    if (!p) return 'None';
    const parts = [];
    if (p.breeze) parts.push('💨 Breeze');
    if (p.stench) parts.push('🦨 Stench');
    if (p.glitter) parts.push('✨ Glitter');
    return parts.length > 0 ? parts.join(', ') : 'None';
  }
}
