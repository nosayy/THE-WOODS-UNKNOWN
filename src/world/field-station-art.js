import * as T from 'three';
import {translateInterface} from '../ui/locale.js';
import {fieldStationDisplay} from '../campaign/field-investigation.js';

// A wall-mounted metal instrument with an original printed service plate.
// Exactly one active local panel, no point lights; the same indicator/lever
// is changed by a shared evidence event or restored snapshot.
function panelMaterial(station,language){
 const t=text=>translateInterface(language,text);
 const c=document.createElement('canvas');c.width=1024;c.height=384;const g=c.getContext('2d');
 g.fillStyle='#414640';g.fillRect(0,0,c.width,c.height);
 g.fillStyle='#20251f';g.fillRect(10,10,c.width-20,c.height-20);
 g.fillStyle='#c0b79a';g.fillRect(21,22,c.width-42,c.height-44);
 for(let i=0;i<320;i++){
  const x=(i*127.27)%990+17,y=(i*67.3)%344+20;
  g.fillStyle=i%3?'#3c392143':'#76664d52';g.fillRect(x,y,1+i%6,1+i%3);
 }
 g.fillStyle='#262e27';g.textAlign='center';g.font='bold 34px monospace';g.fillText(t(station.device),512,65,944);
 g.strokeStyle='#615a48';g.lineWidth=3;g.beginPath();g.moveTo(40,84);g.lineTo(984,84);g.stroke();
 g.font='bold 29px monospace';station.plate.forEach((s,i)=>g.fillText(t(s),512,125+i*45,940));
 g.fillStyle='#34382e';g.fillRect(25,252,974,100);g.fillStyle='#d5ccab';g.font='bold 27px monospace';
 g.fillText(t(station.options[0]),176,315,309);g.fillText(t(station.options[1]),848,315,309);
 g.fillStyle='#2e2920';for(const x of [25,999])for(const y of [26,357]){g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.fill();}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
 return new T.MeshStandardMaterial({map,color:0x79705b,metalness:.12,roughness:1});
}
export function createFieldStationArt(rows,language="sk"){
 const objects=new Map();const backingGeometry=new T.BoxGeometry(3.35,1.24,.10);
 const panelGeometry=new T.PlaneGeometry(3.23,1.18),leverGeometry=new T.BoxGeometry(.115,.30,.15),knobGeometry=new T.SphereGeometry(.125,8,6);
 const steel=new T.MeshStandardMaterial({color:0x393e3a,metalness:.65,roughness:.81});
 const knobMaterial=new T.MeshStandardMaterial({color:0x9a784e,metalness:.25,roughness:.75});
 for(const row of rows){
  const root=new T.Group();root.name=row.station.id;root.position.set(row.position.x,row.position.y,row.position.z);root.rotation.y=Math.PI;
  const backing=new T.Mesh(backingGeometry,steel);root.add(backing);
  const plate=new T.Mesh(panelGeometry,panelMaterial(row.station,language));plate.position.z=.056;root.add(plate);
  const levers=[];
  for(const x of [-1.16,1.16]){
   const lever=new T.Group();lever.position.set(x,-.39,.12);
   const shaft=new T.Mesh(leverGeometry,steel);shaft.position.y=-.09;lever.add(shaft);
   const knob=new T.Mesh(knobGeometry,knobMaterial);knob.position.set(0,-.22,.04);lever.add(knob);
   lever.rotation.x=-.42;root.add(lever);levers.push(lever);
  }
  const lensMaterial=new T.MeshStandardMaterial({color:0x624a2a,emissive:0x3b1a04,emissiveIntensity:.09,roughness:.64});
  const lens=new T.Mesh(knobGeometry,lensMaterial);lens.position.set(0,-.39,.11);lens.scale.set(.74,.74,.38);root.add(lens);
  root.visible=false;
  objects.set(row.station.id,{root,plate,row,station:row.station,swapped:false,levers,lensMaterial,correct:row.station.correct});
 }
 function nearby(position){
  for(const o of objects.values())o.root.visible=Math.hypot(position.x-o.root.position.x,position.z-o.root.position.z)<13&&Math.abs(position.y-o.root.position.y)<4;
 }
 function update(discovered){
  for(const [id,o] of objects){
   const solved=discovered.includes(id),paired=discovered.includes(id+"-paired");
   o.levers.forEach((lever,i)=>{lever.rotation.x=solved&&i===o.correct ? .80 : -.42;});
   o.lensMaterial.color.setHex(paired?0x83aebc:solved?0x8db69c:0x624a2a);
   o.lensMaterial.emissive.setHex(paired?0x426e86:solved?0x52806c:0x3b1a04);
   o.lensMaterial.emissiveIntensity=solved ? .28 : .09;
  }
 }
 function hide(){for(const o of objects.values())o.root.visible=false;}
 function setLanguage(next){
  if(next===language)return;language=next;
  for(const o of objects.values()){const old=o.plate.material;o.plate.material=panelMaterial(o.station,language);old.map.dispose();old.dispose();}
 }
 function syncPhysicalLayout(){
  for(const o of objects.values()){
   const swapped=Boolean(o.row.swapped);
   if(swapped===o.swapped)continue;
   o.swapped=swapped;o.station=fieldStationDisplay(o.row);o.correct=o.station.correct;
   const old=o.plate.material;
   o.plate.material=panelMaterial(o.station,language);old.map.dispose();old.dispose();
  }
 }
 return {objects,update,nearby,hide,setLanguage,syncPhysicalLayout};
}
