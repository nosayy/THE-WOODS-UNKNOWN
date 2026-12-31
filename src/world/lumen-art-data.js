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
// Seamless stochastic casting stains, moisture, rust and fine aggregate.
export function facilityTexels(kind,size=256){
  const pixels=new Uint8Array(size*size*4),seed=kind==="steel"?11:kind==="floor"?29:17;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x%(size-1)/(size-1),v=y%(size-1)/(size-1);
    const grain=(noise(u,v,113,seed)-.5)*2;
    const pores=(noise(u,v,31,seed+7)-.5)*2;
    const broad=noise(u,v,5,seed+3);
    const streak=noise(u, v*.0, 17,seed+13)*noise(u,v,3,seed+18);
    const damp=Math.max(0,(broad-.38)*1.25+streak*.32);
    const p=(y*size+x)*4;
    let base,r=0,g=0,b=0;
    if(kind==="steel"){
      const rust=Math.max(0,damp+.2*pores-.26);
      base=124+10*grain+10*pores-41*rust;
      r=30*rust;g=-5*rust;b=-23*rust;
    }else if(kind==="floor"){
      base=109+17*grain+9*pores-36*damp;
      r=3;g=3;b=-4;
    }else{
      base=151+12*grain+9*pores-39*damp;
      r=3;g=2;b=-7;
    }
    pixels[p]=clamp(base+r);pixels[p+1]=clamp(base+g);pixels[p+2]=clamp(base+b);pixels[p+3]=255;
  }
  return pixels;
}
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
