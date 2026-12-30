import * as T from "three";
import { facilityTexels,facilityLighting } from "./lumen-art-data.js";
const tiles=new Map();
export function facilityMaterial(kind,color=0xffffff,options={}){
  if(!tiles.has(kind)){
    const tex=new T.DataTexture(facilityTexels(kind),256,256);
    tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;
    tex.anisotropy=4;tex.needsUpdate=true;tiles.set(kind,tex);
  }
  return new T.MeshStandardMaterial({map:tiles.get(kind),color,
    roughness:kind==="steel"?.66:.95,metalness:kind==="steel"?.33:.035,...options});
}
// Real-world tiling on box surfaces, not one stretched image per corridor.
export function facilityBox(w,h,d,meter=1.6){
  const geo=new T.BoxGeometry(w,h,d);
  const uv=geo.attributes.uv;
  for(let face=0;face<6;face++){
    const [u,v]=face<2?[d,h]:face<4?[w,d]:[w,h];
    for(let i=face*4;i<face*4+4;i++)uv.setXY(i,uv.getX(i)*u/meter,uv.getY(i)*v/meter);
  }
  return geo;
}
function canvasTexture(draw,w=512,h=256){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const g=c.getContext("2d");draw(g,w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function distress(g,w,h){
  for(let i=0;i<190;i++){
    const x=(i*127.3)%w,y=(i*97.7)%h;
    g.fillStyle=i%3?"#291e1645":"#a8a38e38";
    g.fillRect(x,y,1+(i%7)*2,1+(i%3));
  }
}
function stencil(title,subtitle,{warning=false}={}){
  return canvasTexture((g,w,h)=>{
    g.fillStyle=warning?"#75623b":"#293833";g.fillRect(0,0,w,h);
    g.strokeStyle=warning?"#30291c":"#87918a";g.lineWidth=7;g.strokeRect(7,7,w-14,h-14);
    g.fillStyle=warning?"#211e18":"#b3b8a8";g.textAlign="center";
    g.font="bold 44px monospace";g.fillText(title,w/2,112,w-32);
    g.font="22px monospace";g.fillText(subtitle,w/2,161,w-30);
    distress(g,w,h);
  });
}
export function facilityPaper(title,subtitle,lines){
  const map=canvasTexture((g,w,h)=>{
    g.fillStyle="#a49b83";g.fillRect(0,0,w,h);
    g.fillStyle="#39382d";g.font="bold 29px monospace";g.fillText(title,18,40,w-36);
    g.font="18px monospace";g.fillText(subtitle,18,70,w-36);
    g.strokeStyle="#635b47";g.beginPath();g.moveTo(20,82);g.lineTo(w-20,82);g.stroke();
    g.font="italic 19px serif";lines.forEach((v,i)=>g.fillText(v,24,112+i*24,w-40));
    distress(g,w,h);
  });
  return new T.MeshStandardMaterial({map,roughness:1,color:0xe6e1d3});
}
export function facilityScreen(){
  const map=canvasTexture((g,w,h)=>{
    g.fillStyle="#17281f";g.fillRect(0,0,w,h);
    g.fillStyle="#77ae89";g.font="bold 30px monospace";g.fillText("LUMEN // ARCHÍV 009",22,43);
    g.font="21px monospace";g.fillText("ZÁZNAM POSLEDNÉHO TESTU",22,75);
    for(let y=91;y<190;y+=16){g.strokeStyle="#375c49";g.beginPath();g.moveTo(21,y);g.lineTo(w-21,y);g.stroke();}
    g.strokeStyle="#85c49b";g.lineWidth=3;g.beginPath();
    for(let x=22;x<w-22;x+=3){const t=x*.23,y=137+Math.sin(t)*Math.sin(t*.17)*31;x===22?g.moveTo(x,y):g.lineTo(x,y);}g.stroke();
    g.fillText("NEODPOVEDAJTE",22,220);
  });
  return map;
}
export function decorateFacility(parent,door,console,terminal){
  const steel=facilityMaterial("steel",0xafb3a5),dark=facilityMaterial("steel",0x6d7972);
  const paint=facilityMaterial("steel",0x8c9283),ochre=facilityMaterial("steel",0xb49b58);
  const rubber=new T.MeshStandardMaterial({color:0x222522,roughness:.96});
  const mutedGlass=new T.MeshStandardMaterial({color:0x3d655c,roughness:.25,metalness:.25});
  const items=new Map();
  function detail(mat,x,y,z,w,h,d){
    if(!items.has(mat))items.set(mat,[]);
    items.get(mat).push([x,y,z,w,h,d]);
  }
  function box(p,mat,x,y,z,w,h,d){
    const ob=new T.Mesh(facilityBox(w,h,d,.9),mat);ob.position.set(x,y,z);p.add(ob);return ob;
  }
  function sign(p,title,subtitle,x,y,z,w,h,angle,warning=false){
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({
      map:stencil(title,subtitle,{warning}),roughness:.85,emissive:0x5b6254,emissiveIntensity:.13}));
    mesh.position.set(x,y,z);mesh.rotation.y=angle;p.add(mesh);
  }
  // Old casting joints, lower wall guards, cable channels and drainage lanes.
  for(const z of [-30.17,-38.23]){
    detail(dark,-61,.14,z,33.3,.24,.13);
    detail(dark,-61,2.77,z,33.3,.14,.12);
    for(let x=-46;x>=-76;x-=3.4){
      detail(steel,x,1.3,z,.065,2.30,.07);
      detail(steel,x,2.67,z,.27,.25,.19);
    }
    for(let x=-46;x>=-76;x-=2.2){
      detail(rubber,x,.017,z+(z<-34?.35:-.35),1.85,.012,.29);
      for(let j=0;j<5;j++)detail(steel,x-.65+j*.33,.026,z+(z<-34?.35:-.35),.055,.019,.31);
    }
  }
  // Lighting housings and cages; actual local lights use the game's existing mobile pool.
  const lamps=[];
  for(const x of [-49,-54.5,-59,-68,-73]){
    detail(dark,x,3.55,-34.2,1.68,.17,.55);
    for(const z of [-34.43,-33.97])detail(steel,x,3.42,z,1.55,.085,.045);
    for(const dx of [-.65,0,.65])detail(steel,x+dx,3.42,-34.2,.045,.085,.49);
    const light=new T.PointLight(0xbf7253,2.1,8.5,2);
    light.position.set(x,2.98,-34.2);parent.add(light);lamps.push(light);
  }
  sign(parent,"SEKTOR 02","SLUŽOBNÝ PRIECHOD",-48.8,2.25,-30.155,1.9,.75,Math.PI);
  sign(parent,"ARCHÍV 06","BEZPEČNOSTNÁ SLUŽBA",-57.37,2.18,-38.225,2.05,.82,0);
  sign(parent,"PRÍSTUP","LEN PERSONÁL LUMEN",-57.37,2.18,-30.155,1.85,.74,Math.PI);
  // Gate: physical rails on the jamb, moving ribs on the original pivot.
  for(const z of [-37.04,-31.36]){
    detail(steel,-63.72,1.42,z,.43,2.85,.18);
    detail(ochre,-63.48,.65,z,.035,1.1,.19);
  }
  sign(parent,"LUMEN","LABORATÓRIUM / 03",-63.75,3.15,-34.2,2.65,.61,Math.PI/2);
  for(const z of [-1.85,-.91,.91,1.85])box(door,dark,.19,1.42,z,.07,2.55,.14);
  for(const y of [.23,2.61])box(door,steel,.19,y,0,.1,.19,5.39);
  sign(door,"03","UZAVRETÁ ZÓNA",.25,1.1,0,1.2,.55,Math.PI/2,true);
  box(door,dark,.26,1.78,1.8,.12,.43,.3);
  box(door,ochre,.33,1.78,1.8,.035,.15,.13);
  // Desk and cabinet: furnishings remain inside their established collision envelopes.
  for(const x of [-56.99,-55.61])for(const z of [-32.52,-31.89])detail(dark,x,.49,z,.11,.93,.11);
  detail(paint,-56.72,.51,-32.2,.65,.84,.71);
  for(const y of [.30,.52,.73])detail(steel,-56.72,y,-32.575,.61,.045,.055);
  detail(dark,-56.9,1.23,-32.26,.33,.31,.32);
  detail(rubber,-56.9,1.34,-32.47,.24,.10,.11);
  for(const y of [.22,.47,.72]){
    detail(paint,-56.3,y,-36.821,1.13,.205,.048);
    detail(dark,-56.3,y+.045,-36.775,.36,.045,.052);
  }
  for(const z of [-31.3,-37.1]){
    for(const x of [-69.72,-67.68])for(const zz of [z-.29,z+.29])detail(dark,x,.45,zz,.12,.85,.12);
    detail(paint,-69.43,.48,z,.62,.75,.66);
    detail(steel,-69.47,1.18,z,.54,.48,.54);
    detail(mutedGlass,-69.46,1.21,z+(z<-34?.285:-.285),.38,.22,.025);
    detail(dark,-67.79,1.05,z,.39,.2,.39);
    for(let j=0;j<3;j++)detail(steel,-67.93+j*.13,1.19,z,.055,.12,.07);
    sign(parent,z<-34?"L-02":"L-01","POZOROVANIE / ZVUK",-73,2.83,z,.98,.34,z<-34?0:Math.PI);
    // Upper supply conduit against wall, above head height.
    detail(dark,-73,2.92,z,.07,1.09,.07);
    detail(dark,-73,3.43,(z+(-34.2))/2,.07,.07,Math.abs(z+34.2));
  }
  sign(parent,"NÚDZOVÉ NAPÁJANIE","ROZVÁDZAČ B",-77.53,2.8,-34.2,2.7,.64,Math.PI/2,true);
  box(console,dark,0,-.55,0,.44,1.05,1.6);
  box(console,steel,.27,.29,0,.055,.44,1.56);
  for(let i=0;i<6;i++)box(console,rubber,.305,.32,.6-i*.22,.025,.17,.055);
  sign(console,"ISTIČ B","OBNOVIŤ OKRUH",.31,.86,0,1.35,.35,Math.PI/2,true);
  box(terminal,dark,0,-.77,0,.30,1.05,1.26);
  box(terminal,steel,.19,-.27,0,.055,.28,1.33);
  for(let i=0;i<5;i++)box(terminal,rubber,.22,-.27,-.48+i*.24,.025,.065,.09);
  for(const [mat,rows] of items){
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),mat,rows.length),o=new T.Object3D();
    rows.forEach(([x,y,z,w,h,d],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});
    mesh.instanceMatrix.needsUpdate=true;parent.add(mesh);
  }
  return (powered,dim=1)=>{
    const state=facilityLighting(powered);
    for(const lamp of lamps){lamp.color.setHex(state.color);lamp.intensity=state.intensity*dim;}
  };
}
