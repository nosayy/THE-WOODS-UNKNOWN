import {addBatteryPack,addMedicalPack} from './hero-props.js';
import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {architectureMaterial} from './architecture-materials.js';
import {metricBoxGeometry} from './structural-geometry.js';
import {INTERIOR_FLAGS as F} from './interior-actions.js';
// One mesh per moving assembly. Geometry is merged once, texture and material
// shared, no shadows or postprocessing. All new props remain optional.
export function createWorkshopProps(scene,origin){
 const root=new T.Group();root.position.set(origin.x,0,origin.z);root.name='interactive-workshop';scene.add(root);
 const wood=architectureMaterial('boards',0xffffff,{vertexColors:true});
 const steel=architectureMaterial('steel',0xffffff,{vertexColors:true});
 const lampMat=new T.MeshBasicMaterial({color:0x706955});
 const wheelMat=new T.MeshStandardMaterial({color:0x363b34,metalness:.25,roughness:.88});
 const paperMat=new T.MeshStandardMaterial({color:0xd9c8a4,roughness:.92});
 const darkness=new T.MeshBasicMaterial({color:0x221b13});
 function assemble(parent,pieces,material=wood){
  const geos=pieces.map(([x,y,z,w,h,d,c,ry=0,rz=0])=>{
   const g=metricBoxGeometry(w,h,d,material===steel?'steel':'timber');
   g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
   const color=new T.Color(c),v=[];
   for(let i=0;i<g.attributes.position.count;i++)v.push(color.r,color.g,color.b);
   g.setAttribute('color',new T.Float32BufferAttribute(v,3));return g;
  });
  const combined=mergeGeometries(geos),indexed=mergeVertices(combined,1e-5);
  const result=new T.Mesh(indexed,material);combined.dispose();geos.forEach(g=>g.dispose());parent.add(result);return result;
 }
 const pivot=(x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);root.add(g);return g;};
 const drawer=pivot(1.47,.60,-1.34);
 assemble(drawer,[[0,-.08,-.21,.70,.065,.51,0x6a5035],[0,.015,0,.75,.22,.07,0x78593d],
   [0,.03,.046,.16,.034,.035,0x353c3a],[-.335,.01,-.21,.04,.16,.5,0x53402b],[.335,.01,-.21,.04,.16,.50,0x53402b],[0,.01,-.45,.70,.16,.04,0x59432b]]);
 const fuse=new T.Mesh(new T.CylinderGeometry(.065,.065,.24,10),steel.clone());fuse.material.vertexColors=false;fuse.material.color.setHex(0xbfab75);
 fuse.rotation.z=Math.PI/2;fuse.position.set(.03,-.01,-.13);drawer.add(fuse);
 const cabinet=pivot(-2,.49,-1.34);
 // Two sliding leaves within the existing solid shelf footprint.
 assemble(cabinet,[[0,.03,-.01,1.86,.52,.06,0x443827],[0,.28,.05,1.93,.055,.10,0x34362e],[0,-.24,.05,1.93,.055,.10,0x34362e]]);
 const leaves=[];
 for(const sign of [-1,1]){
  const leaf=new T.Group();cabinet.add(leaf);leaf.position.x=sign*.45;leaf.position.z=.09;
  assemble(leaf,[[0,.02,0,.91,.47,.055,0x6a543b],[0,.21,.03,.87,.045,.045,0x423626],[0,-.18,.03,.87,.045,.045,0x423626],[-sign*.30,.02,.065,.09,.13,.035,0x343632]]);
  leaves.push(leaf);
 }
 assemble(cabinet,[[-.32,-.13,.027,.20,.14,.12,0x8d7450],[.12,-.14,.026,.29,.12,.15,0x4a514c],[.35,.03,.03,.06,.24,.08,0x9c8258]]);
 const panel=pivot(-1.43,1.42,-2.61);
 assemble(panel,[[0,0,0,.34,.52,.09,0x4c5141],[0,0,.07,.29,.45,.05,0x202728],[0,.1,.11,.14,.12,.04,0x806344],[0,-.1,.13,.11,.05,.06,0x57534a]],steel);
 const indicator=new T.Mesh(new T.BoxGeometry(.09,.045,.04),lampMat);indicator.position.set(0,.18,.13);panel.add(indicator);
 const lamp=new T.PointLight(0xffcc88,0,7,2);lamp.position.set(.10,2.38,-1.10);root.add(lamp);
 const floor=pivot(.12,.032,.05);
 const recess=new T.Mesh(new T.BoxGeometry(.80,.014,.42),darkness);recess.position.set(0,.005,0);floor.add(recess);
 const lid=new T.Group();lid.position.set(-.42,.03,0);floor.add(lid);
 assemble(lid,[[.42,0,0,.86,.04,.46,0x83684b],[.64,.025,.02,.08,.018,.12,0x3e3d35]]);
 const note=new T.Mesh(new T.BoxGeometry(.32,.012,.22),paperMat);note.position.set(.04,.023,.02);floor.add(note);
 assemble(floor,[[-.03,.026,.015,.22,.006,.008,0x3b3426],[.05,.026,-.03,.19,.006,.008,0x3b3426]]);
 const exit=pivot(-1.1,0,-3.0);
 const doorPieces=[];
 for(let i=0;i<7;i++)doorPieces.push([.15+i*.307,1.11,0,.294,2.21,.11,i%2?0x5e4d35:0x69543a]);
 for(const y of [.42,1.80])doorPieces.push([1.08,y,.069,2.16,.16,.10,0x493a2b]);
 doorPieces.push([1.08,1.1,.08,2.55,.12,.07,0x443928,0,.62],[1.92,1.02,.15,.19,.07,.085,0x262b28]);
 assemble(exit,doorPieces);
 // A cracked replaceable latch, in two halves held together by the socket.
 const bars=[-1,1].map(side=>{
  const part=pivot(side*.59,1.12,-3.11);
  const pieces=[[0,0,0,1.02,.16,.09,0x92704d],[.39*side,0,0,.074,.23,.112,0x3d413b]];
  for(let i=0;i<4;i++)pieces.push([-(.519+i*.011)*side,.056-i*.037,0,.09+i*.021,.035,.086,0xba9262]);
  assemble(part,pieces);
  return part;
 });
 let fracture=-1;
 function crack(){fracture=0;}
 const cart=pivot(-2.05,0,2.35);
 assemble(cart,[[0,.20,0,2.3,.14,.54,0x514735],[0,.90,0,2.25,1.28,.5,0x6b573c],
  [0,1.58,0,2.3,.10,.55,0x564633],[0,.62,.27,2.23,.025,.045,0x3c3024],[0,1.10,.27,2.23,.025,.045,0x3c3024],
  [-.96,.89,.29,.09,1.32,.08,0x3c3024],[.96,.89,.29,.09,1.32,.08,0x3c3024]]);
 const wheels=new T.InstancedMesh(new T.CylinderGeometry(.105,.105,.065,8),wheelMat,4),wheelPose=new T.Object3D();
 wheelPose.rotation.x=Math.PI/2;let wheelIndex=0;
 for(const x of [-.86,.86])for(const z of [-.17,.17]){
  wheelPose.position.set(x,.10,z);wheelPose.updateMatrix();wheels.setMatrixAt(wheelIndex++,wheelPose.matrix);
 }
 cart.add(wheels);
 let desired={}, initialized=false, drawerPos=0,exitAngle=0,lidAngle=0,cupboardPos=0;
 function setFlags(flags,snap=false){
  desired={...flags};
  if(!initialized||snap){
   drawerPos=desired[F.drawer]?.35:0;exitAngle=desired[F.exit]?Math.PI/2:0;lidAngle=desired[F.floorboard]?1.30:0;cart.position.x=desired[F.barricade]?0:-2.05;cupboardPos=desired[F.cupboard]?.40:0;initialized=true;
  }
  // Physically swept collision is maintained until the cart reaches its stop.
  exitAngle=desired[F.exit]?Math.PI/2:0;
  indicator.material.color.setHex(desired[F.power]?0xffd69a:desired[F.fuse]?0x916b36:0x371f13);
  note.visible=desired[F.floorboard]===true;recess.visible=note.visible;
  fuse.visible=desired[F.drawer]===true&&!desired[F.fuse];
  update(0,snap);
 }
 function update(delta,snap=false){
  const toward=(a,b)=>snap?b:a+(b-a)*Math.min(1,Math.max(0,delta)*9);
  drawerPos=toward(drawerPos,desired[F.drawer]?.35:0);exitAngle=toward(exitAngle,desired[F.exit]?Math.PI/2:0);lidAngle=toward(lidAngle,desired[F.floorboard]?1.3:0);
  cupboardPos=toward(cupboardPos,desired[F.cupboard]?.40:0);
  leaves[0].position.x=-.45+cupboardPos*2.15;leaves[0].position.z=.04;leaves[1].position.x=.45;
  const cartGoal=desired[F.barricade]?0:-2.05;
  cart.position.x=toward(cart.position.x,cartGoal);
  if(Math.abs(cart.position.x-cartGoal)<.02)cart.position.x=cartGoal;
  if(fracture>=0)fracture+=delta;
  if(!desired[F.exit])fracture=-1;
  bars.forEach((bar,i)=>{
   const side=i*2-1,dt=Math.max(0,fracture);
   bar.visible=!desired[F.exit]||fracture>=0;
   bar.position.y=Math.max(.06,1.12+dt*.44-4.9*dt*dt);
   bar.position.x=side*(.59+Math.min(.7,dt)*1.23);
   bar.position.z=-3.11-Math.min(.56,dt)*.89;
   bar.rotation.z=side*(dt<.49?dt*1.8:Math.max(0,.88-(dt-.49)*5));
   bar.rotation.y=side*Math.min(.81,dt)*.86;
  });
  drawer.position.z=-1.34+drawerPos;exit.rotation.y=exitAngle;lid.rotation.z=lidAngle;
 }
 function nearby(x,z){
  const dx=x-origin.x,dz=z-origin.z;
  root.visible=Math.hypot(dx,dz)<10&&(Math.abs(dx)<4.0||Math.abs(dx)<Math.max(4.0,(Math.abs(dz)-2.5)*1.6+2.2));
  lamp.intensity=root.visible&&desired[F.power]?13:0;
 }
 return {root,crack,bars,setFlags,update,nearby,drawer,cabinet,leaves,exit,lid,cart,note,fuse,lamp,cartMoving:()=>Math.abs(cart.position.x-(desired[F.barricade]?0:-2.05))>.019};
}

