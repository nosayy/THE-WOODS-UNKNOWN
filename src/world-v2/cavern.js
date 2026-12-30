import * as T from "three";

// Successive cross sections share a walkable centre and a broken limestone crown.
export function vault(length, radius, height, enclosed = false) {
  const vertices = [],
    colors = [],
    indices = [];
  const count = Math.ceil(length / 0.63),
    sides = 24;
  for (let i = 0; i <= count; i++) {
    const depth = (length * i) / count;
    const chamber = enclosed && depth > 21 ? 0.42 : 0;
    for (let j = 0; j <= sides; j++) {
      const a = (j * Math.PI) / sides;
      const seam = Math.sin(a * 9 + depth * 0.7) * 0.14 + Math.cos(depth * 3 + a * 5) * 0.11;
      const r = radius + chamber + seam + 0.22 * Math.sin(depth * 1.52);
      const x = Math.cos(a) * r;
      const y =
        -0.38 +
        Math.pow(Math.sin(a), 0.58) * (height + 0.48 + seam * 1.6 + 0.35 * Math.cos(depth * 0.84) + chamber);
      vertices.push(x, y, -depth);
      const tone = (0.65 + seam + 0.07 * Math.sin(depth * 7 + j)) * (y < 0.8 ? 0.64 : 1);
      colors.push(tone * 0.48, tone * 0.53, tone * 0.5);
      if (i && j) {
        const k = i * (sides + 1) + j,
          prev = k - sides - 1;
        indices.push(prev - 1, k - 1, k, prev - 1, k, prev);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      side: T.DoubleSide,
      flatShading: true,
      vertexColors: true,
      roughness: 0.71,
    }),
  );
}

// Sample the rendered facets once at build time to anchor mineral deposits.
function roofSampler(mesh) {
  mesh.updateMatrixWorld();
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 1, 0));
  return (x, z) => {
    ray.ray.origin.set(x, 0, z);
    return ray.intersectObject(mesh, false)[0]?.point.y;
  };
}

export function caveMouth(scene, part, obstacles, x, z, id) {
  const mine = id === "mine-cavern";
  const tunnel = vault(11.5, 2.38, 3.98);
  tunnel.position.set(x, 0, z + 0.35);
  scene.add(tunnel);
  const ceiling = roofSampler(tunnel);
  const rock = 0x48504b;
  for (const s of [-1, 1]) {
    obstacles.add(x + s * 4.32, z - 5, 4.55, 14);
    for (let j = 0; j < 7; j++) {
      const d = j * 1.85;
      part(
        "stone",
        x + s * (4.4 + 0.2 * Math.cos(j)),
        1.18,
        z - d,
        2.95,
        3.15 + 0.68 * Math.sin(j),
        2.6,
        rock,
        s * j * 0.37,
      );
      part("stone", x + s * (6.8 + Math.cos(j)), 0.8, z - d, 2.5, 1.9 + Math.cos(d), 2.5, 0x353d35, d);
      obstacles.add(x + s * (6.8 + Math.cos(j)), z - d, 3.25, 3.1);
      if (mine && j % 2 === 0)
        part("plank", x + s * 1.76, 1.5, z - d, 0.23, 3.1, 0.3, 0x624a32, 0, s * 0.055);
    }
    for (let j = 0; j < 14; j++) {
      const u = 1.98 + j * 0.46,
        v = 1 + Math.cos(j * 0.54);
      part("stone", x + s * u, 0.06, z + v, 0.38 + j * 0.046, 0.3 + j * 0.055, 0.65, rock, j);
      part("pine", x + s * u, 0.46, z + v, 0.33, 0.84, 0.3, 0x36472a, j);
    }
    if (mine) part("beam", x + s * 0.65, 0.1, z - 3, 0.12, 0.15, 15, 0x694833);
  }
  for (let i = 0; i < 8; i++) {
    const d = i * 1.5;
    part("stone", x + Math.sin(i) * 0.45, 5.75, z - d, 5.35, 2.76 + 0.55 * Math.sin(i), 2.65, rock, i * 0.33);
    if (i % 2 === 0) {
      part("stone", x + 0.5, 7.3, z - d, 3.4, 1.9, 3.3, 0x414c3a, i);
      if (mine) part("plank", x, 3, z - d * 1.23, 4, 0.32, 0.32, 0x72583e);
    }
  }
  // An uneven arch masks the seam between the vault and the cliff face.
  for (let j = 0; j <= 16; j++) {
    const a = (j * Math.PI) / 16,
      u = Math.cos(a) * 3.2;
    part("stone", x + u, 0.1 + Math.sin(a) * 4.48, z + 0.48, 1.07, 1.24, 0.91, 0x535953, a, a);
    if (j > 2 && j < 14)
      part(
        "pine",
        x + u,
        Math.sin(a) * 4.48 - 0.92,
        z + 0.7,
        0.11,
        0.4 + Math.sin(j * 3) ** 2,
        0.16,
        0x334626,
        0,
        Math.PI,
      );
  }
  for (let j = 0; j < 18; j++) {
    if (mine) part("plank", x, 0.03, z + 4 - j * 0.85, 1.82, 0.08, 0.23, 0x453526);
    else {
      const px = x + Math.sin(j * 7) * 1.6,
        pz = z - j * 0.57,
        h = 0.5 + Math.sin(j) ** 2;
      const y = ceiling(px, pz);
      if (y) part("pine", px, y - h * 0.33, pz, 0.13, h, 0.19, rock, 0, Math.PI);
    }
  }
  part("stone", x, 1.7, z - 12, 5.6, 5.8, 1.74, rock, 0.2);
  obstacles.add(x, z - 12, 9.5, 2.4);
  part("lamp", x - 1.6, 2.5, z, 0.18, 0.38, 0.18, mine ? 0xff9a32 : 0x68aca1);
}

