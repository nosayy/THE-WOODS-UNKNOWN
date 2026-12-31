import * as T from 'three';
import {radioMeterState,returnLampState} from '../campaign/signal-return.js';

// The weathered repeater is strapped to the existing tree trunk. No additional
// point lights, physics, interactable target or collectible.
function relayPlate(){
 const c=document.createElement('canvas');c.width=128;c.height=128;
 const g=c.getContext('2d');g.fillStyle='#56594d';g.fillRect(0,0,128,128);
 g.strokeStyle='#888b72';g.strokeRect(4,4,120,120);
 g.fillStyle='#242b28';g.fillRect(12,65,104,50);
 g.font='bold 20px monospace';g.fillStyle='#b9bc9d';g.textAlign='center';g.fillText('LUMEN',64,28);g.font='16px monospace';g.fillText('RELAY / RX',64,51);
 for(let i=0;i<5;i++){g.fillStyle='#777b68';g.fillRect(20,72+i*7,88,2);}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
export function createReturnSignalArt(mounts){
 const root=new T.Group();root.name='return-signal-repeaters';
 const iron=new T.MeshStandardMaterial({color:0x45473c,roughness:.94,metalness:.48});
 // The printed enamel stays legible in the concentrated mobile flashlight cone.
 const face=new T.MeshBasicMaterial({map:relayPlate(),color:0x9ca08d});
 const boxGeometry=new T.BoxGeometry(.30,.37,.11),plateGeometry=new T.PlaneGeometry(.276,.343),strapGeometry=new T.BoxGeometry(.37,.05,.22);
 const antennaGeometry=new T.CylinderGeometry(.012,.017,.24,5),lensGeometry=new T.SphereGeometry(.057,7,5);
 const pieces=new Map();
 for(const row of mounts){
  const group=new T.Group();group.position.set(row.x,row.y+1.42,row.z);group.rotation.y=row.yaw;group.visible=false;
  group.add(new T.Mesh(strapGeometry,iron));group.children[0].position.z=row.reach-.06;
  const box=new T.Mesh(boxGeometry,iron);box.position.z=row.reach;group.add(box);
  const plate=new T.Mesh(plateGeometry,face);plate.position.z=row.reach+.056;group.add(plate);
  const antenna=new T.Mesh(antennaGeometry,iron);antenna.position.set(.10,.29,row.reach);antenna.rotation.z=-.11;group.add(antenna);
  const lampMaterial=new T.MeshBasicMaterial({color:0x403a2d});const lens=new T.Mesh(lensGeometry,lampMaterial);
  lens.position.set(-.087,-.105,row.reach+.07);group.add(lens);
  root.add(group);pieces.set(row.id,{row,group,lens,lampMaterial,gain:0});
 }
 function update(position,phase,cue=null,elapsed=0,reduced=false){
  for(const piece of pieces.values()){
   const {row,group,lampMaterial}=piece;
   group.visible=position.z<400&&Math.hypot(position.x-row.x,position.z-row.z)<20;
   if(!group.visible)continue;
   const state=returnLampState(phase,cue===row.id?elapsed:null,reduced);
   lampMaterial.color.setHex(state.color).multiplyScalar(.20+state.gain);
   piece.gain=state.gain;
  }
 }
 return {root,pieces,update};
}

// Hand-sized dual-needle meter on the existing radio lid, readable from the
// standing player's eye. Both needles cost a single instanced draw call.
function meterTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=112;const g=c.getContext('2d');
 g.fillStyle='#222820';g.fillRect(0,0,256,112);g.strokeStyle='#626758';g.lineWidth=4;g.strokeRect(4,4,248,104);
 for(const [x,caption] of [[64,'RX'],[192,'TX']]){
  const cy=86;g.strokeStyle='#b9ba83';g.lineWidth=2;g.beginPath();g.arc(x,cy,62,-2.62,-.52);g.stroke();
  for(let i=0;i<=6;i++){const a=-2.62+i*2.1/6;g.beginPath();g.moveTo(x+Math.cos(a)*53,cy+Math.sin(a)*53);g.lineTo(x+Math.cos(a)*62,cy+Math.sin(a)*62);g.stroke();}
  g.fillStyle='#bfc29d';g.font='bold 18px monospace';g.textAlign='center';g.fillText(caption,x,105);
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
export function createCabinRadioMeter(radio){
 const root=new T.Group();root.name='cabin-radio-signal-meter';root.rotation.x=-Math.PI/2;
 root.position.set(0,.322,0);radio.add(root);
 const panelMaterial=new T.MeshBasicMaterial({map:meterTexture(),color:0x686b59});
 root.add(new T.Mesh(new T.PlaneGeometry(.36,.16),panelMaterial));
 const needles=new T.InstancedMesh(new T.PlaneGeometry(.007,.062),new T.MeshBasicMaterial({color:0x686b59}),2);
 needles.frustumCulled=false;root.add(needles);
 const dummy=new T.Object3D();let state=radioMeterState('idle');
 function update(phase,elapsed=0,reduced=false,visible=true){
  root.visible=visible;state=radioMeterState(phase,elapsed,reduced);
  if(!visible)return state;
  panelMaterial.color.setHex(state.lit?0xb7bd9e:0x686b59);needles.material.color.setHex(state.color);
  for(const [i,n] of [state.rx,state.tx].entries()){
   const angle=-n*1.03; // normalized low/high values sweep across each printed scale.
   dummy.position.set((i?1:-1)*.09-Math.sin(angle)*.031,-.045+Math.cos(angle)*.031,.003);
   dummy.rotation.set(0,0,angle);dummy.updateMatrix();needles.setMatrixAt(i,dummy.matrix);
  }
  needles.instanceMatrix.needsUpdate=true;
  return state;
 }
 update('idle');return {root,update,get state(){return state;}};
}
