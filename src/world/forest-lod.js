import * as T from "three";
import { branchLayout, forestVariant, forestLodBands, forestLodLevels } from "./forest-art.js";

// Original, locally generated bark/needle atlas. Cutout cards use depth writes,
// not blended transparency. Mipmaps, shared texture and distance LODs bound cost.
function forestAtlas() {
  const c=document.createElement("canvas"); c.width=1024;c.height=512;
  const g=c.getContext("2d");
  let seed=19463;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const line=(x,y,a,b,w,shade)=>{g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.lineWidth=w;g.strokeStyle=shade;g.stroke();};
  // Long, tapering spruce bough, with asymmetric lateral twigs and needles.
  line(15,192,493,177,6,"#554838");
  for(let j=0;j<28;j++){
    const t=(j+.75)/29, x=20+t*454, y=191-t*14+Math.sin(j*.77)*4;
    for(const side of [-1,1]){
      const len=(Math.sin(Math.PI*t)*.78+.1)*(127+rand()*42)*(side===1?.87:1);
      const ex=x+25+len*.49, ey=y+side*len;
      line(x,y,ex,ey,2.2,"#5b6350");
      for(let k=0;k<23;k++){
        const f=(k+.5)/24, bx=x+(ex-x)*f, by=y+(ey-y)*f;
        for(const sign of [-1,1]){
          const nl=(9+rand()*15)*(1-.55*f);
          const shade=["#344b38","#405b41","#526d50","#78846b","#395743"][Math.floor(rand()*5)];
          line(bx,by,bx+nl*(.5+sign*.65+rand()*.45),by+sign*nl*(.4+rand()*.4)+side*nl*.4,1.7+rand()*1.9,shade);
        }
      }
    }
  }
  // Seamless bark strip below the branch region. Vertical cracks and moss.
  g.fillStyle="#51473e";g.fillRect(0,384,512,128);
  for(let i=0;i<550;i++){
    const x=rand()*512,y=384+rand()*128;
    g.fillStyle=["#302d29","#706459","#453c35","#645c4b","#625f4c"][Math.floor(rand()*5)];
    g.fillRect(x,y,1+rand()*5,8+rand()*50);
  }
  // Distant canopy atlas: two intersecting cutouts per tree rather than
  // paying for dozens of tiny boughs from the lookout deck.
  g.fillStyle="#61594a";g.beginPath();g.moveTo(758,505);g.lineTo(773,505);g.lineTo(769,20);g.closePath();g.fill();
  for(let i=0;i<14;i++){
    const t=i/13,y=115+t*335,spread=18+t*178;
    for(const side of [-1,1]){
      g.save();g.translate(766+(rand()-.5)*8,y);g.scale(side,1);g.rotate(.15+rand()*.14);
      g.drawImage(c,0,0,512,380,-10,-spread*.25,spread,spread*.54);g.restore();
    }
  }
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=2;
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
    const r=.265*(variant===1?.83:variant===2?1.12:1), uv=[.505,.006,.995,.994];
    quad([-r,-.025,0],[r,-.025,0],[r,1.04,0],[-r,1.04,0],uv,0xe2ead9);
    quad([0,-.025,-r],[0,-.025,r],[0,1.04,r],[0,1.04,-r],uv,0xe2ead9);
  }
  if(level!==2||dead){
  for(let i=0;i<n;i++){
    const bark=[i/n*.5,.012,(i+1)/n*.5,.235];
    const a=ring(i,n,.033,-.035),b=ring(i+1,n,.033,-.035),
      c=ring(i+1,n,.010,.52),d=ring(i,n,.010,.52);
    if(level===2) quad(a,b,ring(i+1,n,.003,tip),ring(i,n,.003,tip),bark,0xffffff);
    else {
      quad(a,b,c,d,bark,0xffffff,.8+.18*Math.sin(i*2.7)**2);
      quad(d,c,ring(i+1,n,.002,tip),ring(i,n,.002,tip),bark,0xffffff);
    }
    if(!level){
      const root=ring(i,n,.066+.024*Math.cos(i*5),-.012), inner=ring(i,n,.028,.075);
      face(root,b,inner,[.1,.02],[.2,.02],[.2,.21],0xb8b3a5,.85);
      face(a,root,inner,[.1,.02],[.2,.02],[.2,.21],0xb8b3a5,.85);
    }
  }
  if(dead){
    for(let j=0;j<(level===2?3:6);j++){
      const a=j*2.4+variant*.8,y=.18+.067*j,r=.15-.013*j;
      const x=Math.cos(a)*r,z=Math.sin(a)*r;
      quad([-.014,y,0],[x-.006,y+.12,z],[x+.006,y+.125,z],[.014,y,0],[.1,.02,.2,.21],0xb1a699);
      quad([0,y,-.014],[x,y+.12,z-.006],[x,y+.125,z+.006],[0,y,.014],[.1,.02,.2,.21],0xb1a699);
    }
  }else{
    for(const {y,angle,radius,width,droop,roll} of branchLayout(level,variant)){
      const dx=Math.cos(angle),dz=Math.sin(angle),tx=-dz,tz=dx;
      const tint=[0xd9e7d0,0xc0d3bd,0xacc5b4][variant];
      // The textured twig card radiates outward; its width tapers toward the
      // stem at the trunk and overlaps neighbouring boughs, never a cone.
      for(const tilt of level===0?[roll+.28,roll+1.27]:[roll+.88]){
        const w=width*1.12*Math.cos(tilt),h=width*1.12*Math.sin(tilt);
        quad([tx*w,y-h,tz*w],[dx*radius+tx*w,y-droop-h,dz*radius+tz*w],
          [dx*radius-tx*w,y-droop+h,dz*radius-tz*w],[-tx*w,y+h,-tz*w],
          [.006,.265,.494,.988],tint,.80+.2*y);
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

export function createForest(scene, trees, mobile) {
  const baseMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    map: forestAtlas(),
    alphaTest: 0.39,
    side: T.DoubleSide,
    flatShading: false,
    roughness: 1,
  });
  const bands=forestLodBands(mobile),rangeUniform={value:mobile?72:102};
  // Ordered complementary screen-door transition: no alpha blending/sorting,
  // both LODs preserve depth writes, and the distant forest also fades out.
  // Distance comes from the actual camera each frame rather than the CPU's
  // 2m spatial refresh, so walking slowly cannot cause a delayed model swap.
  const materials=Array.from({length:3},(_,level)=>{
    const material=baseMaterial.clone();
    material.customProgramCacheKey=()=> "forest-continuous-lod-"+level+(mobile?"-mobile":"-desktop");
    material.onBeforeCompile=shader=>{
      shader.uniforms.forestRange=rangeUniform;
      shader.vertexShader=shader.vertexShader.replace("#include <common>","#include <common>\nvarying float vForestDistance;")
        .replace("#include <begin_vertex>",`#include <begin_vertex>
          vec3 forestCenter=(modelMatrix*instanceMatrix*vec4(0.0,0.0,0.0,1.0)).xyz;
          vForestDistance=length(forestCenter.xz-cameraPosition.xz);`);
      shader.fragmentShader=shader.fragmentShader.replace("#include <common>",`#include <common>
        varying float vForestDistance;
        uniform float forestRange;`)
        .replace("#include <alphatest_fragment>",`#include <alphatest_fragment>
          float nearFade=smoothstep(${bands.near[0]}.0,${bands.near[1]}.0,vForestDistance);
          float farFade=smoothstep(${bands.far[0]}.0,${bands.far[1]}.0,vForestDistance);
          float edgeFade=smoothstep(forestRange-10.0,forestRange,vForestDistance);
          float rank=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(0.06711056,0.00583715))));
          ${level===0?'if (rank < nearFade) discard;':level===1?'if (rank >= nearFade || rank < farFade) discard;':'if (rank >= farFade || rank < edgeFade) discard;'}
        `);
    };
    return material;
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
    tree.variant = forestVariant(x,z);
    dummy.scale.set(h*(.90+.16*Math.sin(x*5)**2),h,h*(.91+.14*Math.cos(z*4)**2));
    dummy.updateMatrix();
    tree.matrix = dummy.matrix.clone();
    tree.tint = new T.Color(dark ? 0xa2b4ab : 0xe7eadf).multiplyScalar(0.86 + 0.14 * Math.sin(x * 5));
  }
  // Grow only at a new density peak. Never allocate one GPU buffer per tree.
  const pools = Array.from({ length: 12 }, (_, i) => ({
    geometry: treeGeometry(i % 3, i >= 9, Math.floor(i/3)%3),
    level:i%3,
    items: [],
    mesh: null,
  }));
  let lastX = Infinity,
    lastZ = Infinity,
    lastDeck,lastLimit;
  return (x, z, deck, limit) => {
    if (lastDeck === deck && lastLimit===limit && (lastX - x) ** 2 + (lastZ - z) ** 2 < 4) return;
    lastX = x;
    lastZ = z;
    lastDeck = deck;lastLimit=limit;rangeUniform.value=limit;
    const scanRange=limit+2.01;

    for (const pool of pools) pool.items.length = 0;
    for (let a = Math.floor((x - scanRange) / 36); a <= Math.floor((x + scanRange) / 36); a++)
      for (let b = Math.floor((z - scanRange) / 36); b <= Math.floor((z + scanRange) / 36); b++) {
        const cell = cells.get(key(a, b));
        if (!cell) continue;
        for (const tree of cell) {
          const distance=Math.hypot(tree.x-x,tree.z-z);
          for(const level of forestLodLevels(distance,mobile,limit))
            pools[level+(tree.dead?9:tree.variant*3)].items.push(tree);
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
        mesh = pool.mesh = new T.InstancedMesh(geometry, materials[pool.level], T.MathUtils.ceilPowerOfTwo(items.length));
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