// Combine static local meshes by material without disturbing moving props,
// interaction transforms or room collision footprints.
function batchRoomGeometry(group,excluded=new Set()){
 const byMaterial=new Map();
 for(const mesh of [...group.children]){
  if(!mesh.isMesh||excluded.has(mesh)||Array.isArray(mesh.material))continue;
  mesh.updateMatrix();const list=byMaterial.get(mesh.material)??[];
  list.push({mesh,geo:mesh.geometry.clone().applyMatrix4(mesh.matrix)});byMaterial.set(mesh.material,list);
 }
 for(const [material,list] of byMaterial){
  if(list.length<2){list[0].geo.dispose();continue;}
  const merged=mergeGeometries(list.map(o=>o.geo));
  for(const item of list)item.geo.dispose();
  if(!merged)continue;
  for(const {mesh} of list){group.remove(mesh);mesh.geometry.dispose();}
  const indexed=mergeVertices(merged,1e-5);merged.dispose();group.add(new T.Mesh(indexed,material));
 }
}

// Cellar shell and supply assets. Wall envelopes are encoded in cellar-layout,
// the room can be entered/exited only via the authored human hatch interaction.
export function createCellarArt(scene,origin,layout){
 const group=new T.Group();group.position.set(layout.x,0,layout.z);group.name='workshop-cellar';scene.add(group);
 const mat=architectureMaterial('stone',0x726f61);
 const wood=architectureMaterial('timber',0x5c4936);
 const metal=architectureMaterial('steel',0x585941);
 const mortar=architectureMaterial('stone',0x8c8272);
 const damp=architectureMaterial('stone',0x565e52);
 const dark=architectureMaterial('boards',0x594a35);
 const box=(parent,material,x,y,z,w,h,d)=>{const mesh=new T.Mesh(metricBoxGeometry(w,h,d,material===mat?'stone':material===metal?'steel':'timber'),material);mesh.position.set(x,y,z);parent.add(mesh);return mesh;};
 box(group,mat,0,-.10,0,5.2,.2,4.8);box(group,wood,0,2.52,0,5.2,.20,4.8);
 for(const side of [-1,1]){
  box(group,mat,side*2.6,1.2,0,.24,2.4,4.8);
  box(group,mat,0,1.2,side*2.4,5.2,2.4,.24);
  box(group,wood,side*2.45,1.15,0,.20,2.3,.22);
  box(group,wood,side*2.43,2.31,0,.22,.19,4.6);
  // Coarse stone ashlar joints and soot-dark base strip stay on wall planes.
  for(let j=0;j<5;j++)box(group,mat,side*2.465,.20+j*.43,0,.034,.022,4.65);
  box(group,dark,side*2.44,.15,0,.062,.27,4.6);
 }
 for(const z of [-1.4,0,1.4])box(group,wood,0,2.25,z,5.0,.22,.19);
 // Thick cellar foundation blocks with staggered mortar courses and
 // individual relief, contained within the old wall plane. At the base
 // the material darkens where moisture is trapped against the ground.
 for(const side of [-1,1]){
  for(let row=0;row<7;row++){
   const y=.16+row*.33,step=.76;
   for(let j=0;j<6;j++){
    const z=-2.08+j*step+(row%2?.28:0),w=Math.min(.73,2.4-z+.34);
    if(w<.12)continue;
    box(group,row<2?damp:mortar,side*2.466,y,z,.09,.303,w);
   }
   for(let j=0;j<7;j++){
    const x=-2.25+j*.71+(row%2?.21:0);
    if(x>2.42)continue;
    box(group,row<2?damp:mortar,x,y,side*2.285,.65,.303,.095);
   }
  }
  for(const yy of [.11,1.9])box(group,wood,side*2.40,yy,0,.08,.095,4.2);
 }
 // Ladder against north wall; no freestanding obstacle through walking corridor.
 for(const side of [-1,1])box(group,wood,side*.44,1.20,-2.14,.095,2.33,.16);
 for(let i=0;i<8;i++)box(group,wood,0,.23+i*.27,-2.10,.88,.075,.15);
 box(group,metal,0,2.02,-2.22,1.0,.16,.09);
 const crates=[];
 for(const side of [-1,1]){
  const x=side*1.55,z=1.30;
  box(group,dark,x,.35,z,.88,.70,.70);
  box(group,wood,x,.73,z,.95,.08,.75);
  for(const d of [-1,1])box(group,metal,x+d*.34,.38,z+.36,.055,.68,.045);
  crates.push({x:layout.x+x,z:layout.z+z,width:.96,depth:.76});
 }
 const battery=new T.Group();battery.position.set(-1.55,.88,1.30);group.add(battery);
 const batteryMesh=addBatteryPack(battery);batteryMesh.position.y=.08;
 const medkit=new T.Group();medkit.position.set(1.55,.84,1.30);group.add(medkit);
 const medkitMesh=addMedicalPack(medkit);medkitMesh.position.y=.11;
 // Wall-mounted rusty pipes and cross-braces accent the stone without narrowing the aisle.
 for(const side of [-1,1]){
  for(const z of [-1.25,1.25]){
   const brace=box(group,wood,side*2.15,2.01,z,.16,.68,.18);brace.rotation.z=side*.58;
  }
  const pipe=new T.Mesh(new T.CylinderGeometry(.065,.065,4.35,8),metal);pipe.rotation.x=Math.PI/2;pipe.position.set(side*2.38,1.88,0);group.add(pipe);
 }
 box(group,metal,0,1.73,2.24,2.85,.13,.10);
 for(const x of [-1.24,1.24])box(group,wood,x,.95,2.22,.13,1.55,.14);
 const light=new T.PointLight(0xffbe80,10.5,6.0,2);light.position.set(0,2.12,-.2);group.add(light);
 box(group,new T.MeshBasicMaterial({color:0xbdae8b}),0,2.30,-.20,.24,.14,.24);
 const hatchRoot=new T.Group();hatchRoot.position.set(origin.x,.055,origin.z-.91);scene.add(hatchRoot);
 box(hatchRoot,dark,0,0,0,1.03,.070,1.05);box(hatchRoot,metal,0,.05,.22,.20,.045,.10);
 box(hatchRoot,wood,0,.055,-.36,1.00,.06,.08);box(hatchRoot,wood,0,.055,.38,1.00,.06,.08);
 function update(x,z,flags){
  group.visible=Math.abs(x-layout.x)<8&&Math.abs(z-layout.z)<8;
  hatchRoot.visible=Math.hypot(x-origin.x,z-origin.z)<11;
  battery.visible=!flags[F.cellarBattery];medkit.visible=!flags[F.cellarMedkit];
 }
 function placeSupplies(points){
  for(const [mesh,p] of [[battery,points.battery],[medkit,points.medkit]]){mesh.position.x=p.x-layout.x;mesh.position.z=p.z-layout.z;}
 }
 batchRoomGeometry(group,new Set([battery]));
 group.visible=false;
 return {group,crates,battery,medkit,hatchRoot,update,placeSupplies};
}

