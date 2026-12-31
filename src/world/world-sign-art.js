import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {architectureSurface} from "./architecture-materials.js";

const backMaterial=new T.MeshStandardMaterial({...architectureSurface("steel"),color:0x696b58,metalness:.18,roughness:.88});
const hardwareMaterial=new T.MeshStandardMaterial({color:0x71664d,metalness:.40,roughness:.85});
export function createWorldSign(label,rand){
  const c=document.createElement("canvas");c.width=1024;c.height=192;
  const g=c.getContext("2d");
  const coat=g.createLinearGradient(0,0,0,c.height);
  coat.addColorStop(0,"#37544b");coat.addColorStop(.52,"#29453d");coat.addColorStop(1,"#303a32");
  g.fillStyle=coat;g.fillRect(0,0,1024,192);
  g.strokeStyle="#808777";g.lineWidth=5;g.strokeRect(10,10,1004,172);
  g.strokeStyle="#aeb298";g.lineWidth=2;g.strokeRect(19,19,986,154);
  g.textAlign="center";g.textBaseline="middle";g.font="bold 91px sans-serif";
  g.fillStyle="#dedbc1";g.fillText(label,512,100,924);
  // Preserve the deterministic world generator's original random sequence.
  // Paint chips collect especially along weather-exposed edges, not in lettering.
  for(let i=0;i<800;i++){
    const x=rand()*1024,y=rand()*192,w=rand()*10,h=rand()*6;
    g.fillStyle=y<22||y>170||x<35||x>989?(i%2?"#463f2e95":"#9d87658f"):(i%4?"#282a222b":"#787d6b30");
    g.fillRect(x,y,w,h);
  }
  for(const x of [37,987])for(const y of [37,155]){
    g.fillStyle="#39382b";g.beginPath();g.arc(x,y,8,0,Math.PI*2);g.fill();
    g.fillStyle="#8b8061";g.beginPath();g.arc(x-1,y-1,4,0,Math.PI*2);g.fill();
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const faceMaterial=new T.MeshStandardMaterial({map,roughness:.91,metalness:.08,emissive:0x7d7a64,emissiveMap:map,emissiveIntensity:.07});
  const root=new T.Group();
  const panel=new T.Mesh(new T.BoxGeometry(3,.56,.19),backMaterial);panel.receiveShadow=true;root.add(panel);
  const geos=[];
  for(const direction of [-1,1]){
    const face=new T.PlaneGeometry(2.94,.515);
    if(direction<0)face.rotateY(Math.PI);
    face.translate(0,0,direction*.097);geos.push(face);
  }
  const faces=new T.Mesh(mergeGeometries(geos),faceMaterial);faces.receiveShadow=true;root.add(faces);geos.forEach(g=>g.dispose());
  const hardware=[];
  for(const side of [-1,1]){
    const brace=new T.BoxGeometry(.085,.46,.035);brace.translate(side*1.12,0,-.099);hardware.push(brace);
    for(const dir of [-1,1])for(const y of [-.17,.17]){
      const bolt=new T.CylinderGeometry(.021,.021,.014,6);bolt.rotateX(Math.PI/2);bolt.translate(side*1.12,y,dir*.108);hardware.push(bolt);
    }
  }
  root.add(new T.Mesh(mergeGeometries(hardware),hardwareMaterial));hardware.forEach(g=>g.dispose());
  return root;
}
