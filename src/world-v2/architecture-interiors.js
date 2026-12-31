import * as T from "three";
import { architectureShapes,architecturePartMaterial } from "./architecture-materials.js";
// Additional geometry on established solid wall/ceiling surfaces only. Grouped
// instance batches share the same PBR materials as outdoor architecture.
function kit(parent){
 const shapes=architectureShapes(true),items=new Map(),tmp=new T.Object3D(),color=new T.Color();
 function part(type,x,y,z,w,h,d,c,yaw=0,tilt=0,pitch=0){
  if(!items.has(type))items.set(type,[]);
  tmp.position.set(x,y,z);tmp.rotation.set(pitch,yaw,tilt,"YXZ");tmp.scale.set(w,h,d);tmp.updateMatrix();
  items.get(type).push([tmp.matrix.clone(),c]);
 }
 function finish(){
  let count=0;for(const [type,rows] of items){
   const mesh=new T.InstancedMesh(shapes[type],architecturePartMaterial(type),rows.length);
   for(let i=0;i<rows.length;i++){mesh.setMatrixAt(i,rows[i][0]);mesh.setColorAt(i,color.set(rows[i][1]));}
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.name="architectural-"+type;
   parent.add(mesh);count+=rows.length;
  }return count;
 }
 return {part,finish};
}
export function decorateStoryCabin(parent){
 const {part:p,finish}=kit(parent),beam=0x5d4935,trim=0x46392e,wood=0x95836b;
 // Interior wall lining and shallow braces, always on the existing wall plane.
 for(const side of [-1,1]){
  for(const z of [-2.12,-.87,.79,2.1])p("arch-beam",side*2.445,1.56,z,.105,3.10,.115,beam);
  p("arch-beam",side*2.45,.16,0,.115,.22,4.7,trim);
  p("arch-beam",side*2.45,3.07,0,.15,.23,4.7,trim);
  p("arch-beam",side*1.6,2.68,-.06,1.85,.13,.20,trim);
  p("arch-beam",side*.61,1.37,-.05,.10,2.74,.19,trim);
  // A convincing blind recessed inner window: old solid wall remains the collision.
  const x=side*1.65;
  p("arch-metal",x,1.95,2.245,.79,.69,.038,0x303b35);
  for(const d of [-1,1]){
   p("arch-beam",x+d*.44,1.95,2.21,.105,.87,.10,trim);
   p("arch-beam",x,1.95+d*.39,2.21,.96,.10,.13,trim);
  }
  p("arch-wood",x,1.82,2.16,.94,.13,.045,wood,0,side*.13);
  p("arch-beam",x,1.50,2.19,1.02,.105,.21,trim);
 }
 p("arch-beam",0,2.80,-.05,1.35,.20,.21,trim);
 for(const z of [-1.9,-.85,.2,1.3,2.19])p("arch-beam",0,3.02,z,4.95,.19,.15,beam);
 for(let i=0;i<18;i++){
  const z=-2.25+i*.265; p("arch-wood",0,.009,z,5.08,.018,.258,i%3?wood:0x80715b);
 }
 // Broken masonry chimney replaces a uniform upright block; all above old roof.
 for(let j=0;j<7;j++)for(const side of [-1,1])p("arch-stone",-1.72+side*.17,3.42+j*.20,-1.45,.36,.225,.75,j%2?0x77796b:0x626858,0,(j%2-.5)*.045);
 p("arch-stone",-1.72,4.84,-1.45,.94,.20,.97,0x727467);
 return finish();
}

export function decorateBunkerArchitecture(parent){
 const {part:p,finish}=kit(parent),steel=0x66736b,concrete=0x969e8f,dark=0x46534c,rust=0x77583e;
 // Layered wall cladding and riveted ribs. Dimensions remain inside wall collision margin.
 for(const side of [-1,1]){
  const z=-34.2+side*4.02;
  for(let i=0;i<13;i++){
   const x=-45.1-i*2.57;
   p("arch-concrete",x,.68,z,2.46,1.23,.12,i%3?concrete:0x879286);
   p("arch-concrete",x,2.13,z,2.46,1.63,.105,i%2?0x8c9789:concrete);
   p("arch-metal",x-1.23,1.68,z-side*.025,.10,3.17,.145,steel);
   p("arch-metal",x-1.23,.22,z-side*.035,.22,.28,.18,rust);
   for(const y of [.42,2.88])p("arch-metal",x-1.23,y,z-side*.11,.15,.11,.07,dark);
   if(i%3===0){
    p("arch-metal",x,.95,z-side*.065,.59,.78,.08,dark);
    for(let k=0;k<6;k++)p("arch-metal",x,.66+k*.11,z-side*.13,.48,.045,.045,steel);
   }
  }
  p("arch-metal",-61,3.22,z-side*.05,33.2,.20,.22,steel);
  p("arch-metal",-61,.12,z-side*.04,33.2,.17,.18,rust);
 }
 // Vault ribs overhead: actual curved, bevelled pieces, above 2.64m.
 // Segment arcs stop outside the central walking lane; no new static collider.
 for(const x of [-47,-51.8,-57.2,-61.7,-67.25,-71.1,-74.7]){
  for(let j=0;j<9;j++){
   const a=j*Math.PI/8,y=2.85+.65*Math.sin(a),z=-34.2+3.68*Math.cos(a);
   p("arch-metal",x,y,z,.29,.19,1.20,steel,0,0,(Math.PI*.5-a)*.22);
  }
  for(const side of [-1,1]){
   p("arch-metal",x,1.75,-34.2+side*3.98,.29,3.48,.21,dark);
   p("arch-concrete",x,2.65,-34.2+side*3.95,.55,.72,.24,concrete);
  }
  p("arch-beam",x,3.63,-34.2,.24,.14,7.36,rust);
 }
 // Floor tracks are almost flush to level 0. No new step or collision.
 for(const z of [-34.2-2.62,-34.2+2.62]){
  p("arch-metal",-61,.008,z,33.2,.016,.13,dark);
  for(let j=0;j<15;j++)p("arch-metal",-46-j*2.1,.018,z,.28,.015,.47,rust);
 }
 return finish();
}
