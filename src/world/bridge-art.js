import * as T from 'three';
import {bridgePoint,bridgeYaw} from './water-layout.js';
import {bridgeFasteners} from './shore-scene-layout.js';

function beveledTimber(){
 const s=new T.Shape();s.moveTo(-.492,-.492);s.lineTo(.492,-.492);s.lineTo(.492,.492);s.lineTo(-.492,.492);s.closePath();
 const g=new T.ExtrudeGeometry(s,{depth:.984,steps:1,bevelEnabled:true,bevelSegments:1,bevelSize:.008,bevelThickness:.008,curveSegments:1});
 g.translate(0,0,-.492);g.computeVertexNormals();return g;
}
// One instanced draw per material per bridge. Geometry only dresses the
// existing authored deck; obstacles and all bridge transforms remain unchanged.
export function createBridgeArt(scene,wood,iron,light){
 const groups=new Map(),tmp=new T.Object3D(),color=new T.Color();
 const shape=beveledTimber(),metalBox=new T.BoxGeometry(),bolt=new T.CylinderGeometry(.5,.5,1,8);
 bolt.rotateX(Math.PI/2);
 function add(bridge,u,v,y,w,h,d,tint,type,tilt=0,localYaw=0){
  if(!groups.has(bridge))groups.set(bridge,new Map());
  const group=groups.get(bridge);
  if(!group.has(type))group.set(type,[]);
  const p=bridgePoint(bridge,u,v);tmp.position.set(p.x,y,p.z);tmp.rotation.set(tilt,bridgeYaw(bridge)+localYaw,0,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();
  group.get(type).push([tmp.matrix.clone(),tint]);
 }
 return {
  member(bridge,u,v,y,w,h,d,tint,type){
   // Weathered end-grain grey timber; original board selection remains stable.
   if(type==='lamp')add(bridge,u,v,y,w,h,d,tint,'lamp');
   else if(tint===0x414b4a||tint===0x353a34)add(bridge,u,v,y,w,h,d,0x787970,'metal');
   else add(bridge,u,v,y,w,h,d,tint===0x594236?0xa38b6d:tint===0x735844?0x9b8a73:0x837964,'wood');
  },
  finish(){
   for(const [bridge,batches] of groups){
    for(const f of bridgeFasteners())add(bridge,f.u,f.v,f.y,.055,.055,.035,0x9b8973,'bolt',0,Math.PI/2);
    // Flat forged plates on the outside of joints and angled knee braces
    // under deck; the 4.7m clear walking width is left untouched.
    for(const side of [-1,1]){
     for(let u=-12;u<=12;u+=3){
      add(bridge,u,side*2.505,.82,.025,.66,.13,0x65594d,'metal');
      add(bridge,u,side*2.4,1.311,.205,.034,.21,0x887965,'wood');
     }
     for(const u of [-5,0,5]){
      for(const dir of [-1,1])add(bridge,u+dir*.42,side*1.48,-.42,.19,.19,1.04,0x726856,'wood',dir*.66);
     }
    }
    for(const [type,rows] of batches){
     const geometry=type==='wood'?shape:type==='bolt'?bolt:metalBox,material=type==='wood'?wood:type==='lamp'?light:iron;
     const mesh=new T.InstancedMesh(geometry,material,rows.length);mesh.name='bridge-joinery-'+type;
     rows.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(tint));});mesh.computeBoundingSphere();mesh.receiveShadow=true;scene.add(mesh);
    }
   }
  }
 };
}
