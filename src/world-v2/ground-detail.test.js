import test from "node:test";
import assert from "node:assert/strict";
import { distantIndices } from "./ground-detail.js";

test("distant terrain covers a whole chunk with upward faces and full-resolution borders", () => {
  const size = 48,
    row = size + 1;
  const ids = distantIndices();
  assert.equal(ids.length / 3, 720);
  const edges = new Map();
  let area = 0;
  for (let i = 0; i < ids.length; i += 3) {
    const [a, b, c] = ids.slice(i, i + 3);
    const x = (n) => n % row,
      z = (n) => Math.floor(n / row);
    const twice = (z(b) - z(a)) * (x(c) - x(a)) - (x(b) - x(a)) * (z(c) - z(a));
    assert.ok(twice > 0);
    area += twice / 2;
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const key = Math.min(u, v) * row * row + Math.max(u, v);
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  }
  assert.equal(area, size * size);
  let borders = 0;
  for (const [key, count] of edges) {
    if (count === 2) continue;
    assert.equal(count, 1);
    const u = Math.floor(key / (row * row)),
      v = key % (row * row);
    assert.ok(
      (v - u === 1 && (v < row || u >= size * row)) || (v - u === row && (u % row === 0 || u % row === size)),
    );
    borders++;
  }
  assert.equal(borders, size * 4);
});
