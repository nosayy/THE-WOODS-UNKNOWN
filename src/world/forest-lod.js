import {crownGeometry} from './crown.js';
import {woodlandPatch} from './woodland-data.js';
import {syncInstanceSlots,queueInstanceUpload,retainPlantOrder} from "./instance-slots.js";
import * as T from "three";
import {loadSourceForest} from "./forest-source.js";
import {applyForestWindShader,createForestWind} from "./forest-wind.js";
import { branchLayout, forestViewCone, forestViewChanged, forestViewContains, spruceBoughStrokes, forestEcology, forestStableLod } from "./forest-art.js";

// Original, locally generated bark/needle atlas. Cutout cards use depth writes,
// not blended transparency. Mipmaps, shared texture and distance LODs bound cost.
const atlasRect=(variant,y,h)=>[(variant*512+6)/1536,1-(y+h-6)/1024,((variant+1)*512-6)/1536,1-(y+6)/1024];
function forestAtlas() {
  const c=document.createElement("canvas"); c.width=1536;c.height=1024;
  const g=c.getContext("2d");
  let seed=19463;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const line=(x,y,a,b,w,shade)=>{g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.lineWidth=w;g.strokeStyle=shade;g.stroke();};
  for(let variant=0;variant<3;variant++){
    const ox=variant*512;
    g.save();g.translate(ox,0);g.lineCap="round";
    if(variant===0){
      for(const s of spruceBoughStrokes())line(s.x,s.y,s.a,s.b,s.width,s.shade);
    }else{
      const palette=variant===1?["#293e31","#354b39","#496246","#526d51"]:["#30442b","#426038","#596d3e","#6c7945","#465331"];
      line(15,192,491,177,6,"#564d3d");
      for(let j=0;j<20;j++){
        const t=(j+.7)/21,x=20+t*447,y=192-t*15;
        for(const side of [-1,1]){
          const len=(Math.sin(t*Math.PI)*.72+.18)*(85+rand()*65);
          const ex=x+len*.6,ey=y+len*side;
          line(x,y,ex,ey,2.7,"#655c42");
          for(let k=0;k<14;k++){
            const f=(k+.7)/15,bx=x+(ex-x)*f,by=y+(ey-y)*f;
            for(const sign of [-1,1]){
              const angle=side*.95+sign*(.34+rand()),r=(variant===1?10:7)+rand()*17;
              const px=bx+Math.cos(angle)*r,py=by+Math.sin(angle)*r;
              const shade=palette[Math.floor(rand()*palette.length)];
              if(variant===1){
                for(let n=0;n<3;n++)line(bx,by,px+rand()*11-5,py+rand()*12-6,1.4+rand(),shade);
              }else{
                g.fillStyle=shade;g.beginPath();g.ellipse(px,py,6+rand()*8,3+rand()*4,angle,0,Math.PI*2);g.fill();
                line(bx,by,px,py,.9,"#6b6343");
              }
            }
          }
        }
      }
    }
    // Bark: a broad root-flare texture, irregular branching creases and moss.
    g.fillStyle=["#51473e","#625343","#4d4a3e"][variant];g.fillRect(0,768,512,256);
    for(let i=0;i<620;i++){
      const x=rand()*512,y=768+rand()*256,l=8+rand()*66,w=1+rand()*5;
      line(x,y,x+(rand()-.5)*8,Math.min(1024,y+l),w,["#302e29","#706459","#453c35","#645c4b","#505a42"][Math.floor(rand()*5)]);
    }
    // Same crown envelope as branch anchors, built from each species' atlas.
    g.beginPath();g.rect(0,384,512,384);g.clip();
    g.fillStyle="#61594a";g.beginPath();g.moveTo(244,762);g.lineTo(269,762);g.lineTo(256,389);g.closePath();g.fill();
    const crown=branchLayout(0,variant);
    for(let i=0;i<7;i++){
      const group=crown.slice(i*4,i*4+4);
      for(const side of [-1,1]){
        const branch=group[side===1?1:3],spread=branch.radius*795;
        const lean=variant===1?9*Math.sin(i*.68):variant===2?12*Math.sin(i*1.24):3*Math.sin(i);
        // Uneven whorls, individually spaced tips and thinner low growth;
        // retaining gaps is critical to avoid distant circular "lollipop" trees.
        g.save();g.translate(256+lean,762-branch.y*355+(side===1?4:-3));g.scale(side,1);
        g.rotate(variant===0?.12+.06*rand():variant===1?-.10+.23*rand():-.20+.24*rand());
        g.drawImage(c,ox,0,512,380,-9,-spread*.18,spread,spread*(variant===0?.39:variant===1?.33:.47));g.restore();
      }
    }
    // Ground silhouette ties the trunk into the understorey. Short horizontal
    // clusters, not more tall thin tree cards or a separate draw call.
    for(const side of [-1,1]){
      g.save();g.translate(256,750);g.scale(side,1);g.rotate(-.16);
      g.drawImage(c,ox,0,512,380,-4,-16,48+12*variant,25);g.restore();
    }
    g.restore();
  }
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=2;
  const barkScan=new Image();
  barkScan.onload=()=>{
    if(barkScan.naturalWidth!==512||barkScan.naturalHeight!==512)return;
    for(let variant=0;variant<3;variant++){
      // Update only the opaque bark regions. No extra texture, batch or cutout.
      g.save();g.filter=['brightness(.92)','sepia(.14) brightness(1.02)','saturate(.64) brightness(.98)'][variant];
      g.drawImage(barkScan,0,variant*115,512,256,variant*512,768,512,256);g.restore();
    }
    texture.needsUpdate=true;
  };
  barkScan.src=new URL('../../assets/textures/cc0-tree-bark.jpg',import.meta.url).href;
  return texture;
}

