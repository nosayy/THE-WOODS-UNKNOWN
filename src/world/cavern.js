import * as T from "three";
import {dripstoneGeometry} from "./cave-art.js";
import {scanRockRelief} from "./rock-scan-layout.js";
import {scannedRockMaterial,scannedRockGeometries} from "./rock-scan.js";
import {geologicalSection} from "./structural-art-data.js";
import {strataMaterial,createPortalMass,sedimentChipGeometry,dampPatchGeometry} from "./cave-strata-art.js";
import {metricBoxGeometry} from "./structural-geometry.js";
import {architectureMaterial} from "./architecture-materials.js";

// Successive cross sections share a walkable centre and a broken limestone crown.
export function vault(length,radius,height,enclosed=false,style="cave") {
  const vertices = [],
    colors = [],
    uv = [],
    indices = [];
  const count = Math.ceil(length / 0.36),
    sides = 40;
  for (let i = 0; i <= count; i++) {
    const depth = (length * i) / count;
    for (let j = 0; j <= sides; j++) {
      const a=j*Math.PI/sides,[x,y,z]=geologicalSection(depth,a,radius,height,enclosed,style);
      const u=depth/2.55,v=a*(radius+height)*.5/2.25;
      const relief=(.025+.17*scanRockRelief(u,v))*Math.sin(Math.PI*i/count);
      vertices.push(x+Math.cos(a)*relief,y+Math.sin(a)*relief,z);
      uv.push(u,v);
      // Ground wicking follows the local stratum, not a hard height band.
      const seam=Math.sin(depth*1.52+.58*y+.72*Math.sin(depth*.85));
      const stain=Math.max(0,Math.min(1,1.35+.53*seam-y*.95));
      const tone=(.91+.067*Math.sin(depth*2.1+j*.73)+.048*seam)*(1-.34*stain);
      const dry=style==="mine"?1:enclosed?Math.max(0,Math.min(1,(depth-19)/6)):0;
      colors.push(tone*(.85+.14*dry-.08*stain),tone*(.96+.01*dry),tone*(.97-.14*dry+.045*stain));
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
    strataMaterial(style,{side:T.DoubleSide,vertexColors:true}),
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
  const portalRoot=new T.Group();portalRoot.name=`portal-${id}`;scene.add(portalRoot);
  const tunnel=vault(11.5,2.38,3.98,false,mine?"mine":"cave");
  tunnel.position.set(x,0,z+.35);portalRoot.add(tunnel);
  const cliff=createPortalMass(mine,shadow);cliff.position.set(x,0,z);portalRoot.add(cliff);
  const ceiling = roofSampler(tunnel);
  for (const s of [-1, 1]) {
    obstacles.add(x + s * 4.32, z - 5, 4.55, 14);
    for (let j = 0; j < 7; j++) {
      const d = j * 1.85;
      // Original obstacle footprint remains exactly the same. The new
      // continuous geological apron and flank mesh replace the old boulders.
      if(j%3===0)part("cave-stone",x+s*(5.7+.3*Math.cos(j)),.36,z-d,1.30,.72,1.38,outerRock,j*.7);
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
      part("arch-metal",x+s*.65,.08,z-3,.13,.11,15,0x514139);
      part("arch-metal",x+s*.65,.14,z-3,.18,.032,15,0x565650);
    }
  }
  // Functional mine lintels remain at their original overhead clearance.
  // Natural cave crown is a continuous eroded ledge with sparse drip tips.
  for(let i=0;i<8;i++)if(i%2===0&&mine)part("arch-beam",x,3,z-i*1.5*1.23,4,.32,.32,0x72583e);
  if(!mine)for(let j=4;j<=12;j+=2){
    const a=j*Math.PI/16,u=Math.cos(a)*2.65;
    part("cave-drip",x+u,Math.sin(a)*4.35-.46,z+.46,.17,.28+.36*Math.sin(j*3)**2,.16,0x556e55,0,Math.PI);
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
    for(const side of [-1,1])for(let j=0;j<3;j++){
      const u=side*(3.28+.18*j),y=.31+j*.47;
      part("arch-stone",x+u,y,z+.92,.67,.55,.60,0x717e6e,0,side*(j*.09-.10));
      if(j%2===0)part("arch-moss",x+u,y+.20,z+1.23,.42,.12,.13,0x485d3b);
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
  return {root:portalRoot,x,z,updateRockDetail:cliff.userData.updateRockDetail};
}

export function subterraneanDetails(cave,bunker) {
  // Re-surface the two existing floors with sediment and physically scaled UVs;
  // only visual meshes change, the static collision boundaries remain intact.
  const sediment=strataMaterial("sediment",{color:0x959b8e});
  for(const floor of cave.children.filter(o=>o.isMesh&&o.geometry?.type==="BoxGeometry"&&Math.abs(o.position.y+.11)<1e-5)){
    const {width,height,depth}=floor.geometry.parameters;
    if(Math.abs(height-.22)>.001)continue;
    const old=floor.geometry;floor.geometry=metricBoxGeometry(width,height,depth,"stone");old.dispose();floor.material=sediment;
  }
  const shell=vault(30.65,3.85,4.45,true,"cave");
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
  const ledges = [],
    gravel = [],
    teeth = [],
    pipes = [],
    ribs = [],
    stripes = [],
    lights = [],
    water = [];
  for(let i=0;i<126;i++){
    const x=-14-((i*7.31)%29),side=i%2?1:-1;
    const z=-34.2+side*(1.62+Math.sin(i*37)**2*1.52);
    const r=.045+.15*Math.sin(i*12)**2;
    gravel.push([x,.025,z,r*1.48,r*.43,r,i]);
    if (i % 2 === 0) {
      const y = ceiling(x, z),
        h = .32 + 2.4*r;
      // Sparse clusters cling to the crown instead of rows of floating teeth.
      if (y && (Math.sin(x*.72+z*2.4)>.12)) teeth.push([x,y-h*.40,z,.32+r*1.5,h,.32+r*1.5,i]);
    }
  }
  for (let j = 0; j < 8; j++)
    water.push([-16 - j * 3.45, 0.018, -34.2 + Math.sin(j * 2) * 2.1, 1.2, 0.024, 0.52, 0.36 * j]);
  const wet=strataMaterial("sediment",{color:0x344c42,roughness:.32,metalness:.03,normalScale:new T.Vector2(.18,.18)});
  batch(cave,dampPatchGeometry(),wet,water);
  const basalt=strataMaterial("cave",{color:0x92968d});
  batch(cave,sedimentChipGeometry(),scannedRockMaterial({color:0xadb3a7}),gravel);
  batch(cave,dripstoneGeometry().rotateX(Math.PI),basalt,teeth);
  // Actual scanned fractured limestone ledges are seated at the existing
  // wall, exposing different bedding depths without changing the route.
  // Lower talus shelves remain behind the original collision side limit.
  for(const side of [-1,1])for(let i=0;i<8;i++){
    const x=-16.6-i*3.27+.31*Math.sin(i*17+side);
    const z=-34.2+side*(3.74+.12*Math.sin(i*2.4));
    ledges.push([x,.62+.45*Math.sin(i*8.2)**2,z,1.28+.51*Math.sin(i*2)**2,.72+.45*Math.cos(i*2.7)**2,.53+.11*Math.sin(i*5)**2,side*(.11+.08*Math.sin(i))]);
  }
  batch(cave,scannedRockGeometries('stone4')[1],scannedRockMaterial({color:0x9ca99b}),ledges);
  // One physically connected geological seam with a natural water-stained
  // base; each band is continuous over several metres, not repeated jewels.
  const bandGeo=new T.BufferGeometry(),positions=[],bandUV=[],bandFaces=[];
  for(const sign of [-1,1]){
    let start=positions.length/3;
    for(let i=0;i<=38;i++){
      const x=-15.3-i*.72;
      const seamY=.91+.18*Math.sin(i*.68+sign)+.16*Math.cos(i*.16+sign);
      for(let j=0;j<3;j++){
        const y=seamY+j*.16;
        const z=-34.2+sign*(3.85-.15*Math.sin(j*Math.PI/2)-.08*Math.sin(i*2.3));
        positions.push(x,y,z);bandUV.push(x*.43,y*.75);
        if(i&&j){const k=start+i*3+j;bandFaces.push(k,k-1,k-4,k,k-4,k-3);}
      }
    }
  }
  bandGeo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  bandGeo.setAttribute('uv',new T.Float32BufferAttribute(bandUV,2));
  bandGeo.setIndex(bandFaces);bandGeo.computeVertexNormals();
  cave.add(new T.Mesh(bandGeo,strataMaterial('cave',{side:T.DoubleSide,color:0x797f72})));
  // Worn mine sleepers and low profile rails through the existing chamber.
  const railMaterial=architectureMaterial("steel",0x625e51),sleepers=architectureMaterial("timber",0x67513a);
  const mineRails=[],mineSleepers=[];
  for(const side of [-1,1])mineRails.push([-39.5,.060,-34.2+side*.61,8.0,.055,.095]);
  for(let i=0;i<13;i++)mineSleepers.push([-35.9-i*.62,.018,-34.2,.19,.035,1.48]);
  batch(cave,new T.BoxGeometry(),railMaterial,mineRails);batch(cave,new T.BoxGeometry(),sleepers,mineSleepers);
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
  const iron=architectureMaterial("steel",0x475657,{metalness:.48,roughness:.93});
  batch(bunker,new T.CylinderGeometry(1,1,1,10).rotateZ(Math.PI/2),iron,pipes);
  // Flanged pipe joints articulate the original conduit route, with actual
  // hollow ring silhouettes but no new light sources or traversable barriers.
  const joints=[];
  for(const side of [-1,1])for(let j=0;j<3;j++)for(let i=0;i<7;i++)joints.push([-46-i*4.9,3.13-j*.21,-34.2+side*3.72,1,1,1]);
  batch(bunker,new T.TorusGeometry(.093,.016,3,7).rotateY(Math.PI/2),iron,joints);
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

// The rotating puzzle's wheel root is unchanged. Replace the unarticulated
// suspended stone cube with a fixed, wall-anchored worm-gear bearing.
export function addMineWheelMount(parent,x,y,z){
 const root=new T.Group();root.name='mine-gate-worm-gear-mount';root.position.set(x,y,z);parent.add(root);
 const iron=architectureMaterial('steel',0x6a655b,{metalness:.63,roughness:.89});
 const rust=architectureMaterial('steel',0x564738,{metalness:.45,roughness:.94});
 const make=(geo,mat,px,py,pz,rx=0)=>{const mesh=new T.Mesh(geo,mat);mesh.position.set(px,py,pz);mesh.rotation.x=rx;root.add(mesh);return mesh;};
 make(new T.BoxGeometry(.61,.71,.075),rust,0,0,.92);
 // Two mounting straps seat against the wall, then the short support and
 // cylindrical bearing bridge the existing gap to the rotating handwheel.
 for(const s of [-1,1]){
   make(new T.BoxGeometry(.11,.54,.79),rust,s*.21,0,.52);
   for(const v of [-1,1])make(new T.CylinderGeometry(.036,.036,.048,6),iron,s*.22,v*.27,.863,Math.PI/2);
 }
 make(new T.CylinderGeometry(.19,.21,.53,12),rust,0,0,.41,Math.PI/2);
 make(new T.CylinderGeometry(.245,.245,.052,16),iron,0,0,.145,Math.PI/2);
 for(let i=0;i<6;i++){
   const a=i*Math.PI/3;make(new T.CylinderGeometry(.024,.024,.038,6),iron,Math.sin(a)*.194,Math.cos(a)*.194,.107,Math.PI/2);
 }
 make(new T.CylinderGeometry(.069,.069,.29,12),iron,0,0,.08,Math.PI/2);
 return root;
}
