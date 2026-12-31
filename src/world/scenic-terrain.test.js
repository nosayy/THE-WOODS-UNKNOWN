import test from 'node:test';
import assert from 'node:assert/strict';
import {scenicRelief,scenicBiome,portalShoulderPoint} from './scenic-terrain.js';
import {siteDistance,trailDistance,shoreDistance,terrain,sites} from './valley.js';
import {pierPathDistance} from './water-layout.js';
const get=(x,z)=>scenicRelief(x,z,terrain(x,z),siteDistance(x,z),trailDistance(x,z),pierPathDistance(x,z),shoreDistance(x,z));
test('terrain art never lifts protected paths, wet ground or authored foundations',()=>{
 for(const site of sites)for(let dx=-9;dx<=9;dx+=3)for(let dz=-9;dz<=9;dz+=3)assert.equal(get(site.x+dx,site.z+dz),0);
 for(let x=-520;x<=520;x+=4)for(let z=-330;z<=330;z+=4){
  const r=get(x,z);assert.ok(r>=0&&r<=.12000001);
  if(trailDistance(x,z)<4||pierPathDistance(x,z)<4||shoreDistance(x,z)<7||terrain(x,z)<0)assert.equal(r,0);
 }
});
test('organic relief is deterministic, non-flat and gradual; material weights bounded',()=>{
 let active=0,lo=1,hi=0;
 for(let x=-200;x<=200;x+=4)for(let z=-200;z<=200;z+=4){
  const r=get(x,z);if(r>.01)active++;
  assert.equal(r,get(x,z));assert.ok(Math.abs(r-get(x+1,z))<.055);
  const a=scenicBiome(x,z,terrain(x,z),.14,trailDistance(x,z),shoreDistance(x,z));
  for(const w of a)assert.ok(w>=0&&w<=1);
  lo=Math.min(lo,a[0]);hi=Math.max(hi,a[0]);
 }
 assert.ok(active>2000);assert.ok(hi-lo>.5);
});
test('weathered outcrop shoulders stay inside original cave apron, leave mouth open',()=>{
 for(const side of [-1,1])for(let u=0;u<=1.001;u+=.05)for(let v=0;v<=1.001;v+=.05){
  const [x,y,z]=portalShoulderPoint(side,u,v,false);
  assert.ok(Math.abs(x)>=2.8&&Math.abs(x)<=6.96);assert.ok(z>=-11.9&&z<=1.9);assert.ok(y>=-.12&&y<=6);
 }
 assert.notDeepEqual(portalShoulderPoint(1,.4,.6,false),portalShoulderPoint(-1,.4,.6,false).map((v,i)=>i===0?-v:v));
});
