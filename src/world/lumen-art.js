import * as T from "three";
import { facilityPbrTexels,facilityLighting,FACILITY_MARKINGS,combineFacilityScan } from "./lumen-art-data.js";
import {structuralPbrTextures,applyMetricTrim,architectureSurface} from "./architecture-materials.js";
import {applyMatteHighlights} from "./matte-material.js";
const tiles=new Map();
function photographedConcrete(kind){
  const base=facilityPbrTexels(kind,256),scan=architectureSurface("concrete");
  // The earlier stark macro weathering is intentional. Preserve it and the
  // separate worn floor family rather than spraying one flat photo everywhere.
  const raw=(t)=>{const image=t.image;if(!image?.width||image.data)return null;const c=document.createElement("canvas");c.width=c.height=256;const ctx=c.getContext("2d");ctx.drawImage(image,0,0,256,256);return ctx.getImageData(0,0,256,256).data;};
  try{const albedo=raw(scan.map),normal=raw(scan.normalMap),orm=raw(scan.roughnessMap);if(albedo&&normal&&orm)return structuralPbrTextures(combineFacilityScan(base,{albedo,normal,orm},kind),.65);}catch{}
  return structuralPbrTextures(base,.53);
}
export function facilityMaterial(kind,color=0xffffff,options={}){
  if(!tiles.has(kind))tiles.set(kind,kind==="steel"?architectureSurface("steel"):photographedConcrete(kind));
  return new T.MeshStandardMaterial({...tiles.get(kind),color,
    roughness:1,metalness:kind==="steel"?.33:.035,...options});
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
  return applyMatteHighlights(new T.MeshStandardMaterial({map,roughness:1,color:0xe6e1d3}));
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
  function detail(mat,x,y,z,w,h,d,pitch=0){
    if(!items.has(mat))items.set(mat,[]);
    items.get(mat).push([x,y,z,w,h,d,pitch]);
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
    // Low wall guards identify successive functional zones. Existing
    // instanced materials and identical wall envelopes are reused.
    detail(ochre,-54.8,.14,z,20.892,.24,.13); // access/evacuation
    detail(dark,-67.25,.14,z,3.992,.24,.13); // service
    detail(paint,-73.45,.14,z,8.392,.24,.13); // observation/archive
    detail(dark,-61,2.77,z,33.3,.14,.12);
    for(let x=-46;x>=-76;x-=3.4){
      detail(steel,x,1.3,z,.065,2.30,.07);
      detail(steel,x,2.67,z,.27,.25,.19);
    }
    for(let x=-46;x>=-76;x-=2.2){
      const railZ=z+(z<-34?.35:-.35);
      detail(rubber,x,.017,railZ,1.85,.012,.29);
      for(const side of [-1,1])detail(dark,x,.028,railZ+side*.155,1.94,.026,.045);
      for(let j=0;j<6;j++)detail(steel,x-.73+j*.29,.029,railZ,.041,.018,.31);
    }
    // Real inset return-air louvers in the wall-bound service channels.
    for(const x of [-50.6,-62.05,-72.6]){
      const face=z<-34?1:-1;
      detail(dark,x,2.01,z+face*.14,.98,.62,.08);
      for(const s of [-1,1]){
        detail(steel,x+s*.50,2.01,z+face*.19,.095,.71,.12);
        detail(steel,x,2.01+s*.345,z+face*.19,1.08,.085,.12);
      }
      for(let n=0;n<5;n++)detail(paint,x,1.80+n*.105,z+face*.20,.91,.068,.12,face*.38);
    }
  }
  // Lighting housings and cages; actual local lights use the game's existing mobile pool.
  const lamps=[],tubeMaterial=new T.MeshBasicMaterial({color:0x9a6d50});
  const tubes=new T.InstancedMesh(new T.CylinderGeometry(.034,.034,1,8).rotateZ(Math.PI/2),tubeMaterial,10),tubePose=new T.Object3D();let tubeIndex=0;
  for(const x of [-49,-54.5,-59,-68,-73]){
    detail(dark,x,3.55,-34.2,1.68,.17,.55);
    for(const z of [-34.43,-33.97])detail(steel,x,3.42,z,1.55,.085,.045);
    for(const dx of [-.65,0,.65])detail(steel,x+dx,3.42,-34.2,.045,.085,.49);
    // Two actual fluorescent tubes with metal sockets behind the protective
    // cage. Only these practical light surfaces respond to the circuit.
    for(const z of [-34.32,-34.08]){
      tubePose.position.set(x,3.365,z);tubePose.scale.set(1.40,1,1);tubePose.updateMatrix();tubes.setMatrixAt(tubeIndex++,tubePose.matrix);
      for(const dx of [-.72,.72])detail(paint,x+dx,3.365,z,.095,.10,.10);
    }
    const light=new T.PointLight(0xbf7253,2.1,8.5,2);
    light.position.set(x,2.98,-34.2);parent.add(light);lamps.push(light);
  }
  tubes.instanceMatrix.needsUpdate=true;parent.add(tubes);
  sign(parent,"SEKTOR 02","SLUŽOBNÝ PRIECHOD",-48.8,2.25,-30.35,1.9,.75,Math.PI);
  sign(parent,...FACILITY_MARKINGS.evacuation,-57.55,2.05,-38.04,1.65,.66,0);
  sign(parent,...FACILITY_MARKINGS.access,-57.55,2.05,-30.35,1.65,.66,Math.PI);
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
  // Office dispatch radio: dark casing, tuning strip and slotted speaker;
  // the existing access card remains alone at the centre of its desk.
  detail(dark,-56.9,1.18,-32.29,.37,.27,.33);
  detail(rubber,-56.9,1.25,-32.46,.29,.12,.035);
  detail(ochre,-56.9,1.16,-32.46,.24,.045,.035);
  for(let i=0;i<3;i++)detail(steel,-57.01+i*.11,1.25,-32.48,.06,.035,.02);
  for(const y of [.22,.47,.72]){
    detail(paint,-56.3,y,-36.821,1.13,.205,.048);
    detail(dark,-56.3,y+.045,-36.775,.36,.045,.052);
  }
  for(const z of [-31.3,-37.1]){
    for(const x of [-69.72,-67.68])for(const zz of [z-.29,z+.29])detail(dark,x,.45,zz,.12,.85,.12);
    detail(paint,-69.43,.48,z,.62,.75,.66);
    const face=z<-34?1:-1;
    if(z<-34){
      // Acoustic experiment bench: old monitor, control knobs and a low
      // recorder body. Keep the report at x=-68.7 physically unobstructed.
      detail(steel,-69.47,1.18,z,.54,.48,.54);
      detail(mutedGlass,-69.46,1.21,z+face*.285,.38,.22,.025);
      detail(dark,-67.79,1.05,z,.39,.2,.39);
      for(let j=0;j<3;j++)detail(steel,-67.93+j*.13,1.19,z,.055,.12,.07);
    }else{
      // Service bench: stacked test equipment with worn amber test strip,
      // leaving the M-07 padded tray and its selectable cartridge free.
      detail(dark,-69.47,1.08,z,.54,.29,.54);
      detail(steel,-69.47,1.30,z,.49,.15,.46);
      detail(ochre,-69.47,1.30,z+face*.235,.38,.055,.025);
      detail(rubber,-67.79,1.05,z,.39,.2,.39);
      for(let j=0;j<3;j++)detail(steel,-67.93+j*.13,1.19,z,.055,.075,.10);
    }
    sign(parent,...FACILITY_MARKINGS[z<-34?'chamberA':'chamberB'],-73,2.83,z,1.46,.40,z<-34?0:Math.PI);
    // Upper supply conduit against wall, above head height.
    detail(dark,-73,2.92,z,.07,1.09,.07);
    detail(dark,-73,3.43,(z+(-34.2))/2,.07,.07,Math.abs(z+34.2));
    // Physical chamber skids and bolted underside housing, restricted to
    // the established pod footprint (no fabricated control or pickup).
    for(const dx of [-.40,.40]){
      detail(dark,-73+dx,.11,z,.13,.16,1.16);
      for(const dz of [-.42,.42])detail(steel,-73+dx,.20,z+dz,.20,.09,.19);
    }
    detail(dark,-73,.25,z,.77,.25,.68);
    detail(paint,-73,.39,z,.68,.045,.70);
  }
  sign(parent,...FACILITY_MARKINGS.archive,-77.53,2.8,-34.2,2.7,.64,Math.PI/2,true);
  box(console,dark,0,-.55,0,.44,1.05,1.6);
  box(console,steel,.27,.29,0,.055,.44,1.56);
  for(let i=0;i<6;i++)box(console,rubber,.305,.32,.6-i*.22,.025,.17,.055);
  sign(console,"ISTIČ B","NÚDZOVÝ OKRUH",.31,.86,0,1.15,.35,Math.PI/2,true);
  box(terminal,dark,0,-.77,0,.30,1.05,1.26);
  box(terminal,steel,.19,-.27,0,.055,.28,1.33);
  for(let i=0;i<5;i++)box(terminal,rubber,.22,-.27,-.48+i*.24,.025,.065,.09);
  for(const [mat,rows] of items){
    // Each long wall strip and fitting gets metres-based UVs even though
    // it's instanced from one compact base mesh.
    if(mat.map)applyMetricTrim(mat,"steel");
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),mat,rows.length),o=new T.Object3D();
    rows.forEach(([x,y,z,w,h,d,pitch],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(pitch,0,0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});
    mesh.instanceMatrix.needsUpdate=true;parent.add(mesh);
  }
  return (powered,dim=1)=>{
    const state=facilityLighting(powered);
    for(const lamp of lamps){lamp.color.setHex(state.color);lamp.intensity=state.intensity*dim;}
    tubeMaterial.color.setHex(state.panel).multiplyScalar(Math.max(.12,dim));
  };
}
