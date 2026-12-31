import test from 'node:test';
import assert from 'node:assert/strict';
import { bridgePoint, bridgeYaw, waterTilePatches, WATER_Y, waterDepth, bankBlend } from './water-layout.js';
import { bridges, onBridge, terrain, wet } from './valley.js';

test('deck boards align perpendicular to the actual crossing axis and supports align along it',()=>{
  for(const bridge of bridges){
    const a=bridgePoint(bridge,-12,0),b=bridgePoint(bridge,12,0),cross=bridgePoint(bridge,0,2.4);
    assert.ok(onBridge(a.x,a.z)&&onBridge(b.x,b.z));
    assert.ok(!onBridge(cross.x,cross.z));
    const yaw=bridgeYaw(bridge),localX=[Math.cos(yaw),-Math.sin(yaw)],localZ=[Math.sin(yaw),Math.cos(yaw)];
    const across=[cross.x-bridge.x,cross.z-bridge.z],long=[b.x-a.x,b.z-a.z];
    assert.ok(Math.abs(localX[0]*long[0]+localX[1]*long[1])<1e-8);
    assert.ok(Math.abs(localZ[0]*across[0]+localZ[1]*across[1])<1e-8);
  }
});
test('water tiles cover every submerged terrain vertex and avoid all-dry tiles',()=>{
  const patches=waterTilePatches(terrain),keys=new Set(patches.flatMap(p=>p.tiles.map(t=>`${t.x},${t.z}`)));
  assert.ok(keys.size>100&&keys.size<2300,keys.size);
  for(let z=-384;z<=384;z+=2)for(let x=-576;x<=576;x+=2){
    if(terrain(x,z)>=WATER_Y)continue;
    const a=Math.min(564,-576+12*Math.floor((x+576)/12)),b=Math.min(372,-384+12*Math.floor((z+384)/12));
    assert.ok(keys.has(`${a},${b}`),[x,z]);
  }
  for(const p of patches)for(const t of p.tiles){
    let wetVertex=false;for(let dz=0;dz<=12;dz+=2)for(let dx=0;dx<=12;dx+=2)wetVertex||=terrain(t.x+dx,t.z+dz)<WATER_Y;
    assert.ok(wetVertex);
  }
});
test('depth and bank colour use continuous finite physical ranges',()=>{
  assert.equal(waterDepth(-1),1);assert.equal(waterDepth(WATER_Y),0);assert.equal(waterDepth(4),0);
  assert.ok(bankBlend(.4)>bankBlend(3));assert.equal(bankBlend(5),0);assert.equal(bankBlend(-4),0);
});
import { FISHER_PIER, onFishingPier, pierPathDistance, waterAmbienceGain } from './water-layout.js';
import { blocked, floorAt } from './valley.js';
test('fisher pier has a connected dry approach, real deck and blocked deep-water sides',()=>{
  const p=FISHER_PIER;
  assert.ok(!wet(p.minX-1,p.z));assert.ok(wet(p.maxX-1,p.z));
  for(let x=p.minX+.1;x<p.maxX;x+=.5){assert.ok(onFishingPier(x,p.z));assert.ok(!blocked(x,p.z));assert.equal(floorAt(x,p.z),p.height);}
  assert.ok(blocked(p.maxX+.2,p.z));assert.ok(blocked(p.maxX-1,p.z+p.halfWidth+.3));
  assert.equal(pierPathDistance(p.minX,p.z),0);
});
test('water foley fades near the bank and vanishes indoors or far away',()=>{
  assert.ok(waterAmbienceGain(-4)>waterAmbienceGain(8));assert.equal(waterAmbienceGain(18),0);assert.equal(waterAmbienceGain(0,true),0);assert.ok(waterAmbienceGain(0)<.24);
});
import { waterFlowAt } from './valley.js';
import { MAP_WATER_BODIES, MAP_LANDMARKS } from './map-layout.js';
import { pixelToWorld } from './map-projection.js';
test('river follows the traced downstream direction while lake interiors remain still',()=>{
  const river=waterFlowAt(bridges[0].x,bridges[0].z);assert.ok(river.z>.3&&Math.hypot(river.x,river.z)>.8);
  for(const body of MAP_WATER_BODIES){const p=MAP_LANDMARKS.find(l=>l.id===body.id).anchor,{x,z}=pixelToWorld(p.x,p.y);assert.deepEqual(waterFlowAt(x,z),{x:0,z:0});}
  assert.deepEqual(waterFlowAt(0,0),{x:0,z:0});
});
