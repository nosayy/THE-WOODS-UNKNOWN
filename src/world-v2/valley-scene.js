import { createForest } from "./forest-lod.js";
import { distantIndices } from "./ground-detail.js";
import { buildHouse, dressFacility, dressTower, grainTexture } from "./architecture.js";
import { caveMouth } from "./cavern.js";
import {caveStoneMaterial,stoneMassGeometry,dripstoneGeometry} from "./cave-art.js";
import * as T from "three";
import { worldToPixel } from "./map-projection.js";
import {
  bridges,
  villageOffsets,
  sites,
  terrain,
  floorAt,
  trailDistance,
  siteDistance,
  wet,
  createObstacles,
} from "./valley.js";

export function buildValley(scene, texture, mobile = false) {
  const trees = [];
  const coarse = new T.Uint16BufferAttribute(distantIndices(), 1);
  const patches = [];
  const obstacles = createObstacles();
  let seed = 12787;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const ground = new T.MeshStandardMaterial({ map: texture, vertexColors: true, roughness: 1 });
  texture.repeat.set(11, 11);
  const wood = 0x594236,
    iron = 0x414b4a,
    slate = 0x364043;
  const solid = new T.MeshStandardMaterial({ roughness: 0.93 });
  const light = new T.MeshBasicMaterial();
  const boards = new T.MeshStandardMaterial({ map: grainTexture(), roughness: 0.91 });
  // Fern geometry: narrow curved fronds and opposing leaflets, not five spiky triangles.
  const sprig = new T.BufferGeometry();
  const leaves = [];
  for (let i=0;i<4;i++){
    const a=i*2.399, dx=Math.cos(a), dz=Math.sin(a), tx=-dz,tz=dx;
    const length=.72+.38*Math.sin(i*17)**2;
    const point=(t,w=0)=>[dx*t*length+tx*w,-.47+Math.sin(t*2.45)*(.67+.1*Math.cos(i)),dz*t*length+tz*w];
    for(let j=1;j<=4;j++){
      const t=j/5, width=.19*Math.sin(Math.PI*t)+.024;
      for(const side of [-1,1]){
        const u=point(t),v=point(Math.min(1,t+.14),side*width),w=point(t+.09);
        leaves.push(...u,...v,...w);
      }
    }
  }
  sprig.setAttribute("position",new T.Float32BufferAttribute(leaves,3));
  sprig.computeVertexNormals();
  const undergrowth = new T.MeshStandardMaterial({ side: T.DoubleSide });
  const caveStone=caveStoneMaterial({roughness:.93});
  const shapes = {
    "cave-stone":stoneMassGeometry(),
    "cave-drip":dripstoneGeometry(),
    sprig,
    plank: new T.BoxGeometry(),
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
    if (!shapes[type]) throw Error("Unknown valley geometry: " + type);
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
  const routeColor = new T.Color(0xc1ac8e).multiplyScalar(1.7);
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
          h > 45 ? 0xd4e1e6 : h > 12 || (x < -255 && z > 0) ? 0xaca6a1 : x > 145 ? 0x788780 : 0x9d9e8a,
        );
        color.multiplyScalar(
          0.94 + 0.14 * Math.sin(x * 0.65 + z * 0.34) + 0.09 * Math.cos(x * 0.17 - z * 0.31),
        );
        color.lerp(routeColor, Math.max(0, 1 - trailDistance(x, z) / (2.7 + .75 * Math.sin(x*.29+z*.44)**2)));
        colors.push(color.r, color.g, color.b);
      }
      geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      const mesh = new T.Mesh(geometry, ground);
      mesh.position.set(cx, 0, cz);
      mesh.receiveShadow = true;
      scene.add(mesh);
      patches.push({ mesh, full: geometry.index });
    }
  // Seamless ripples share one normal texture across the whole watershed.
  const normalsData = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < 128 * 128; i++) {
    const u = ((i % 128) * Math.PI) / 64,
      v = (Math.floor(i / 128) * Math.PI) / 64;
    const wave = Math.sin(6 * u + 3 * Math.sin(v * 2) + v * 11);
    normalsData.set(
      [128 + 16 * wave, 128 + 32 * Math.sin(v * 17 + 2 * Math.cos(u * 2)) + 12 * wave, 250, 255],
      i * 4,
    );
  }
  const ripples = new T.DataTexture(normalsData, 128, 128);
  ripples.wrapS = ripples.wrapT = T.RepeatWrapping;
  ripples.repeat.set(90, 60);
  ripples.magFilter = ripples.minFilter = T.LinearFilter;
  ripples.needsUpdate = true;
  const water = new T.Mesh(
    new T.PlaneGeometry(1152, 768),
    new T.MeshStandardMaterial({
      color: 0x17434b,
      normalMap: ripples,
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
    (loaded) => {
      // The authoritative map remains untouched. Only the physical field
      // print gets a faded paper treatment, retaining labels and positions.
      const c=document.createElement("canvas");
      c.width=loaded.image.width;c.height=loaded.image.height;
      const ctx=c.getContext("2d");
      ctx.filter="grayscale(85%) sepia(24%) contrast(89%)";
      ctx.drawImage(loaded.image,0,0);
      ctx.filter="none";
      const dark=ctx.createRadialGradient(c.width*.55,c.height*.45,c.height*.25,c.width*.55,c.height*.45,c.width*.7);
      dark.addColorStop(0,"#473a2100");dark.addColorStop(1,"#473a2155");
      ctx.fillStyle=dark;ctx.fillRect(0,0,c.width,c.height);
      loaded.image=c;loaded.needsUpdate=true;
    },
  );
  atlas.colorSpace = T.SRGBColorSpace;
  const paper = new T.MeshStandardMaterial({ map: atlas, color: 0x9e9c83, roughness: .96, emissive: 0x2a2922, emissiveIntensity: .34 });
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
  // A deserted ranger checkpoint frames the first fork and the lost journal.
  sign(-5, -21, "← PODHORIE");
  sign(8, -20, "LUMEN   ↗");
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const x = side * (4.8 + 0.65 * Math.sin(i)),
        z = -2 - i * 2.35;
      wall(x, 0.65, z, 0.16, 1.35, 0.17, wood);
      if (i % 3 !== 0) part("beam", x, 0.83, z - 1.17, 0.13, 0.15, 2.52, wood, side * 0.11);
      if (i % 4 === 0) part("lamp", x, 1.14, z + 0.1, 0.09, 0.13, 0.025, 0x927c4f);
    }
    for (let i = 0; i < 18; i++) {
      const x = side * (6 + rand() * 7),
        z = 14 - i * 2.1;
      if (Math.abs(Math.abs(x) - 8) < 2 && (Math.abs(z - 5) < 2 || Math.abs(z + 15) < 2)) continue;
      const h = 7 + rand() * 7;
      trees.push({ x, y: floorAt(x, z), z, h, dark: false, dead: false });
      obstacles.add(x, z, 0.62, 0.62);
      // Keep the seed aligned with the four old crown rotations.
      for (let j = 0; j < 4; j++) rand();
    }
  }
  for (let i = 0; i < 440; i++) {
    const x = (rand() > 0.5 ? 1 : -1) * (2.6 + rand() * 11),
      z = 13 - rand() * 39;
    const h = 0.26 + rand() * 0.45;
    const yaw=rand()*4, tilt=rand()-.5; // Preserve placement RNG sequence.
    if(Math.sin(x*.83+z*.44)+Math.cos(z*.67)>-.3)
      part("sprig", x, floorAt(x, z) + h * .43, z, .40, h, .40, i%3?0x4c5c37:0x697044,yaw,tilt*.3);
    else if(i%5===0) part("stone",x,floorAt(x,z)+.02,z,.22,.11,.15,0x53594e,yaw);
  }
  for (let i = 0; i < 4; i++) part("beam", 2.35, 0.06 + i * 0.095, -26.5, 1.1, 0.09, 0.7, wood);
  for (let i = 0; i < 12; i++) {
    const x = -19 - i * 2.6,
      z = -36 - i * 1.9;
    part("beam", x, floorAt(x, z) + 0.56, z, 0.14, 1.3, 0.14, wood);
    part("lamp", x, floorAt(x, z) + 1.08, z, 0.155, 0.095, 0.155, 0xc58244);
  }
  function cabin(x, z, id) {
    wall(x, 1.4, z - 3, 7, 3, 0.25);
    for (const side of [-1, 1]) {
      wall(x + side * 3.4, 1.4, z, 0.25, 3, 6);
      wall(x + side * 2.5, 1.4, z + 3, 2, 3, 0.25);
    }
    buildHouse(part, x, z, id);
    wall(x - 2, 0.4, z - 1.6, 2, 0.8, 0.9);
  }
  for (const { x, z, kind, id } of sites) {
    sign(x - 3.5, z + 6.4, labels[id]);
    if (["watchtower", "facility", "settlement"].includes(kind)) board(x + 4.4, z + 6.4);
    if (kind === "watchtower") {
      dressTower(part, x, z);
      obstacles.add(x + 6, z - 4, 0.65, 0.65);
      for (const dir of [-1, 1]) {
        wall(x + dir * 5.2, 1.1, z + 9, 6.35, 2.2, 0.19, iron);
        for (let i = 0; i < 8; i++)
          part("beam", x + dir * (2.2 + i * 0.85), 1.25, z + 9, 0.12, 2.7, 0.3, wood);
        part("lamp", x + dir * 2.1, 2.75, z + 9, 0.2, 0.26, 0.23, 0xee6937);
      }
      for (const a of [-2, 2]) for (const b of [-2, 2]) wall(x + a, 6, z + b, 0.4, 12, 0.4);
      for (let j = 0; j < 3; j++)
        for (const side of [-1, 1]) {
          part("beam", x, 2 + j * 4, z + side * 2, 5.6, 0.19, 0.21, wood, 0, side * 0.78);
          part("beam", x + side * 2, 2 + j * 4, z, 5.6, 0.19, 0.21, wood, Math.PI / 2, -side * 0.78);
        }
      // Fence the base, leaving the raised floor accessible only by ladder.
      obstacles.add(x, z, 5.6, 5.6);
      part("beam", x, 12, z, 6, 0.45, 6, wood);
      for (let i = 0; i < 20; i++)
        part("beam", x, 12.224, z - 2.85 + i * 0.3, 6, 0.018, 0.284, i % 3 ? wood : 0x705038);
      for (let edge = 0; edge < 4; edge++) {
        const yaw = (edge * Math.PI) / 2;
        function rail(u, y, w, h, tint, depth = 0.11) {
          part(
            "beam",
            x + Math.sin(yaw) * 2.87 + Math.cos(yaw) * u,
            y,
            z + Math.cos(yaw) * 2.87 - Math.sin(yaw) * u,
            w,
            h,
            depth,
            tint,
            yaw,
          );
        }
        rail(0, 0.84, 5.8, 1.68, iron);
        for (let i = -3; i <= 3; i++) {
          if (!edge && !i) continue;
          rail(i * 0.94, 12.82, 0.095, 1.2, wood);
          rail(i * 0.94, 1.04, 0.12, 2.08, wood, 0.21);
        }
        for (const y of [12.69, 13.32]) {
          if (edge) rail(0, y, 5.84, 0.1, wood);
          else for (const side of [-1, 1]) rail(side * 1.72, y, 2.36, 0.1, wood);
        }
        rail(2.76, 13.83, 0.21, 3.3, wood, 0.21);
      }
      for (const side of [-1, 1]) part("beam", x + side * 0.49, 6.69, z + 3.06, 0.105, 13.38, 0.13, iron);
      for (let i = 0; i < 39; i++)
        part("beam", x, 0.24 + i * 0.316, z + 3.06, 1.04, 0.075, 0.13, i % 6 === 0 ? 0xc19453 : wood);
      part("beam", x, 15.46, z, 6.5, 0.23, 6.5, wood);
      part("pine", x, 16.56, z, 4.7, 2, 4.7, slate);
      part("lamp", x, 17.64, z, 0.32, 0.5, 0.32, 0xfa3016);
      part("lamp", x, 15.2, z, 0.36, 0.33, 0.36, 0xf2bd67);
    } else if (kind === "cave") {
      caveMouth(scene, part, obstacles, x, z, id);
    } else if (kind === "facility") {
      dressFacility(part, x, z);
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
      if (id !== "valley-outpost") cabin(x, z, id);
      else buildHouse(part, x, z, "story");
      if (id === "valley-outpost") {
        for (const side of [-1, 1]) {
          wall(x + side * 5, 0.65, z + 1, 0.18, 1.3, 7);
          part("lamp", x + side * 1.2, 2.22, z + 2.7, 0.16, 0.28, 0.16, 0xef9948);
        }
        for (let j = 0; j < 7; j++)
          part("beam", x, 0.027, z + 3 + j * 0.52, 2.3, 0.055, 0.48, wood, 0.04 * Math.sin(j));
      }
      if (id === "valley-outpost") for (const [a, b] of villageOffsets) cabin(x + a, z + b, id);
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
      (Math.abs(x) < 6 && z > -34 && z < 14) ||
      (Math.abs(x + 10) < 4 && Math.abs(z + 34) < 7) ||
      (Math.abs(x - 11) < 9 && z > -65 && z < -25) ||
      (Math.abs(x + 8) < 2 && Math.abs(z - 5) < 2) ||
      (Math.abs(x - 9) < 2 && Math.abs(z + 15) < 2) ||
      (Math.abs(x + 5) < 2 && Math.abs(z + 38) < 2) ||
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
      obstacles.add(x, z, 0.46, 0.46);
      trees.push({ x, y, z, h, dark, dead: rand() <= 0.13 });
      // Preserve the six random offsets used by legacy saplings. This keeps
      // every subsequent obstacle at its saved world coordinate.
      for (let j = 0; j < 6; j++) rand();
    }
  }
  const updateForest = createForest(scene, trees, mobile);
  // Broken shoreline reeds, bleached driftwood and patches of exposed gravel.
  for (let i = 0; i < 18000; i++) {
    const x = rand() * 790 - 470,
      z = rand() * 460 - 195;
    if (wet(x, z) || (!wet(x + 3, z) && !wet(x - 3, z) && !wet(x, z + 3) && !wet(x, z - 3))) continue;
    if (
      trailDistance(x, z) < 3 ||
      siteDistance(x, z) < 14 ||
      bridges.some((b) => Math.hypot(x - b.x, z - b.z) < 16)
    )
      continue;
    const y = floorAt(x, z);
    if (i % 4 === 0) part("stone", x, y, z, 0.72, 0.28, 0.53, 0x646960, rand() * 6);
    else if (i % 7 === 0) part("trunk", x, y + 0.12, z, 0.28, 2.1, 0.28, 0x847465, rand() * 6, 1.52);
    else
      for (let j = 0; j < 7; j++) {
        const h = 0.55 + rand() * 0.65;
        part(
          "pine",
          x + rand() - 0.5,
          y + h / 2,
          z + rand() - 0.5,
          0.05,
          h,
          0.04,
          0x868150,
          rand() * 6,
          rand() * 0.52 - 0.26,
        );
      }
  }
  for (const { type, items } of batches.values()) {
    const mesh = new T.InstancedMesh(
      shapes[type],
      type === "sprig" ? undergrowth : type === "plank" ? boards : type === "lamp" ? light : type.startsWith("cave-") ? caveStone : solid,
      items.length,
    );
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
    update(x, z, elapsed = 0, deck = false) {
      const range = deck ? 174 : mobile ? 72 : 102;
      updateForest(x, z, deck, range);
      water.visible = z < 400;
      for (const { mesh, full } of patches) {
        const dx = Math.max(0, Math.abs(mesh.position.x - x) - 48);
        const dz = Math.max(0, Math.abs(mesh.position.z - z) - 48);
        const distance = dx * dx + dz * dz;
        mesh.visible = z < 400 && distance < range * range;
        mesh.geometry.setIndex(distance > 42 * 42 ? coarse : full);
      }
      ripples.offset.set(0.013 * elapsed, 0.031 * elapsed);
      for (const mesh of chunks) {
        const sphere = mesh.isInstancedMesh ? mesh.boundingSphere : null;
        const center = sphere?.center ?? mesh.position;
        mesh.visible =
          z < 400 && (center.x - x) ** 2 + (center.z - z) ** 2 < (range + (sphere?.radius ?? 80)) ** 2;
      }
    },
  };
}
