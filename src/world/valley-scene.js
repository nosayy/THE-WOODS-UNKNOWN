import {createWoodlandFloor} from './woodland-floor.js';
import {createForestWind,updateForestWind} from "./forest-wind.js";
import {createMudTraces} from "./mud-trace-art.js";
import {attachNaturalRain} from "./natural-surface-wetness.js";
import {createWorldSign} from "./world-sign-art.js";
import { createUnderstory } from "./understory.js";
import { createForest } from "./forest-lod.js";
import { createWaterReflection } from "./water-reflection.js";
import { createWaterArt, reedGeometry } from "./water-art.js";
import {createBridgeArt} from "./bridge-art.js";
import {createShoreScene} from "./shore-scene-art.js";
import { bridgePoint, bridgeYaw, FISHER_PIER, onFishingPier, pierPathDistance } from "./water-layout.js";
import { scenicRelief,scenicBiome } from "./scenic-terrain.js";
import { distantIndices, terrainLayerWeights, terrainIndices, terrainMask } from "./ground-detail.js";
import { createRainSurface } from "./rain-surface.js";
import { createTerrainMaterial, createWeatheredDeckMaterial } from "./outdoor-materials.js";
import { dressHut, hutRole } from "./hut-interiors.js";
import { buildHouse, dressFacility, dressTower } from "./architecture.js";
import {architectureShapes,architecturePartMaterial} from "./architecture-materials.js";
import { caveMouth } from "./cavern.js";
import {scannedRockGeometries,scannedRockMaterial,scannedRockNaturalHeight} from "./rock-scan.js";
import {scanRockVariant,scanRockLevel} from "./rock-scan-layout.js";
import {caveStoneMaterial,dripstoneGeometry} from "./cave-art.js";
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
  shoreDistance,
  waterFlowAt,
  createObstacles,
  blocked,
} from "./valley.js";

