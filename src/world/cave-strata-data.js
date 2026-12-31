import {mapsFromHeight} from './architecture-texture-data.js';
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t;
const wrap=(v,n)=>(v%n+n)%n,fade=t=>t*t*(3-2*t);
function noise(u,v,nx,ny,seed){
 const px=u*nx,py=v*ny,x=Math.floor(px),y=Math.floor(py),a=fade(px-x),b=fade(py-y);
 const hash=(i,j)=>{let h=Math.imul(wrap(i,nx)+seed,374761393)^Math.imul(wrap(j,ny)+seed*13,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295;};
 return mix(mix(hash(x,y),hash(x+1,y),a),mix(hash(x,y+1),hash(x+1,y+1),a),b);
}
const byte=v=>Math.round(clamp(v)*255);
// Original limestone bedding, mineral seams, seepage and sediment. All maps
// share the same periodic fields: roughness and normal react to actual pores,
// instead of painting a broad brown stripe over every component.
export function strataTexels(kind='cave',size=256){
 const mine=kind==='mine',floor=kind==='sediment',seed=mine?81:floor?47:23;
 const color=new Uint8Array(size*size*4),height=new Float32Array(size*size),rough=new Float32Array(size*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/size,v=y/size,i=y*size+x,p=i*4;
  const warp=.048*(noise(u,v,4,5,seed)-.5)+.023*Math.sin(u*Math.PI*2*3);
  const bed=Math.sin((v+warp)*Math.PI*2*(floor?5:9)+.45*Math.sin(u*Math.PI*2));
  const fracture=Math.max(0,1-Math.abs(bed)*8)**3;
  const fine=noise(u,v,91,87,seed+7),pore=noise(u,v,37,42,seed+19),broad=noise(u,v,5,5,seed+51);
  const seep=clamp((noise(u,v,16,4,seed+21)-.45)*2)*clamp((broad-.35)*1.5);
  const calcite=clamp((noise(u,v,13,16,seed+83)-.70)*3)*Math.max(0,bed);
  const pits=Math.pow(clamp((.36-pore)*2.8),2);
  let base=(floor?.49:mine?.60:.56)+.10*(fine-.5)+.17*(pore-.5)+.15*(broad-.5)+.065*bed-.16*fracture-.18*pits-.20*seep+.12*calcite;
  let r=mine?1.12:1.04,g=mine?.98:1.01,b=mine?.80:.91;
  if(floor){base-=.055*seep;r=1.04;g=1.01;b=.91;}
  color[p]=byte(base*r);color[p+1]=byte(base*g);color[p+2]=byte(base*b);color[p+3]=255;
  height[i]=.51+.105*(pore-.5)+.032*(fine-.5)+.065*bed-.15*fracture-.17*pits+.035*calcite;
  rough[i]=clamp((mine?.92:.87)-.24*seep-.11*calcite+.07*pits,.42,.98);
 }
 return mapsFromHeight(color,height,rough,size,3.2);
}
