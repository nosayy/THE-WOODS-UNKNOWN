// Original seamless, deterministic meter-scale PBR surfaces; no downloaded textures.
// Albedo, tangent-space normal and roughness share the same height/stain field.
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
const wrap=(v,n)=>(v%n+n)%n;
const smooth=t=>t*t*(3-2*t);
function hash(x,y,seed){let h=Math.imul(x+seed*179,374761393)^Math.imul(y+seed*101,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295;}
function noise(u,v,nx,ny,seed){let a=u*nx,b=v*ny,x=Math.floor(a),y=Math.floor(b);const s=smooth(a-x),t=smooth(b-y);const q=(i,j)=>hash(wrap(i,nx),wrap(j,ny),seed);return (q(x,y)*(1-s)+q(x+1,y)*s)*(1-t)+(q(x,y+1)*(1-s)+q(x+1,y+1)*s)*t;}
const byte=v=>Math.round(clamp(v)*255);
export function mapsFromHeight(albedo,height,roughness,size,strength=5){
 const normal=new Uint8Array(size*size*4),rough=new Uint8Array(size*size*4);
 const h=(x,y)=>height[wrap(y,size)*size+wrap(x,size)];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,p=i*4,dx=(h(x+1,y)-h(x-1,y))*strength,dy=(h(x,y+1)-h(x,y-1))*strength;
  const len=Math.hypot(dx,dy,1);normal[p]=byte(.5-dx/len*.5);normal[p+1]=byte(.5-dy/len*.5);normal[p+2]=byte(.5+.5/len);normal[p+3]=255;
  const r=byte(roughness[i]);rough[p]=rough[p+1]=rough[p+2]=r;rough[p+3]=255;
 }
 return {albedo,normal,roughness:rough,size};
}
export function architectureTexels(kind,size=256){
 const list=['timber','boards','stone','roof','steel','concrete','plaster','moss','canvas','floor'];
 if(!list.includes(kind))throw new Error('Unknown surface '+kind);
 const seed=17+list.indexOf(kind)*31,albedo=new Uint8Array(size*size*4),height=new Float32Array(size*size),rough=new Float32Array(size*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,i=y*size+x,p=i*4;
  const broad=noise(u,v,6,6,seed),mid=noise(u,v,19,19,seed+7),fine=noise(u,v,101,101,seed+17),grain=(fine-.5)*2;
  const damp=clamp((noise(u,v,5,8,seed+59)-.35)*1.5);
  let base=.67,h=.5,r=.88,rr=1,gg=1,bb=1;
  if(kind==='timber'||kind==='boards'||kind==='floor'){
   const warp=noise(u,v,5,9,seed+2)*.012;
   const fibers=noise(u,v+warp,6,114,seed+3);
   const knot=noise(u,v,3,7,seed+55),rings=.5+.5*Math.sin((v+warp+(.003*Math.sin(u*19+knot*9)))*Math.PI*2*27);
   const fissure=Math.pow(clamp((.36-fibers)*3.2),2);
   const seam=kind==='boards'||kind==='floor'?Math.min(1,Math.abs(Math.sin(v*Math.PI*5))*9):1;
   base=.72+(.14*(fibers-.5)+.032*(rings-.5)+.1*(mid-.5))-.31*fissure-.15*damp-.32*(1-seam);
   h=.51+.105*(fibers-.5)+.02*(rings-.5)-.24*fissure-.14*(1-seam)+.012*grain;
   r=.84+.10*damp+.06*fissure;rr=1.09;gg=.96;bb=.79;
  }else if(kind==='stone'||kind==='concrete'||kind==='plaster'){
   const pits=Math.pow(clamp((.48-mid)*2.1),1.6);
   const crack=clamp((.16-Math.abs(noise(u,v,8,10,seed+21)-.5))*4);
   const fracture=Math.pow(crack,5);
   base=.72+.12*(broad-.5)+.12*(mid-.5)+.10*grain-.19*damp-.17*pits-.11*fracture;
   if(kind==='plaster'){base+=.09;rr=1.05;gg=1;bb=.94;}
   else{rr=1.02;gg=1.02;bb=.95;}
   h=.52+.11*(mid-.5)+.04*grain-.10*pits-.14*fracture;r=.91-.15*damp;
  }else if(kind==='roof'){
   const flake=noise(u,v,21,66,seed+4),wear=noise(u,v,8,4,seed+6);
   base=.62+.18*(flake-.5)+.12*(wear-.5)-.24*damp+.065*grain;
   h=.48+.14*(flake-.5)+.025*grain-.09*Math.pow(1-flake,4);
   r=.82+.12*damp;rr=1.02;gg=.96;bb=.90;
  }else if(kind==='steel'){
   const rust=clamp((broad*.8+damp*.45+mid*.28-.55)*2);
   base=.67+.11*(mid-.5)+.08*grain-.20*rust;
   h=.48+.055*(mid-.5)+.022*grain+.05*rust;r=.55+.37*rust;rr=1+.22*rust;gg=1-.12*rust;bb=1-.30*rust;
  }else if(kind==='moss'){
   base=.56+.19*(mid-.5)+.16*grain;h=.47+.12*(mid-.5)+.10*grain;r=.94+.045*damp;rr=.86;gg=1.12;bb=.64;
  }else{
   const weave=sinweave(u,v);
   base=.72+.05*weave+.13*(broad-.5)-.17*damp+.035*grain;
   h=.5+.038*weave+.018*grain;r=.91+.07*damp;rr=1.04;gg=1;bb=.83;
  }
  albedo[p]=byte(base*rr);albedo[p+1]=byte(base*gg);albedo[p+2]=byte(base*bb);albedo[p+3]=255;
  height[i]=h;rough[i]=clamp(r,.40,.99);
 }
 return mapsFromHeight(albedo,height,rough,size,kind==='steel'?1.9:kind==='canvas'?2.4:3.3);
}
function sinweave(u,v){return Math.sin(u*Math.PI*2*96)*Math.sin(v*Math.PI*2*96);}