export function subterraneanDetails(cave, bunker) {
  const shell = vault(30.65, 3.85, 4.45, true);
  shell.rotation.y = Math.PI / 2;
  shell.position.set(-13.65, 0, -34.2);
  cave.add(shell);
  const ceiling = roofSampler(shell);
  const dummy = new T.Object3D();
  function batch(parent, geometry, material, items) {
    const mesh = new T.InstancedMesh(geometry, material, items.length);
    items.forEach(([x, y, z, w, h, d, angle = 0], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, angle, 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    parent.add(mesh);
  }
  const gravel = [],
    teeth = [],
    pipes = [],
    ribs = [],
    stripes = [],
    lights = [],
    water = [];
  for (let i = 0; i < 190; i++) {
    const x = -14 - ((i * 7.31) % 29);
    const z = -34.2 + Math.sin(i * 37) * 3.18;
    const r = 0.05 + 0.17 * Math.sin(i * 12) ** 2;
    gravel.push([x, 0.015, z, r * 1.4, r * 0.5, r, i]);
    if (i % 2 === 0) {
      const y = ceiling(x, z),
        h = 0.55 + 3 * r;
      if (y) teeth.push([x, y - h * 0.27, z, 0.1 + r, h, r, i]);
    }
  }
  for (let j = 0; j < 8; j++)
    water.push([-16 - j * 3.45, 0.018, -34.2 + Math.sin(j * 2) * 2.1, 1.2, 0.024, 0.52, 0.36 * j]);
  const wet = new T.MeshStandardMaterial({ color: 0x182b2a, roughness: 0.13, metalness: 0.39 });
  batch(cave, new T.SphereGeometry(1, 13, 5), wet, water);
  const basalt = new T.MeshStandardMaterial({ color: 0x555952, roughness: 0.72, flatShading: true });
  batch(cave, new T.DodecahedronGeometry(1), basalt, gravel);
  batch(cave, new T.ConeGeometry(1, 1, 6).rotateX(Math.PI), basalt, teeth);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) pipes.push([-61, 3.13 - j * 0.21, -34.2 + s * 3.72, 33.6, 0.083, 0.083]);
    for (let j = 0; j < 12; j++) {
      const x = -45 - j * 2.83;
      ribs.push([x, 1.81, -34.2 + s * 3.89, 0.15, 3.62, 0.26]);
      if (s === 1) ribs.push([x, 3.49, -34.2, 0.19, 0.16, 7.84]);
      stripes.push([x, 0.014, -34.2 + s * 1.85, 2.23, 0.023, 0.06]);
      lights.push([x, 1.27, -34.2 + s * 3.73, 0.08, 0.27, 0.09]);
    }
    for (let j = 0; j < 4; j++) ribs.push([-44.3, 1.9, -34.2 + s * (2.45 + j * 0.5), 0.67, 4, 0.58]);
  }
  const iron = new T.MeshStandardMaterial({ color: 0x475657, metalness: 0.56, roughness: 0.51 });
  batch(bunker, new T.CylinderGeometry(1, 1, 1, 8).rotateZ(Math.PI / 2), iron, pipes);
  batch(bunker, new T.BoxGeometry(), iron, ribs);
  batch(bunker, new T.BoxGeometry(), new T.MeshStandardMaterial({ color: 0xb99744 }), stripes);
  batch(bunker, new T.BoxGeometry(), new T.MeshBasicMaterial({ color: 0xaf4824 }), lights);
  for (const [x, z, color] of [
    [-24, -34, 0x60bba0],
    [-41, -34, 0x519596],
    [-73, -34, 0x88afba],
  ]) {
    const lamp = new T.PointLight(color, 4, 7);
    lamp.position.set(x, 2.64, z);
    (x < -44 ? bunker : cave).add(lamp);
  }
}
