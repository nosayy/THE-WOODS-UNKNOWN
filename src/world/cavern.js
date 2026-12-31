import * as T from "three";
import {caveStoneMaterial, stoneMassGeometry, dripstoneGeometry} from "./cave-art.js";

// Successive cross sections share a walkable centre and a broken limestone crown.
export function vault(length, radius, height, enclosed = false) {
  const vertices = [],
    colors = [],
    uv = [],
    indices = [];
  const count = Math.ceil(length / 0.52),
    sides = 28;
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
      // UV scale follows physical metres, not the normalized mesh length.
      uv.push(depth/3.6,a*(radius+height)*.5/3.6);
      const tone = (0.79 + seam*.36 + .09*Math.sin(depth*2.7+j*.52)) * (y < 0.8 ? 0.75 : 1);
      colors.push(tone*.90,tone*.94,tone*.91);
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
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return new T.Mesh(
    geo,
    caveStoneMaterial({side:T.DoubleSide,vertexColors:true,roughness:.79}),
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
  const mine = id === "mine-cavern", shadow=id==="shadow-cave";
  // Different geology for the two story entrances: Shadow Cave is a damp,
  // uneven crevice; the mine is a cut bench with a flatter, dry crown.
  // Sealed survey caves retain their established art and all obstacles stay put.
  const rock=shadow?0x818e7d:mine?0xb5ab96:0xb6b8ad;
  const outerRock=shadow?0x697b67:mine?0x988b76:0x8c9789;
  const crownRock=shadow?0x788776:mine?0xaaa18f:0x939b86;
  const tunnel = vault(11.5, 2.38, 3.98);
  tunnel.position.set(x, 0, z + 0.35);
  scene.add(tunnel);
  const ceiling = roofSampler(tunnel);
  for (const s of [-1, 1]) {
    obstacles.add(x + s * 4.32, z - 5, 4.55, 14);
    for (let j = 0; j < 7; j++) {
      const d = j * 1.85;
      part(
        "cave-stone",
        x + s * (4.4 + 0.2 * Math.cos(j)),
        shadow?1.32+(s<0?.25:0):mine?1.10:1.18,
        z - d,
        2.95,
        3.15 + 0.68 * Math.sin(j)+(shadow?(s<0?.62:.12):mine?-.28:0),
        2.6,
        rock,
        s * j * 0.37,
      );
      part("cave-stone", x + s * (6.8 + Math.cos(j)), 0.8, z - d, 2.5, 1.9 + Math.cos(d), 2.5, outerRock, d);
      obstacles.add(x + s * (6.8 + Math.cos(j)), z - d, 3.25, 3.1);
      if (mine && j % 2 === 0)
        part("plank", x + s * 1.76, 1.5, z - d, 0.23, 3.1, 0.3, 0x624a32, 0, s * 0.055);
    }
    for (let j = 0; j < 14; j++) {
      const u = 1.98 + j * 0.46,
        v = 1 + Math.cos(j * 0.54);
      part("cave-stone", x + s * u, 0.06, z + v, 0.38 + j * 0.046, 0.3 + j * 0.055, 0.65, rock, j);
      part("sprig", x + s * u, .29, z + v, .52, .48, .55, 0x384335, j);
    }
    if (mine) {
      // The tracks are rusted steel on sleepers, no wooden red rails.
      part("beam",x+s*.65,.10,z-3,.14,.13,15,0x514139);
      part("beam",x+s*.65,.17,z-3,.18,.035,15,0x565650);
    }
  }
  // Weathered shoulders rise toward the rear, not a single floating boulder.
  for (let i=0;i<8;i++){
    const d=i*1.5;
    for(const side of [-1,1]){
      const rise=shadow?(side<0?.65:.08)+.12*Math.sin(i*1.7):mine?-.18:0;
      part("cave-stone",x+side*(2.45+.28*Math.sin(i+side)),4.36+rise*.55,z-d-.75,
        2.4,1.55+.18*Math.cos(i)+rise,2.02,rock,side*.4+i*.13,shadow?side*.27:mine?0:side*.17);
      if(i%2===0)part("cave-stone",x+side*1.5,5.75+rise,z-d-1.6,
        1.94,1.32+rise*.4,1.83,crownRock,i*.24,shadow?side*.31:mine?0:side*.2);
    }
    part("cave-stone",x+.35*Math.sin(i)+(shadow?-.30:0),5.08+(shadow?.45:mine?-.12:0),z-d-1.1,
      2.4,1.12+(shadow?.38:mine?-.15:0),2.2,rock,i*.25);
    if(i%2===0&&mine)part("plank",x,3,z-d*1.23,4,.32,.32,0x72583e);
  }
  // An uneven arch masks the seam between the vault and the cliff face.
  for (let j = 0; j <= 16; j++) {
    const a = (j * Math.PI) / 16,
      u = Math.cos(a) * 3.2;
    const asymmetry=shadow?.48*Math.sin(a)*(.65+.35*Math.sin(a*2.9)):0;
    part("cave-stone", x + u, 0.1 + Math.sin(a) * 4.48+asymmetry, z + 0.48,
      1.14+.26*Math.sin(j*3), 1.24+.23*Math.cos(j*2.1)+asymmetry, 1.12,
      shadow?(j%3?0x7d8c77:0x64745e):mine?(j%4?0xa9a08c:0x8f8475):0xaeb5a5,
      a,mine?.08*Math.sin(j):a);
    if (!mine && j > 2 && j < 14 && j%2===0)
      part(
        "cave-drip",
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
      if (y && j%3!==1) part("cave-drip", px, y - h*.35, pz, .54, h, .55, rock, j, Math.PI);
    }
  }
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const h=.55+i*.68;
    part("cave-stone",x+side*(4.25+.32*Math.sin(i*3)),h,z+.12-i*.18,
      1.82,.38+.08*Math.sin(i),1.01,shadow?0x72816b:mine?0xa69b87:0x979e94,
      i*.31,shadow?side*.23:mine?0:side*.12);
  }
  if(mine){
    // Weathered entrance lintel, tie plates and a head-height marker.
    part("plank",x,3.04,z+.45,4.14,.36,.4,0x493729);
    for(const side of [-1,1]){
      part("plank",x+side*1.78,1.52,z+.45,.29,3.04,.42,0x48392b,0,side*.045);
      part("beam",x+side*1.78,2.85,z+.69,.21,.23,.04,0x45413c);
    }
  }
  // Architectural ruin at shadow cave, rough timber portal at the mine.
  // The added frame sits outside the existing traversable tunnel and overhead.
  if(id==="shadow-cave"){
    for(let j=0;j<=14;j++){
      const a=j*Math.PI/14,u=3.12*Math.cos(a),y=.37+4.16*Math.sin(a);
      part("arch-stone",x+u,y,z+1.05,.70,.79,.63,j%3?0x717e6e:0x879080,0,a-Math.PI/2);
      if(j%3===0)part("arch-moss",x+u,y+.18,z+1.39,.45,.16,.13,0x485d3b);
    }
    for(const side of [-1,1])for(let i=0;i<4;i++)part("arch-root",x+side*(2.92+i*.09),.55+i*.80,z+1.39,.17,.88,.17,0x524431,0,side*.20);
  }else if(mine){
    for(const side of [-1,1]){
      part("arch-beam",x+side*2.04,1.51,z+.62,.36,3.02,.50,0x65503a,0,side*.04);
      part("arch-stone",x+side*2.05,.16,z+.58,.54,.31,.52,0x676e63);
      part("arch-metal",x+side*2.02,2.72,z+.88,.33,.31,.06,0x554b42);
      part("arch-beam",x+side*1.57,2.77,z+.80,1.05,.19,.23,0x5e4934,0,side*.69);
    }
    part("arch-beam",x,3.18,z+.64,4.59,.36,.53,0x58432f);
    part("arch-metal",x,3.17,z+.94,2.54,.20,.075,0x595449);
    for(let i=0;i<5;i++)part("arch-metal",x-1.12+i*.56,3.17,z+1.00,.08,.08,.06,0x756c57);
  }
  part("cave-stone", x, 1.7, z - 12, 5.6, 5.8, 1.74, rock, 0.2);
  obstacles.add(x, z - 12, 9.5, 2.4);
  // These two marked locations are sealed survey sites, not invisible doors.
  // Show rubble within the existing solid end cap; no new collision trap.
  if(id==="cave437"||id==="cave895"){
    for(let i=0;i<9;i++){
      const side=i%2?1:-1,u=side*(.35+(i%4)*.52);
      part("cave-stone",x+u,.42+(i%3)*.42,z-11.25,1.3,1.1+(i%3)*.36,1.1,0x93988c,i*.71);
    }
    part("plank",x,1.60,z-10.95,4.0,.22,.11,0x6a4b30,0,-.08);
    for(let i=0;i<8;i++)part("beam",x-1.6+i*.46,1.6,z-10.87,.22,.19,.04,0xc0a063,0,-.4);
  }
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
        h = .32 + 2.4*r;
      // Sparse clusters cling to the crown instead of rows of floating teeth.
      if (y && (Math.sin(x*.72+z*2.4)>.12)) teeth.push([x,y-h*.40,z,.32+r*1.5,h,.32+r*1.5,i]);
    }
  }
  for (let j = 0; j < 8; j++)
    water.push([-16 - j * 3.45, 0.018, -34.2 + Math.sin(j * 2) * 2.1, 1.2, 0.024, 0.52, 0.36 * j]);
  const wet = caveStoneMaterial({color:0x344c4c,roughness:.24,metalness:.08,normalScale:new T.Vector2(.18,.18)});
  batch(cave, new T.SphereGeometry(1, 13, 5), wet, water);
  const basalt = caveStoneMaterial({color:0x92968d,roughness:.85});
  batch(cave,stoneMassGeometry(),basalt,gravel);
  batch(cave,dripstoneGeometry().rotateX(Math.PI),basalt,teeth);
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
    [-24, -34, 0x6e8d7b],
    [-41, -34, 0x648b98],
  ]) {
    const lamp = new T.PointLight(color, x < -44 ? 4 : 2.6, 7);
    lamp.position.set(x, 2.64, z);
    (x < -44 ? bunker : cave).add(lamp);
  }
}
