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
 const meshes=new Map();
 function finish(){
  let count=0;for(const [type,rows] of items){
   const mesh=new T.InstancedMesh(shapes[type],architecturePartMaterial(type),rows.length);
   for(let i=0;i<rows.length;i++){mesh.setMatrixAt(i,rows[i][0]);mesh.setColorAt(i,color.set(rows[i][1]));}
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.receiveShadow=true;mesh.name="architectural-"+type;
   parent.add(mesh);meshes.set(type,mesh);count+=rows.length;
  }return count;
 }
 return {part,finish,meshes};
}
export function decorateStoryCabin(parent){
 const {part:p,finish,meshes}=kit(parent),beam=0x5d4935,trim=0x46392e,wood=0x95836b;
 // Establish actual individual boards inside the original shell. Each joint
 // is geometric and uses the metric trim, instead of a wall-wide grain image.
 for(const side of [-1,1]){
  for(let i=0;i<11;i++){
   const y=.16+i*.274;
   // Stagger plank butt joints, rather than one five-metre strip. The
   // profile has a tapered overlap and real relief at its lower edge.
   const cut=.55*Math.sin(i*2.63),left=cut+2.38,right=2.38-cut;
   p("arch-lapboard",side*2.44,y,-2.38+left*.5,left-.008,.27,.055,i%4?0xc1b49c:0xa99c86,Math.PI/2);
   p("arch-lapboard",side*2.44,y,cut+right*.5,right-.008,.27,.055,i%3?0xbaaa92:0xa99b86,Math.PI/2);
  }
 }
 for(let i=0;i<11;i++){
  const y=.16+i*.274,cut=.72*Math.sin(i*3.1),a=cut+2.455,b=2.455-cut;
  p("arch-lapboard",-2.455+a*.5,y,-2.24,a-.008,.27,.052,0xbcae96);
  p("arch-lapboard",cut+b*.5,y,-2.24,b-.008,.27,.052,i%3?0xb7aa93:0x9f907b);
 }
 // Interior wall lining and shallow braces, always on the existing wall plane.
 for(const side of [-1,1]){
  for(const z of [-2.12,-.87,.79,2.1])p("arch-beam",side*2.445,1.56,z,.105,3.10,.115,beam);
  p("arch-beam",side*2.45,.16,0,.115,.22,4.7,trim);
  p("arch-beam",side*2.45,3.07,0,.15,.23,4.7,trim);
  p("arch-beam",side*1.6,2.68,-.06,1.85,.13,.20,trim);
  p("arch-beam",side*.61,1.37,-.05,.10,2.74,.19,trim);
  // Real slit in the boarded window; old wall collider remains solid.
  const x=side*1.65;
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
  const z=-2.25+i*.265,joint=.55*Math.sin(i*2.63),left=joint+2.54,right=2.54-joint;
  p("arch-floor",-2.54+left*.5,.009,z,left-.011,.018,.258,i%3?wood:0x80715b);
  p("arch-floor",joint+right*.5,.009,z,right-.011,.018,.258,i%4?0x8e7d63:wood);
 }
 // Contact under the original furniture footprints, and real apron/brace
 // detail within the desk silhouette. No false new drawer or interaction.
 p("arch-shadow",2.04,.023,1.18,1.10,1,1.94,0xffffff);
 p("arch-shadow",-1.65,.023,-1.82,1.55,1,.76,0xffffff);
 for(const side of [-1,1]){
  p("arch-beam",2.04+side*.27,.72,1.18,.08,.15,1.47,trim);
  p("arch-beam",2.04,.19,1.18+side*.65,.58,.075,.09,beam);
  p("arch-stud",2.04-.32,.73,1.18+side*.60,.036,.036,.026,0x6a6b60,Math.PI/2);
 }
 // Remove the old anonymous solid shelf body only (the three actual shelf
 // boards and collision remain untouched). Replace it with open joinery.
 const oldShelf=parent.children.find(o=>o.isMesh&&o.geometry?.parameters?.width===1.25&&o.geometry?.parameters?.height===1.85&&Math.abs(o.position.x+1.65)<.001&&Math.abs(o.position.z+1.82)<.001);
 if(oldShelf){
  oldShelf.visible=false;
  p("arch-wood",-1.65,.97,-2.02,1.26,1.84,.045,0x75634e);
  for(const x of [-2.235,-1.065]){
   p("arch-beam",x,.95,-1.69,.105,1.9,.45,trim);
   for(const y of [.42,1.04,1.62])p("arch-stud",x,y,-1.445,.029,.029,.020,0x696b5d);
  }
  p("arch-beam",-1.65,.12,-1.72,1.25,.13,.43,beam);
  p("arch-beam",-1.65,1.89,-1.72,1.25,.12,.43,trim);
 }
 // Authored shelter evidence: a rain cape hangs behind the desk, a
 // rail of maintenance records divides the front room from the storage.
 // All pieces remain against existing wall/furniture planes.
 p("arch-beam",2.32,2.38,1.20,.12,.17,1.45,0x806d55);
 for(let i=0;i<5;i++){
  const z=.66+i*.28;
  p("arch-metal",2.22,2.29,z,.17,.07,.07,0x68706a);
  p("arch-stud",2.14,2.24,z,.095,.15,.075,0x7d8174);
 }
 p("arch-drape",2.25,1.73,.69,.65,1.08,.14,0x6a755f,Math.PI/2,.045);
 p("arch-drape",2.24,2.00,.68,.40,.48,.12,0x69705d,Math.PI/2);
 // Three stacks of weathered folded canvas live in the solid shelf
 // footprint, without touching the actual puzzle latch or key.
 for(let i=0;i<3;i++)p("arch-padded",-1.92,.28+i*.088,-1.80,.46,.085,.29,i%2?0x929077:0x777e68,-i*.04);
 for(let i=0;i<4;i++){
  p("arch-wood",-2.06+i*.25,1.76,-1.88,.18,.25,.25,i%2?0x8d7a60:0x69715d,(-1+i)*.04);
  p("arch-metal",-2.06+i*.25,1.79,-1.746,.11,.025,.02,0xae9f80);
 }
 // Additional worn plinth and concrete hearthback highlight storage
 // damp staining without a new floor step or gameplay volume.
 for(let i=0;i<6;i++)p("arch-stone",-2.39,.18+i*.16,-1.15,.095,.15,.56,i%2?0x867b69:0x756f5f);
 // Broken masonry chimney replaces a uniform upright block; all above old roof.
 for(let j=0;j<7;j++)for(const side of [-1,1])p("arch-stone",-1.72+side*.17,3.42+j*.20,-1.45,.36,.225,.75,j%2?0x77796b:0x626858,0,(j%2-.5)*.045);
 p("arch-stone",-1.72,4.84,-1.45,.94,.20,.97,0x727467);
 // Both real hinged doors retain original pivots, interaction targets, and
 // collision state. Build the actual door skins around the unchanged slab
 // with recessed board joints, transverse battens and forged hinge straps.
 for(const pivot of parent.children.filter(o=>o.isGroup)){
  const slab=pivot.children.find(o=>o.isMesh&&o.geometry?.parameters?.width===1.12&&[2.15,2.08].includes(o.geometry?.parameters?.height));
  if(!slab)continue;
  const {height,depth}=slab.geometry.parameters,{part:q,finish:done}=kit(pivot);
  for(const face of [-1,1]){
   const z=face*(depth*.5+.013);
   for(let i=0;i<6;i++)q("arch-wood",.095+i*.186,height*.5,z,.179,height-.035,.026,i%3?0xb7a58d:0x9b8a73);
   for(const y of [.23,height-.24]){
    q("arch-beam",.56,y,z+face*.028,1.10,.13,.048,0x897761);
    q("arch-metal",.20,y,z+face*.060,.34,.071,.016,0x777e70);
    for(const x of [.08,.32])q("arch-stud",x,y,z+face*.075,.030,.030,.016,0x9b9e91);
   }
   if(face<0)q("arch-beam",.56,height*.50,z+face*.030,Math.hypot(.87,height-.56),.087,.050,0x9b886e,0,Math.atan2(height-.56,.87));
  }
  done();
 }
 const count=finish();
 function update(position){
  const d=Math.hypot(position.x-parent.position.x,position.z-parent.position.z),surface=position.z<400;
  for(const [type,mesh] of meshes){
   // Exterior chimney and the original cabin shell retain their silhouette.
   // Close interior trim/fasteners are hidden before they cost a distant draw.
   const limit=type==='arch-stone'?76:type==='arch-shadow'?8:type==='arch-stud'?7:10.5;
   mesh.visible=surface&&d<limit;
  }
 }
 return {count,update};
}

