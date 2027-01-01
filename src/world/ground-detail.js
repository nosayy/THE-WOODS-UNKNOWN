// Retain every edge vertex so an adjacent full-resolution patch never cracks.
export function distantIndices(size = 48, step = 4) {
  const indices = [];
  const id = (x, z) => z * (size + 1) + x;
  for (let z = 0; z < size; z += step)
    for (let x = 0; x < size; x += step) {
      const mid = id(x + step / 2, z + step / 2);
      const corners = [
        [x, z],
        [x, z + step],
        [x + step, z + step],
        [x + step, z],
        [x, z],
      ];
      for (let i = 0; i < 4; i++) {
        const [a, b] = corners[i],
          [c, d] = corners[i + 1];
        const edge = (a === c && (a === 0 || a === size)) || (b === d && (b === 0 || b === size));
        const count = edge ? step : 1;
        const delta = (id(c, d) - id(a, b)) / count;
        for (let j = 0; j < count; j++) indices.push(mid, id(a, b) + j * delta, id(a, b) + (j + 1) * delta);
      }
    }
  return indices;
}

// Original metre-scale surface data. All sampling is periodic so every terrain
// patch/UV repetition joins its neighbours. RGB is sRGB albedo; alpha is an
// independent normalized relief height used by the shared material, never
// transparency. No new geometry, decals, collider, asset downloads or RNG use.
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v));
const smooth=t=>t*t*(3-2*t);
const wrap=(v,m)=>(v%m+m)%m;
function hash(x,y,seed){
  let h=Math.imul(x+seed*179,374761393)^Math.imul(y+seed*101,668265263);
  h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295;
}
const noiseGrids=new Map(),featureGrids=new Map();
function bandNoise(u,v,nx,ny,seed){
  const key=nx+':'+ny+':'+seed;let grid=noiseGrids.get(key);
  if(!grid){grid=new Float32Array(nx*ny);for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)grid[y*nx+x]=hash(x,y,seed);noiseGrids.set(key,grid);}
  const a=u*nx,b=v*ny,x=Math.floor(a),y=Math.floor(b),s=smooth(a-x),t=smooth(b-y);
  const q=(i,j)=>grid[wrap(j,ny)*nx+wrap(i,nx)];
  return (q(x,y)*(1-s)+q(x+1,y)*s)*(1-t)+(q(x,y+1)*(1-s)+q(x+1,y+1)*s)*t;
}
// Jittered cells form irregular flat stones or elongated leaf fragments.
// A material-space ellipse covers only a small fraction of a cell so loam is
// still visible between clasts. The bounded grids avoid repeating hashes and
// trigonometry per pixel on mobile boot.
function fragments(u,v,count,seed,leaf=false){
  const key=count+':'+seed+':'+leaf;let grid=featureGrids.get(key);
  if(!grid){
    grid=new Float32Array(count*count*7);
    for(let y=0;y<count;y++)for(let x=0;x<count;x++){
      const p=(y*count+x)*7,angle=Math.PI*hash(x,y,seed+9),c=Math.cos(angle),s=Math.sin(angle);
      const r=(leaf?.26:.14)+hash(x,y,seed+13)*(leaf?.35:.41);
      const w=leaf?(.065+hash(x,y,seed+17)*.12):r*(.53+.47*hash(x,y,seed+17));
      grid.set([.17+hash(x,y,seed)*.66,.17+hash(x,y,seed+7)*.66,c/r,s/r,c/w,s/w,hash(x,y,seed+23)],p);
    }
    featureGrids.set(key,grid);
  }
  const a=u*count,b=v*count,cx=Math.floor(a),cy=Math.floor(b);let best=1e6,tint=0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const qx=cx+dx,qy=cy+dy,p=(wrap(qy,count)*count+wrap(qx,count))*7;
    const rx=a-qx-grid[p],ry=b-qy-grid[p+1],xx=rx*grid[p+2]+ry*grid[p+3],yy=ry*grid[p+4]-rx*grid[p+5];
    const d=xx*xx+yy*yy;
    if(d<best){best=d;tint=grid[p+6];}
  }
  return {cover:smooth(clamp((1-Math.sqrt(best))*4+.18)),height:Math.sqrt(clamp(1-best)),tint};
}
export function outdoorSurfaceSample(kind,u,v){
  u=wrap(u,1);v=wrap(v,1);
  const seed=kind==='forest'?37:kind==='trail'?61:kind==='deck'?83:null;
  if(seed===null)throw new Error('Unknown outdoor surface '+kind);
  const broad=bandNoise(u,v,5,5,seed),mid=bandNoise(u,v,17,19,seed+7),fine=bandNoise(u,v,100,100,seed+13);
  let r,g,b,h;
  if(kind==='forest'){
    const moss=smooth(clamp((broad*.92+mid*.34-.53)*3.9));
    const leaf=fragments(u,v,36,seed+17,true),needle=fragments(u,v,62,seed+61,true);
    const dirt=.181+.092*(broad-.5)+.069*(mid-.5)+.054*(fine-.5);
    const foliage=leaf.cover*(.48+.38*leaf.tint),litter=needle.cover*.18;
    r=dirt*(1-moss*.28)+moss*.052+foliage*(.095+leaf.tint*.04)+litter*.05;
    g=dirt*.84+moss*.102+foliage*.075+litter*.047;
    b=dirt*.64+moss*.015+foliage*.027+litter*.025;
    h=.29+.13*mid+.047*fine+leaf.height*.29+needle.height*.12+moss*.11;
  }else if(kind==='trail'){
    const stone=fragments(u,v,27,seed+17),fineStone=fragments(u,v,57,seed+61);
    const damp=smooth(clamp((.55-broad)*1.8));
    const dirt=.31+.07*(broad-.5)+.065*(mid-.5)+.045*(fine-.5)-damp*.038;
    const cluster=smooth(clamp((broad*.52+mid*.78-.32)*2.1));
    const gravel=stone.cover*(.055+.16*stone.tint)*cluster+fineStone.cover*.035;
    r=dirt+gravel*.92;g=dirt*.90+gravel*.94;b=dirt*.76+gravel*.91;
    h=.32+.16*mid+.052*fine+stone.height*.39*cluster+fineStone.height*.10;
  }else{
    // Long split grain and intermittent weathered knots, rather than a painted
    // repeating board seam (real thickness and seams come from the old meshes).
    const warp=(bandNoise(u,v,4,8,seed+2)-.5)*.045;
    const fibre=bandNoise(u,v+warp,6,95,seed+4),wear=bandNoise(u,v,8,8,seed+29);
    const knot=bandNoise(u,v,4,6,seed+39),rings=.5+.5*Math.sin((v+warp+.003*Math.sin(u*Math.PI*4+knot*6))*Math.PI*2*34);
    const grit=bandNoise(u,v,11,197,seed+57),split=Math.pow(clamp((.40-fibre)*3.9),2.2)*(.48+.52*mid);
    const dark=smooth(clamp((.44-broad)*3)),silver=smooth(clamp((wear-.47)*2.6));
    const wood=.75+.17*(fibre-.5)+.042*(rings-.5)+.075*(grit-.5)+.15*(mid-.5)-.32*split-.14*dark+.08*silver;
    r=wood*1.04;g=wood*(.95+.035*silver);b=wood*(.81+.12*silver);
    h=.47+.12*(fibre-.5)+.035*(rings-.5)-.26*split+.044*(fine-.5);
  }
  return [clamp(r),clamp(g),clamp(b),clamp(h)];
}
export function outdoorTexels(kind,size=256){
  if(!Number.isInteger(size)||size<4||size>512)throw Error('Invalid outdoor texture size');
  const out=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const data=outdoorSurfaceSample(kind,x/size,y/size),i=(y*size+x)*4;
    for(let n=0;n<4;n++)out[i+n]=Math.round(data[n]*255);
  }
  return out;
}
export function terrainLayerWeights(pathDistance,pierDistance,shoreDistance,x,z){
  const width=2.65+.65*Math.sin(x*.29+z*.44)**2+.26*Math.cos(x*.17-z*.11)**2;
  // The actual collision-free trail/Pier approach already defines its path.
  const distance=Math.min(pathDistance,pierDistance*1.25);
  const trail=smooth(clamp(1-Math.max(0,distance)/width));
  const bank=clamp(1-Math.max(0,shoreDistance)/4.2)*clamp(1+Math.min(0,shoreDistance)/2.5)*(.70+.22*Math.sin(x*1.3+z*.87)**2);
  return {trail,bank};
}

// A 96 m patch may touch the camera with just one corner. Select full
// topology per 24 m quadrant of each half, retaining every shared edge.
// Vertex data, UVs and the near 42 m of surface are unchanged.
export function terrainMask(x,z,previous=0){
 let mask=0;
 for(let i=0;i<16;i++){
  const dx=Math.max(0,Math.abs(x+36-24*(i%4))-12);
  const dz=Math.max(0,Math.abs(z+36-24*Math.floor(i/4))-12);
  if(dx*dx+dz*dz<((previous&(1<<i))?48:43)**2)mask|=1<<i;
 }
 return mask;
}
export function terrainIndices(mask){
 const ids=[],coarse=distantIndices(12,4),index=(x,z)=>49*z+x;
 for(let i=0;i<16;i++){
  const x=i%4*12,z=Math.floor(i/4)*12;
  if(mask&(1<<i)){
   for(let j=z;j<z+12;j++)for(let k=x;k<x+12;k++){
    const a=index(k,j);
    ids.push(a,a+49,a+1,a+49,a+50,a+1);
   }
  }else for(const v of coarse)ids.push(index(x+v%13,z+Math.floor(v/13)));
 }
 return new Uint16Array(ids);
}
