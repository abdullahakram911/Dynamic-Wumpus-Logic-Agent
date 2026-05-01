/**
 * Knowledge Base (Propositional Logic)
 * Stores CNF clauses and supports TELL/ASK operations.
 * Uses resolution refutation to answer queries.
 */
import { resolutionRefutation } from './resolution.js';

export class KnowledgeBase {
  constructor() {
    this.clauses = []; // Array of arrays of literal strings
    this.clauseKeys = new Set();
    this.totalInferenceSteps = 0;
  }

  /** Add a CNF clause (array of literal strings) if not duplicate */
  addClause(clause) {
    const key = [...clause].sort().join('|');
    if (!this.clauseKeys.has(key)) {
      this.clauseKeys.add(key);
      this.clauses.push([...clause]);
    }
  }

  /**
   * TELL the KB about percepts observed at cell (r, c).
   * Converts percepts into propositional logic clauses.
   *
   * Encoding:
   *   No breeze at (r,c) → ¬P for all adjacent cells
   *   Breeze at (r,c)   → at least one adjacent cell has a pit
   *   No stench at (r,c) → ¬W for all adjacent cells
   *   Stench at (r,c)   → at least one adjacent cell has wumpus
   *   Current cell is safe → ¬P and ¬W for current cell
   */
  tellPercepts(r, c, percepts, adjacents) {
    // Current cell is safe (agent survived)
    this.addClause([`!P_${r}_${c}`]);
    this.addClause([`!W_${r}_${c}`]);

    // === PIT rules ===
    if (!percepts.breeze) {
      // No breeze → no pits in any adjacent cell
      for (const adj of adjacents) {
        this.addClause([`!P_${adj.r}_${adj.c}`]);
      }
    } else {
      // Breeze → at least one adjacent cell has a pit
      this.addClause(adjacents.map(a => `P_${a.r}_${a.c}`));
    }

    // === WUMPUS rules ===
    if (!percepts.stench) {
      // No stench → no wumpus in any adjacent cell
      for (const adj of adjacents) {
        this.addClause([`!W_${adj.r}_${adj.c}`]);
      }
    } else {
      // Stench → wumpus in at least one adjacent cell
      this.addClause(adjacents.map(a => `W_${a.r}_${a.c}`));
    }
  }

  /**
   * ASK the KB: is cell (r,c) safe?
   * Uses resolution refutation to prove ¬P_r_c and ¬W_r_c.
   */
  askSafe(r, c) {
    // Prove ¬P_r_c (no pit)
    const pitResult = resolutionRefutation(this.clauses, [`!P_${r}_${c}`]);
    this.totalInferenceSteps += pitResult.steps;

    if (!pitResult.entailed) {
      return { safe: false, steps: pitResult.steps, reason: 'cannot_prove_no_pit' };
    }

    // Prove ¬W_r_c (no wumpus)
    const wumpResult = resolutionRefutation(this.clauses, [`!W_${r}_${c}`]);
    this.totalInferenceSteps += wumpResult.steps;

    if (!wumpResult.entailed) {
      return { safe: false, steps: pitResult.steps + wumpResult.steps, reason: 'cannot_prove_no_wumpus' };
    }

    return { safe: true, steps: pitResult.steps + wumpResult.steps };
  }

  /**
   * ASK the KB: is cell (r,c) definitely dangerous?
   * Uses resolution refutation to prove P_r_c or W_r_c.
   */
  askDangerous(r, c) {
    const pitResult = resolutionRefutation(this.clauses, [`P_${r}_${c}`]);
    this.totalInferenceSteps += pitResult.steps;
    if (pitResult.entailed) {
      return { dangerous: true, steps: pitResult.steps, hazard: 'pit' };
    }

    const wumpResult = resolutionRefutation(this.clauses, [`W_${r}_${c}`]);
    this.totalInferenceSteps += wumpResult.steps;
    if (wumpResult.entailed) {
      return { dangerous: true, steps: pitResult.steps + wumpResult.steps, hazard: 'wumpus' };
    }

    return { dangerous: false, steps: pitResult.steps + wumpResult.steps };
  }

  reset() {
    this.clauses = [];
    this.clauseKeys = new Set();
    this.totalInferenceSteps = 0;
  }
}
