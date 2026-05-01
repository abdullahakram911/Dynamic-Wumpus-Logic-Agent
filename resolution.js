/**
 * Resolution Refutation Engine
 * Implements propositional logic resolution for the Wumpus World KB.
 * Literals: "P_2_3" (positive), "!P_2_3" (negative)
 * Clauses: arrays of literal strings
 */

/** Negate a literal: "P_1_2" <-> "!P_1_2" */
export function negateLiteral(lit) {
  return lit.startsWith('!') ? lit.slice(1) : '!' + lit;
}

/** Canonical key for a clause (sorted literals joined) */
function clauseKey(clauseSet) {
  return [...clauseSet].sort().join('|');
}

/** Check if clause contains both L and !L */
function isTautology(clauseSet) {
  for (const lit of clauseSet) {
    if (clauseSet.has(negateLiteral(lit))) return true;
  }
  return false;
}

/**
 * Resolve two clause-sets on complementary literals.
 * Returns array of resolvent Sets (may be empty).
 */
function resolvePair(c1, c2) {
  const results = [];
  for (const lit of c1) {
    const neg = negateLiteral(lit);
    if (c2.has(neg)) {
      const resolvent = new Set();
      for (const l of c1) if (l !== lit) resolvent.add(l);
      for (const l of c2) if (l !== neg) resolvent.add(l);
      if (!isTautology(resolvent)) {
        results.push(resolvent);
      }
    }
  }
  return results;
}

/**
 * Unit propagation: simplify clause set using unit clauses.
 * Mutates the map in place. Returns { contradiction, steps }.
 */
function unitPropagate(clauseMap) {
  let changed = true;
  let steps = 0;

  while (changed) {
    changed = false;
    const units = [];

    for (const [, clause] of clauseMap) {
      if (clause.size === 1) {
        units.push([...clause][0]);
      }
    }

    for (const unitLit of units) {
      const negLit = negateLiteral(unitLit);
      const toRemove = [];

      for (const [key, clause] of clauseMap) {
        if (clause.has(unitLit) && clause.size > 1) {
          toRemove.push(key); // satisfied
        } else if (clause.has(negLit)) {
          clause.delete(negLit);
          steps++;
          if (clause.size === 0) {
            return { contradiction: true, steps };
          }
          // Re-key this clause
          const newKey = clauseKey(clause);
          if (newKey !== key) {
            toRemove.push(key);
            clauseMap.set(newKey, clause);
          }
          changed = true;
        }
      }

      for (const k of toRemove) {
        clauseMap.delete(k);
      }
    }
  }

  return { contradiction: false, steps };
}

/**
 * Resolution Refutation (Set-of-Support Strategy)
 *
 * To prove KB ⊨ α (where α is a conjunction of literals):
 *   1. Negate α → add ¬α clauses to KB
 *   2. Try to derive the empty clause
 *
 * @param {Array<Array<string>>} kbClauses - KB as array of clauses
 * @param {Array<string>} queryLiterals - Literals to prove (conjunctive)
 * @returns {{ entailed: boolean, steps: number }}
 */
export function resolutionRefutation(kbClauses, queryLiterals) {
  const clauseMap = new Map();

  // Deep-copy KB clauses into map
  for (const c of kbClauses) {
    const clause = new Set(c);
    if (clause.size === 0) continue;
    clauseMap.set(clauseKey(clause), clause);
  }

  // Add negation of query literals
  const support = [];
  for (const lit of queryLiterals) {
    const negClause = new Set([negateLiteral(lit)]);
    const key = clauseKey(negClause);
    if (!clauseMap.has(key)) {
      clauseMap.set(key, negClause);
      support.push(negClause);
    }
  }

  // Phase 1: Unit propagation (fast)
  const upResult = unitPropagate(new Map(clauseMap));
  let steps = upResult.steps;
  if (upResult.contradiction) {
    return { entailed: true, steps };
  }

  // Phase 2: Set-of-support resolution
  const MAX_STEPS = 15000;
  const allKeys = new Set(clauseMap.keys());
  let queue = [...support];

  while (queue.length > 0 && steps < MAX_STEPS) {
    const nextQueue = [];

    for (const current of queue) {
      if (steps >= MAX_STEPS) break;

      for (const [, other] of clauseMap) {
        if (current === other) continue;
        steps++;

        const resolvents = resolvePair(current, other);
        for (const resolvent of resolvents) {
          if (resolvent.size === 0) {
            return { entailed: true, steps };
          }
          const key = clauseKey(resolvent);
          if (!allKeys.has(key)) {
            allKeys.add(key);
            clauseMap.set(key, resolvent);
            nextQueue.push(resolvent);
          }
        }
      }
    }

    queue = nextQueue;
  }

  return { entailed: false, steps };
}
