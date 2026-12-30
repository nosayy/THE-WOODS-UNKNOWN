// Tileable, seeded rock strata; no image requests or per-frame noise.
const TAU=Math.PI*2;
const wrap=(n,m)=>((n%m)+m)%m;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
function noise(u,v,n,seed){
  const px=u*n,py=v*n,x=Math.floor(px),y=Math.floor(py);
  const hash=(i,j)=>{
    let h=Math.imul(wrap(i,n)+seed,374761393)^Math.imul(wrap(j,n)+41,668265263);
    h=Math.imul(h^(h>>>13),1274126177);
    return ((h^(h>>>16))>>>0)/4294967295;
  };
  const tx=smooth(px-x),ty=smooth(py-y);
  return mix(mix(hash(x,y),hash(x+1,y),tx),mix(hash(x,y+1),hash(x+1,y+1),tx),ty);
}
export function rockRelief(u,v){
  const warp=.11*(noise(u,v,4,91)-.5);
  const bedding=Math.sin(TAU*(v*5+u+warp*5+.07*Math.sin(TAU*u*3)));
  const fissure=Math.pow(Math.max(0,1-Math.abs(bedding)*4.5),3);
  return .47*noise(u,v,5,21)+.24*noise(u,v,13,64)+.11*noise(u,v,33,8)+.045*noise(u,v,79,12)-.16*fissure+.12*(bedding*.5+.5);
}
export function rockTexels(size=256){
  const count=size*size, h=new Float32Array(count),color=new Uint8Array(count*4),normal=new Uint8Array(count*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++)h[y*size+x]=rockRelief(x/size,y/size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=y*size+x,base=4*i,u=x/size,v=y/size;
    const value=82+132*h[i]+35*noise(u,v,11,101);
    const stain=noise(u,v,6,46)-.5;
    color.set([value+stain*22,value+1,value-5-stain*14,255],base);
    const dx=(h[y*size+wrap(x+1,size)]-h[y*size+wrap(x-1,size)])*5;
    const dy=(h[wrap(y+1,size)*size+x]-h[wrap(y-1,size)*size+x])*5;
    const inv=1/Math.hypot(dx,dy,1);
    normal.set([128-dx*127*inv,128-dy*127*inv,128+127*inv,255],base);
  }
  return {color,normal};
}
export function mineralLayout(kind){
  const spore=kind==="spore",count=spore?24:12;
  return Array.from({length:count},(_,i)=>{
    const angle=i*2.399963,spread=(spore?1.19:.47)*Math.sqrt(i/count);
    const radius=(spore?.065:.045)+.09*(.5+.5*Math.sin(i*17.1));
    return {x:Math.cos(angle)*spread,z:Math.sin(angle)*spread,radius,
      height:(spore?.13:.10)+(spore?.46:.30)*Math.sin(i*2.13+.7)**2*(1-i/count*.6),
      yaw:i*1.78,tilt:.23*Math.sin(i*5.7)};
  });
}
