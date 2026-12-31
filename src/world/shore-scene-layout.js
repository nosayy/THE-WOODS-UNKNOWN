// Independent scenic layout; never feeds terrain, collision, story or shared RNG.
const hash=(x,z,s=1)=>{let n=Math.imul(x|0,374761393)^Math.imul(z|0,668265263)^Math.imul(s,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
export function shoreIdentity(x,z){
 if(Math.hypot(x+357,z+97)<102)return 'silent';
 if(Math.hypot(x+133,z-190)<87)return 'west';
 if(Math.hypot(x-199,z-185)<89)return 'east';
 return 'river';
}
const palettes={
 silent:{stone:.52,timber:.13,reed:.13},
 west:{stone:.17,timber:.09,reed:.52},
 east:{stone:.29,timber:.17,reed:.29},
 river:{stone:.40,timber:.12,reed:.27}
};
export function shoreSceneLayout({shoreDistance,terrain,trailDistance,siteDistance,bridges,pierPathDistance,onFishingPier}){
 const result=[];
 const clear=(x,z)=>trailDistance(x,z)>=3.1&&pierPathDistance(x,z)>2.8&&!onFishingPier(x,z)&&siteDistance(x,z)>10&&bridges.every(b=>Math.hypot(x-b.x,z-b.z)>15);
 for(let gx=-486;gx<330;gx+=3.8)for(let gz=-205;gz<266;gz+=3.8){
  const i=Math.round(gx*10),j=Math.round(gz*10),x=gx+hash(i,j,1)*2.8,z=gz+hash(i,j,2)*2.8,d=shoreDistance(x,z);
  if(d<-.45||d>3.32||!clear(x,z))continue;
  const identity=shoreIdentity(x,z),pal=palettes[identity];
  // Longitudinal deposits, not a homogeneously spaced picket fence.
  const patch=.5+.24*Math.sin(x*.19+z*.13)+.23*Math.sin(x*.077-z*.26+2.1);
  if(hash(i,j,3)>patch+.20)continue;
  const nx=shoreDistance(x+.35,z)-shoreDistance(x-.35,z),nz=shoreDistance(x,z+.35)-shoreDistance(x,z-.35),yaw=Math.atan2(nx,nz)+Math.PI/2;
  const r=hash(i,j,4);
  const kind=d<.13?'reed':r<pal.stone?'stone':r<pal.stone+pal.timber?'timber':r<pal.stone+pal.timber+pal.reed?'reed':'sedge';
  const n=kind==='timber'?1:kind==='stone'?2:2+Math.floor(hash(i,j,6)*3);
  for(let k=0;k<n;k++){
   let ox=(hash(i,j,10+k)-.5)*2.15,oz=(hash(i,j,17+k)-.5)*1.3;
   const a=x+Math.sin(yaw)*ox+Math.cos(yaw)*oz,b=z+Math.cos(yaw)*ox-Math.sin(yaw)*oz,dist=shoreDistance(a,b);
   if(dist<-.46||dist>3.32||!clear(a,b)||((kind==='stone'||kind==='timber')&&dist<.34))continue;
   const s=hash(i,j,24+k),sz=kind==='stone'?.38+s*.63:kind==='timber'?1.0+s*1.35:.52+s*.40;
   result.push({kind,identity,x:a,z:b,y:terrain(a,b)-.018,yaw:yaw+(hash(i,j,31+k)-.5)*.8,size:sz,variant:hash(i,j,40+k)});
  }
 }
 return result;
}
export function bridgeFasteners(){
 const result=[];
 for(const side of [-1,1])for(let u=-12;u<=12;u+=3)for(const y of [.60,1.08]){
  result.push({u:u-.055,v:side*2.503,y:y-.035,side},{u:u+.055,v:side*2.503,y:y+.035,side});
 }
 return result;
}