export function buildValley(scene, mobile = false,alphaToCoverage=true) {
  const trees = [];
  const surfacePortals=[],wayfinding=[];
  const coarse = new T.Uint16BufferAttribute(distantIndices(), 1);
  const patches = [];
  const groundLevels=new Map();
  function patchTopology(mask,full){
    if(!mask)return coarse;
    if(mask===65535)return full;
    if(!groundLevels.has(mask)){
      // Bound resident GPU buffers even after a complete valley traversal.
      // An uncommon footprint falls back to full geometry at the limit.
      if(groundLevels.size>=96)return full;
      groundLevels.set(mask,new T.BufferAttribute(terrainIndices(mask),1));
    }
    return groundLevels.get(mask);
  }
  const obstacles = createObstacles();
  let seed = 12787;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const waterReflection=createWaterReflection({terrain,shore:shoreDistance,trees,village:sites.find(s=>s.id==="valley-outpost")});
  const rainVisual=createRainSurface(waterReflection);
  const ground=createTerrainMaterial(rainVisual);
  const wood = 0x594236,
    iron = 0x414b4a,
    slate = 0x767970;
  const solid = new T.MeshStandardMaterial({ roughness: 0.93 });
  const light = new T.MeshBasicMaterial();
  const boards=createWeatheredDeckMaterial(rainVisual);
  const wallWoodMap=new T.TextureLoader().load(new URL("../../assets/textures/dark-wooden-planks.webp",import.meta.url).href);
  wallWoodMap.colorSpace=T.SRGBColorSpace;
  const wallWood=attachNaturalRain(new T.MeshStandardMaterial({map:wallWoodMap,bumpMap:wallWoodMap,bumpScale:.025,roughness:.96}),rainVisual,"timber");

  // Opening banks: bent, tapering blades in offset tufts. The previous
  // disconnected triangular leaflets left their roots hovering in air.
  const sprig = new T.BufferGeometry(),leaves=[],bladeColours=[];
  for(let i=0;i<16;i++){
    const a=i*2.399963,dx=Math.sin(a),dz=Math.cos(a),r=.18+.55*Math.sin(i*9.1)**2;
    const h=.34+.65*Math.sin(i*3.71)**2,lean=.24+.57*Math.sin(i*4.3)**2;
    const point=(t,w)=>[dx*(r+lean*t*t)+dz*w,-.52+h*t+.14*Math.sin(Math.PI*t),dz*(r+lean*t*t)-dx*w];
    const l=point(0,-.041),right=point(0,.041),u=point(.57,-.031),v=point(.57,.031),tip=point(1,0);
    const warm=i%4===0;
    for(const q of [l,right,v,l,v,u,u,v,tip]){
      leaves.push(...q);
      const light=q===tip?1.26:q===l||q===right?.12:.82;
      bladeColours.push(light*(warm?1.33:.83),light,light*(warm?.61:.9));
    }
  }
  sprig.setAttribute("position",new T.Float32BufferAttribute(leaves,3));
  sprig.setAttribute("color",new T.Float32BufferAttribute(bladeColours,3));
  sprig.computeVertexNormals();
  const blades=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92});
  const undergrowth = new T.MeshStandardMaterial({ side: T.DoubleSide });
  const caveStone=caveStoneMaterial({roughness:.93});
  // Six official CC0 photogrammetric boulder silhouettes, genuine UV
  // albedo/normal/roughness. Every distance remains the same natural scan.
  const scanLevels=Array.from({length:6},(_,i)=>scannedRockGeometries('stone'+i));
  const rockStone=attachNaturalRain(scannedRockMaterial(),rainVisual,"stone");
  const scannedCaveStone=scannedRockMaterial({color:0xc2c5bd,normalScale:new T.Vector2(.80,.80)});
  const shapes = {
    ...architectureShapes(mobile),
    "cave-stone":scanLevels[0][1],
    "cave-drip":dripstoneGeometry(),
    sprig,
    reed:reedGeometry(),
    "prop-cylinder": new T.CylinderGeometry(.5,.5,1,10),
    "wall-wood":new T.BoxGeometry(),
    plank: new T.BoxGeometry(),
    beam: new T.BoxGeometry(),
    stone:scanLevels[0][1],
    pine: new T.ConeGeometry(1, 1, 6),
    trunk: new T.CylinderGeometry(0.28, 0.5, 1, 6),
    lamp: new T.BoxGeometry(),
  };
  const batches = new Map(),
    dummy = new T.Object3D(),
    color = new T.Color();
  let buildingBatch=null,buildingLocation=null,interiorBatch=false;
  function part(type, x, y, z, w, h, d, tint, yaw = 0, tilt = 0) {
    if (!shapes[type]) throw Error("Unknown valley geometry: " + type);
    const scan=type==="stone"||type==="cave-stone";
    const variant=scan?scanRockVariant(x,z,yaw):0,small=scan&&Math.max(w,h,d)<1.8;
    const key = scan?[Math.floor(x/40),Math.floor(z/40),type,variant,small?1:0].join("/") : buildingBatch ? [buildingBatch,type].join("/") : [Math.floor(x / 96), Math.floor(z / 96), type].join("/");
    if (!batches.has(key)) batches.set(key, { type, items: [],building:buildingLocation,inside:interiorBatch,scan,variant,small });
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, yaw, tilt, "YXZ");
    // Keep the existing X/Z collider envelope, but avoid artificially
    // stretching flat source boulders into towers. Caves and small shoreline
    // pebbles retain their original height/clearance envelope.
    dummy.scale.set(w,type==="stone"&&Math.max(w,h,d)>=.8?h*scannedRockNaturalHeight('stone'+variant):h,d);
    dummy.updateMatrix();
    batches.get(key).items.push([dummy.matrix.clone(), tint]);
    if(type==="stone"&&z<400&&!buildingBatch&&Math.max(w,h,d)<1.8){
      const base=terrain(x,z),visual=base+scenicRelief(x,z,base,siteDistance(x,z),trailDistance(x,z),pierPathDistance(x,z),shoreDistance(x,z));
      part("arch-shadow",x,visual+.018,z,w*1.24,1,d*1.24,0xffffff,yaw);
    }
  }
  function wall(x, y, z, w, h, d, tint = wood,type="beam") {
    part(type, x, y, z, w, h, d, tint);
    obstacles.add(x, z, w, d);
  }
  const chunks = [];
  const routeColor = new T.Color(0xbab5a3).multiplyScalar(1.20);
  const bankColor=new T.Color(0x706955),wetSoil=new T.Color(0x424e42);
  const reliefNormal = new T.Vector3(),litterTint=new T.Color(0x9a927a),rockTint=new T.Color(0xb2b1a3);
  const canopyShade=new Float32Array(577*385);
  for (let cx = -528; cx <= 528; cx += 96)
    for (let cz = -336; cz <= 336; cz += 96) {
      const geometry = new T.PlaneGeometry(96, 96, 48, 48);
      geometry.rotateX(-Math.PI / 2);
      const p = geometry.attributes.position,
        colors = [],layers=[],biomes=[],
        normals = geometry.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        const x = cx + p.getX(i),
          z = cz + p.getZ(i),
          h = terrain(x, z);
        const shore=shoreDistance(x,z),path=trailDistance(x,z),pier=pierPathDistance(x,z);
        const offset=scenicRelief(x,z,h,siteDistance(x,z),path,pier,shore);
        p.setY(i, h+offset);
        const n = reliefNormal
          .set(terrain(x - 1, z) - terrain(x + 1, z), 2, terrain(x, z - 1) - terrain(x, z + 1))
          .normalize();
        normals.setXYZ(i, n.x, n.y, n.z);
        color.set(
          h > 45 ? 0xbec5c4 : h > 12 || (x < -255 && z > 0) ? 0x9c9b8e : x > 145 ? 0x738174 : 0x999780,
        );
        color.multiplyScalar(
          0.96 + 0.055 * Math.sin(x * 0.37 + z * 0.20) + 0.06 * Math.cos(x * 0.12 - z * 0.18),
        );
        const {trail,bank}=terrainLayerWeights(path,pier,shore,x,z);
        const biome=scenicBiome(x,z,h,Math.sqrt(Math.max(0,1-n.y*n.y)),path,shore);
        biomes.push(...biome.map(v=>Math.round(v*255)));
        color.lerp(shore<.7?wetSoil:bankColor,bank);
        color.lerp(litterTint,biome[0]*.37);
        color.lerp(rockTint,biome[1]*.55);
        color.lerp(routeColor,trail);
        colors.push(color.r,color.g,color.b);layers.push(Math.round(trail*255),Math.round(bank*255));
      }
      geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      geometry.setAttribute("outdoorLayers",new T.Uint8BufferAttribute(layers,2,true));
      geometry.setAttribute("outdoorBiome",new T.Uint8BufferAttribute(biomes,4,true));
      // Fixed bounds remain valid for both index tiers.
      geometry.computeBoundingSphere();
      const mesh = new T.Mesh(geometry, ground);
      mesh.position.set(cx, 0, cz);
      mesh.receiveShadow = true;
      scene.add(mesh);
      patches.push({ mesh, full: geometry.index });
    }
  const waterArt=createWaterArt(scene,terrain,waterFlowAt,shoreDistance,ground,bridges,waterReflection);
  const bridgeArt=createBridgeArt(scene,boards,new T.MeshStandardMaterial({roughness:.66,metalness:.37}),light);
  // Match every structural member to the real bridge traversal transform.
  for (const bridge of bridges) {
    function plank(u,v,y,w,h,d,tint,type="beam"){
      if(type==="stone"){const p=bridgePoint(bridge,u,v);part(type,p.x,y,p.z,w,h,d,tint,bridgeYaw(bridge));}
      else bridgeArt.member(bridge,u,v,y,w,h,d,tint,type);
    }
    for(let i=-32;i<=32;i++)plank(i*.4,0,.03,5,.26,.38,rand()<.5?wood:0x735844,"plank");
    // Longitudinal stringers run below the deck, and the piles reach the bed.
    for(const side of [-1,1]){
      plank(0,side*1.48,-.17,.23,.35,26,0x423e32,"plank");
      plank(0,side*2.4,1.08,.12,.14,26,wood,"plank");
      plank(0,side*2.4,.62,.095,.105,25.8,0x534734,"plank");
      for(let i=-12;i<=12;i+=3){
        plank(i,side*2.4,.36,.19,1.9,.19,wood);
        const p=bridgePoint(bridge,i,side*2.4);obstacles.add(p.x,p.z,.19,.19);
        if(Math.abs(i)!==12&&i%6===0)plank(i,side*2.4,.62,.22,.14,.23,iron);
        if(Math.abs(i)===12){
          plank(i,side*2.4,1.40,.19,.22,.21,0x353a34);
          plank(i,side*2.4,1.42,.125,.095,.215,0xc3894b,"lamp");
          plank(i,side*2.4,1.53,.22,.045,.23,iron);
          plank(i,side*2.38,.35,.23,.16,.24,iron);
        }
      }
      for(const u of [-5,0,5]){
        plank(u,side*1.48,-.58,.38,1.25,.42,0x4c4940,"plank");
        plank(u,side*1.48,-.18,.54,.12,.54,iron);
        plank(u,side*1.48,-.48,.43,.09,.46,iron);
      }
    }
    for(const u of [-10.8,10.8])plank(u,0,-.17,4.7,.32,.78,0x49493e);
    // Gravel and sedges on both banks close to the crossing, outside its
    // trail and physical envelope. Their positions derive from the shore.
    for(const side of [-1,1])for(const v of [-12,-9,-6,-3.6,3.8,6.6,9.3,12.5]){
      for(let u=4.5;u<11;u+=.5){const p=bridgePoint(bridge,side*u,v),d=shoreDistance(p.x,p.z);
        if(d<.15||d>1.8||trailDistance(p.x,p.z)<2.7)continue;const y=terrain(p.x,p.z);
        part('reed',p.x,y-.02,p.z,.8,.65+.18*Math.sin(v)**2,.9,0x666a4a,v*.58);
        part('stone',p.x+.34,terrain(p.x+.34,p.z)-.02,p.z,.38,.20,.32,0x676c61,v);
        break;
      }
    }
    for(const u of [-13.48,13.48]){
      const p=bridgePoint(bridge,u,0),y=terrain(p.x,p.z);
      plank(u,0,y+.045,4.8,.09,1.02,0x675c49,"plank");
      for(const v of [-2.7,2.7])plank(u,v,y+.06,.57,.30,.68,0x62685d,"stone");
    }
  }

  bridgeArt.finish();
  // Weathered enamel signs are readable from either direction on the path.
  function sign(x, z, label) {
    const y = floorAt(x,z),panel=createWorldSign(label,rand);
    panel.position.set(x,y+1.85,z);scene.add(panel);wayfinding.push(panel);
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
    cave437: "SEVERNÉ VRCHY / ZÁVAL",
    cave895: "ŠACHTA 02 / ZÁVAL",
  };
  // Printed field maps with a local position marker, readable without a HUD.
  const atlas = new T.TextureLoader().load(
    new URL("../../assets/maps/1798619439514.png", import.meta.url).href,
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
    scene.add(panel);wayfinding.push(panel);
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
      part("sprig", x, floorAt(x, z) + h * .43, z, .68, h, .68, i%3?0x69774f:0x94815a,yaw,tilt*.12);
    else if(i%5===0) part("stone",x,floorAt(x,z)+.02,z,.22,.11,.15,0x53594e,yaw);
  }
  for (let i = 0; i < 12; i++) {
    const x = -19 - i * 2.6,
      z = -36 - i * 1.9;
    part("beam", x, floorAt(x, z) + 0.56, z, 0.14, 1.3, 0.14, wood);
    part("lamp", x, floorAt(x, z) + 1.08, z, 0.155, 0.095, 0.155, 0xc58244);
  }
  function cabin(x, z, id,index=0) {
    // Match exterior and interior timber faces; collision-only walls no longer
    // cover the wood grain with a plain box visible from inside.
    const role=hutRole(id,index);
    if(role==="workshop"){
      for(const s of [-1,1])obstacles.add(x+s*2.30,z-3,2.40,.25);
    }else obstacles.add(x,z-3,7,.25);
    for (const side of [-1, 1]) {
      obstacles.add(x+side*3.4,z,.25,6);
      obstacles.add(x+side*2.5,z+3,2,.25);
    }
    buildingBatch=id+"-"+index;buildingLocation={x,z,role};
    buildHouse(part,x,z,id,role);
    buildingBatch+="-inside";interiorBatch=true;
    dressHut(part,obstacles.add,x,z,role);
    buildingBatch=null;buildingLocation=null;interiorBatch=false;
  }
  for (const { x, z, kind, id } of sites) {
    sign(x - 3.5, z + 6.4, labels[id]);
    if (["watchtower", "facility", "settlement"].includes(kind)) board(x + 4.4, z + 6.4);
    if (kind === "watchtower") {
      dressTower(part, x, z);
      obstacles.add(x + 6, z - 4, 0.65, 0.65);
      for (const dir of [-1, 1]) {
        wall(x + dir * 5.2, 1.1, z + 9, 6.35, 2.2, 0.19, iron,"arch-metal");
        for (let i = 0; i < 8; i++)
          part("arch-beam", x + dir * (2.2 + i * 0.85), 1.25, z + 9, 0.12, 2.7, 0.3, wood);
        part("lamp", x + dir * 2.1, 2.75, z + 9, 0.2, 0.26, 0.23, 0xee6937);
      }
      for (const a of [-2, 2]) for (const b of [-2, 2]) wall(x + a, 6, z + b, 0.4, 12, 0.4,wood,"arch-beam");
      // Fence the base, leaving the raised floor accessible only by ladder.
      obstacles.add(x, z, 5.6, 5.6);
      part("arch-beam", x, 12, z, 6, 0.45, 6, wood);
      for (let i = 0; i < 20; i++)
        part("arch-beam", x, 12.224, z - 2.85 + i * 0.3, 6, 0.018, 0.284, i % 3 ? wood : 0x705038);
      for (let edge = 0; edge < 4; edge++) {
        const yaw = (edge * Math.PI) / 2;
        function rail(u, y, w, h, tint, depth = 0.11) {
          part(
            "arch-beam",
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
      for (const side of [-1, 1]) part("arch-beam", x + side * 0.49, 6.69, z + 3.06, 0.105, 13.38, 0.13, iron);
      for (let i = 0; i < 39; i++)
        part("arch-beam", x, 0.24 + i * 0.316, z + 3.06, 1.04, 0.075, 0.13, i % 6 === 0 ? 0xc19453 : wood);
    } else if (kind === "cave") {
      surfacePortals.push(caveMouth(scene,part,obstacles,x,z,id));
    } else if (kind === "facility") {
      dressFacility(part, x, z);
      wall(x, 2.5, z - 5, 18, 5, 0.45, 0x879286,"arch-concrete");
      for (const side of [-1, 1]) {
        wall(x + side * 9, 2.5, z, 0.45, 5, 10, 0x879286,"arch-concrete");
        wall(x + side * 5.2, 2.5, z + 5, 7.6, 5, 0.45, 0x879286,"arch-concrete");
        part("arch-stack", x + side * 6, 7, z - 2, 1.6, 7, 1.6, 0x656c61);
        part("lamp", x + side * 6, 10.6, z - 2, 0.38, 0.32, 0.38, 0xff2e11);
      }
      for (const side of [-1, 1]) {
        part("arch-metal", x + side * 1.5, 2, z + 5.3, 0.24, 4, 0.26, slate);
        for (let j = 0; j < 8; j++)
          part("arch-metal", x + side * 1.5, 0.4 + j * 0.44, z + 5.45, 0.26, 0.13, 0.06, 0xc99039, 0, side * 0.4);
        wall(x + side * 5, 1, z - 2, 3, 2, 1.2, slate,"arch-metal");
        for (let j = 0; j < 3; j++)
          part("lamp", x + side * 5, 1.65 - j * 0.31, z - 1.38, 1.8, 0.05, 0.05, 0x4ab6bc);
      }
      part("arch-concrete", x, 5, z, 19, 0.4, 11, 0x65736a);
      part("lamp", x, 4.6, z + 5.3, 3, 0.16, 0.2, 0xec4529);
    } else {
      if (id !== "valley-outpost") cabin(x, z, id);
      else {buildingBatch="story-cabin";buildingLocation={x,z};buildHouse(part,x,z,"story");buildingBatch=null;buildingLocation=null;}
      if (id === "valley-outpost") {
        for (const side of [-1, 1]) {
          // The old solid brown box is replaced by a built board fence:
          // exact same blocker, vertical worn plank joints, horizontal rails,
          // posts and caps. No passable gaps are implied by a fence cutout.
          const fx=x+side*5,fz=z+1;
          obstacles.add(fx,fz,.18,7);
          for(let j=0;j<28;j++){
            const h=1.27+.055*Math.sin(j*3.1),zz=fz-3.375+j*.25;
            part("arch-wood",fx,h*.5,zz,.12,h,.254,j%4?0xb9a68d:0x95836c,0,.006*Math.sin(j));
          }
          for(let j=0;j<5;j++){
            const zz=fz-3.43+j*1.715;part("arch-beam",fx, .68,zz,.20,1.36,.22,0x948773);
            part("arch-stone",fx,.10,zz,.24,.20,.29,0x9ca49a);
          }
          for(const y of [.35,1.02])for(const face of [-1,1])part("arch-beam",fx+face*.085,y,fz,.095,.105,7,0xa59a85);
          // Recessed amber core and a forged storm cage fastened to each
          // jamb. Reuse the existing lamp and building metal batches.
          const lx=x+side*.99,lz=z+2.735;
          const ironwork=(dx,y,dz,w,h,d)=>part("arch-metal",lx+dx,y,lz+dz,w,h,d,0x62584a);
          buildingBatch="story-cabin";buildingLocation={x,z};
          ironwork(0,2.22,-.124,.113,.36,.15);
          for(const y of [2.083,2.357])ironwork(0,y,0,.203,.053,.204);
          ironwork(0,2.409,0,.126,.055,.132);
          for(const dx of [-.077,.077])for(const dz of [-.077,.077])ironwork(dx,2.22,dz,.017,.24,.017);
          for(const y of [2.165,2.284])ironwork(0,y,0,.18,.014,.18);
          buildingBatch=null;buildingLocation=null;
          for(let j=0;j<3;j++)part("lamp",lx,2.149+j*.072,lz,.125,.069,.12,j===1?0xffbe6a:j?0xc57937:0x954423);
        }
        for (let j = 0; j < 7; j++)
          part("arch-beam", x, 0.027, z + 3 + j * 0.52, 2.3, 0.055, 0.48, 0xb8a48a, 0.04 * Math.sin(j));
      }
      if (id === "valley-outpost") villageOffsets.forEach(([a,b],i)=>cabin(x+a,z+b,id,i));
      if (id === "fishers-camp") {
        const p=FISHER_PIER,mid=(p.minX+p.maxX)/2,length=p.maxX-p.minX;
        // Landing and walkway now reach the actual lake, not an arbitrary
        // platform beside the cabin. Board tops match the collision floor.
        for(let j=0;j<40;j++){const px=p.minX+.2+j*.4;part("plank",px,p.height-.09,p.z,.385,.18,2.4,j%3?wood:0x735844);}
        for(const side of [-1,1]){
          part("plank",mid,p.height-.20,p.z+side*.78,length,.23,.18,wood);
          part("plank",mid,p.height+.85,p.z+side*1.14,length,.105,.12,wood);
          for(let j=0;j<=4;j++){const px=p.minX+.35+j*3.8,zp=p.z+side*1.14;
            part("plank",px,p.height-.35,zp,.19,2.42,.19,wood);
            // Posts are outboard; no obstacles obstruct the narrow deck.
          }
        }
        part("plank",p.maxX-.08,p.height+.85,p.z,.13,.105,2.4,wood);
        part("plank",p.minX-.6,terrain(p.minX-.6,p.z)+.045,p.z,1.15,.09,2.4,0x645749);
        // Fishing gear and mooring bollards on the outside of the deck.
        for(const side of [-1,1])part("trunk",p.maxX-.4,p.height+.13,p.z+side*.93,.21,.34,.21,0x514b3d);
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
    const nearPier=onFishingPier(x,z)||pierPathDistance(x,z)<2.1;
    if (y < 0 || y > 52 || bridges.some((b) => Math.hypot(b.x - x, b.z - z) < 16)) continue;
    const dark = x > 150 && z < 160;
    if (!dark && rand() < 0.52) continue;
    const h = 5 + rand() * 7 + (dark ? 3 : 0);
    if (y > 21 || (x < -245 && z > 0) || rand() < 0.09) {
      const r = 0.55 + rand() * 1.7;
      const yaw=rand()*6;
      if(!nearPier){
        part("stone",x,y,z,r,r*1.4,r,slate,yaw);obstacles.add(x,z,r*1.5,r*1.5);
        // Fractured talus only within the original rock obstacle, staggered
        // down-slope. No new RNG calls or colliders, and no scattered clutter.
        if(r>1.5&&Math.sin(x*.17+z*.13)>.05)for(let k=0;k<4;k++){
          const a=yaw+k*1.37,dist=r*(.48+.05*Math.sin(k*7.7)),tx=x+Math.cos(a)*dist,tz=z+Math.sin(a)*dist;
          const size=.16+.18*Math.sin(k*4.2+x)**2;
          part("stone",tx,terrain(tx,tz)+.02,tz,size*1.8,size*.65,size,0x64695e,a);
        }
      }
    } else {
      const dead=rand()<=.13;
      if(!nearPier){obstacles.add(x,z,.46,.46);trees.push({x,y,z,h,dark,dead});}
      // Preserve the six random offsets used by legacy saplings. This keeps
      // every subsequent obstacle at its saved world coordinate.
      for (let j = 0; j < 6; j++) rand();
    }
  }
  // Bake broad occlusion once into the existing vertex colours. Adjacent
  // 96m tiles use the same world lattice, including on duplicated edges.
  // Never consume the obstacle seed or change heights, pathing or normals.
  for(const tree of trees){
    const u=(tree.x+576)*.5,v=(tree.z+384)*.5,r=.88+tree.h*.098;
    for(let i=Math.ceil(u-r);i<=u+r;i++)for(let j=Math.ceil(v-r);j<=v+r;j++){
      const weight=1-((u-i)**2+(v-j)**2)/(r*r);
      if(weight>0)canopyShade[j*577+i]+=weight*weight*(tree.dead?.24:.58);
    }
  }
  for(const {mesh} of patches){
    const {position:p,color:c,outdoorLayers:layers}=mesh.geometry.attributes;
    for(let i=0;i<p.count;i++){
      const u=(mesh.position.x+p.getX(i)+576)*.5,v=(mesh.position.z+p.getZ(i)+384)*.5;
      const shade=Math.min(.66,canopyShade[v*577+u])*(1-layers.getX(i));
      if(shade>0)c.setXYZ(i,c.getX(i)*(1-shade),c.getY(i)*(1-.82*shade),c.getZ(i)*(1-.72*shade));
    }
  }
  const forestWind=createForestWind();
  const shade=(x,z)=>Math.min(1,canopyShade[Math.round((z+384)*.5)*577+Math.round((x+576)*.5)]??0);
  const landHeight=(x,z)=>{
    const h=terrain(x,z);
    return h+scenicRelief(x,z,h,siteDistance(x,z),trailDistance(x,z),pierPathDistance(x,z),shoreDistance(x,z));
  };
  const habitat={trail:trailDistance,shore:shoreDistance,shade,height:landHeight,
   allowed:(x,z)=>z<329&&z > -329&&Math.abs(x)<540&&!blocked(x,z)&&!obstacles.contains(x,z)&&siteDistance(x,z)>6.6&&
    !onFishingPier(x,z)&&pierPathDistance(x,z)>1.65&&terrain(x,z)>=0&&!bridges.some(b=>Math.hypot(b.x-x,b.z-z)<3.5)};
  const updateFloor=createWoodlandFloor(scene,trees,habitat);
  const updateForest = createForest(scene, trees, mobile,forestWind,rainVisual,alphaToCoverage,habitat);
  // Every item is rooted to the physical shoreline. This replaces the legacy
  // random scattered decoration without touching collision or the tree RNG.
  const shoreScene=createShoreScene(scene,{terrain,shoreDistance,trailDistance,siteDistance,pierPathDistance,onFishingPier,bridges},wallWood,rockStone);
  for (const { type, items,building,inside,scan,variant,small } of batches.values()) {
    const mesh = new T.InstancedMesh(
      scan?scanLevels[variant][2]:shapes[type],
      scan?(type==="cave-stone"?scannedCaveStone:rockStone):architecturePartMaterial(type)??(type==="sprig"?blades:type === "reed" ? undergrowth : type === "plank" ? boards : type==="wall-wood"?wallWood : type === "lamp" ? light : type.startsWith("cave-") ? caveStone : type==="stone"?rockStone:solid),
      items.length,
    );
    items.forEach(([matrix, tint], i) => {
      mesh.setMatrixAt(i, matrix);
      // Preserve source albedo rather than crushing scan pigments using
      // the old solid primitive tints. Tint variation remains restrained.
      color.set(tint);if(scan){color.r=.74+.26*color.r;color.g=.74+.26*color.g;color.b=.74+.26*color.b;}
      mesh.setColorAt(i,color);
    });
    if(scan){mesh.userData.rockLevels=scanLevels[variant];mesh.userData.rockLevel=2;mesh.userData.rockSmall=small;mesh.userData.rockVariant=variant;}
    mesh.computeBoundingSphere();
    if(building){mesh.userData.architectureBuilding=building;mesh.userData.architectureInside=inside;mesh.userData.architectureShape=type;mesh.userData.architectureDetail=type==="arch-roof"||type==="arch-roof-metal"||type==="arch-standing-seam";
      // Small rivets/contact AO/net threads occupy <1px beyond these ranges.
      // Roof silhouette and physically relevant wall/floor geometry remain.
      mesh.userData.architectureFineDetail=({"arch-stud":9,"arch-shadow":8,"arch-net":12,"arch-gutter":17})[type]??0;}
    scene.add(mesh);
    chunks.push(mesh);
  }
  const updateMudTraces=createMudTraces(scene,{
    trail:trailDistance,shore:shoreDistance,
    allowed:(x,z)=>!blocked(x,z)&&!obstacles.contains(x,z)&&!onFishingPier(x,z)&&!bridges.some(b=>Math.hypot(b.x-x,b.z-z)<4)&&terrain(x,z)>=0,
    vertexHeight:(x,z)=>{const h=terrain(x,z);return h+scenicRelief(x,z,h,siteDistance(x,z),trailDistance(x,z),pierPathDistance(x,z),shoreDistance(x,z));}
  });
  const updateUnderstory=createUnderstory(scene,{
    ...habitat,mounts:trees,wind:forestWind,mobile,alphaToCoverage,
    allowed:(x,z,kind)=>{
      if(x<-540||x>540||z<-328||z>328||blocked(x,z)||siteDistance(x,z)<(kind==='litter'?9:13)||shoreDistance(x,z)<.7||pierPathDistance(x,z)<2.9||onFishingPier(x,z))return false;
      if(bridges.some(b=>Math.hypot(b.x-x,b.z-z)<15))return false;
      const y=terrain(x,z);if(y<0||y>32)return false;
      for(const [dx,dz] of [[0,0],[.45,0],[-.45,0],[0,.45],[0,-.45]])if(obstacles.contains(x+dx,z+dz)||Math.abs(terrain(x+dx,z+dz)-y)>.29)return false;
      return true;
    }
  });
  let lastCullX=Infinity,lastCullZ=Infinity,lastCullDetail=-1,lastCullDeck=null;
  return {
    obstacles,
    prepareVegetation:()=>Promise.allSettled([updateForest.ready(),updateUnderstory.ready()]),
    setRainVisual(options){
      rainVisual.set(options);
      updateForestWind(forestWind,options.elapsed,options.intensity,options.reducedMotion);
      if(rainVisual.debug().detail!==2)waterReflection.disable();
    },
    updateWaterReflection(renderer,world,camera,elapsed,detail=rainVisual.debug().detail){
      return waterReflection.update(renderer,world,camera,elapsed,detail,rainVisual.debug().pool);
    },
    waterReflectionState:waterReflection.debug,
    rainVisualState:rainVisual.debug,
    treeMounts:trees.map(({x,y,z,h,dead})=>({x,y,z,h,dead})),
    update(x, z, elapsed = 0, deck = false, vegetationDetail = 1, camera = null) {
      const range = deck ? 174 : mobile ? 72 : 102;
      forestWind.woodsWindTime.value=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
      // Whole geological silhouettes stay in range well beyond the close fog/terrain budget.
      for(const portal of surfacePortals){const distance=Math.hypot(x-portal.x,z-portal.z);portal.root.visible=z<400&&distance<range+32;if(portal.root.visible)portal.updateRockDetail?.(distance,vegetationDetail);}
      updateForest(x, z, deck, range, vegetationDetail, camera);
      updateFloor(x,z,vegetationDetail,deck,camera);
      updateUnderstory(x,z,vegetationDetail,deck,camera);
      updateMudTraces(x,z,rainVisual.debug().wet);
      waterArt.update(x,z,elapsed,range);
      // Camera turns only require new forest visibility. Static world batches
      // depend on position/detail/deck, not heading; avoid traversing them
      // or resetting index buffers every frame while standing still.
      if(vegetationDetail===lastCullDetail&&deck===lastCullDeck&&(z>400)===(lastCullZ>400)&&
        (x-lastCullX)**2+(z-lastCullZ)**2<.16)return;
      lastCullX=x;lastCullZ=z;lastCullDetail=vegetationDetail;lastCullDeck=deck;
      // Tiny labels remain well inside the approach distance and all
      // watchtower panoramas. Cull distant signs and maps as whole groups.
      if(mobile)for(const panel of wayfinding)panel.visible=deck||z<400&&(panel.position.x-x)**2+(panel.position.z-z)**2<80**2;
      shoreScene.update(x,z,vegetationDetail,deck);
      for (const { mesh, full } of patches) {
        const dx = Math.max(0, Math.abs(mesh.position.x - x) - 48);
        const dz = Math.max(0, Math.abs(mesh.position.z - z) - 48);
        const distance = dx * dx + dz * dz;
        mesh.visible = z < 400 && distance < range * range;
        if(!mesh.visible)continue;
        const mask=terrainMask(x-mesh.position.x,z-mesh.position.z,mesh.userData.tileMask);
        mesh.userData.tileMask=mask;
        const nextIndex=patchTopology(mask,full);
        if(mesh.geometry.index!==nextIndex)mesh.geometry.setIndex(nextIndex);
      }
      for (const mesh of chunks) {
        const sphere = mesh.isInstancedMesh ? mesh.boundingSphere : null;
        const center = sphere?.center ?? mesh.position;
        mesh.visible =
          z < 400 && (center.x - x) ** 2 + (center.z - z) ** 2 < (range + (sphere?.radius ?? 80)) ** 2;
        if(mesh.visible&&mesh.userData.rockLevels){
          const distance=Math.max(0,Math.hypot(center.x-x,center.z-z)-(sphere?.radius??0));
          const level=scanRockLevel(distance,vegetationDetail,mesh.userData.rockSmall,mesh.userData.rockLevel);
          if(level!==mesh.userData.rockLevel){mesh.geometry=mesh.userData.rockLevels[level];mesh.userData.rockLevel=level;}
        }
        const building=mesh.userData.architectureBuilding;
        if(mobile&&building&&mesh.visible){
          const d=Math.hypot(x-building.x,z-building.z);
          const detailType=mesh.userData.architectureShape;
          const coarseType=({"arch-lapboard":"arch-wood","arch-lap-painted":"arch-painted","arch-rubble":"arch-stone"})[detailType];
          // Geometry tiers switch only where the scan carries subpixel relief;
          // even low retains the authored wall/roof silhouettes and real maps.
          if(coarseType){
            const close=vegetationDetail===2?35:vegetationDetail===1?18:0;
            const next=d<close?shapes[detailType]:shapes[coarseType];
            if(mesh.geometry!==next)mesh.geometry=next;
          }

          // Detailed wall shell and pitched roof never change silhouette.
          // Hidden room props and sub-pixel shingle relief are culled at distance.
          if(mesh.userData.architectureInside){
            const dx=Math.abs(x-building.x),rawZ=z-building.z,dz=building.role==="workshop"?Math.abs(rawZ):rawZ;
            // Only the front aperture admits an exterior sightline into a hut.
            // Generous margin reveals furniture before the portal can expose it.
            const within=dx<=3.9&&Math.abs(dz)<=3.6;
            const approaches=dz>=2.6&&dx<=Math.max(4.0,2.4+(dz-2.8)*1.65);
            if(!within&&(!approaches||d>19))mesh.visible=false;
          }
          if(mesh.userData.architectureDetail&&d>(vegetationDetail===0?13:vegetationDetail===2?39:28))mesh.visible=false;
          if(mesh.userData.architectureFineDetail&&d>mesh.userData.architectureFineDetail)mesh.visible=false;
        }
      }
    },
  };
}
