import * as T from "three";
import {createEnvironmentalProp} from "./environmental-props.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {architectureSurface} from "./architecture-materials.js";
import {metricBoxGeometry} from "./structural-geometry.js";
import {applyMatteHighlights} from "./matte-material.js";

// Fixed physical stations; coordinates intentionally unchanged for saves/CO-OP.
export const INTRO_STATIONS = Object.freeze([
  Object.freeze({id:"notebook",x:2.35,z:-26.5,width:1.04,depth:.76,top:1.03,title:"DENNÍK",subtitle:"HLÁSENIA HLIADKY",serial:"04"}),
  Object.freeze({id:"recording",x:4.65,z:-31.4,width:.90,depth:.72,top:.97,title:"SPOJENIE",subtitle:"KAZETOVÝ ZÁZNAM",serial:"03"}),
]);

export function introStationCollider(s, radius) {
  return {type:"box",minX:s.x-s.width/2-radius,maxX:s.x+s.width/2+radius,minZ:s.z-s.depth/2-radius,maxZ:s.z+s.depth/2+radius};
}

function canvasTexture(draw,w=512,h=256){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const g=c.getContext("2d");draw(g,w,h);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;return texture;
}
function labelTexture(s){
  return canvasTexture((g,w,h)=>{
    g.fillStyle="#474032";g.fillRect(0,0,w,h);
    g.strokeStyle="#2b2921";g.lineWidth=7;g.strokeRect(9,9,w-18,h-18);
    for(let i=0;i<130;i++){
      const x=(i*173.7)%w,y=(i*97.1)%h,r=4+(i*19.7)%36;
      const d=g.createRadialGradient(x,y,0,x,y,r);d.addColorStop(0,i%3?"#2d2b2238":"#b3a68a45");d.addColorStop(1,"#68553a00");g.fillStyle=d;g.fillRect(x-r,y-r,r*2,r*2);
    }
    g.fillStyle="#ae9a70";g.fillRect(24,33,w-48,57);
    g.fillStyle="#241e17";g.textAlign="center";g.font="bold 34px monospace";g.fillText(s.title,w/2,73,w-65);
    g.fillStyle="#d0bb92";g.font="bold 30px monospace";g.fillText(s.subtitle,w/2,137,w-45);
    g.font="23px monospace";g.fillText("LESNÁ HLIADKA / "+s.serial,w/2,184);
    g.fillStyle="#bca264";g.fillRect(30,h-42,w-60,8);
  });
}
export function notebookPageTexture(){
  return canvasTexture((g,w,h)=>{
    g.fillStyle="#948269";g.fillRect(0,0,w,h);
    g.fillStyle="#695d43";g.fillRect(w/2-3,0,6,h);
    g.strokeStyle="#75694a77";g.lineWidth=1.5;
    for(let y=42;y<h-12;y+=18){g.beginPath();g.moveTo(13,y);g.lineTo(w/2-10,y);g.moveTo(w/2+10,y);g.lineTo(w-13,y);g.stroke();}
    g.fillStyle="#30291f";g.font="bold 20px serif";g.fillText("ZÁZNAM 04",14,29);g.fillText("STOPY",w/2+12,29);
    g.font="italic 15px serif";
    ["Tretia noc...","Kroky pri chate.","Podhorie / rádio.","Nechoď za hlasom."].forEach((line,i)=>g.fillText(line,17+(i%2)*4,60+i*26));
    g.strokeStyle="#4a3d2c";g.lineWidth=2;
    for(let i=0;i<4;i++){const x=w/2+50+i*25,y=65+i*30;g.beginPath();g.ellipse(x,y,8,15,.2,0,Math.PI*2);g.stroke();}
  });
}