function treeGeometry(level, dead, variant) {
  const vertices=[], colors=[], uv=[], color=new T.Color();
  function face(a,b,c,ta,tb,tc,tint,shade=1){
    vertices.push(...a,...b,...c);uv.push(...ta,...tb,...tc);
    color.set(tint).multiplyScalar(shade);
    for(let i=0;i<3;i++)colors.push(color.r,color.g,color.b);
  }
  function quad(a,b,c,d,tex,tint,shade=1){
    const [u,v,U,V]=tex;
    face(a,b,c,[u,v],[U,v],[U,V],tint,shade);
    face(a,c,d,[u,v],[U,V],[u,V],tint,shade);
  }
  const n=[8,5,3][level], tip=dead?.62:1.04;
  const ring=(i,n,r,y)=>[Math.cos(i*2*Math.PI/n)*r,y,Math.sin(i*2*Math.PI/n)*r];
  if(!dead && level>0){
    // Full silhouette supports the mid-range boughs;
    // keep the trunk visible and use only two cards for the distant LOD.
    const r=.31, uv=atlasRect(variant,384,384);
    quad([-r,-.025,0],[r,-.025,0],[r,1.04,0],[-r,1.04,0],uv,0xc0cbb5);
    quad([0,-.025,-r],[0,-.025,r],[0,1.04,r],[0,1.04,-r],uv,0xc0cbb5);
  }
  if(level!==2||dead){
  for(let i=0;i<n;i++){
    const rect=atlasRect(variant,768,256),bark=[rect[0]+(rect[2]-rect[0])*i/n,rect[1],rect[0]+(rect[2]-rect[0])*(i+1)/n,rect[3]];
    const a=ring(i,n,.047,-.035),b=ring(i+1,n,.047,-.035),
      c=ring(i+1,n,.018,.52),d=ring(i,n,.018,.52);
    if(level===2) quad(a,b,ring(i+1,n,.003,tip),ring(i,n,.003,tip),bark,0xffffff);
    else {
      const bb=ring(i+1,n,.032,.075),aa=ring(i,n,.032,.075);
      if(level===0){quad(a,b,bb,aa,bark,0xffffff,.72);quad(aa,bb,c,d,bark,0xffffff,.84+.15*Math.sin(i*2.7)**2);}else quad(a,b,c,d,bark,0xffffff,.8+.18*Math.sin(i*2.7)**2);
      quad(d,c,ring(i+1,n,.002,tip),ring(i,n,.002,tip),bark,0xffffff);
    }
    if(!level){
      const root=ring(i,n,.066+.024*Math.cos(i*5),-.012), inner=ring(i,n,.028,.075);
      face(root,b,inner,[bark[0],bark[1]],[bark[2],bark[1]],[bark[2],bark[3]],0xb8b3a5,.85);
      face(a,root,inner,[bark[0],bark[1]],[bark[2],bark[1]],[bark[2],bark[3]],0xb8b3a5,.85);
    }
  }
  if(dead){
    for(let j=0;j<(level===2?3:6);j++){
      const a=j*2.4+variant*.8,y=.18+.067*j,r=.15-.013*j;
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      quad([-.014,y,0],[x-.006,y+.12,z],[x+.006,y+.125,z],[.014,y,0],atlasRect(variant,768,256),0xb1a699);
      quad([0,y,-.014],[x,y+.12,z-.006],[x,y+.125,z+.006],[0,y,.014],atlasRect(variant,768,256),0xb1a699);
    }
  }else{
    const bush=atlasRect(variant,0,384);
    for(const side of [-1,1]){
      const angle=variant*.9+side*.8,dx=Math.cos(angle)*side,dz=Math.sin(angle)*side,tx=-dz,tz=dx;
      quad([tx*.032,-.005,tz*.032],[dx*.12+tx*.046,.028,dz*.12+tz*.046],
        [dx*.12-tx*.046,.056,dz*.12-tz*.046],[-tx*.032,.035,-tz*.032],bush,0xa7b29b);
    }
    for(const {y,angle,radius,width,droop,roll} of branchLayout(level,variant)){
      const dx=Math.cos(angle),dz=Math.sin(angle),tx=-dz,tz=dx;
      const tint=[0xd0dfc0,0xb4ccb2,0xb8c69b][variant];
      // The textured twig card radiates outward; its width tapers toward the
      // stem at the trunk and overlaps neighbouring boughs, never a cone.
      for(const tilt of level===0?[roll+.28,roll+1.27]:[roll+.88]){
        const w=width*1.12*Math.cos(tilt),h=width*1.12*Math.sin(tilt);
        quad([tx*w,y-h,tz*w],[dx*radius+tx*w,y-droop-h,dz*radius+tz*w],
          [dx*radius-tx*w,y-droop+h,dz*radius-tz*w],[-tx*w,y+h,-tz*w],
          atlasRect(variant,0,384),tint,.80+.2*y);
      }
    }
  }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  return geometry;
}

export function createForest(scene, trees, mobile, wind=createForestWind(),rainVisual=null,alphaToCoverage=true,habitat=null) {
  const baseMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    map: forestAtlas(),
    alphaTest: 0.39,
    side: T.DoubleSide,
    flatShading: false,
    roughness: 1,
  });
  // Stable cutout alpha, identical art at all graphics presets. LOD exchange
  // is controlled on the CPU rather than punching holes in textured foliage.
  // The LOD switch changes only geometry; shared shader/material avoids
  // compiling an identical shader again when the next distance band appears.
  const createLodMaterials=(base,source=false,animate=true)=>{
    const material=base.clone();
    material.customProgramCacheKey=()=> "forest-ecological-shared"+(source?"-source":"")+(animate?"-wind":"-static")+(rainVisual&&source?"-wet":"");
    material.onBeforeCompile=shader=>{
      if(animate)applyForestWindShader(shader,wind,"tree");
      if(source){
        shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",`
          bool forestBark=vMapUv.x>.75&&vMapUv.y>.5;
          vec2 forestUv=vMapUv;
          if(forestBark)forestUv.y=.506+fract((vMapUv.y-.506)*12.0)*.482;
          ${T.ShaderChunk.map_fragment.replaceAll("vMapUv","forestUv")}
          float barkRelief=dot(sampledDiffuseColor.rgb,vec3(.30,.59,.11));`)
          .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
            if(forestBark){
              vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),sx=cross(dy,normal),sy=cross(normal,dx);
              float determinant=dot(dx,sx)*faceDirection;
              if(abs(determinant)>.0000001)normal=normalize(abs(determinant)*normal-sign(determinant)*(dFdx(barkRelief)*sx+dFdy(barkRelief)*sy)*.014);
            }`);
        // Without MSAA a one-bit leaf silhouette shimmers. At partial
        // coverage, feather the pigment towards sky scattered through leaves.
        shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
          float woodsCoverage=diffuseColor.a;
          #include <alphatest_fragment>`).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
          #if NUM_HEMI_LIGHTS > 0
           if(!forestBark){
            float fringe=1.-smoothstep(.36,.79,woodsCoverage);
            reflectedLight.indirectDiffuse+=hemisphereLights[0].skyColor*(diffuseColor.rgb*.24+vec3(.009,.015,.017)*fringe);
           }
          #endif`);
        rainVisual?.applyNatural(shader,"bark",{mask:"forestBark ? 1.0 : 0.0"});
      }
    };
    return [material,material,material];
  };
  const materials=createLodMaterials(baseMaterial),deadMaterials=createLodMaterials(baseMaterial,false,false);
  const dummy = new T.Object3D();
  const cells = new Map();
  const key = (a, b) => a * 1000 + b;
  for (const tree of trees) {
    const { x, y, z, h, dark } = tree;
    const cell = key(Math.floor(x / 36), Math.floor(z / 36));
    if (!cells.has(cell)) cells.set(cell, []);
    cells.get(cell).push(tree);
    dummy.position.set(x, y, z);
    dummy.rotation.set(.018*Math.sin(z*1.7),x*3+z,.022*Math.cos(x*1.9));
    const ecology=forestEcology(x,z,dark);
    const patch=habitat?woodlandPatch(x,z,y,habitat.shore(x,z),habitat.shade(x,z)):null;
    tree.variant=patch?.cohort?patch.variant:ecology.variant;
    if(patch)dummy.rotation.z+=patch.lean;
    const crown=patch?.width??1;
    dummy.scale.set(h*ecology.width*crown,h*(patch?.height??1),h*ecology.depth*(.4+.6*crown));
    dummy.updateMatrix();
    tree.matrix = dummy.matrix.clone();
    tree.tint = new T.Color(dark ? 0x9ca99e : [0xc5cdbb,0xd3cbb0,0xd9c2a4][tree.variant]).multiplyScalar(.86+.31*ecology.age);
  }
  // Grow only at a new density peak. Never allocate one GPU buffer per tree.
  const pools = Array.from({ length: 12 }, (_, i) => ({
    geometry: treeGeometry(i % 3, i >= 9, Math.floor(i/3)%3),
    dead:i>=9,
    level:i%3,
    items: [],
    mesh: null,
  }));
  let lastX = Infinity,
    lastZ = Infinity,
    lastDeck,lastLimit,lastDetail,lastView=null;
  let sourceMaterials=null,sourceDeadMaterials=null,sourceWindDepth=null,sourceLoading=false,sourcePreparation=null;
  const forward=new T.Vector3();
  const update=(x, z, deck, limit, detail=1, camera=null) => {
    if(!sourceLoading){
      sourceLoading=true;
      sourcePreparation=loadSourceForest().then(({atlas,geometries})=>{
        const material=new T.MeshStandardMaterial({vertexColors:true,map:atlas,alphaTest:.37,
          alphaToCoverage,side:T.DoubleSide,roughness:.96});
        sourceMaterials=createLodMaterials(material,true);
        sourceDeadMaterials=createLodMaterials(material,true,false);
        // Keep close canopy shadow positions in sync with visual branches.
        sourceWindDepth=new T.MeshDepthMaterial({map:atlas,alphaTest:.37,side:T.DoubleSide,depthPacking:T.RGBADepthPacking});
        sourceWindDepth.customProgramCacheKey=()=>"forest-canopy-depth-wind";
        sourceWindDepth.onBeforeCompile=shader=>applyForestWindShader(shader,wind,"tree");
        for(let i=0;i<geometries.length;i++)pools.push({geometry:i<9&&i%3===2?crownGeometry(Math.floor(i/3)):geometries[i],level:i<9?i%3:i-9,items:[],mesh:null,source:true,dead:i>=9});
        lastDetail=undefined; // refresh even when the camera is stationary
      }).catch(error=>console.warn("Optional source forest unavailable; using fallback",error));
    }
    const source=!!sourceMaterials;
    let view=null;
    if(camera?.isPerspectiveCamera){
      camera.getWorldDirection(forward);
      view=forestViewCone(Math.atan2(forward.x,forward.z),Math.asin(T.MathUtils.clamp(forward.y,-1,1)),T.MathUtils.degToRad(camera.getEffectiveFOV()),camera.aspect,mobile?1.5:1);
    }
    if (lastDeck === deck && lastLimit===limit && lastDetail===detail && !forestViewChanged(lastView,view) && (lastX - x) ** 2 + (lastZ - z) ** 2 < 4) return;
    lastX = x;
    lastZ = z;
    lastDeck = deck;lastLimit=limit;lastDetail=detail;lastView=view;
    const scanRange=limit+2.01;

    for (const pool of pools) pool.items.length = 0;
    for (let a = Math.floor((x - scanRange) / 36); a <= Math.floor((x + scanRange) / 36); a++)
      for (let b = Math.floor((z - scanRange) / 36); b <= Math.floor((z + scanRange) / 36); b++) {
        const cell = cells.get(key(a, b));
        if (!cell) continue;
        for (const tree of cell) {
          const dx=tree.x-x,dz=tree.z-z,distance=Math.hypot(dx,dz);
          if(distance>scanRange||!forestViewContains(view,dx,dz,distance,tree.h,source ? .63 : .58))continue;
          const level=tree.visualLod=forestStableLod(distance,mobile,detail,tree.visualDetail===detail?tree.visualLod:-1);
          tree.visualDetail=detail;
          pools[level+(tree.dead?(source&&level<2?21:9):tree.variant*3+(source?12:0))].items.push(tree);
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
        pool.slots=[];
        mesh = pool.mesh = new T.InstancedMesh(geometry, (pool.source?(pool.dead?sourceDeadMaterials:sourceMaterials):(pool.dead?deadMaterials:materials))[pool.level], T.MathUtils.ceilPowerOfTwo(items.length));
        mesh.name=pool.source?"forest-authored-source":"forest-fallback";
        mesh.castShadow=!!pool.source&&pool.level===0;
        if(mesh.castShadow&&!pool.dead)mesh.customDepthMaterial=sourceWindDepth;
        mesh.receiveShadow=!!pool.source;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        scene.add(mesh);
      }
      mesh.visible = true;
      mesh.count = items.length;
      retainPlantOrder(pool.slots,items,items.length,pool.members??(pool.members=new Set()));
      const change=syncInstanceSlots(pool.slots,items,items.length,(i,item)=>{
        mesh.setMatrixAt(i,item.matrix);mesh.setColorAt(i,item.tint);
      });
      if(change.changed){
        for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
          queueInstanceUpload(attr,change);
        }
      }
      if(change.changed||change.countChanged)mesh.computeBoundingSphere();
    }
  };
  update.ready=()=>sourcePreparation??Promise.resolve();
  return update;
}
