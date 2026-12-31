// Rendering-only art direction. No objective, AI, collision or battery state.
// Blend inside roof volumes and underground sectors rather than painting the
// whole world the same color. Room boundaries extend a short distance outside.
const clamp=(x)=>Math.max(0,Math.min(1,x));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export function illuminationRegion({x=0,z=0,rooms=[],belowGround=z>400}={}){
 let roomMix=0,room=null;
 for(const r of rooms){
   if(r.type==='cave'||r.type==='shelter')continue;
   const d=Math.max(Math.abs(x-r.x)-r.halfX,Math.abs(z-r.z)-r.halfZ);
   const weight=1-smooth(-.6,1.15,d);
   if(weight>roomMix){roomMix=weight;room=r;}
 }
 const lumenMix=belowGround?1-smooth(-65,-45,x):0;
 return {roomMix,room:room?.profile??null,lumenMix,belowGround};
}
// Conservative beam-distance bounds for opaque geometric blockers. Radius
// expands the reach, so a nearby hut wall or rock face isn't culled by center.
export function shadowRelevance({distance=Infinity,radius=0,forward=0,torch=true}={}){
 if(radius<.10||!Number.isFinite(distance))return 0;
 const reach=torch?19:25;
 if(distance-radius>reach||torch&&forward+radius<-.6)return 0;
 const separation=Math.max(.4,distance-radius);
 return Math.min(7,radius/separation)*Math.min(2,radius+.4);
}
export function selectShadowCasters(entries,{maxDraws=44,maxTriangles=28000}={}){
 const chosen=[];let draws=0,triangles=0;
 for(const e of entries.filter(e=>e.score>0).sort((a,b)=>b.score-a.score)){
  if(draws+e.draws>maxDraws||triangles+e.tris>maxTriangles)continue;
  draws+=e.draws;triangles+=e.tris;chosen.push(e);
 }
 return chosen;
}
