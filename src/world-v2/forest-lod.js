import * as T from "three";

// One opaque, vertex-coloured mesh per species and distance. No alpha cards.
function treeGeometry(level, dead) {
  const vertices = [],
    colors = [],
    color = new T.Color();
  function face(a, b, c, tint, shade = 1) {
    vertices.push(...a, ...b, ...c);
    color.set(tint).multiplyScalar(shade);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  function ring(i, n, r, y) {
    const a = (2 * Math.PI * i) / n;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  }
  const wood = 0x594236;
  const n = [7, 4, 3][level];
  const tip = dead ? 0.59 : 0.56;
  for (let i = 0; i < n; i++) {
    const a = ring(i, n, 0.03, -0.055),
      b = ring(i + 1, n, 0.03, -0.055);
    const c = ring(i, n, 0.012, tip),
      d = ring(i + 1, n, 0.012, tip);
    face(a, b, c, wood, 0.64 + 0.13 * (i % 3));
    face(c, b, d, wood, 0.59 + 0.14 * (i % 3));
    if (!level) {
      const root = ring(i, n, 0.075 + 0.035 * Math.cos(i * 13), -0.008);
      face(root, b, ring(i, n, 0.025, 0.077), wood, 0.73);
      face(a, root, ring(i, n, 0.025, 0.077), wood, 0.57);
    }
  }
  if (dead) {
    for (let j = 0; j < (level === 2 ? 2 : 5); j++) {
      const y = 0.18 + 0.067 * j;
      const end = ring(j, 2.4, 0.15 - 0.013 * j, y + 0.115);
      face([-0.014, y, 0], end, [0.014, y, 0], wood);
      face([0, y, -0.014], [0, y + 0.045, 0.014], end, wood);
    }
    face([-0.012, tip, 0], [0.012, tip, 0], [0.007, tip + 0.044, 0], 0x987952);
  } else {
    const tiers =
      level === 0
        ? [
            [0.285, 0.72, 0.23, 18],
            [0.4, 0.86, 0.19, 14],
            [0.63, 1.04, 0.125, 10],
          ]
        : level === 1
          ? [
              [0.285, 0.81, 0.22, 9],
              [0.53, 1.04, 0.15, 7],
            ]
          : [[0.285, 1.04, 0.217, 6]];
    for (const [base, top, r, count] of tiers) {
      function edge(i) {
        i %= count;
        const inset = i % 2 && level !== 2;
        return ring(
          i + base,
          count,
          r * (inset ? 0.64 : 0.99),
          base + (inset ? 0.09 : 0.025 * Math.sin(i * 8)),
        );
      }
      for (let i = 0; i < count; i++) {
        const a = edge(i),
          b = edge(i + 1);
        face(a, b, [0, top, 0], 0x294838, 0.69 + 0.26 * base + 0.095 * (i % 4));
        if (!level && base < 0.3) face(b, a, [0, base + 0.14, 0], 0x14271e);
      }
    }
  }
  // Small radial groups of bent leaves, restricted to close range.
  if (!level)
    for (let k = 0; k < 3; k++) {
      const [x, , z] = ring(k, 3, 0.105, 0);
      for (let j = 0; j < 7; j++) {
        const [u, , v] = ring(j + k * 0.4, 7, 0.046, 0);
        face(
          [x - v * 0.21, -0.009, z + u * 0.21],
          [x + v * 0.21, -0.009, z - u * 0.21],
          [x + u, 0.035 + 0.03 * Math.sin(j * 13), z + v],
          j % 2 ? 0x52632d : 0x394d28,
        );
      }
    }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function createForest(scene, trees, mobile) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    flatShading: true,
    roughness: 1,
  });
  const dummy = new T.Object3D();
  const cells = new Map();
  const key = (a, b) => a * 1000 + b;
  for (const tree of trees) {
    const { x, y, z, h, dark } = tree;
    const cell = key(Math.floor(x / 36), Math.floor(z / 36));
    if (!cells.has(cell)) cells.set(cell, []);
    cells.get(cell).push(tree);
    dummy.position.set(x, y, z);
    dummy.rotation.y = x * 3 + z;
    dummy.scale.setScalar(h);
    dummy.updateMatrix();
    tree.matrix = dummy.matrix.clone();
    tree.tint = new T.Color(dark ? 0x92b5b4 : 0xf0f6eb).multiplyScalar(0.86 + 0.14 * Math.sin(x * 5));
  }
  // Grow only at a new density peak. Never allocate one GPU buffer per tree.
  const pools = Array.from({ length: 6 }, (_, i) => ({
    geometry: treeGeometry(i % 3, i >= 3),
    items: [],
    mesh: null,
  }));
  let lastX = Infinity,
    lastZ = Infinity,
    lastDeck;
  return (x, z, deck, limit) => {
    if (lastDeck === deck && (lastX - x) ** 2 + (lastZ - z) ** 2 < 4) return;
    lastX = x;
    lastZ = z;
    lastDeck = deck;

    for (const pool of pools) pool.items.length = 0;
    for (let a = Math.floor((x - limit) / 36); a <= Math.floor((x + limit) / 36); a++)
      for (let b = Math.floor((z - limit) / 36); b <= Math.floor((z + limit) / 36); b++) {
        const cell = cells.get(key(a, b));
        if (!cell) continue;
        for (const tree of cell) {
          const distance = (tree.x - x) ** 2 + (tree.z - z) ** 2;
          if (distance > limit * limit) continue;
          const level = distance < (mobile ? 16 : 24) ** 2 ? 0 : distance < (mobile ? 36 : 55) ** 2 ? 1 : 2;
          pools[level + (tree.dead ? 3 : 0)].items.push(tree);
        }
      }
    for (const pool of pools) {
      const { items, geometry } = pool;
      let mesh = pool.mesh;
      if (!items.length) {
        if (mesh) mesh.visible = false;
        continue;
      }
      if (!mesh || mesh.instanceMatrix.count < items.length) {
        if (mesh) {
          scene.remove(mesh);
          mesh.dispose();
        }
        mesh = pool.mesh = new T.InstancedMesh(geometry, material, T.MathUtils.ceilPowerOfTwo(items.length));
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        scene.add(mesh);
      }
      mesh.visible = true;
      mesh.count = items.length;
      for (let i = 0; i < items.length; i++) {
        mesh.setMatrixAt(i, items[i].matrix);
        mesh.setColorAt(i, items[i].tint);
      }
      for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
        attr.clearUpdateRanges();
        attr.addUpdateRange(0, mesh.count * attr.itemSize);
        attr.needsUpdate = true;
      }
      mesh.computeBoundingSphere();
    }
  };
}
