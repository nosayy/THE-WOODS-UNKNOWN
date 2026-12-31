// Render-only signed shoreline from the existing immutable valley trace.
// This module never changes terrain(), wet(), blocked(), floorAt() or a collider.
import {WATER_Y,WATER_TILE} from './water-layout.js';
export const SHORE_MIN_X=-576,SHORE_MIN_Z=-384,SHORE_STEP=.6;
export const SHORE_WIDTH=1921,SHORE_HEIGHT=1281;
export const SHORE_RANGE=2;
// A small conservative lip avoids showing standing water on traversable dry ground.
// The .6m field's bilinear contour is substantially finer than the old 2m mesh.
export const SHORE_WET_LIMIT=-.10;
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v));
const smooth=t=>t*t*(3-2*t);
const encoded=d=>Math.round(clamp(d/(SHORE_RANGE*2)+.5)*255);
const decoded=v=>(v/255-.5)*SHORE_RANGE*2;

// Only tiles near the outline need exact distance samples. Distance is
// 1-Lipschitz, so a sufficiently distant tile is safely saturated. This
// avoids millions of polygon tests at mobile startup and retains one 2.46 MB
// one-channel texture shared by ground and water, not extra per-room assets.
export function createShoreField(distance){
  const width=SHORE_WIDTH,height=SHORE_HEIGHT,data=new Uint8Array(width*height);data.fill(255);
  const patches=new Map(),sampleSteps=Math.round(WATER_TILE/SHORE_STEP),radius=Math.SQRT2*WATER_TILE/2;
  for(let z=SHORE_MIN_Z;z<384;z+=WATER_TILE)for(let x=SHORE_MIN_X;x<576;x+=WATER_TILE){
    const d=distance(x+WATER_TILE/2,z+WATER_TILE/2);
    if(d>radius+SHORE_RANGE)continue;
    const ix=Math.round((x-SHORE_MIN_X)/SHORE_STEP),iz=Math.round((z-SHORE_MIN_Z)/SHORE_STEP);
    if(d<=-radius-SHORE_RANGE){
      for(let j=0;j<=sampleSteps;j++)data.fill(0,(iz+j)*width+ix,(iz+j)*width+ix+sampleSteps+1);
    }else{
      for(let j=0;j<=sampleSteps;j++)for(let i=0;i<=sampleSteps;i++)data[(iz+j)*width+ix+i]=encoded(distance(x+i*SHORE_STEP,z+j*SHORE_STEP));
    }
    if(d>radius+.5)continue;
    const px=SHORE_MIN_X+Math.floor((x-SHORE_MIN_X)/96)*96+48,pz=SHORE_MIN_Z+Math.floor((z-SHORE_MIN_Z)/96)*96+48;
    const key=`${px},${pz}`;if(!patches.has(key))patches.set(key,{x:px,z:pz,tiles:[]});
    patches.get(key).tiles.push({x,z,size:WATER_TILE});
  }
  return {data,width,height,patches:[...patches.values()]};
}
export function sampleShoreField(field,x,z){
  const u=clamp((x-SHORE_MIN_X)/SHORE_STEP,0,field.width-1),v=clamp((z-SHORE_MIN_Z)/SHORE_STEP,0,field.height-1);
  const a=Math.min(field.width-2,Math.floor(u)),b=Math.min(field.height-2,Math.floor(v)),fx=u-a,fz=v-b,k=b*field.width+a;
  const d=(field.data[k]*(1-fx)+field.data[k+1]*fx)*(1-fz)+(field.data[k+field.width]*(1-fx)+field.data[k+field.width+1]*fx)*fz;
  return decoded(d);
}
export const visualWaterAt=(field,x,z)=>sampleShoreField(field,x,z)<SHORE_WET_LIMIT;

// Only the thin wet-side shelf conforms to the old, sampled physical floor.
// No apparent step is created on the player's dry side. At the channel core
// the surface stays level. The lip is shaded as wet sand/shingle, not a deep sea.
export function shoreWaterHeight(shore,ground){
  const t=smooth(clamp((-shore-.08)/1.50));
  return (ground+.006)*(1-t)+WATER_Y*t;
}

// Adaptive 12m cell -> 1.5m lip. Interior cells stay flat/cheap; far dry
// cells omitted. Shared edges next to coarser wet cells are flat, so no
// adaptive T-junction cracks. Shader clips the conservative border precisely.
export function shoreMeshCells(tile,distance){
  const result=[];
  function walk(x,z,size){
    const r=Math.SQRT2*size/2,d=distance(x+size/2,z+size/2);
    if(d>r+.5)return;
    if(size<=1.5||d<-r-1.6){result.push({x,z,size});return;}
    const h=size/2;walk(x,z,h);walk(x+h,z,h);walk(x+h,z+h,h);walk(x,z+h,h);
  }
  walk(tile.x,tile.z,tile.size);return result;
}
