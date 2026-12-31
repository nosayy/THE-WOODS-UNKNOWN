import {mapsFromHeight} from "./architecture-texture-data.js";
const clamp=v=>Math.max(0,Math.min(255,Math.round(v)));
const wrap=(v,n)=>(v%n+n)%n;
const smooth=t=>t*t*(3-2*t);
function noise(u,v,n,seed){
  const px=u*n,py=v*n,x=Math.floor(px),y=Math.floor(py);
  const a=smooth(px-x),b=smooth(py-y);
  const hash=(i,j)=>{
    let k=Math.imul(wrap(i,n)+seed,0x45d9f3b)^Math.imul(wrap(j,n)+seed*13,0x27d4eb2d);
    k=Math.imul(k^(k>>>16),0x45d9f3b);return ((k^(k>>>16))>>>0)/4294967295;
  };
  return (hash(x,y)*(1-a)+hash(x+1,y)*a)*(1-b)+(hash(x,y+1)*(1-a)+hash(x+1,y+1)*a)*b;
}
// Dedicated industrial material families. Shared height fields give cast
// aggregate, oxidation, trowel marks and worn floor scuffs their own normal,
// roughness and crevice AO; colours are not simple dirty overlays.
export function facilityPbrTexels(kind,size=256){
 const pixels=new Uint8Array(size*size*4),height=new Float32Array(size*size),rough=new Float32Array(size*size),seed=kind==='steel'?11:kind==='floor'?29:17;
 const limit=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x%(size-1)/(size-1),v=y%(size-1)/(size-1),i=y*size+x,p=i*4;
  const grain=(noise(u,v,113,seed)-.5)*2,aggregate=noise(u,v,67,seed+7),broad=noise(u,v,5,seed+3),mid=noise(u,v,23,seed+22);
  const streak=noise(u,0,17,seed+13)*noise(u,v,3,seed+18),damp=limit((broad-.38)*1.25+streak*.32);
  const pores=Math.pow(limit((.43-mid)*2.1),2),crack=Math.pow(limit((.12-Math.abs(noise(u,v,11,seed+31)-.5))*5),4);
  let base,r=0,g=0,b=0,h,roughness;
  if(kind==='steel'){
   const rust=limit(damp+.30*(mid-.5)-.27),chips=limit((aggregate-.68)*3.2)*rust;
   const brush=(noise(u,0,101,seed+37)-.5)*noise(u,v,4,seed+39);
   base=142+9*grain+14*(aggregate-.5)+17*brush-52*rust-21*chips;r=35*rust;g=-5*rust;b=-28*rust;
   h=.51+.031*grain+.05*brush+.10*rust-.11*chips;roughness=.46+.47*rust+.08*chips;
  }else if(kind==='floor'){
   const scuff=limit((noise(u,v,18,seed+43)-.48)*2.6),trowel=Math.sin((v+.028*Math.sin(u*Math.PI*2*3))*Math.PI*2*12);
   base=111+11*grain+20*(aggregate-.5)+10*scuff-33*damp-16*crack+3*trowel;r=4;g=3;b=-4;
   h=.50+.07*(aggregate-.5)+.018*grain-.045*scuff-.10*crack+.015*trowel;roughness=.87-.22*damp-.19*scuff;
  }else{
   const casting=.5+.5*Math.sin((u+.013*Math.sin(v*Math.PI*2*4))*Math.PI*2*6),pour=.5+.5*Math.sin(v*Math.PI*2*3);
   base=156+9*grain+20*(aggregate-.5)+7*(casting-.5)+5*(pour-.5)-38*damp-23*pores-14*crack;
   r=4;g=3;b=-6;h=.53+.10*(aggregate-.5)+.018*grain+.018*(casting-.5)-.13*pores-.075*crack;roughness=.95-.17*damp+.03*pores;
  }
  pixels[p]=clamp(base+r);pixels[p+1]=clamp(base+g);pixels[p+2]=clamp(base+b);pixels[p+3]=255;
  height[i]=h;rough[i]=limit(roughness,.35,.99);
 }
 return mapsFromHeight(pixels,height,rough,size,kind==='steel'?2.1:2.9);
}
export function facilityTexels(kind,size=256){return facilityPbrTexels(kind,size).albedo;}

