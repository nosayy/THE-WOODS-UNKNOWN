// Pure layout contract: positions and openings derived from the existing collider envelopes.
export const HOUSE_SPECS=Object.freeze({
 story:Object.freeze({half:2.7,depth:2.5,height:3.2,opening:.65,windowX:1.65,windowW:.88,windowY:1.95,windowH:.72,style:"logs",roof:"shingle",wood:0x79614b,trim:0x473b2b,slate:0x535348,pitch:.50}),
 fishers:Object.freeze({half:3.4,depth:3,height:2.9,opening:1.5,windowX:2.44,windowW:1.1,windowY:1.65,windowH:.78,style:"horizontal",roof:"rust",wood:0x68776c,trim:0x39463d,slate:0x794b3d,pitch:.44}),
 "boat-repair":Object.freeze({half:3.4,depth:3,height:2.9,opening:1.5,windowX:2.44,windowW:1.1,windowY:1.65,windowH:.78,style:"vertical",roof:"rust",wood:0x636e63,trim:0x463733,slate:0x6d4c40,pitch:.38}),
 "forest-service":Object.freeze({half:3.4,depth:3,height:2.9,opening:1.5,windowX:2.44,windowW:1.1,windowY:1.65,windowH:.78,style:"vertical",roof:"shingle",wood:0x826b50,trim:0x4b3b29,slate:0x514f43,pitch:.51}),
 ranger:Object.freeze({half:3.4,depth:3,height:2.9,opening:1.5,windowX:2.44,windowW:1.1,windowY:1.65,windowH:.78,style:"logs",roof:"slate",wood:0x64503b,trim:0x3e3228,slate:0x414c49,pitch:.54}),
 quarters:Object.freeze({half:3.4,depth:3,height:2.9,opening:1.5,windowX:2.44,windowW:1.1,windowY:1.65,windowH:.78,style:"framed",roof:"shingle",wood:0x9b876b,trim:0x554435,slate:0x685143,pitch:.58}),
 workshop:Object.freeze({half:3.4,depth:3,height:2.9,opening:1.5,windowX:2.44,windowW:1.1,windowY:1.65,windowH:.78,style:"vertical",roof:"slate",wood:0x6b5750,trim:0x393e3d,slate:0x495654,pitch:.40}),
 provisions:Object.freeze({half:3.4,depth:3,height:2.9,opening:1.5,windowX:2.44,windowW:1.1,windowY:1.65,windowH:.78,style:"stone",roof:"shingle",wood:0x89765a,trim:0x4b3e31,slate:0x59483c,pitch:.48})
});
export function houseSpec(role){return HOUSE_SPECS[role]??HOUSE_SPECS.quarters;}
export function roofProfile(halfSpan,eave,pitch){const rise=halfSpan*Math.tan(pitch);return {ridge:eave+rise,center:eave+rise/2,length:Math.hypot(halfSpan,rise)};}

// Authored differences in the roof/entrance silhouette, not new walkable volume.
// Deep porches remain cantilevered; the full old doorway clearance is retained.
export const FACADE_RECIPES=Object.freeze({
 story:{hood:1.04,hoodWidth:3.3,detail:"dormer",c:0x826b50},
 fishers:{hood:1.28,hoodWidth:6.25,detail:"vent",c:0x7d9a95},
 "boat-repair":{hood:1.34,hoodWidth:5.7,detail:"loading",c:0x8e7563},
 "forest-service":{hood:.95,hoodWidth:4.7,detail:"cross",c:0x7f856e},
 ranger:{hood:.86,hoodWidth:4.1,detail:"dormer",c:0x927c5d},
 quarters:{hood:1.15,hoodWidth:4.5,detail:"cross",c:0xafa08b},
 workshop:{hood:1.30,hoodWidth:5.5,detail:"loading",c:0x778383},
 provisions:{hood:1.12,hoodWidth:5.1,detail:"vent",c:0xa79470},
});
export function facadeRecipe(role){return FACADE_RECIPES[role]??FACADE_RECIPES.quarters;}

// Ground splash: irregular rising capillary/dirt line, not a uniform dark band.
// Texture is bottom-first, with an entirely transparent upper edge.
export function wallDampTexels(size=128){
 const data=new Uint8Array(size*size*4);
 const clamp=(n)=>Math.max(0,Math.min(1,n));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/(size-1),v=y/(size-1),edge=.38+.14*Math.sin(u*19)+.10*Math.sin(u*41+1.6)+.1*Math.sin(u*7);
  const blotch=.5+.24*Math.sin(u*97+v*21)+.16*Math.sin(u*163-v*61);
  const amount=clamp((edge-v)*4.8)*(.44+.56*blotch)*clamp((1-v)*1.3);
  const i=(y*size+x)*4;
  data[i]=Math.round(54+16*blotch);data[i+1]=Math.round(62+19*blotch);data[i+2]=Math.round(43+12*blotch);
  data[i+3]=Math.round(amount*155);
 }
 return data;
}

// A shared scratched-glass mask keeps the central viewing region very clear.
// Weathering clusters near the rubber seals, with a handful of sparse scratches.
export function glassWearTexels(size=128){
 const data=new Uint8Array(size*size*4);
 const clip=n=>Math.max(0,Math.min(1,n));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x/(size-1),v=y/(size-1),edge=Math.min(u,v,1-u,1-v);
  const cloud=.5+.2*Math.sin(u*39+v*7)+.15*Math.sin(u*67-v*43);
  const seals=clip((.17-edge)*6);
  const scratch=Math.max(0,1-Math.abs(u-(.23+.6*v))*size*.7)*clip((v-.14)*8)*clip((.55-v)*8);
  const grit=.5+.5*Math.sin(u*149+v*117);
  const i=(y*size+x)*4;
  data[i]=Math.round(108+38*cloud);data[i+1]=Math.round(116+39*cloud);data[i+2]=Math.round(113+37*cloud);
  data[i+3]=Math.round(6+seals*(22+cloud*30)+grit*3+scratch*18);
 }
 return data;
}
