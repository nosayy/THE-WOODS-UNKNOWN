import * as T from "three";
import { worldToPixel } from "./map-projection.js";
import {
  bridges,
  sites,
  terrain,
  floorAt,
  trailDistance,
  siteDistance,
  wet,
  createObstacles,
} from "./valley.js";

export function buildValley(scene, texture) {
  const obstacles = createObstacles();
  let seed = 12787;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const ground = new T.MeshStandardMaterial({ map: texture, vertexColors: true, roughness: 1 });
  texture.repeat.set(7, 7);
  const wood = 0x594236,
    iron = 0x414b4a,
    slate = 0x364043;
  const solid = new T.MeshStandardMaterial({ roughness: 0.93 });
  const light = new T.MeshBasicMaterial();
  const shapes = {
    beam: new T.BoxGeometry(),
    stone: new T.DodecahedronGeometry(1),
    pine: new T.ConeGeometry(1, 1, 6),
    trunk: new T.CylinderGeometry(0.28, 0.5, 1, 6),
    lamp: new T.BoxGeometry(),
  };
  const batches = new Map(),
    dummy = new T.Object3D(),
    color = new T.Color();
  function part(type, x, y, z, w, h, d, tint, yaw = 0, tilt = 0) {
    const key = [Math.floor(x / 96), Math.floor(z / 96), type].join("/");
    if (!batches.has(key)) batches.set(key, { type, items: [] });
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, yaw, tilt, "YXZ");
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    batches.get(key).items.push([dummy.matrix.clone(), tint]);
  }
  function wall(x, y, z, w, h, d, tint = wood) {
    part("beam", x, y, z, w, h, d, tint);
    obstacles.add(x, z, w, d);
  }
  const chunks = [];
  const routeColor = new T.Color(0xffcb93);
  const reliefNormal = new T.Vector3();
  for (let cx = -528; cx <= 528; cx += 96)
    for (let cz = -336; cz <= 336; cz += 96) {
      const geometry = new T.PlaneGeometry(96, 96, 48, 48);
      geometry.rotateX(-Math.PI / 2);
      const p = geometry.attributes.position,
        colors = [],
        normals = geometry.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        const x = cx + p.getX(i),
          z = cz + p.getZ(i),
          h = terrain(x, z);
        p.setY(i, h);
        const n = reliefNormal
          .set(terrain(x - 1, z) - terrain(x + 1, z), 2, terrain(x, z - 1) - terrain(x, z + 1))
          .normalize();
        normals.setXYZ(i, n.x, n.y, n.z);
        color.set(
          h > 45 ? 0xd4e1e6 : h > 12 || (x < -255 && z > 0) ? 0xaca6a1 : x > 145 ? 0x77938b : 0xafbba2,
        );
        color.lerp(routeColor, Math.max(0, 1 - trailDistance(x, z) / 3.4));
        colors.push(color.r, color.g, color.b);
      }
      geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      const mesh = new T.Mesh(geometry, ground);
      mesh.position.set(cx, 0, cz);
      mesh.receiveShadow = true;
      scene.add(mesh);
      chunks.push(mesh);
    }
  const water = new T.Mesh(
    new T.PlaneGeometry(1152, 768),
    new T.MeshStandardMaterial({
      color: 0x17434b,
      roughness: 0.21,
      metalness: 0.18,
      emissive: 0x031014,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -0.25;
  scene.add(water);

  for (const { x, z, angle } of bridges) {
    const s = Math.sin(angle),
      c = Math.cos(angle);
    function plank(u, v, y, w, h, d, tint, type = "beam") {
      part(type, x + u * s + v * c, y, z - u * c + v * s, w, h, d, tint, angle);
    }
    for (let i = -32; i <= 32; i++) plank(i * 0.4, 0, 0.03, 5, 0.26, 0.38, rand() < 0.5 ? wood : 0x735844);
    for (const side of [-2.4, 2.4]) {
      plank(0, side, 1.08, 0.12, 0.14, 26, wood);
      for (let i = -12; i <= 12; i += 3) {
        plank(i, side, 0.36, 0.19, 1.9, 0.19, wood);
        obstacles.add(x + i * s + side * c, z - i * c + side * s, 0.19, 0.19);
        if (Math.abs(i) === 12) plank(i, side, 1.42, 0.16, 0.25, 0.16, 0xff983d, "lamp");
      }
    }
  }

  // Weathered enamel signs are readable from either direction on the path.
  function sign(x, z, label) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#203636";
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = "#bcae83";
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 500, 84);
    ctx.fillStyle = "#fff1cd";
    ctx.textAlign = "center";
    ctx.font = "bold 44px sans-serif";
    ctx.fillText(label, 256, 64, 465);
    for (let i = 0; i < 800; i++) {
      ctx.fillStyle = "rgba(52,26,10,.34)";
      ctx.fillRect(rand() * 512, rand() * 96, rand() * 5, rand() * 3);
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const panel = new T.Mesh(new T.PlaneGeometry(3, 0.56), new T.MeshBasicMaterial({ map }));
    const y = floorAt(x, z);
    panel.position.set(x, y + 1.85, z + 0.09);
    const back = panel.clone();
    back.rotation.y = Math.PI;
    back.position.z = z - 0.09;
    scene.add(panel, back);
    for (const dir of [-1, 1]) wall(x + dir * 1.12, y + 1, z, 0.13, 2.2, 0.15);
  }
  const labels = {
    watchtower: "STRÁŽNA VEŽA",
    "lumen-facility": "LUMEN   /   04",
    "fishers-camp": "RYBÁRSKA OSADA",
    "valley-outpost": "PODHORIE",
    "mine-cavern": "BANSKÁ JASKYŇA",
    "shadow-cave": "JASKYŇA TIEŇOV",
    hut201: "JAZERO TICHA",
    hut1200: "TEMNÝ HVOZD",
    hut187: "KAMENNÉ PUSTINY",
    cave437: "SEVERNÉ VRCHY",
    cave895: "ŠACHTA   /   02",
  };
  // Printed field maps with a local position marker, readable without a HUD.
  const atlas = new T.TextureLoader().load(
    new URL("../../docs/world-design/1798619439514.png", import.meta.url).href,
  );
  atlas.colorSpace = T.SRGBColorSpace;
  const paper = new T.MeshBasicMaterial({ map: atlas, color: 0xbbbdad });
  const sheet = new T.PlaneGeometry(3.2, 2);
  function board(x, z) {
    const y = floorAt(x, z);
    wall(x, y + 1.6, z, 3.4, 2.2, 0.15, wood);
    for (const dir of [-1, 1]) part("beam", x + dir * 1.35, y + 0.5, z, 0.15, 1.6, 0.18, wood);
    const panel = new T.Mesh(sheet, paper);
    panel.position.set(x, y + 1.6, z + 0.08);
    scene.add(panel);
    const pixel = worldToPixel(x, z);
    part("lamp", x + pixel.x / 480 - 1.6, y + 2.6 - pixel.y / 480, z + 0.09, 0.046, 0.046, 0.02, 0xff2515);
  }
  board(-4, 3);
  board(5, -57);
  function cabin(x, z) {
    wall(x, 1.4, z - 3, 7, 3, 0.25);
    for (const side of [-1, 1]) {
      wall(x + side * 3.4, 1.4, z, 0.25, 3, 6);
      wall(x + side * 2.5, 1.4, z + 3, 2, 3, 0.25);
      part("beam", x + side * 1.98, 3.54, z, 4.52, 0.25, 7.5, slate, 0, -side * 0.41);
      part("lamp", x + side * 2.5, 1.65, z + 3.14, 1.1, 0.68, 0.04, 0xbb783d);
      for (const a of [-0.38, 0, 0.38])
        part("beam", x + side * 2.5 + a, 1.65, z + 3.18, 0.09, 0.83, 0.08, wood);
      for (let j = 0; j < 9; j++)
        part("beam", x + side * 2.5, 0.22 + j * 0.33, z + 3.13, 2, 0.035, 0.04, 0x211e19);
    }
    for (const end of [-3, 3])
      for (let row = 0; row < 6; row++) {
        part("beam", x, 3 + row * 0.21, z + end, 6.8 - row * 1.08, 0.23, 0.22, wood);
      }
    part("beam", x - 2, 4, z - 1, 0.64, 2.1, 0.65, iron);
    wall(x - 2, 0.4, z - 1.6, 2, 0.8, 0.9);
  }
  for (const { x, z, kind, id } of sites) {
    sign(x - 3.5, z + 6.4, labels[id]);
    if (["watchtower", "facility", "settlement"].includes(kind)) board(x + 4.4, z + 6.4);
    if (kind === "watchtower") {
      for (const a of [-2, 2]) for (const b of [-2, 2]) wall(x + a, 6, z + b, 0.4, 12, 0.4);
      for (let j = 0; j < 3; j++)
        for (const side of [-1, 1]) {
          part("beam", x, 2 + j * 4, z + side * 2, 5.6, 0.19, 0.21, wood, 0, side * 0.78);
          part("beam", x + side * 2, 2 + j * 4, z, 5.6, 0.19, 0.21, wood, Math.PI / 2, -side * 0.78);
        }
      part("beam", x, 12, z, 6, 0.45, 6, wood);
      part("beam", x, 13.2, z, 4, 2.4, 4, iron);
      part("lamp", x, 13.7, z, 4.1, 0.68, 4.1, 0xda973e);
      part("pine", x, 15.3, z, 4, 2, 4, slate);
      part("lamp", x, 16.5, z, 0.32, 0.5, 0.32, 0xfa3016);
    } else if (kind === "cave") {
      for (let j = 0; j < 6; j++) {
        for (const side of [-1, 1]) {
          part("stone", x + side * 4, 1, z - j * 2, 2.4, 3 + rand(), 2.6, slate);
          wall(x + side * 2, 1.6, z - j * 2, 0.24, 3.4, 0.28);
        }
        part("stone", x, 4.7, z - j * 2, 4.6, 1.65, 3, slate);
        part("beam", x, 3, z - j * 2, 4.6, 0.3, 0.36, wood);
      }
      for (const side of [-1, 1]) {
        obstacles.add(x + side * 4, z - 5, 4.4, 14);
        if (id === "mine-cavern") part("beam", x + side * 0.65, 0.06, z - 3, 0.14, 0.12, 15, iron);
      }
      wall(x, 1.5, z - 11, 6, 4, 0.6, slate);
      part("lamp", x - 1.7, 2.5, z, 0.26, 0.45, 0.26, 0xfa5623);
    } else if (kind === "facility") {
      wall(x, 2.5, z - 5, 18, 5, 0.45, iron);
      for (const side of [-1, 1]) {
        wall(x + side * 9, 2.5, z, 0.45, 5, 10, iron);
        wall(x + side * 5.2, 2.5, z + 5, 7.6, 5, 0.45, iron);
        for (let j = 0; j < 4; j++)
          part("lamp", x + side * (2.5 + j * 1.7), 3.4, z + 5.25, 1.35, 0.8, 0.05, 0x72cfe2);
        part("beam", x + side * 6, 7, z - 2, 1.6, 7, 1.6, iron);
        part("lamp", x + side * 6, 10.6, z - 2, 0.38, 0.32, 0.38, 0xff2e11);
      }
      for (const side of [-1, 1]) {
        for (let j = 0; j < 20; j++)
          part("beam", x + side * (1.55 + j * 0.38), 1.44, z + 5.25, 0.04, 2.86, 0.06, slate);
        part("beam", x + side * 1.5, 2, z + 5.3, 0.24, 4, 0.26, slate);
        for (let j = 0; j < 8; j++)
          part("beam", x + side * 1.5, 0.4 + j * 0.44, z + 5.45, 0.26, 0.13, 0.06, 0xc99039, 0, side * 0.4);
        wall(x + side * 5, 1, z - 2, 3, 2, 1.2, slate);
        for (let j = 0; j < 3; j++)
          part("lamp", x + side * 5, 1.65 - j * 0.31, z - 1.38, 1.8, 0.05, 0.05, 0x4ab6bc);
      }
      part("beam", x, 5, z, 19, 0.4, 11, slate);
      part("lamp", x, 4.6, z + 5.3, 3, 0.16, 0.2, 0xec4529);
    } else {
      cabin(x, z);
      if (id === "valley-outpost")
        for (const [a, b] of [
          [-11, 6],
          [10, 7],
          [9, -9],
        ])
          cabin(x + a, z + b);
      if (id === "fishers-camp") {
        for (let j = 0; j < 22; j++) part("beam", x + 7, 0.04, z + j * 0.5, 2, 0.22, 0.48, wood);
        for (const side of [-1, 1]) part("beam", x + 7 + side * 0.72, 0.45, z + 8, 0.2, 0.65, 4, wood);
      }
    }
  }

  for (let i = 0; i < 24200; i++) {
    const x = rand() * 1090 - 545,
      z = rand() * 656 - 328;
    if (
      (Math.abs(x) < 34 && z > -65 && z < 22) ||
      (x < 0 && x > -83 && Math.abs(z + 34) < 7) ||
      (Math.abs(x) < 9 && z > -94 && z < 0) ||
      wet(x, z) ||
      siteDistance(x, z) < 16 ||
      trailDistance(x, z) < 3.6
    )
      continue;
    const y = floorAt(x, z);
    if (y < 0 || y > 52 || bridges.some((b) => Math.hypot(b.x - x, b.z - z) < 16)) continue;
    const dark = x > 150 && z < 160;
    if (!dark && rand() < 0.52) continue;
    const h = 5 + rand() * 7 + (dark ? 3 : 0);
    if (y > 21 || (x < -245 && z > 0) || rand() < 0.09) {
      const r = 0.55 + rand() * 1.7;
      part("stone", x, y, z, r, r * 1.4, r, slate, rand() * 6);
      obstacles.add(x, z, r * 1.5, r * 1.5);
    } else {
      part("trunk", x, y + h * 0.27 - 0.35, z, 0.51, h * 0.6, 0.51, 0x382b25);
      obstacles.add(x, z, 0.46, 0.46);
      if (rand() > 0.13) {
        part("pine", x, y + h * 0.56, z, h * 0.23, h * 0.6, h * 0.23, dark ? 0x11211f : 0x1d3529);
        part("pine", x, y + h * 0.8, z, h * 0.16, h * 0.48, h * 0.16, 0x263e34);
      } else
        for (const side of [-1, 1])
          part("beam", x + side * 0.65, y + 3, z, 0.12, 2, 0.12, wood, 0, -side * 0.81);
      for (let j = 0; j < 3; j++)
        part("pine", x + rand() * 2 - 1, y + 0.22, z + rand() * 2 - 1, 0.27, 0.68, 0.25, 0x425033);
    }
  }
  for (const { type, items } of batches.values()) {
    const mesh = new T.InstancedMesh(shapes[type], type === "lamp" ? light : solid, items.length);
    items.forEach(([matrix, tint], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color.set(tint));
    });
    mesh.computeBoundingSphere();
    scene.add(mesh);
    chunks.push(mesh);
  }
  return {
    obstacles,
    update(x, z) {
      for (const mesh of chunks) {
        const sphere = mesh.isInstancedMesh ? mesh.boundingSphere : null;
        const center = sphere?.center ?? mesh.position;
        mesh.visible = (center.x - x) ** 2 + (center.z - z) ** 2 < (102 + (sphere?.radius ?? 80)) ** 2;
      }
    },
  };
}
