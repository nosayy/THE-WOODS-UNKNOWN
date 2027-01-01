import {forestViewCone,forestViewChanged} from './forest-art.js';
import * as T from 'three';
import {floorScatter,seedAt,patchRadius} from './woodland-data.js';
import {retainPlantOrder,syncInstanceSlots,queueInstanceUpload} from './instance-slots.js';

// A few small opaque, folded meshes provide real parallax along the trail.
// Each colour is baked into the shared mesh. No sprite quads or shadow passes.
function groundMesh(kind){
 const pos=[],rgb=[],c=new T.Color();
 const tri=(a,b,d,tone,k=1)=>{
  pos.push(...a,...b,...d);
  c.set(tone).multiplyScalar(k);for(let n=0;n<3;n++)rgb.push(c.r,c.g,c.b);
 };
 const arc=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];
 // Irregular tapered sections, with raised moss on the sheltered side.
 function limb(from,to,r1,r2,sides,seed,end=false){
  const axis=new T.Vector3().fromArray(to).sub(new T.Vector3().fromArray(from)).normalize();
  const u=new T.Vector3(0,Math.abs(axis.y)>.96?0:1,Math.abs(axis.y)>.96?1:0).cross(axis).normalize();
  const v=axis.clone().cross(u);
  const ring=(p,r)=>Array.from({length:sides},(_,i)=>{
   const a=6.283185*i/sides+seed,rad=r*(.84+.24*seedAt(i,seed));
   return new T.Vector3().fromArray(p).addScaledVector(u,Math.cos(a)*rad).addScaledVector(v,Math.sin(a)*rad).toArray();
  });
  const a=ring(from,r1),b=ring(to,r2);
  for(let i=0;i<sides;i++){
   const j=(i+1)%sides,shade=.66+.43*seedAt(i,seed,2);
   const col=(a[i][1]>from[1]+r1*.22||end&&i<3)?0x657046:0x594634;
   tri(a[i],a[j],b[i],col,shade);tri(a[j],b[j],b[i],col,shade*.82);
   if(end)tri(b[i],b[j],to,0xb2905e,.75+.3*shade);
  }
 }
 if(kind==='roots'||kind==='stump'){
  const stump=kind==='stump';
  limb([0,-.1,0],[.018,stump?.37:.25,.025],.29,stump?.205:.126,8,2,stump);
  for(let k=0;k<5;k++){
   const a=k*1.257+seedAt(k,15)*.58;
   const joint=arc(a,.31+.22*seedAt(k,1),.057);
   limb(arc(a,.08,.115),joint,.141,.069,4,k);
   limb(joint,arc(a+.26,.74+seedAt(k,0)*.47,-.063),.071,.015,3,k);
  }
  if(stump)for(let k=0;k<5;k++)limb(arc(k,.167,.32),arc(k,.185,.39+seedAt(k,5)*.16),.056,.008,3,k);
 }else if(kind==='fall'){
  limb([-.65,.072,.16],[.27,.09,-.13],.094,.088,6,6,true);
  limb([.26,.09,-.13],[.93,.035,-.08],.083,.042,5,3,true);
  limb([.12,.08,-.06],[.35,.16,.35],.04,.01,4,0);
  limb([-.25,.07,.07],[-.43,.2,-.31],.028,.009,3,7);
 }else if(kind==='gravel'){
  for(let i=0;i<6;i++){
   const x=seedAt(i,5)-.5,z=seedAt(i,23)-.5,r=.033+seedAt(i,56)*.095;
   const pp=k=>[x+Math.sin(k*1.2566)*r,-.025,z+Math.cos(k*1.2566)*r*.76];
   for(let j=0;j<5;j++)tri(pp(j),pp(j+1),[x+r*.23,r*.53,z],i%3?0x554f46:0x3e4740,.55+.065*j);
  }
 }else if(kind==='sedge'){
  for(let i=0;i<21;i++){
   const a=i*2.39,h=.13+.33*seedAt(i,3),r=seedAt(i,7)*.56;
   const x=Math.sin(a)*r,z=Math.cos(a)*r,w=.018+.024*seedAt(i,81),dx=Math.cos(a)*w,dz=-Math.sin(a)*w;
   const b=[x-dx,-.027,z-dz],c=[x+dx,-.027,z+dz],q=[x*1.18,h*.68,z*1.18];
   const p=[q[0]+dx,q[1],q[2]+dz],tone=i%5?0x798455:0x9b824b;
   tri(b,c,q,tone,.46);tri(c,p,q,tone,.63);tri(p,[x*1.52+.035,h,z*1.52],q,tone,1.08);
  }
 }else{
  for(let i=0;i<13;i++){
   const a=seedAt(i,6)*6.28,r=.038+.054*seedAt(i,2),x=seedAt(i,37)*1.24-.62,z=seedAt(i,42)*.96-.48;
   const p=(u,v,h)=>[x+r*(Math.cos(a)*u-Math.sin(a)*v),h,z+r*(Math.sin(a)*u+Math.cos(a)*v)];
   const t=i%3===0?0x986135:i%3===1?0x67432a:0x73572d;
   tri(p(-1,0,.009),p(.15,-.44,.023),p(1,0,.016),t,.7);
   tri(p(-1,0,.009),p(.1,.49,.038),p(1,0,.016),t,.96);
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();return g;
}
export function createWoodlandFloor(scene,trees,env){
 const material=new T.MeshStandardMaterial({roughness:.89,vertexColors:true,side:T.DoubleSide});
 const dummy=new T.Object3D(),cache=new Map(),trunks=new Map(),pools={};
 const key=(i,j)=>i*2048+j;
 for(const t of trees){
  const id=key(Math.floor(t.x/1.65),Math.floor(t.z/1.65));
  if(!trunks.has(id))trunks.set(id,[]);
  trunks.get(id).push({x:t.x,z:t.z,y:t.y-.032,yaw:t.z,scale:Math.min(1.37,.68+t.h*.035),kind:'roots',wet:t.dark?.77:.32});
 }
 for(const [kind,max] of Object.entries({sedge:92,litter:74,gravel:54,fall:27,stump:10,roots:38})){
  const mesh=new T.InstancedMesh(groundMesh(kind),material,max);
  mesh.name='woods-floor-'+kind;mesh.visible=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);pools[kind]={mesh,max,items:[],slots:[],members:new Set()};
 }
 const groups=Object.values(pools);
 const forward=new T.Vector3();
 let view=null,lx=Infinity,lz=Infinity,ld=-1;
 function collect(item,x,z,r2){
  if(!item)return;
  const d2=(item.x-x)**2+(item.z-z)**2;
  if(d2>r2||item.kind==='roots'&&d2>144)return;
  if(view&&d2>16){
   const d=Math.sqrt(d2);
   if((item.x-x)*view.dx+(item.z-z)*view.dz < d*Math.cos(Math.min(Math.PI,view.half+Math.asin(3.55/d))))return;
  }
  item.d2=d2;pools[item.kind].items.push(item);
 }
 return (x,z,detail,deck,camera)=>{
  if(deck||z>=400){for(const p of groups)p.mesh.visible=false;ld=-1;return;}
  let nextView=null;
  if(camera?.isPerspectiveCamera){
   camera.getWorldDirection(forward);
   nextView=forestViewCone(Math.atan2(forward.x,forward.z),Math.asin(T.MathUtils.clamp(forward.y,-1,1)),T.MathUtils.degToRad(camera.getEffectiveFOV()),camera.aspect);
  }
  if(ld===detail&&!forestViewChanged(view,nextView)&&(x-lx)**2+(z-lz)**2<2.25)return;
  view=nextView;lx=x;lz=z;ld=detail;
  const r=patchRadius(detail);
  for(const p of groups)p.items.length=0;
  // Retain the current ring across a long walk. Evict old cells in
  // bounded runs instead of allocating the whole visible floor again.
  if(cache.size>2304){
   let removed=0;
   for(const [id,plant] of cache){
    if(plant&&(plant.x-x)**2+(plant.z-z)**2<=(r+4)**2)continue;
    cache.delete(id);if(++removed===512)break;
   }
  }
  for(let i=Math.floor((x-r)/1.65);i<=Math.floor((x+r)/1.65);i++)
   for(let j=Math.floor((z-r)/1.65);j<=Math.floor((z+r)/1.65);j++){
    const id=key(i,j),bases=trunks.get(id);
    if(bases)for(const b of bases)collect(b,x,z,r*r);
    let plant=cache.get(id);
    if(plant===undefined){
     plant=floorScatter(i,j,env);
     if(plant?.kind==='fall'&&seedAt(i,j,7)<.21)plant.kind='stump';
     cache.set(id,plant);
    }
    collect(plant,x,z,r*r);
   }
  for(const {mesh,items,max,slots,members} of groups){
   const count=Math.min(items.length,Math.round(max*(detail===0?.45:detail===1?.73:1)));
   if(items.length>count)items.sort((a,b)=>a.d2-b.d2);
   retainPlantOrder(slots,items,count,members);
   mesh.visible=count>0;mesh.count=count;
   const change=syncInstanceSlots(slots,items,count,(i,p)=>{
    if(!p.matrix){
     const u=p.x,v=p.z;
     dummy.position.set(u,p.y,v);dummy.rotation.set(0,p.yaw,0);
     dummy.scale.setScalar(p.scale);
     if(p.kind==='sedge')dummy.scale.y*=.63+p.wet*.9;
     dummy.updateMatrix();p.matrix=dummy.matrix.clone();
     const k=.74+.41*seedAt(u,v,31);
     p.tint=new T.Color().setRGB(k*(1-.23*p.wet),k,k*(.79+.15*p.wet));
    }
    mesh.setMatrixAt(i,p.matrix);mesh.setColorAt(i,p.tint);
   });
   if(change.changed){queueInstanceUpload(mesh.instanceMatrix,change);queueInstanceUpload(mesh.instanceColor,change);}
   if(count&& (change.changed||change.countChanged))mesh.computeBoundingSphere();
  }
 };
}
