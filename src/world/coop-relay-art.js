import * as THREE from "three";
import { facilityMaterial,facilityBox } from "./lumen-art.js";

export const COOP_RELAY_STATIONS=Object.freeze({
  "player-1":Object.freeze({x:-50.1,z:-37.55,side:1,label:"A"}),
  "player-2":Object.freeze({x:-60.4,z:-30.85,side:-1,label:"B"}),
});

// Compact, optional breaker panels set against the existing corridor walls.
// Their shallow silhouettes occupy no new walking lane or collision volume.
export function createCoopRelayArt(parent){
 const root=new THREE.Group(),panels=new Map();
 root.name="LUMEN_AUXILIARY_DUAL_RELAY";root.visible=false;parent.add(root);
 const steel=facilityMaterial("steel",0x6d776a),dark=new THREE.MeshStandardMaterial({color:0x263127,roughness:.92}),leverMat=new THREE.MeshStandardMaterial({color:0xa2a28a,metalness:.65,roughness:.44});
 const warningMat=new THREE.MeshBasicMaterial({color:0xb8772c}),readyMat=new THREE.MeshBasicMaterial({color:0x5bcf78});
 const glass=new THREE.MeshBasicMaterial({color:0x20a872,transparent:true,opacity:.85});
 function box(group,material,w,h,d,x,y,z){const mesh=new THREE.Mesh(facilityBox(w,h,d),material);mesh.position.set(x,y,z);group.add(mesh);return mesh;}
 for(const [slot,station] of Object.entries(COOP_RELAY_STATIONS)){
  const group=new THREE.Group();group.position.set(station.x,1.3,station.z);group.rotation.y=station.side===1?0:Math.PI;root.add(group);
  box(group,steel,.8,.82,.16,0,0,0);
  box(group,dark,.55,.44,.07,0,.03,.1);
  box(group,steel,.81,.065,.21,0,.43,.015);
  for(const x of [-.34,.34])for(const y of [-.35,.35])box(group,leverMat,.07,.07,.035,x,y,.095);
  const label=document.createElement("canvas");label.width=128;label.height=64;
  const ctx=label.getContext("2d");ctx.fillStyle="#18231d";ctx.fillRect(0,0,128,64);ctx.fillStyle="#bbc8a8";ctx.font="bold 21px monospace";ctx.fillText("AUX "+station.label,8,25);ctx.fillText("PODRŽ",8,51);
  const map=new THREE.CanvasTexture(label);map.colorSpace=THREE.SRGBColorSpace;
  box(group,new THREE.MeshBasicMaterial({map}),.54,.22,.025,0,-.265,.112);
  const light=box(group,warningMat,.15,.095,.07,.22,.25,.115);
  const pivot=new THREE.Group();pivot.position.set(-.12,.025,.17);group.add(pivot);
  box(pivot,leverMat,.08,.28,.1,0,.10,.04);
  box(pivot,dark,.18,.09,.16,0,.23,.05);
  panels.set(slot,{group,light,pivot});
 }
 const lamps=new THREE.Group();lamps.visible=false;root.add(lamps);
 for(const x of [-48.8,-54.4,-61.1]){
  box(lamps,steel,.9,.09,.24,x,3.22,-34.2);
  box(lamps,glass,.72,.035,.16,x,3.155,-34.2);
 }
 const light=new THREE.PointLight(0x71d2ae,22,10,2);
 light.position.set(-54.4,2.95,-34.2);lamps.add(light);
 function update({visible,solved,activeSlots=[],x=-54.4,z=-34.2}){
  root.visible=visible;
  lamps.visible=visible&&solved;
  // A single nearest overhead light replaces three costly dynamic lights.
  light.position.x=[-48.8,-54.4,-61.1].reduce((a,b)=>Math.abs(x-a)<Math.abs(x-b)?a:b);
  light.visible=visible&&solved&&Math.abs(z+34.2)<6;
  for(const [slot,part] of panels){const active=solved||activeSlots.includes(slot);part.light.material=active?readyMat:warningMat;part.pivot.rotation.x=active?-0.95:.48;}
 }
 return Object.freeze({root,update});
}
