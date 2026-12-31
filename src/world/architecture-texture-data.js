// Original seamless, deterministic meter-scale PBR surfaces; no downloaded textures.
// Albedo, tangent-space normal and roughness share the same height/stain field.
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
const wrap=(v,n)=>(v%n+n)%n;
const smooth=t=>t*t*(3-2*t);
function hash(x,y,seed){let h=Math.imul(x+seed*179,374761393)^Math.imul(y+seed*101,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295;}
function noise(u,v,nx,ny,seed){let a=u*nx,b=v*ny,x=Math.floor(a),y=Math.floor(b);const s=smooth(a-x),t=smooth(b-y);const q=(i,j)=>hash(wrap(i,nx),wrap(j,ny),seed);return (q(x,y)*(1-s)+q(x+1,y)*s)*(1-t)+(q(x,y+1)*(1-s)+q(x+1,y+1)*s)*t;}
const byte=v=>Math.round(clamp(v)*255);
export function mapsFromHeight(albedo,height,roughness,size,strength=5){
 const normal=new Uint8Array(size*size*4),rough=new Uint8Array(size*size*4),ao=new Uint8Array(size*size*4);
 const h=(x,y)=>height[wrap(y,size)*size+wrap(x,size)];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,p=i*4,dx=(h(x+1,y)-h(x-1,y))*strength,dy=(h(x,y+1)-h(x,y-1))*strength;
  const len=Math.hypot(dx,dy,1);normal[p]=byte(.5-dx/len*.5);normal[p+1]=byte(.5-dy/len*.5);normal[p+2]=byte(.5+.5/len);normal[p+3]=255;
  const r=byte(roughness[i]);rough[p]=rough[p+1]=rough[p+2]=r;rough[p+3]=255;
  // Local cavity depth, not a painted global shadow: preserves contact in
  // seams, pores and weave under the existing mobile lighting.
  const surround=(h(x-2,y)+h(x+2,y)+h(x,y-2)+h(x,y+2))*.25;
  const shade=byte(1-clamp((surround-h(x,y))*2.8+Math.max(0,.40-h(x,y))*.72,0,.52));
  ao[p]=ao[p+1]=ao[p+2]=shade;ao[p+3]=255;
 }
 return {albedo,normal,roughness:rough,ao,size};
}
export function architectureTexels(kind,size=256){
 const list=['timber','boards','stone','roof','steel','concrete','plaster','moss','canvas','floor','painted','linen'];
 if(!list.includes(kind))throw new Error('Unknown surface '+kind);
 const seed=17+list.indexOf(kind)*31,albedo=new Uint8Array(size*size*4),height=new Float32Array(size*size),rough=new Float32Array(size*size);
 const knots=Array.from({length:3},(_,i)=>[hash(i,6,seed+57),hash(i,17,seed+63),.025+.025*hash(i,3,seed+71)]);
 const wrapDelta=d=>d-Math.round(d);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,i=y*size+x,p=i*4;
  const broad=noise(u,v,6,6,seed),mid=noise(u,v,19,19,seed+7),fine=noise(u,v,101,101,seed+17),grain=(fine-.5)*2;
  const damp=clamp((noise(u,v,5,8,seed+59)-.35)*1.5);
  let base=.67,h=.5,r=.88,rr=1,gg=1,bb=1;
  if(['timber','boards','floor','painted'].includes(kind)){
   let bend=.017*(noise(u,v,4,8,seed+2)-.5),knotDark=0;
   for(const [ku,kv,kr] of knots){
    const dx=wrapDelta(u-ku),dy=wrapDelta(v-kv),dist=Math.hypot(dx*.55,dy);
    bend+=Math.sign(dy)*kr*.70*Math.exp(-dist*dist/(kr*kr*2.2));
    knotDark=Math.max(knotDark,Math.exp(-dist*dist/(kr*kr*.22)));
   }
   const fibers=noise(u,v+bend,5,137,seed+3),growth=(v+bend+.009*Math.sin(2*Math.PI*u*3));
   const rings=.5+.5*Math.sin(growth*Math.PI*2*21+noise(u,v,3,4,seed+55)*2);
   const fissure=Math.pow(clamp((.36-fibers)*3.2),2);
   const seam=kind==='boards'?Math.min(1,Math.abs(Math.sin(v*Math.PI*5))*11):1;
   base=.70+.14*(fibers-.5)+.095*(rings-.5)+.12*(mid-.5)-.28*fissure-.15*damp-.27*(1-seam)-.34*knotDark;
   h=.51+.105*(fibers-.5)+.04*(rings-.5)-.21*fissure-.13*(1-seam)-.13*knotDark+.012*grain;
   r=.81+.12*damp+.06*fissure;rr=1.08;gg=.96;bb=.79;
   if(kind==='floor'){
    const worn=clamp((noise(u,v,5,21,seed+103)-.43)*2.2);
    base+=.10*worn-.08*damp;h-=.04*worn;r=.76+.12*damp-.20*worn;
   }
   if(kind==='painted'){
    const flake=clamp((noise(u,v,13,28,seed+29)+.4*mid-.76)*3.7);
    base=.77+.09*(mid-.5)-.19*damp-.23*flake-.14*fissure;h=.56-.12*flake-.14*fissure+.035*grain;r=.83-.22*flake+.10*damp;
    rr=1.02;gg=.99;bb=.93;
   }
  }else if(kind==='stone'||kind==='concrete'||kind==='plaster'){
   const aggregate=noise(u,v,56,51,seed+61),pits=Math.pow(clamp((.47-mid)*2.4),1.6);
   const crack=clamp((.13-Math.abs(noise(u,v,8,10,seed+21)-.5))*5),fracture=Math.pow(crack,4);
   const seep=clamp((noise(u,v,18,4,seed+141)-.55)*2.0)*damp;
   base=.74+.13*(broad-.5)+.13*(mid-.5)+.095*grain+.12*(aggregate-.5)-.15*damp-.18*pits-.11*fracture-.13*seep;
   if(kind==='plaster'){base+=.065;rr=1.05;gg=1;bb=.94;}
   else if(kind==='stone'){
    const strata=.5+.5*Math.sin(2*Math.PI*(v*7+.32*Math.sin(u*2*Math.PI)+.17*noise(u,v,4,4,seed+17)));
    base+=.12*(strata-.5);h+=.06*(strata-.5);rr=1.04;gg=1.02;bb=.94;
   }else{rr=1.01;gg=1.01;bb=.96;}
   h=.52+.11*(mid-.5)+.075*(aggregate-.5)+.032*grain-.13*pits-.14*fracture-.03*seep;r=.93-.18*damp;
  }else if(kind==='roof'){
   const flake=noise(u,v,21,66,seed+4),wear=noise(u,v,8,4,seed+6),layer=.5+.5*Math.sin(v*Math.PI*2*13+.4*Math.sin(u*Math.PI*2*3));
   base=.62+.18*(flake-.5)+.12*(wear-.5)+.07*(layer-.5)-.24*damp+.065*grain;
   h=.48+.14*(flake-.5)+.026*(layer-.5)+.025*grain-.09*Math.pow(1-flake,4);
   r=.82+.12*damp;rr=1.02;gg=.96;bb=.90;
  }else if(kind==='steel'){
   const rust=clamp((broad*.8+damp*.45+mid*.28-.55)*2),brush=noise(u,v,104,6,seed+9)-.5;
   const chipped=clamp((noise(u,v,27,42,seed+117)-.68)*4)*rust;
   base=.67+.11*(mid-.5)+.055*grain+.10*brush-.20*rust-.12*chipped;
   h=.48+.055*(mid-.5)+.025*brush+.012*grain+.075*rust-.08*chipped;r=.49+.43*rust;rr=1+.22*rust;gg=1-.12*rust;bb=1-.30*rust;
  }else if(kind==='moss'){
   base=.56+.19*(mid-.5)+.16*grain;h=.47+.12*(mid-.5)+.10*grain;r=.94+.045*damp;rr=.86;gg=1.12;bb=.64;
  }else{
   const linen=kind==='linen',weave=sinweave(u,v,linen?67:96);
   const wrinkle=Math.sin(2*Math.PI*(u*4+noise(u,v,4,4,seed+20)*.4))*Math.sin(v*Math.PI*2*3);
   base=.72+.045*weave+.075*wrinkle+.13*(broad-.5)-.17*damp+.030*grain;
   h=.5+.042*weave+.052*wrinkle+.012*grain;r=.89+.08*damp+.024*wrinkle;rr=1.04;gg=1;bb=linen?.91:.83;
  }
  albedo[p]=byte(base*rr);albedo[p+1]=byte(base*gg);albedo[p+2]=byte(base*bb);albedo[p+3]=255;
  height[i]=h;rough[i]=clamp(r,.40,.99);
 }
 return mapsFromHeight(albedo,height,rough,size,kind==='steel'?1.9:kind==='canvas'||kind==='linen'?2.4:3.3);
}
function sinweave(u,v,count=96){return Math.sin(u*Math.PI*2*count)*Math.sin(v*Math.PI*2*count);}
