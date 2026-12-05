// Shortest path on the 15 × 15 grid (four directions), using breadth-first search.

import { MAP_SIZE, isWalkable } from './map-data.js';

/** Returns the list of tiles from start (exclusive) to goal (inclusive), or null if unreachable. */
export function findPath(start, goal) {
  if (!isWalkable(goal.x, goal.y)) return null;
  if (start.x === goal.x && start.y === goal.y) return [];
  const key = (x, y) => y * MAP_SIZE + x;
  const prev = new Map([[key(start.x, start.y), null]]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const k = key(nx, ny);
      if (prev.has(k) || !isWalkable(nx, ny)) continue;
      prev.set(k, cur);
      if (nx === goal.x && ny === goal.y) {
        const path = [{ x: nx, y: ny }];
        let p = cur;
        while (p && !(p.x === start.x && p.y === start.y)) { path.unshift(p); p = prev.get(key(p.x, p.y)); }
        return path;
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}
