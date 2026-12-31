import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import { facilityMaterial, facilityBox } from "./lumen-art.js";
import { lumenRoomLayout } from "./lumen-circuit.js";
import {FACILITY_MARKINGS,LUMEN_MODULE_MARK,lumenHardwareVisual} from "./lumen-art-data.js";

// Purpose-built three dimensional rooms and service equipment, with the same
// layout used for collision by the game. Existing mobile materials are shared.
export function buildLumenCircuitArt(bunker){
 const parent=new T.Group();bunker.add(parent);
 // Merge same-material static siblings in each local subassembly. Animated
 // levers and movable/visible cartridges keep their own roots intact.
 function batch(root){
  for(const child of [...root.children])if(child.isGroup)batch(child);
  const groups=new Map();
  for(const ob of root.children)if(ob.isMesh){
    if(!groups.has(ob.material))groups.set(ob.material,[]);
    groups.get(ob.material).push(ob);
  }
  for(const [mat,meshes] of groups){
    if(meshes.length<2)continue;
    const geos=meshes.map(m=>{m.updateMatrix();return m.geometry.clone().applyMatrix4(m.matrix);});
    const geo=mergeGeometries(geos,false);for(const g of geos)g.dispose();
    if(!geo)continue;
    const combined=new T.Mesh(geo,mat);root.add(combined);
    for(const m of meshes){m.removeFromParent();m.geometry.dispose();}
  }
 }

 const concrete=facilityMaterial("concrete",0xbfc6b8),steel=facilityMaterial("steel",0x969e91);
 const dark=facilityMaterial("steel",0x4d5650),brass=facilityMaterial("steel",0xbba36a),rubber=new T.MeshStandardMaterial({color:0x252a25,roughness:.94});
 const signMat=new Map();
 function box(root,mat,x,y,z,w,h,d){
   const m=new T.Mesh(facilityBox(w,h,d,.8),mat);m.position.set(x,y,z);root.add(m);return m;
 }
 function sign(title,subtitle,x,y,z,width,height,rot,hardware=false){
   const key=title+subtitle;
   if(!signMat.has(key)){
    const c=document.createElement("canvas");c.width=512;c.height=192;
    const g=c.getContext("2d");g.fillStyle=hardware?"#244446":"#23302a";g.fillRect(0,0,512,192);g.strokeStyle=hardware?"#c3a86d":"#768679";g.lineWidth=7;g.strokeRect(7,7,498,178);g.textAlign="center";g.fillStyle="#d6dcc3";
    g.font=hardware?"bold 60px monospace":"bold 44px monospace";g.fillText(title,256,77,470);g.font=hardware?"bold 27px monospace":"24px monospace";g.fillText(subtitle,256,130,470);for(let i=0;i<80;i++){g.fillStyle=i%3?"#111d1740":"#c3ba8150";g.fillRect((i*99.5)%512,(i*31.7)%192,4,2);}
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;signMat.set(key,new T.MeshStandardMaterial({map:tex,roughness:.92,emissive:0x52654d,emissiveIntensity:.13}));
   }
   const m=new T.Mesh(new T.PlaneGeometry(width,height),signMat.get(key));m.rotation.y=rot;m.position.set(x,y,z);parent.add(m);
 }
 // Framed openings create three rooms without changing the existing main floor.
 for(const p of lumenRoomLayout){
  box(parent,concrete,p.x,1.775,p.z,p.w,p.h,p.d);
  const end=p.z< -34.2?p.z+p.d/2:p.z-p.d/2;
  box(parent,dark,p.x,1.52,end,.44,3.04,.21);
  for(const s of [-1,1])box(parent,steel,p.x+s*.145,1.38,end,.035,.16,.25);
 }
 for(const x of [-66.25,-70.25]){
  box(parent,steel,x,3.25,-34.2,.46,.54,3.95);
  box(parent,dark,x,3.02,-34.2,.49,.09,3.95);
 }
 sign(...FACILITY_MARKINGS.service,-66.00,2.65,-34.2,2.3,.55,Math.PI/2);
 sign(...FACILITY_MARKINGS.observation,-69.99,2.65,-34.2,2.3,.55,Math.PI/2);
 // A recovered cartridge is lifted from a padded tray, not spawned on the ground.
 const tray=new T.Group();tray.position.set(-68.7,.96,-31.3);parent.add(tray);
 box(tray,dark,0,.03,0,.66,.07,.39);box(tray,rubber,0,.077,0,.57,.035,.3);
 const module=new T.Group();module.position.set(-68.7,1.12,-31.3);parent.add(module);
 const endMat=new T.MeshStandardMaterial({color:0x3d7478,metalness:.36,roughness:.65});
 function cartridge(root){box(root,steel,0,0,0,.48,.21,.23);box(root,endMat,0,.10,0,.35,.035,.21);
 box(root,endMat,0,0,-.119,.32,.115,.018); // keyed teal face, same loose/installed cartridge
 for(const side of [-1,1])box(root,brass,side*.195,0,0,.075,.22,.245);
 for(let i=0;i<4;i++)box(root,rubber,-.12+i*.08,.13,0,.035,.018,.155);}
 cartridge(module);
 sign(LUMEN_MODULE_MARK,"SERVISNÁ KAZETA",-68.7,1.62,-30.26,1.44,.43,Math.PI,true);
 // Socket with visible recessed cradle; installed cartridge remains physical.
 const socket=new T.Group();socket.position.set(-74.7,1.18,-36.85);socket.rotation.y=Math.PI;parent.add(socket);
 // The old tall flat face looked like another metal cabinet. The same
 // footprint now contains a shallow, dark keyed slot sized to the cartridge.
 box(socket,dark,0,-.1,.20,.88,.84,.16);box(socket,steel,0,-.5,.04,.96,.08,.54);
 for(const side of [-1,1])box(socket,steel,side*.35,-.08,.04,.18,.60,.48);
 box(socket,rubber,0,-.08,.105,.52,.30,.11);
 for(const y of [-.24,.08])box(socket,steel,0,y,.025,.55,.055,.32);
 const mounted=new T.Group();mounted.position.set(0,-.08,-.055);socket.add(mounted);cartridge(mounted);
 const socketLamp=new T.MeshBasicMaterial({color:0xc38d42});box(socket,socketLamp,.28,.26,-.17,.09,.09,.055);
 sign(LUMEN_MODULE_MARK,"SLOT ARCHÍVU",-74.7,1.77,-36.65,1.02,.35,0,true);
 // Two different output selectors. The actual choice is latched in shared state.
 const routes=[];
 for(const [side,type] of [[-1,"quiet"],[1,"bright"]]){
  const z=side===-1?-37.2:-31.2;
  const panel=new T.Group();panel.position.set(-71.6,1.15,z);parent.add(panel);
  const facing=side===-1?1:-1;panel.rotation.y=facing===1?0:Math.PI;
  box(panel,dark,0,0,0,.88,.8,.24);box(panel,steel,0,.01,.14,.76,.66,.035);
  const hinge=new T.Group();hinge.position.set(0,-.10,.19);panel.add(hinge);
  box(hinge,brass,0,.21,0,.095,.39,.085);box(hinge,rubber,0,.38,0,.23,.09,.11);
  const led=new T.MeshBasicMaterial({color:0x6e3526});box(panel,led,.27,.25,.19,.085,.085,.035);
  sign(type==="quiet"?"TICHÝ ARCHÍV":"PLNÉ SVETLO",type==="quiet"?"NÍZKY HLUK":"HLUČNÝ OKRUH",-71.6,1.86,z+facing*.16,1.55,.44,panel.rotation.y);
  routes.push({type,hinge,led});
 }
 batch(parent);
 return {setVisible(value){parent.visible=value;},update(state,dt=.05,snap=false){
  const visual=lumenHardwareVisual(state);
  module.visible=visual.loose;mounted.visible=visual.mounted;
  socketLamp.color.setHex(visual.socketLamp);
  for(const r of routes){const active=state.route===r.type;
    const target=active?-.64:.64;r.hinge.rotation.x=snap?target:r.hinge.rotation.x+(target-r.hinge.rotation.x)*Math.min(1,dt*11);
    r.led.color.setHex(r.type==='quiet'?visual.quietLamp:visual.brightLamp);
  }
 }};
}
