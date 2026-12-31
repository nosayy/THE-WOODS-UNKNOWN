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
