import * as T from "three";
import {rockTexels,mineralLayout} from "./cave-art-data.js";
import {applyMatteHighlights} from "./matte-material.js";
let tiles;
function rockTiles(){
  if(!tiles){
    const size=256,{color,normal}=rockTexels(size);
    const texture=(data,srgb=false)=>{
      const t=new T.DataTexture(data,size,size);
      t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;
      t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;
      if(srgb)t.colorSpace=T.SRGBColorSpace;
      t.needsUpdate=true;return t;
    };
    tiles={map:texture(color,true),normalMap:texture(normal)};
  }
  return tiles;
}
export function caveStoneMaterial(options={}){
  return applyMatteHighlights(new T.MeshStandardMaterial({...rockTiles(),color:0xbcbab1,roughness:.83,normalScale:new T.Vector2(.75,.75),...options}));
}
// Broad broken strata rather than regular gem-like polyhedra.
export function stoneMassGeometry(){
  const geo=new T.IcosahedronGeometry(1,1),p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const r=1+.09*Math.sin(x*11+y*7-z*6)+.06*Math.cos(z*17+x*4);
    p.setXYZ(i,x*r+.085*Math.sin(y*5),y*r*.91,z*r);
  }
  p.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
}
// Ring profile with irregular bends and a blunt tip; dimensions stay within
// the previous 1m unit envelope so existing scaled placements remain safe.
export function dripstoneGeometry(){
  const profile=[[0,.38],[.12,.34],[.32,.24],[.61,.14],[.84,.065],[1,.018]];
  const geometry=new T.LatheGeometry(profile.map(([h,r])=>new T.Vector2(r,h-.5)),7);
  const p=geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),x=p.getX(i),z=p.getZ(i);
    const r=.93+.13*Math.cos(x*13+z*9+y*17);
    p.setXYZ(i,x*r+.06*Math.sin((y+.5)*5),y,z*r);
  }
  geometry.computeVertexNormals();return geometry;
}
export function addMineralDeposit(parent,kind){
  const spore=kind==="spore",layout=mineralLayout(kind);
  const rock=caveStoneMaterial({color:spore?0x777e65:0x788b8d,roughness:.91});
  const dummy=new T.Object3D();
  const base=new T.InstancedMesh(stoneMassGeometry(),rock,spore?8:3);
  // Mineral grows in fractured scree at ground level, not on a uniform token.
  for(let i=0;i<base.count;i++){
    const angle=i*2.399963,spread=i===0?0:(spore?.87:.36)*Math.sqrt(i/base.count);
    const r=(spore?.37:.23)+.12*Math.sin(i*12.3)**2;
    dummy.position.set(Math.cos(angle)*spread,spore?.045:-.53,Math.sin(angle)*spread);
    dummy.rotation.set(0,i*1.77,.12*Math.sin(i*2));
    dummy.scale.set(r,spore?.12:.08,r*.78);dummy.updateMatrix();base.setMatrixAt(i,dummy.matrix);
  }
  parent.add(base);
  const crystal=new T.MeshStandardMaterial({
    roughness:.67,metalness:.08,color:spore?0x4f634d:0x6d989b,
    emissive:spore?0x28432a:0x295a67,emissiveIntensity:spore?.21:.58
  });
  const geo=new T.CylinderGeometry(.63,.91,1,5,2,false);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(y>.45)p.setXYZ(i,x+.10,y+.22*x-.15*z,z-.09);
    else if(Math.abs(y)<.1)p.setXYZ(i,x*1.14,y,z*1.14);
  }
  geo.computeVertexNormals();
  const crystals=new T.InstancedMesh(geo,crystal,layout.length);
  const tint=new T.Color();
  layout.forEach((v,i)=>{
    const floor=spore?.07:-.49;
    dummy.position.set(v.x,floor+v.height*.48,v.z);
    dummy.rotation.set(v.tilt,v.yaw,v.tilt*.65);
    dummy.scale.set(v.radius,v.height,v.radius);
    dummy.updateMatrix();crystals.setMatrixAt(i,dummy.matrix);
    tint.setRGB(.74+.26*Math.sin(i*13.9)**2,.83+.17*Math.sin(i*7.1)**2,.76+.24*Math.cos(i*3.7)**2);
    crystals.setColorAt(i,tint);
  });parent.add(crystals);
}

// A handwritten mining log, dark enough to retain contrast in a torch beam.
// Actual journal text continues to use the accessible interaction overlay.
export function miningLogTexture(){
  const c=document.createElement("canvas");c.width=384;c.height=288;
  const g=c.getContext("2d");g.fillStyle="#8e8162";g.fillRect(0,0,c.width,c.height);
  for(let i=0;i<80;i++){
    const x=(i*127.1)%384,y=(i*77.7)%288,r=8+(i*19.3)%46;
    const stain=g.createRadialGradient(x,y,0,x,y,r);
    stain.addColorStop(0,i%3?"#56432e44":"#b3a17b55");stain.addColorStop(1,"#68543b00");
    g.fillStyle=stain;g.fillRect(x-r,y-r,r*2,r*2);
  }
  g.strokeStyle="#4a3e2d";g.lineWidth=7;g.strokeRect(4,4,376,280);
  g.strokeStyle="#52463166";g.lineWidth=1.5;
  for(let y=68;y<250;y+=24){g.beginPath();g.moveTo(20,y);g.lineTo(367,y);g.stroke();}
  g.fillStyle="#30291f";g.font="bold 23px monospace";g.fillText("ŤAŽOBNÝ DENNÍK",24,32);
  g.font="16px monospace";g.fillText("ZÁZNAM 12 / ZELENÝ PRACH",24,54);
  g.font="italic 18px serif";
  ["Zelené žily v stene.","Prach reaguje na svetlo.","Baterka slabne.","Koleso pri severnej stene.","Komora musí zostať zatvorená."].forEach((line,i)=>g.fillText(line,25+(i%2)*3,90+i*25));
  g.fillStyle="#623e33";g.font="bold 17px monospace";g.fillText("NEZDRŽIAVAŤ SA",178,257);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  texture.center.set(.5,.5);texture.rotation=Math.PI;return texture;
}