// Batched world geometry: one timber mesh and one iron mesh per station;
// the label is its own atlas. No per-plank render calls.
export function createIntroStation(s,floor){
  const root=new T.Group();root.position.set(s.x,floor,s.z);
  const woodMaterial=applyMatteHighlights(new T.MeshStandardMaterial({...architectureSurface("timber"),color:0xb29c81,roughness:.96}));
  const ironMaterial=new T.MeshStandardMaterial({color:0x48483e,metalness:.45,roughness:.9});
  const woods=[],irons=[];
  function box(list,w,h,d,x,y,z,rz=0){
    const geometry=new T.BoxGeometry(w,h,d);if(rz)geometry.rotateZ(rz);
    geometry.translate(x,y,z);list.push(geometry);
  }
  for(const x of [-s.width*.36,s.width*.36])for(const z of [-s.depth*.34,s.depth*.34]){
    box(woods,.11,s.top-.09,.11,x,(s.top-.09)/2,z);
    box(irons,.13,.06,.13,x,.08,z);
  }
  box(woods,s.width,.10,s.depth,0,s.top-.05,0);
  box(woods,s.width*.92,.25,s.depth*.78,0,s.top-.23,0);
  box(irons,.17,.05,.024,0,s.top-.19,s.depth*.395);
  box(woods,s.width*.83,.09,.08,0,.33,-s.depth*.36);
  const fallback=new T.Group();
  for(const [list,material] of [[woods,woodMaterial],[irons,ironMaterial]]){
    const mesh=new T.Mesh(mergeGeometries(list),material);mesh.receiveShadow=true;fallback.add(mesh);
    list.forEach(geo=>geo.dispose());
  }
  root.add(createEnvironmentalProp(s.id==="notebook"?"field-table-a":"field-table-b",{width:s.width,height:s.top,depth:s.depth},fallback));
  // Fill the established table envelope, not the player approach or
  // notebook/radio tabletop. Each workstation has a visibly different
  // practical form: file storage and rain apron versus transport case.
  // These pieces are independent of whether the optional scanned desk
  // model loads, and remain below the interaction targets.
  const bundle=[];
  function stock(x,y,z,w,h,d){
    const g=metricBoxGeometry(w,h,d,"timber");
    g.translate(x,y,z);bundle.push(g);
  }
  if(s.id==="notebook"){
    stock(0,.27,-.015,s.width*.74,.07,s.depth*.75);
    for(let i=0;i<3;i++)stock(-.16,.33+i*.065,-.06,.40,.061,.32-i*.015);
    stock(.25,.43,-.02,.29,.26,.38);
  }else{
    stock(0,.27,-.08,s.width*.70,.06,s.depth*.72);
    stock(-.05,.46,-.08,.61,.32,.44);
    const metalParts=[];
    for(const x of [-.25,.18]){
      const g=metricBoxGeometry(.065,.30,.025,"steel");g.translate(x,.46,.15);metalParts.push(g);
    }
    const handle=metricBoxGeometry(.18,.065,.075,"steel");handle.translate(-.035,.52,.17);metalParts.push(handle);
    const iron=new T.Mesh(mergeGeometries(metalParts),ironMaterial);
    iron.receiveShadow=true;root.add(iron);metalParts.forEach(g=>g.dispose());
  }
  const stocked=new T.Mesh(mergeGeometries(bundle),woodMaterial);
  stocked.receiveShadow=true;root.add(stocked);bundle.forEach(g=>g.dispose());
  if(s.id==="notebook"){
    const board=new T.BoxGeometry(.74,.035,.45);board.rotateX(.30);board.translate(0,s.top+.074,.02);
    const rest=new T.BoxGeometry(.62,.067,.065);rest.translate(0,s.top+.055,-.14);
    root.add(new T.Mesh(mergeGeometries([board,rest]),woodMaterial));board.dispose();rest.dispose();
  }
  const label=new T.Mesh(new T.PlaneGeometry(s.width*.32,.115),new T.MeshStandardMaterial({map:labelTexture(s),roughness:.98}));
  label.rotation.x=-Math.PI/2;label.position.set(s.width*.28,s.top+.006,-s.depth*.34);root.add(label);
  const lampX=-s.width*.40,lampY=s.top+.19,backZ=-s.depth*.34;
  const oldLamp=new T.Mesh(new T.CylinderGeometry(.065,.065,.25,8),ironMaterial);
  oldLamp.position.y=.125;
  const lampFallback=new T.Group();lampFallback.add(oldLamp);
  const lampArt=createEnvironmentalProp("hurricane-lantern",{width:.13,height:.33,depth:.11},lampFallback);
  lampArt.position.set(lampX,s.top,backZ);root.add(lampArt);
  const glow=new T.Mesh(new T.SphereGeometry(.037,8,6),new T.MeshBasicMaterial({color:0xc2a36e}));
  glow.scale.y=1.5;glow.position.set(lampX,s.top+.14,backZ);root.add(glow);
  const light=new T.PointLight(0xffcb83,2.1,5,2);light.position.set(lampX,lampY+.03,backZ+.08);root.add(light);
  return root;
}