export function facilityLighting(restored){
  return restored?{intensity:9.2,color:0xa9d2c7,panel:0x9cbda9}
    :{intensity:2.1,color:0xbf7253,panel:0x63372b};
}

export function torchNearFactor(distance){
  if(!Number.isFinite(distance))return 1;
  return Math.max(.065,Math.min(1,(Math.max(0,distance)/2.65)**2));
}

// Authored signage reused across the existing rooms. These labels are
// environmental context only; gameplay target IDs and story text stay intact.
const marking=(a,b)=>Object.freeze([a,b]);
export const FACILITY_MARKINGS=Object.freeze({
  evacuation:marking('EVAKUÁCIA 06','ZÁZNAMY PERSONÁLU'),
  access:marking('KONTROLA VSTUPU','KARTA PERSONÁLU'),
  service:marking('SERVIS 02','DIAGNOSTIKA / NÁHRADNÝ MODUL'),
  observation:marking('OBSERVÁCIA 03','AKUSTICKÉ TESTY / DVA OKRUHY'),
  chamberA:marking('KOMORA L-01','AKUSTICKÝ TEST'),
  chamberB:marking('KOMORA L-02','KONTROLNÁ KOMORA'),
  archive:marking('ARCHÍV 04','NÚDZOVÉ NAPÁJANIE'),
});
export const LUMEN_MODULE_MARK='M-07';
// Only the authoritative existing circuit state controls geometry visibility;
// an installed cartridge is shown before the archive is energized as well.
export function lumenHardwareVisual(state){
  return {
    loose:state.moduleRecovered!==true,
    mounted:state.moduleMounted===true,
    socketLamp:state.moduleMounted?0x65b68d:0xc38d42,
    quietLamp:state.route==='quiet'?0x6dbd86:0x8e5032,
    brightLamp:state.route==='bright'?0x6dbd86:0x8e5032,
  };
}

// Keep the deliberate old damp/porous cast-concrete macro character while
// layering physically photographed micro-aggregate. This is not a colour-only
// replacement: the normal and roughness/occlusion fields agree with the scan.
export function combineFacilityScan(base,scan,kind){
 const size=base.size,n=size*size,albedo=new Uint8Array(base.albedo),normal=new Uint8Array(base.normal),roughness=new Uint8Array(base.roughness),ao=new Uint8Array(base.ao);
 let mean=0;for(let i=0;i<n;i++){const j=i*4;mean+=scan.albedo[j]*.2126+scan.albedo[j+1]*.7152+scan.albedo[j+2]*.0722;}mean=Math.max(1,mean/n);
 const strength=kind==='floor'?.30:.52;
 for(let i=0;i<n;i++){
  const j=i*4,light=scan.albedo[j]*.2126+scan.albedo[j+1]*.7152+scan.albedo[j+2]*.0722,factor=1+strength*(light/mean-1);
  for(let k=0;k<3;k++)albedo[j+k]=clamp(base.albedo[j+k]*factor+(scan.albedo[j+k]-light)*.12);
  const x=(base.normal[j]-128)*.86+(scan.normal[j]-128)*.52,y=(base.normal[j+1]-128)*.86+(scan.normal[j+1]-128)*.52,z=127;
  const len=Math.hypot(x,y,z);normal[j]=clamp(128+x/len*127);normal[j+1]=clamp(128+y/len*127);normal[j+2]=clamp(128+z/len*127);
  for(let k=0;k<3;k++){roughness[j+k]=clamp(base.roughness[j+k]*.75+scan.orm[j+1]*.25);ao[j+k]=clamp(base.ao[j+k]*.76+scan.orm[j]*.24);}
 }
 return {size,albedo,normal,roughness,ao};
}