export function createAtticArt(scene,ranger,layout){
 const group=new T.Group();group.position.set(layout.x,0,layout.z);group.name='ranger-attic';scene.add(group);
 const wood=architectureMaterial('timber',0x655039);
 const board=architectureMaterial('boards',0x756147);
 const roof=architectureMaterial('roof',0x554539);
 const metal=architectureMaterial('steel',0x635f48);
 function box(parent,material,x,y,z,w,h,d){
  const mesh=new T.Mesh(metricBoxGeometry(w,h,d,material===roof?'roof':material===metal?'steel':'timber'),material);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
 }
 box(group,board,0,-.08,0,4.90,.16,4.10);
 for(let j=0;j<15;j++)box(group,board,0,.009,-1.92+j*.274,4.88,.018,.263);
 for(const side of [-1,1]){
  box(group,board,side*2.45,1.05,0,.18,2.1,4.1);
  box(group,wood,side*2.37,2.04,0,.18,.16,4.10);
  // Pitched roof with eaves above standing eye level and exposed rafters.
  const span=2.5,rise=1.20,slope=Math.atan2(rise,span),len=Math.hypot(span,rise);
  const panel=box(group,roof,side*span/2,2.10+rise/2,0,len,.18,4.25);panel.rotation.z=-side*slope;
  for(const z of [-1.6,-.54,.54,1.6]){
    const rafter=box(group,wood,side*span/2,2.0+rise/2,z,len,.14,.18);rafter.rotation.z=-side*slope;
  }
  for(const x of [-1.7,-.85,0,.85,1.7])box(group,wood,x,2.0,side*1.98,.12,.17,.18);
  box(group,board,0,1.0,side*2.05,4.9,2.0,.16);
  const triangle=new T.BufferGeometry();
  triangle.setAttribute('position',new T.Float32BufferAttribute([-2.45,2,side*2.05,2.45,2,side*2.05,0,3.3,side*2.05],3));
  triangle.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));
  triangle.computeVertexNormals();
  const gable=new T.Mesh(triangle,board.clone());gable.material.side=T.DoubleSide;group.add(gable);
 }
 box(group,wood,0,3.18,0,.22,.21,4.15);
 const ladderRoot=new T.Group();group.add(ladderRoot);
 // Floor hatch and a ladder landing align with the human transition.
 box(ladderRoot,board,0,.035,-1.62,1.03,.07,.83);
 for(const side of [-1,1])box(ladderRoot,wood,side*.44,.65,-1.90,.09,1.26,.12);
 for(let i=0;i<5;i++)box(ladderRoot,wood,0,.20+i*.23,-1.86,.90,.065,.09);
 for(const s of [-1,1]){
  box(group,board,s*1.50,.36,1.15,.88,.72,.72);
  for(const x of [-.32,.32])box(group,metal,s*1.50+x,.39,1.52,.045,.73,.045);
 }
 box(group,wood,0,.79,1.55,1.0,.09,.55);
 for(const s of [-1,1])box(group,wood,s*.42,.36,1.55,.09,.72,.42);
 box(group,new T.MeshStandardMaterial({color:0xc9bd97,roughness:.94}),0,.848,1.53,.39,.025,.26);
 // Local craft details: squared rafters receive longitudinal purlins
 // and pegged knee braces; packed textiles and crates have straps and
 // layered lids within their original collision footprints.
 for(const s of [-1,1]){
   for(const u of [.55,1.5,2.1])box(group,wood,s*u,3.10-u*.48,0,.12,.17,4.02);
   for(const z of [-1.6,-.54,.54,1.6]){
     box(group,metal,s*1.50,2.42,z,.17,.13,.21);
   }
   for(let j=0;j<3;j++)box(group,wood,s*1.50,.15+j*.24,1.535,.84,.025,.035);
   box(group,wood,s*1.5,.75,1.15,.88,.07,.72);
   for(const dx of [-.29,.29])box(group,metal,s*1.5+dx,.798,1.15,.048,.045,.71);
 }
 // Suspended storage rails and arch braces sit above the walkable envelope.
 for(const side of [-1,1])for(const z of [-1.1,1.1]){
   const brace=box(group,wood,side*2.08,2.22,z,.14,.72,.16);brace.rotation.z=side*.64;
 }
 for(const side of [-1,1])box(group,wood,side*1.35,2.52,0,.16,.14,3.98);
 const lamp=new T.PointLight(0xffbf89,9,7,2);lamp.position.set(0,2.44,-.25);group.add(lamp);
 box(group,new T.MeshBasicMaterial({color:0xc2a06c}),0,2.53,-.25,.25,.13,.25);
 // Ladder rendered inside the real ranger cabin; batched rungs for mobile.
 const local=new T.Group();local.position.set(ranger.x,0,ranger.z-2.67);scene.add(local);
 const shapes=new T.InstancedMesh(new T.BoxGeometry(1,1,1),wood,12),o=new T.Object3D();
 for(let i=0;i<12;i++){
  const side=i===0?-1:i===1?1:0;
  if(side){o.position.set(side*.44,1.44,0);o.scale.set(.09,2.81,.16);}
  else{o.position.set(0,.15+(i-2)*.28,.03);o.scale.set(.9,.075,.15);}
  o.updateMatrix();shapes.setMatrixAt(i,o.matrix);
 }
 local.add(shapes);local.visible=false;batchRoomGeometry(group);group.visible=false;
 function update(x,z){
  group.visible=Math.abs(x-layout.x)<8&&Math.abs(z-layout.z)<8;
  local.visible=Math.abs(x-ranger.x)<7&&Math.abs(z-ranger.z)<8;
 }
 return {group,local,update,solids:[{x:layout.x-1.5,z:layout.z+1.15,width:.88,depth:.72},{x:layout.x+1.5,z:layout.z+1.15,width:.88,depth:.72},{x:layout.x,z:layout.z+1.55,width:1.0,depth:.55}]};
}
