// Lightweight grid A* navigation for the procedural forest.
// The world supplies collision queries; this module owns only a cached walkability grid and paths.
export function createGridNavigator({
  isBlocked,
  worldLimit = 78,
  cellSize = 2,
  maxExpandedNodes = 1800,
} = {}) {
  if (typeof isBlocked !== "function" || !Number.isFinite(worldLimit) || worldLimit <= 0
    || !Number.isFinite(cellSize) || cellSize <= 0
    || !Number.isInteger(maxExpandedNodes) || maxExpandedNodes < 1) {
    throw new TypeError("Neplatná konfigurácia navigácie entity.");
  }

  const origin = -worldLimit;
  const columns = Math.ceil((worldLimit * 2) / cellSize);
  const rows = columns;
  const total = columns * rows;
  let walkable = null;

  function buildGrid() {
    if (walkable) return;
    const cells = new Uint8Array(total);
    walkable = cells; // 0 unknown, 1 open, 2 blocked. Query only visited cells.
  }

  function toCell(value) {
    return Math.floor((value - origin) / cellSize);
  }

  function toIndex(x, z) {
    return z * columns + x;
  }

  function isInside(x, z) {
    return x >= 0 && z >= 0 && x < columns && z < rows;
  }

  function isWalkable(x, z) {
    if (!isInside(x,z)) return false;
    const index = toIndex(x,z);
    if (!walkable[index]) walkable[index] = isBlocked(origin+(x+.5)*cellSize, origin+(z+.5)*cellSize) ? 2 : 1;
    return walkable[index] === 1;
  }

  function nearestWalkable(x, z, radius = 4) {
    if (isWalkable(x, z)) return { x, z };
    for (let ring = 1; ring <= radius; ring += 1) {
      let best = null;
      let bestDistance = Infinity;
      for (let dz = -ring; dz <= ring; dz += 1) {
        for (let dx = -ring; dx <= ring; dx += 1) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
          const candidateX = x + dx;
          const candidateZ = z + dz;
          if (!isWalkable(candidateX, candidateZ)) continue;
          const distance = dx * dx + dz * dz;
          if (distance < bestDistance) {
            best = { x: candidateX, z: candidateZ };
            bestDistance = distance;
          }
        }
      }
      if (best) return best;
    }
    return null;
  }

  function heuristic(x, z, targetX, targetZ) {
    const dx = Math.abs(targetX - x);
    const dz = Math.abs(targetZ - z);
    return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz);
  }

  function hasClearPath(startX, startZ, targetX, targetZ) {
    const distance = Math.hypot(targetX - startX, targetZ - startZ);
    const samples = Math.max(1, Math.ceil(distance / Math.min(.32,cellSize*.24)));
    for (let index = 1; index <= samples; index += 1) {
      const t = index / samples;
      if (isBlocked(
        startX + (targetX - startX) * t,
        startZ + (targetZ - startZ) * t,
      )) return false;
    }
    return true;
  }

  function findPath(startX, startZ, targetX, targetZ) {
    if (![startX, startZ, targetX, targetZ].every(Number.isFinite)) return [];
    buildGrid();

    const start = nearestWalkable(toCell(startX), toCell(startZ));
    const target = nearestWalkable(toCell(targetX), toCell(targetZ));
    if (!start || !target) return [];
    if (start.x === target.x && start.z === target.z) return [];

    const startIndex = toIndex(start.x, start.z);
    const targetIndex = toIndex(target.x, target.z);
    const gScore = new Float32Array(total);
    gScore.fill(Infinity);
    const parents = new Int32Array(total);
    parents.fill(-1);
    const closed = new Uint8Array(total);
    const open = [];
    const positions = new Map();

    function swap(a, b) {
      [open[a], open[b]] = [open[b], open[a]];
      positions.set(open[a].index, a);
      positions.set(open[b].index, b);
    }

    function pushOrUpdate(index, score) {
      const existing = positions.get(index);
      if (existing !== undefined) {
        open[existing].score = score;
        let cursor = existing;
        while (cursor > 0) {
          const parent = Math.floor((cursor - 1) / 2);
          if (open[parent].score <= open[cursor].score) break;
          swap(parent, cursor);
          cursor = parent;
        }
        return;
      }
      const node = { index, score };
      open.push(node);
      let cursor = open.length - 1;
      positions.set(index, cursor);
      while (cursor > 0) {
        const parent = Math.floor((cursor - 1) / 2);
        if (open[parent].score <= open[cursor].score) break;
        swap(parent, cursor);
        cursor = parent;
      }
    }

    function popMin() {
      const first = open[0];
      const last = open.pop();
      positions.delete(first.index);
      if (open.length) {
        open[0] = last;
        positions.set(last.index, 0);
        let cursor = 0;
        while (true) {
          const left = cursor * 2 + 1;
          const right = left + 1;
          let smallest = cursor;
          if (left < open.length && open[left].score < open[smallest].score) smallest = left;
          if (right < open.length && open[right].score < open[smallest].score) smallest = right;
          if (smallest === cursor) break;
          swap(cursor, smallest);
          cursor = smallest;
        }
      }
      return first.index;
    }

    gScore[startIndex] = 0;
    pushOrUpdate(startIndex, heuristic(start.x, start.z, target.x, target.z));
    const directions = [
      [-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1],
      [-1, -1, Math.SQRT2], [1, -1, Math.SQRT2],
      [-1, 1, Math.SQRT2], [1, 1, Math.SQRT2],
    ];
    let expanded = 0;
    let found = false;

    while (open.length && expanded < maxExpandedNodes) {
      const currentIndex = popMin();
      if (closed[currentIndex]) continue;
      if (currentIndex === targetIndex) {
        found = true;
        break;
      }
      closed[currentIndex] = 1;
      expanded += 1;
      const currentX = currentIndex % columns;
      const currentZ = Math.floor(currentIndex / columns);

      for (const [dx, dz, cost] of directions) {
        const nextX = currentX + dx;
        const nextZ = currentZ + dz;
        if (!isWalkable(nextX, nextZ)) continue;
        if (!hasClearPath(origin+(currentX+.5)*cellSize, origin+(currentZ+.5)*cellSize,
          origin+(nextX+.5)*cellSize, origin+(nextZ+.5)*cellSize)) continue;
        if (dx !== 0 && dz !== 0
          && (!isWalkable(currentX + dx, currentZ) || !isWalkable(currentX, currentZ + dz))) continue;
        const nextIndex = toIndex(nextX, nextZ);
        if (closed[nextIndex]) continue;
        const tentative = gScore[currentIndex] + cost;
        if (tentative >= gScore[nextIndex]) continue;
        parents[nextIndex] = currentIndex;
        gScore[nextIndex] = tentative;
        pushOrUpdate(nextIndex, tentative + heuristic(nextX, nextZ, target.x, target.z));
      }
    }

    if (!found) return [];
    const reversed = [];
    let cursor = targetIndex;
    while (cursor !== startIndex && cursor >= 0) {
      const x = cursor % columns;
      const z = Math.floor(cursor / columns);
      reversed.push({
        x: origin + (x + 0.5) * cellSize,
        z: origin + (z + 0.5) * cellSize,
      });
      cursor = parents[cursor];
    }
    if (cursor !== startIndex) return [];
    reversed.reverse();

    const smoothed = [];
    let anchorX = startX;
    let anchorZ = startZ;
    let index = 0;
    while (index < reversed.length) {
      let furthest = index;
      for (let candidate = index + 1; candidate < reversed.length; candidate += 1) {
        if (!hasClearPath(anchorX, anchorZ, reversed[candidate].x, reversed[candidate].z)) break;
        furthest = candidate;
      }
      const waypoint = reversed[furthest];
      smoothed.push(waypoint);
      anchorX = waypoint.x;
      anchorZ = waypoint.z;
      index = furthest + 1;
    }
    return smoothed;
  }

  return Object.freeze({
    invalidate() { walkable = null; },
    findPath,
    hasClearPath,
    getGridInfo: () => Object.freeze({ columns, rows, cellSize, built: Boolean(walkable) }),
  });
}
