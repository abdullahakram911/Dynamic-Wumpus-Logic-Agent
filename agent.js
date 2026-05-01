/**
 * Knowledge-Based Wumpus Agent
 * Uses the KB to deduce safe cells and navigate the grid.
 */
import { KnowledgeBase } from './kb.js';

export class WumpusAgent {
  constructor(world) {
    this.world = world;
    this.kb = new KnowledgeBase();
    this.position = { r: 0, c: 0 };
    this.visited = new Set();
    this.safe = new Set();
    this.dangerous = new Set();
    this.unknown = new Set();
    this.path = [];
    this.alive = true;
    this.won = false;
    this.stuck = false;
    this.lastPercepts = null;
    this.lastInferenceSteps = 0;
    this.moveHistory = [];
    this.revealed = false;

    // All cells start as unknown
    for (let r = 0; r < world.rows; r++) {
      for (let c = 0; c < world.cols; c++) {
        this.unknown.add(`${r},${c}`);
      }
    }

    // Add wumpus uniqueness constraints for small grids
    this._addWumpusConstraints();

    // Visit the start cell
    this._visitCell(0, 0);
  }

  /** Add "exactly one wumpus" constraints for small grids */
  _addWumpusConstraints() {
    const totalCells = this.world.rows * this.world.cols;
    if (totalCells > 36) return; // Skip for grids > 6x6

    const cells = [];
    for (let r = 0; r < this.world.rows; r++) {
      for (let c = 0; c < this.world.cols; c++) {
        if (r === 0 && c === 0) continue;
        cells.push({ r, c });
      }
    }

    // At least one wumpus
    this.kb.addClause(cells.map(cell => `W_${cell.r}_${cell.c}`));

    // At most one: for each pair ¬W_i ∨ ¬W_j
    for (let i = 0; i < cells.length; i++) {
      for (let j = i + 1; j < cells.length; j++) {
        this.kb.addClause([
          `!W_${cells[i].r}_${cells[i].c}`,
          `!W_${cells[j].r}_${cells[j].c}`
        ]);
      }
    }
  }

  /** Visit a cell: get percepts, update KB, infer neighbors */
  _visitCell(r, c) {
    const key = `${r},${c}`;
    this.visited.add(key);
    this.safe.add(key);
    this.unknown.delete(key);
    this.position = { r, c };

    // Check if agent dies
    if (this.world.isDangerous(r, c)) {
      this.alive = false;
      this.dangerous.add(key);
      return;
    }

    // Get percepts from environment
    const percepts = this.world.getPercepts(r, c);
    this.lastPercepts = percepts;

    if (percepts.glitter) this.won = true;

    // TELL KB
    const adjacents = this.world.getAdjacent(r, c);
    this.kb.tellPercepts(r, c, percepts, adjacents);

    // Infer safety of all reachable unclassified cells
    this._inferCells();
  }

  /** Run inference on all unclassified cells adjacent to visited cells */
  _inferCells() {
    this.lastInferenceSteps = 0;
    const candidates = new Set();

    // Collect all unclassified cells adjacent to any visited cell
    for (const vKey of this.visited) {
      const [vr, vc] = vKey.split(',').map(Number);
      for (const adj of this.world.getAdjacent(vr, vc)) {
        const aKey = `${adj.r},${adj.c}`;
        if (!this.safe.has(aKey) && !this.dangerous.has(aKey)) {
          candidates.add(aKey);
        }
      }
    }

    for (const cKey of candidates) {
      const [cr, cc] = cKey.split(',').map(Number);

      // ASK KB: is it safe?
      const safeResult = this.kb.askSafe(cr, cc);
      this.lastInferenceSteps += safeResult.steps;
      if (safeResult.safe) {
        this.safe.add(cKey);
        this.unknown.delete(cKey);
        continue;
      }

      // ASK KB: is it definitely dangerous?
      const dangerResult = this.kb.askDangerous(cr, cc);
      this.lastInferenceSteps += dangerResult.steps;
      if (dangerResult.dangerous) {
        this.dangerous.add(cKey);
        this.unknown.delete(cKey);
      }
    }
  }

  /** Agent takes one step. Returns result object. */
  step() {
    if (!this.alive || this.won || this.stuck) {
      return { done: true, reason: !this.alive ? 'dead' : this.won ? 'won' : 'stuck' };
    }

    // Find unvisited safe cells
    const frontier = [];
    for (const key of this.safe) {
      if (!this.visited.has(key)) {
        const [r, c] = key.split(',').map(Number);
        frontier.push({ r, c });
      }
    }

    if (frontier.length > 0) {
      // Move to the closest unvisited safe cell
      const target = this._findClosest(frontier);
      this.path.push({ ...this.position });
      this.moveHistory.push({ from: { ...this.position }, to: target });
      this._visitCell(target.r, target.c);

      return {
        done: !this.alive || this.won,
        reason: !this.alive ? 'dead' : this.won ? 'won' : 'exploring',
        position: { ...this.position },
        percepts: this.lastPercepts,
        inferenceSteps: this.lastInferenceSteps,
      };
    }

    // No unvisited safe cells — re-infer everything once more
    this._inferCells();

    // Check again
    for (const key of this.safe) {
      if (!this.visited.has(key)) {
        const [r, c] = key.split(',').map(Number);
        frontier.push({ r, c });
      }
    }

    if (frontier.length > 0) {
      return this.step();
    }

    // Truly stuck
    this.stuck = true;
    return { done: true, reason: 'stuck' };
  }

  /** Manhattan-distance closest cell to current position */
  _findClosest(cells) {
    let best = cells[0];
    let bestDist = Infinity;
    for (const cell of cells) {
      const dist = Math.abs(cell.r - this.position.r) + Math.abs(cell.c - this.position.c);
      if (dist < bestDist) {
        bestDist = dist;
        best = cell;
      }
    }
    return best;
  }

  /** Get snapshot of agent state for rendering */
  getState() {
    const totalCells = this.world.rows * this.world.cols;
    return {
      position: { ...this.position },
      visited: new Set(this.visited),
      safe: new Set(this.safe),
      dangerous: new Set(this.dangerous),
      unknown: new Set(this.unknown),
      alive: this.alive,
      won: this.won,
      stuck: this.stuck,
      percepts: this.lastPercepts,
      inferenceSteps: this.kb.totalInferenceSteps,
      lastStepInferences: this.lastInferenceSteps,
      kbClauseCount: this.kb.clauses.length,
      moveCount: this.moveHistory.length,
      visitedCount: this.visited.size,
      totalCells,
    };
  }
}
