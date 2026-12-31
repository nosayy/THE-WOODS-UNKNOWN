// Rain art only. Original periodic micro-basins, separate from terrain/nav
// heights and the watershed's real collision mask. No mutable puddle state.
export const PUDDLE_TILE_METRES=18;
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
const smooth=t=>t*t*(3-2*t);
const wrap=(v,m)=>(v%m+m)%m;
const fields=5;
const cells=Array.from({length:fields*fields},(_,i)=>{
  let state=(Math.imul(i+1,2654435761)^0x83a51ed7)>>>0;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const a=rand()*Math.PI,rx=.19+rand()*.23,rz=.11+rand()*.22;
  return {x:.21+rand()*.58,z:.21+rand()*.58,c:Math.cos(a),s:Math.sin(a),rx,rz,
    phase:rand()*Math.PI*2,lobe:rand()*Math.PI*2,tone:rand()};
});
// R=water potential, G=wet mud halo, B=natural bed tone variation.
// Coordinates normalized to a repeating 18m patch; all axes join exactly.
export function puddleSurfaceSample(u,v){
  u=wrap(u,1)*fields;v=wrap(v,1)*fields;
  const x=Math.floor(u),z=Math.floor(v);
  let basin=0,halo=0,tone=.5;
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
    const cx=x+dx,cz=z+dz,k=cells[wrap(cz,fields)*fields+wrap(cx,fields)];
    const px=u-cx-k.x,pz=v-cz-k.z;
    if(Math.abs(px)>.87||Math.abs(pz)>.87)continue;
    const qx=(px*k.c+pz*k.s)/k.rx,qz=(-px*k.s+pz*k.c)/k.rz;
    const angle=Math.atan2(qz,qx);
    // Lobed, slightly torn banks, never perfect vector circles/ellipses.
    const edge=1+.18*Math.sin(angle*3+k.phase)+.13*Math.sin(angle*5-k.lobe)+.055*Math.cos(angle*9+k.phase);
    const d=Math.hypot(qx,qz)/edge;
    const potential=clamp(1.34-d)*(k.tone>.85?.52:k.tone>.62?.78:1);
    const wetHalo=smooth(clamp((1.45-d)*1.5));
    if(potential>basin){basin=potential;tone=k.tone;}
    halo=Math.max(halo,wetHalo);
  }
  return [basin,halo,tone];
}
export function puddleSurfaceTexels(size=256){
  if(!Number.isInteger(size)||size<8||size>512)throw RangeError("Invalid rain texture size");
  const data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const sample=puddleSurfaceSample((x+.5)/size,(y+.5)/size);
    data.set([Math.round(sample[0]*255),Math.round(sample[1]*255),Math.round(sample[2]*255),255],(y*size+x)*4);
  }
  return data;
}
export function rainVisualDetail(detail=1,reducedMotion=false){
  const level=Number.isFinite(detail)?Math.max(0,Math.min(2,Math.round(detail))):1;
  return Object.freeze({level,ringLayers:reducedMotion?0:level===2?2:1,dropCount:[54,96,144][level],reducedMotion:Boolean(reducedMotion)});
}
// The exact same existing rain clock feeds sound and wetness. These are
// presentation curves only; no extra timer, wet collision, or save field.
export function rainSurfaceAmount(intensity){
  const r=Number.isFinite(intensity)?clamp(intensity):0;
  return {wet:smooth(clamp(r/.62)),pool:smooth(clamp((r-.12)/.76))};
}
export function nearestRainCovers(rooms,x,z,limit=4){
  if(!Array.isArray(rooms)||!Number.isFinite(x)||!Number.isFinite(z))return [];
  return rooms.filter(r=>[r.x,r.z,r.halfX,r.halfZ].every(Number.isFinite)&&r.halfX>0&&r.halfZ>0)
    .map(r=>({x:r.x,z:r.z,halfX:r.halfX,halfZ:r.halfZ,d:Math.hypot(Math.max(0,Math.abs(r.x-x)-r.halfX),Math.max(0,Math.abs(r.z-z)-r.halfZ))}))
    .sort((a,b)=>a.d-b.d).slice(0,limit);
}
