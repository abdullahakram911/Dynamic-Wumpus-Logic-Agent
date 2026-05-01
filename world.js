/**
 * Wumpus World Environment
 * Manages the grid, hazard placement, and percept generation.
 */
export class WumpusWorld {
  constructor(rows, cols) {
    this.rows = rows;
    this.cols = cols;
    this.pits = new Set();
    this.wumpusPos = null;
    this.goldPos = null;
    this.generate();
  }

  /** Randomly place pits, wumpus, and gold */
  generate() {
    this.pits = new Set();

    // Place pits (~15% chance, never on start cell)
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (r === 0 && c === 0) continue;
        if (Math.random() < 0.15) {
          this.pits.add(`${r},${c}`);
        }
      }
    }

    // Ensure at least 1 pit exists
    if (this.pits.size === 0) {
      let placed = false;
      while (!placed) {
        const r = Math.floor(Math.random() * this.rows);
        const c = Math.floor(Math.random() * this.cols);
        if (r === 0 && c === 0) continue;
        this.pits.add(`${r},${c}`);
        placed = true;
      }
    }

    // Place wumpus (not on start cell)
    let wr, wc;
    do {
      wr = Math.floor(Math.random() * this.rows);
      wc = Math.floor(Math.random() * this.cols);
    } while (wr === 0 && wc === 0);
    this.wumpusPos = { r: wr, c: wc };

    // Place gold (not on start cell)
    let gr, gc;
    do {
      gr = Math.floor(Math.random() * this.rows);
      gc = Math.floor(Math.random() * this.cols);
    } while (gr === 0 && gc === 0);
    this.goldPos = { r: gr, c: gc };
  }

  /** Get orthogonally adjacent cells */
  getAdjacent(r, c) {
    const adj = [];
    if (r > 0) adj.push({ r: r - 1, c });
    if (r < this.rows - 1) adj.push({ r: r + 1, c });
    if (c > 0) adj.push({ r, c: c - 1 });
    if (c < this.cols - 1) adj.push({ r, c: c + 1 });
    return adj;
  }

  /** Get percepts at a cell */
  getPercepts(r, c) {
    const adj = this.getAdjacent(r, c);
    let breeze = false;
    let stench = false;

    for (const a of adj) {
      if (this.pits.has(`${a.r},${a.c}`)) breeze = true;
      if (this.wumpusPos && a.r === this.wumpusPos.r && a.c === this.wumpusPos.c) stench = true;
    }

    const glitter = this.goldPos && r === this.goldPos.r && c === this.goldPos.c;
    return { breeze, stench, glitter };
  }

  hasPit(r, c) { return this.pits.has(`${r},${c}`); }
  hasWumpus(r, c) { return this.wumpusPos && r === this.wumpusPos.r && c === this.wumpusPos.c; }
  isDangerous(r, c) { return this.hasPit(r, c) || this.hasWumpus(r, c); }
}
