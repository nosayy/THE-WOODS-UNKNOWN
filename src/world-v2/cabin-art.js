import * as T from "three";

// Original aged board textures built once, with restrained cracks, grain and
// staining. All decor stays on wall/furniture faces that already have collision.
export function cabinBoardTexture({floor=false,door=false}={}){
  const c=document.createElement("canvas");c.width=c.height=512;
  const g=c.getContext("2d");
  let seed=floor?6314:door?519:67339;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const boards=floor?10:door?7:13,step=512/boards;
  const vertical=floor||door;
  if(vertical){g.translate(512,0);g.rotate(Math.PI/2);}
  for(let i=0;i<boards;i++){
    const y=i*step,v=84+Math.floor(rand()*32);
    g.fillStyle=`rgb(${v},${v-9},${v-20})`;g.fillRect(0,y,512,step);
    g.fillStyle="#201e19";g.fillRect(0,y,512,2.1);
    g.fillStyle="#b9ac8b75";g.fillRect(0,y+2,512,1);
    for(let j=0;j<90;j++){
      const h=y+rand()*step,x=rand()*512;
      g.strokeStyle=j%4?"#28221d38":"#c3b28e49";g.lineWidth=.4+rand()*1.1;
      g.beginPath();g.moveTo(x,h);g.bezierCurveTo(x+22,h+rand()*3,x+85,h-2,x+35+rand()*135,h);g.stroke();
    }
    const x=50+rand()*400,h=y+step*.45;
    for(let j=0;j<4;j++){
      g.strokeStyle="#342a245b";g.lineWidth=1.1;
      g.beginPath();g.ellipse(x,h,4+j*4,1.4+j*.65,-.04,0,Math.PI*2);g.stroke();
    }
    if(floor||door){
      const seam=80+rand()*325;g.fillStyle="#2a251e";g.fillRect(seam,y,2,step);
    }
    for(const x of [7,505]){g.fillStyle="#292522";g.beginPath();g.arc(x,y+step*.5,1.5,0,Math.PI*2);g.fill();}
  }
  for(let i=0;i<40;i++){
    const x=rand()*512,y=rand()*512,r=10+rand()*62;
    const stain=g.createRadialGradient(x,y,0,x,y,r);stain.addColorStop(0,i%3?"#171b12a0":"#59634866");stain.addColorStop(1,"#171b1200");
    g.fillStyle=stain;g.fillRect(x-r,y-r,r*2,r*2);
  }
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const photo=new Image();
  photo.onload=()=>{
    g.setTransform(1,0,0,1,0,0);
    if(vertical){g.translate(512,0);g.rotate(Math.PI/2);}
    g.globalAlpha=.78;g.drawImage(photo,0,0,512,512);g.globalAlpha=1;
    g.setTransform(1,0,0,1,0,0);texture.needsUpdate=true;
  };
  photo.src=new URL("../../assets/textures/dark-wooden-planks.webp",import.meta.url).href;
  return texture;
}
