import {woodlandPatch,seedAt} from './woodland-data.js';
import {retainPlantOrder,syncInstanceSlots,queueInstanceUpload} from "./instance-slots.js";
import * as T from 'three';
import {understoryCell,UNDERSTORY_STEP,UNDERSTORY_RANGE,UNDERSTORY_GUARD} from './understory-data.js';
import {loadSourceForestAtlas} from "./forest-source.js";
import {applyForestWindShader,createForestWind} from "./forest-wind.js";
import {forestViewCone,forestViewChanged} from './forest-art.js';

// Underfoot and mid-height masses from the existing CC0 source atlases.
// Wide folded sprays instead of repeatedly placing tiny isolated grass blades.
const kinds=['fern','grass','shrub','sapling','litter'];
const budgets=[185,140,126,82,200];
function patchGeometry(kind){
 const p=[],uv=[];
 function ribbon(n,tip,center,width,texture,steps,curve){
  const a=n*2.399963,dx=Math.sin(a),dz=Math.cos(a),tx=Math.cos(a),tz=-Math.sin(a);
  function point(t,s){
   return [dx*(center[0]+tip[0]*t*t)+tx*width*s*(.9+.1*Math.sin(t*Math.PI)),
     center[1]+tip[1]*t+curve*Math.sin(Math.PI*t),dz*(center[0]+tip[0]*t*t)+tz*width*s*(.9+.1*Math.sin(t*Math.PI))];
  }
  for(let k=0;k<steps;k++){
   const t=k/steps,u=(k+1)/steps;
   for(const [tt,ss] of [[t,-1],[t,1],[u,1],[t,-1],[u,1],[u,-1]]){
    p.push(...point(tt,ss));uv.push(texture[ss===-1?0:2],texture[1]+(texture[3]-texture[1])*tt);
   }
  }
 }

 const twig=(species,sub)=>[(species*512+sub*256+6)/2048,.506,(species*512+sub*256+250)/2048,.994];
 if(kind==='fern'){
  // Seven arched fronds sharing a crown. Three segments per frond
  // cost 42 triangles per plant vs. 44 for the old V-shaped strips.
  for(let i=0;i<7;i++){
   const lift=.12+.21*Math.sin(2.4*i)**2;
   const length=.72-.56*lift;
   const tile=i%3,half=[.146,.135,.157][tile];
   const u=(tile*170+84)/1024;
   // Crop the transparent sides without clipping the widest leaflets.
   ribbon(i,[length,lift],[.026,-.028],half,[u-.047,.009,u+.047,.996],3,.23+.064*Math.cos(i));
  }
 }else if(kind==='grass'){
  // Match the 3 slender grass scans: their original 160px UV
  // rectangles were mostly empty alpha. Follow the stem and crop to the
  // dense middle, building a bend instead of a straight two-triangle strip.
  for(let i=0;i<9;i++){
   const k=i%3,mid=[.496,.416,.31][k],w=[.17,.23,.22][k];
   const u=(3+k)*170;
   ribbon(i,[.15+.16*Math.cos(i)**2,.17+.18*Math.sin(i)**2],[i%3*.10,-.025],
    .052+.026*Math.sin(i*3)**2,[(u+(mid-w)*170)/1024,.025,(u+(mid+w)*170)/1024,.93],2,.105);
  }
 }else if(kind==='shrub'){
  // Broadleaf branches and foliage in two asymmetric overlapping tiers.
  for(let i=0;i<12;i++){
   const tier=i<7?0:1;
   ribbon(i,[tier?.32:.5,tier?.39:.30],[tier?.035:.09,tier?.18:.015],tier?.16:.23,twig(2,i%2),2,tier?.04:.13);
  }
 }else if(kind==='sapling'){
  // Juvenile spruce profiled with needle boughs from actual source texture.
  // Three uneven radial whorls, narrower at the tip, extending from trunk.
  // Use three-dimensional boughs and a small core instead of full-height cards.
  // The compact juvenile silhouette supports
  // mid-distance coherence; the surrounding angled needles give it depth.
  // Never rely on a billboard alone for the foreground sapling.
  for(let axis=0;axis<2;axis++){
   const a=axis*Math.PI*.5,dx=Math.sin(a),dz=Math.cos(a),r=.255;
   const q=[[-dx*r,0,-dz*r],[dx*r,0,dz*r],[dx*r,1.10,dz*r],[-dx*r,1.10,-dz*r]];
   const tex=[[6/2048,6/1024],[506/2048,6/1024],[506/2048,506/1024],[6/2048,506/1024]];
   for(const j of [0,1,2,0,2,3]){p.push(...q[j]);uv.push(...tex[j]);}
  }
  for(let i=0;i<5;i++){
   const ring=(j,r,y)=>[Math.cos(j*Math.PI*2/5)*r,y,Math.sin(j*Math.PI*2/5)*r];
   const q=[ring(i,.028,0),ring(i+1,.028,0),ring(i+1,.004,.91),ring(i,.004,.91)];
   for(const j of [0,1,2,0,2,3]){p.push(...q[j]);uv.push(.758+(j===0||j===3?0:.036),j<2?.51:.99);}
  }
  for(let i=0;i<17;i++){
   const tier=Math.floor(i/5),width=[.19,.15,.11,.08][tier],r=[.37,.29,.19,.09][tier];
   ribbon(i,[r,.15],[0,.16+tier*.22],width,twig(0,i%2),1,.05);
  }
 }else{
  // Discrete flattened foliage from the broadleaf source atlas. Warm tint and
  // shallow height anchor the wet leaf drifts without z-fighting or fake grass.
  for(let i=0;i<7;i++)ribbon(i,[.19+.23*Math.sin(i)**2,.018],[.07+.12*Math.cos(i*2)**2,.013],.08,twig(2,i%2),1,.018);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
export function createUnderstory(scene,env){
 const wind=env.wind||createForestWind();
 let meshes=null,loading=false,lastX=Infinity,lastZ=Infinity,lastDetail,lastView=null,preparation=null;
 const dummy=new T.Object3D(),tint=new T.Color(),cells=new Map(),roots=new Map(),forward=new T.Vector3(),step=UNDERSTORY_STEP;
 const groups=kinds.map(()=>[]),slots=kinds.map(()=>[]),members=kinds.map(()=>new Set());
 // Deterministic near-trunk colonies tie vegetation into the mature stands;
 // placements obey original geometry/trail/water restrictions. Render only.
 for(const t of env.mounts||[]){
  if(t.dead)continue;
  const patch=woodlandPatch(t.x,t.z,t.y,env.shore(t.x,t.z),env.shade(t.x,t.z));
  if(!patch.cohort)continue;
  const yaw=t.x*7.7+t.z,r=.85+t.h*.10;
  for(let k=0;k<(patch.wet>.4?4:2);k++){
   const a=yaw+k*2.1,dr=r*(.76+.44*seedAt(t.x,t.z,40+k)),x=t.x+Math.sin(a)*dr,z=t.z+Math.cos(a)*dr;
   const kind=k===0||k===3?'sapling':k===1?'shrub':'fern';
   if(env.trail(x,z)<3.7||!env.allowed(x,z,kind))continue;
   const key=Math.floor(x/step)+':'+Math.floor(z/step);
   if(!roots.has(key))roots.set(key,[]);
   roots.get(key).push({x,z,y:env.height(x,z),kind,scale:(kind==='sapling'?2.15+1.62*patch.wet:1.58)*(.83+.29*Math.cos(a)**2),yaw:a,tint:.8+.15*Math.sin(yaw)**2,dark:t.dark});
  }
 }
 function cell(i,j){
  const key=i+':'+j;
  if(cells.has(key))return cells.get(key);
  const items=understoryCell(i,j,env).concat(roots.get(key)||[]);cells.set(key,items);
  if(cells.size>1536)cells.delete(cells.keys().next().value);
  return items;
 }
 function prepare(){
  loading=true;
  const loader=new T.TextureLoader();
  preparation=Promise.all([loader.loadAsync(new URL('../../assets/models/understory/understory.webp',import.meta.url).href),loadSourceForestAtlas()]).then(maps=>{
   for(const map of maps){map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;}
   const mats=[maps[0],maps[1],maps[1]].map((map,index)=>{
    const mat=new T.MeshStandardMaterial({map,alphaTest:.37,alphaToCoverage:env.alphaToCoverage!==false,side:T.DoubleSide,roughness:.88});
    // Render-only leaves may brush through the player. Fade close surfaces
    // before alpha test instead of putting a bright leaf card across the lens.
    mat.customProgramCacheKey=()=> 'woods-ecology-near-cover-v2-'+index;
    mat.onBeforeCompile=shader=>{
     if(index!==2)applyForestWindShader(shader,wind,"plant");
     // Approximate transmitted skylight on both sides of thin ground
     // leaves. Uses the existing hemisphere, so darkness still tracks time
     // and location. Do not lift the litter or add any per-light passes.
     if(index===0)shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      #if NUM_HEMI_LIGHTS > 0
       reflectedLight.indirectDiffuse += diffuseColor.rgb * hemisphereLights[0].skyColor * .19;
      #endif`);
     shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',
      'diffuseColor.a*=smoothstep(.45,1.10,length(vViewPosition));\n#include <alphatest_fragment>');
    };
    return mat;
   });
   meshes=kinds.map((kind,k)=>{
    const mesh=new T.InstancedMesh(patchGeometry(kind),mats[k===4?2:k<2?0:1],budgets[k]);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.name='woods-authored-understory';
    mesh.userData.ecologyKind=kind;mesh.receiveShadow=true;mesh.visible=false;mesh.count=0;scene.add(mesh);return mesh;
   });
   lastX=Infinity;
  }).catch(error=>console.warn('Optional ecological ground cover unavailable',error));
 }
 const update=(x,z,detail,deck=false,camera=null)=>{
  if(deck||z>=400){if(meshes)for(const m of meshes)m.visible=false;lastDetail=undefined;return;}
  if(!loading)prepare();if(!meshes)return;
  let view=null;
  if(camera?.isPerspectiveCamera){camera.getWorldDirection(forward);view=forestViewCone(Math.atan2(forward.x,forward.z),Math.asin(T.MathUtils.clamp(forward.y,-1,1)),T.MathUtils.degToRad(camera.getEffectiveFOV()),camera.aspect,env.mobile?1.5:1);}
  if(lastDetail===detail&&!forestViewChanged(lastView,view)&&Math.hypot(lastX-x,lastZ-z)<1.9)return;
  lastX=x;lastZ=z;lastDetail=detail;lastView=view;
  const radius=[18,22,UNDERSTORY_RANGE][detail]+UNDERSTORY_GUARD,radius2=radius*radius;
  const coneCos=view?Math.cos(Math.min(Math.PI,view.half+.25)):0;
  for(const g of groups)g.length=0;
  for(let i=Math.floor((x-radius)/step);i<=Math.floor((x+radius)/step);i++)
   for(let j=Math.floor((z-radius)/step);j<=Math.floor((z+radius)/step);j++)
    for(const plant of cell(i,j)){
     const dx=plant.x-x,dz=plant.z-z,d2=dx*dx+dz*dz;
     if(d2>radius2)continue;
     // Low-height cover always remains immediately around the player.
     // Distant clusters can be skipped outside a guarded camera cone.
     if(view&&d2>144&&dx*view.dx+dz*view.dz<Math.sqrt(d2)*coneCos)continue;
     plant.distance2=d2;groups[kinds.indexOf(plant.kind)].push(plant);
    }
  for(let k=0;k<meshes.length;k++){
   const m=meshes[k],cap=Math.floor(budgets[k]*[.56,.80,1][detail]),items=groups[k],count=Math.min(cap,items.length);
   if(items.length>cap)items.sort((a,b)=>a.distance2-b.distance2);
   // Only the nearest subset matters. Preserve its previous GPU slots
   // across camera movement instead of reshuffling every plant by distance.
   retainPlantOrder(slots[k],items,count,members[k]);
   m.count=count;m.visible=count>0;
   const change=syncInstanceSlots(slots[k],items,count,(i,v)=>{
    if(!v.renderMatrix){
     dummy.position.set(v.x,v.y-.006,v.z);dummy.rotation.set(0,v.yaw,0);
     const width=v.kind==='fern'?1.17:v.kind==='grass'?1.36:1;
     const height=v.kind==='fern'?.81:v.kind==='sapling'?.93:1;
     dummy.scale.set(v.scale*width,v.scale*height,v.scale*width);dummy.updateMatrix();v.renderMatrix=dummy.matrix.clone();
     // World-fixed tint computed once per immutable record, not every turn.
     if(v.kind==='litter')tint.setRGB(v.tint*.83,v.tint*.39,v.tint*.13);
     else if(v.kind==='grass')tint.setRGB(v.tint*.91,v.tint*.97,v.tint*.80);
     else if(v.kind==='shrub'){
      const senescent=(Math.sin(v.x*.08+v.z*.11)+1)*.5;
      tint.setRGB(v.tint*.68,v.tint*(v.dark?.59:.54+.15*senescent),v.tint*.49);
     }else tint.setRGB(v.tint*(v.dark?.62:.72),v.tint*.77,v.tint*.79);
     v.renderColor=tint.clone();
    }
    m.setMatrixAt(i,v.renderMatrix);m.setColorAt(i,v.renderColor);
   });
   if(change.changed)for(const attr of [m.instanceMatrix,m.instanceColor])if(attr){
    queueInstanceUpload(attr,change);
   }
   if(count&&(change.changed||change.countChanged))m.computeBoundingSphere();
  }
 };
 update.ready=()=>preparation??Promise.resolve();
 return update;
}
