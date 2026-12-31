import {terrain, wet, blocked, shoreDistance, trailDistance, siteDistance, waterFlowAt, sites,bridges} from '../../../src/world/valley.js'
import {MAP_LANDMARKS, MAP_ROUTES} from '../../../src/world/map-layout.js'
import {pixelToWorld, getMapFrameWorldBounds} from '../../../src/world/map-projection.js'
import {createShoreField,visualWaterAt,shoreWaterHeight} from '../../../src/world/shore-render.js'
import {WATER_Y} from '../../../src/world/water-layout.js'
import {writeFileSync} from 'node:fs'
const field=createShoreField(shoreDistance),main=MAP_ROUTES.find(x=>x.id==='main-river').centerline.map(p=>pixelToWorld(p.x,p.y)),samples=[];
for(let i=0;i<main.length-1;i++){
 const a=main[i],b=main[i+1],len=Math.hypot(b.x-a.x,b.z-a.z),tx=(b.x-a.x)/len,tz=(b.z-a.z)/len,nx=-tz,nz=tx,x=(a.x+b.x)*.5,z=(a.z+b.z)*.5;
 let n=0,rn=0,wetOnly=0,renderedOnly=0,depths=[],flat=0;
 for(let d=-10;d<=10;d+=.25){const px=x+nx*d,pz=z+nz*d,w=wet(px,pz),r=visualWaterAt(field,px,pz);n+=+w;rn+=+r;wetOnly+=+(w&&!r);renderedOnly+=+(r&&!w);if(w)depths.push(WATER_Y-terrain(px,pz));}
 samples.push({segment:i+1,wetWidth:n*.25,renderWidth:rn*.25,wetOnly,renderedOnly,centerDepth:+(WATER_Y-terrain(x,z)).toFixed(3),depthMin:+Math.min(...depths).toFixed(3),depthMax:+Math.max(...depths).toFixed(3),flow:waterFlowAt(x,z)});
}
function stats(name,x,z,r){
 let rows=[],dry=0,flat=0,zero=0,min=Infinity,max=-Infinity;
 for(let a=-r;a<=r;a+=2)for(let b=-r;b<=r;b+=2){const px=x+a,pz=z+b;if(a*a+b*b>r*r||wet(px,pz)||blocked(px,pz))continue;
 const y=terrain(px,pz),ns=[terrain(px+1,pz),terrain(px-1,pz),terrain(px,pz+1),terrain(px,pz-1),y];dry++;if(Math.max(...ns)-Math.min(...ns)<.02)flat++;if(Math.abs(y)<.02)zero++;min=Math.min(min,y);max=Math.max(max,y);rows.push(y);
 }
 return {name,x,z,r,dry,flat,flatPct:+(100*flat/dry).toFixed(1),zero,zeroPct:+(100*zero/dry).toFixed(1),min:+min.toFixed(2),max:+max.toFixed(2)};
}
const zones=[stats('camp',3,-25,30),...MAP_LANDMARKS.map(l=>{const p=pixelToWorld(l.anchor.x,l.anchor.y);return stats(l.id,p.x,p.z,24)}),...bridges.map((b,i)=>stats('bridge'+(i+1),b.x,b.z,25)),stats('forest-route',216,34,25)]
// Global coarse sample; no claims about pixels or gameplay collision beyond sampled points.
const bounds=getMapFrameWorldBounds();let total=0,globalFlat=0,wetN=0,trailN=0,nearSite=0;
for(let x=bounds.minX;x<=bounds.maxX;x+=6)for(let z=bounds.minZ;z<=bounds.maxZ;z+=6){
 if(wet(x,z)){wetN++;continue}if(blocked(x,z))continue;
 const y=terrain(x,z),ns=[terrain(x+1,z),terrain(x-1,z),terrain(x,z+1),terrain(x,z-1),y];total++;if(Math.max(...ns)-Math.min(...ns)<.02)globalFlat++;if(trailDistance(x,z)<3.6)trailN++;if(siteDistance(x,z)<16)nearSite++;
}
writeFileSync(process.argv[2]||'terrain-metrics.json',JSON.stringify({definition:'Dry nonblocked samples, flat if 1m neighbours differ in height by <0.02m; region circles 2m pitch, global 6m pitch; water cross sections 0.25m',zones,samples,global:{total,globalFlat,flatPercent:100*globalFlat/total,wetN,trailN,nearSite}},null,2))
console.log(JSON.stringify({zones,samples,global:{total,globalFlat,flatPercent:100*globalFlat/total,wetN,trailN,nearSite}},null,2))