export function decorateBunkerArchitecture(parent){
 const {part:p,finish}=kit(parent),steel=0x66736b,concrete=0x969e8f,dark=0x46534c,rust=0x77583e;
 // Layered wall cladding and riveted ribs. Dimensions remain inside wall collision margin.
 for(const side of [-1,1]){
  const z=-34.2+side*4.02;
  for(let i=0;i<13;i++){
   const x=-45.1-i*2.57;
   p("arch-concrete",x,.68,z,2.46,1.23,.14,i%3?0xb7bcb1:0x9ea69a);
   p("arch-concrete",x,2.13,z-side*.018,2.46,1.63,.17,i%2?0xa9b2a7:0xb8bdb2);
   // Recessed horizontal construction seam: dark gasket at formwork joint.
   p("arch-metal",x,1.30,z-side*.09,2.44,.028,.022,0x69716a);
   for(const yy of [.58,2.38])for(const dx of [-.85,.85])p("arch-stud",x+dx,yy,z-side*.102,.036,.036,.023,0x8c9288);
   p("arch-metal",x-1.23,1.68,z-side*.025,.10,3.17,.145,steel);
   p("arch-metal",x-1.23,.22,z-side*.035,.22,.28,.18,rust);
   for(const y of [.42,2.88]){
    p("arch-metal",x-1.23,y,z-side*.11,.15,.11,.07,dark);
    p("arch-stud",x-1.23,y,z-side*.165,.048,.048,.026,0x788079);
   }
   if(i%3===0){
    p("arch-metal",x,.95,z-side*.065,.59,.78,.08,dark);
    for(let k=0;k<6;k++)p("arch-metal",x,.66+k*.11,z-side*.13,.48,.045,.045,steel);
   }
  }
  p("arch-metal",-61,3.22,z-side*.05,33.2,.20,.22,steel);
  p("arch-metal",-61,.12,z-side*.04,33.2,.17,.18,rust);
  // Suspended cable rack, flanged wall anchors and a low worn kicker plate.
  // All detail is overhead or lies inside the wall margin, no new obstacles.
  const trayZ=-34.2+side*3.13;
  for(const dz of [-.22,.22])p("arch-metal",-61,3.42,trayZ+dz,33.0,.13,.070,0x575e59);
  for(let j=0;j<20;j++){
   const x=-45.0-j*1.67;
   p("arch-metal",x,3.38,trayZ,.065,.060,.49,0x737b70);
   if(j%3===0)p("arch-metal",x,3.56,trayZ,.09,.26,.09,rust);
  }
  for(let j=0;j<8;j++){
   const x=-46.85-j*4.12;
   p("arch-metal",x,.34,z-side*.115,1.24,.44,.055,0x65736b);
   for(const sx of [-.48,.48])p("arch-stud",x+sx,.34,z-side*.149,.035,.035,.023,0x929c8c);
  }
 }
 // Vault ribs overhead: actual curved, bevelled pieces, above 2.64m.
 // Segment arcs stop outside the central walking lane; no new static collider.
 for(const x of [-47,-51.8,-57.2,-61.7,-67.25,-71.1,-74.7]){
  // Contiguous extruded load-bearing vault support, no box-segment gaps.
  p("arch-vault-rib",x,2.85,-34.2,.29,1,3.68,steel);
  for(const side of [-1,1]){
   p("arch-metal",x,1.75,-34.2+side*3.98,.29,3.48,.21,dark);
   p("arch-concrete",x,2.65,-34.2+side*3.95,.55,.72,.24,concrete);
  }
  p("arch-beam",x,3.63,-34.2,.24,.14,7.36,rust);
 }
 // Paired pressure conduits and couplings in the existing roof service
 // zone break up the repeating tunnel ribs. Lower service boxes stay
 // against walls. No additional light or physics dependency.
 for(const side of [-1,1]){
  const z=-34.2+side*2.88;
  for(const off of [-.11,.12]){
   p("arch-stack",-61,3.54,z+off,.16,33.0,.16,0x78827a,0,Math.PI/2);
   for(let j=0;j<12;j++)p("arch-stack",-46.5-j*2.66,3.54,z+off,.23,.095,.23,rust,0,Math.PI/2);
  }
  for(const x of [-49.8,-59.2,-72.6]){
   const zz=-34.2+side*3.86;
   p("arch-metal",x,1.8,zz,.52,.86,.12,0x6a746b);
   for(const y of [1.50,2.09]){
    p("arch-metal",x,y,zz-side*.08,.42,.045,.045,rust);
    p("arch-stud",x-.17,y,zz-side*.115,.035,.035,.025,dark);
   }
  }
 }
 // Floor tracks are almost flush to level 0. No new step or collision.
 for(const z of [-34.2-2.62,-34.2+2.62]){
  p("arch-metal",-61,.008,z,33.2,.016,.13,dark);
  for(let j=0;j<15;j++)p("arch-metal",-46-j*2.1,.018,z,.28,.015,.47,rust);
 }
 // Local contact occlusion grounds existing desks, archive bench and test
 // chambers. No realtime shadow map or extra practical light.
 for(const z of [-31.3,-37.1]){
  p("arch-shadow",-68.7,.014,z,2.7,1,1.2,0xffffff);
  p("arch-shadow",-73,.014,z,1.7,1,1.7,0xffffff);
 }
 p("arch-shadow",-56.3,.014,-32.2,2.0,1,1.1,0xffffff);
 p("arch-shadow",-56.3,.014,-37.2,1.55,1,1.05,0xffffff);
 return finish();
}
