import test from 'node:test';
import assert from 'node:assert/strict';
import {acousticRooms,weatherAt,roomAt,clawNearWall,shouldObserveRoom,ROOM_SOUND,cluePlacement} from './interior-atmosphere-layout.js';
import {sites,villageOffsets} from './valley.js';
const rooms=acousticRooms(sites,villageOffsets);
test('all eight timber buildings retain a different appropriate room signature',()=>{
 const houses=rooms.filter(x=>x.type==='hut'||x.id==='story');
 assert.equal(houses.length,8);
 for(const room of houses){assert.equal(roomAt(room.x,room.z,rooms).id,room.id);assert.equal(roomAt(room.x+room.halfX+.5,room.z,rooms)?.id===room.id,false);}
 assert.equal(roomAt(houses[0].x,houses[0].z+1,rooms).profile,'story-front');
 assert.equal(roomAt(houses[0].x,houses[0].z-1,rooms).profile,'story-store');
 assert.equal(new Set(houses.map(x=>x.profile)).size>=6,true);
});
test('underground acoustic domains never receive roof rain',()=>{
 assert.equal(roomAt(-10,485.8,rooms).profile,'cave');
 assert.equal(roomAt(-48,485.8,rooms).profile,'bunker');
 assert.equal(roomAt(-65,485.8,rooms).profile,'lab');
 assert.equal(roomAt(-75,485.8,rooms).profile,'archive');
 for(const id of ['cave','bunker','lab','archive'])assert.equal(ROOM_SOUND[id].roof,0);
 assert.equal(ROOM_SOUND.camp.roof>0,true);
});
test('weather has gradual deterministic ramps and a bounded dry/wet cycle',()=>{
 assert.equal(weatherAt(0),0);assert.equal(weatherAt(40),1);assert.equal(weatherAt(135),0);
 for(let t=0;t<400;t+=.1){const v=weatherAt(t);assert.ok(v>=0&&v<=1);assert.ok(Math.abs(v-weatherAt(t+.1))<.02);}
 assert.equal(weatherAt(40+140),weatherAt(40));assert.equal(weatherAt(NaN),0);
});
test('fresh damage requires actual visible creature next to a real exterior wall',()=>{
 const r=rooms.find(x=>x.id==='story');
 assert.equal(clawNearWall(r,{x:r.x+r.halfX+.4,z:r.z,visible:true}),true);
 assert.equal(clawNearWall(r,{x:r.x,z:r.z,visible:true}),false);
 assert.equal(clawNearWall(r,{x:r.x+6,z:r.z,visible:true}),false);
 assert.equal(clawNearWall(r,{x:r.x+r.halfX+.4,z:r.z,visible:false}),false);
});
test('near room draw culling and props stay on existing furniture footprint',()=>{
 for(const r of rooms.filter(x=>x.type==='hut')){
  assert.equal(shouldObserveRoom(r,r.x,r.z),true);
  assert.equal(shouldObserveRoom(r,r.x+20,r.z),false);
  assert.equal(shouldObserveRoom(r,r.x,r.z-4),false);
  let p=cluePlacement(r.id);
  if(p)assert.ok(Math.abs(p.x+2)<=1&&p.z>=-2.2&&p.z<=-1.42);
 }
});

test('human-only cellar and timber attic have distinct acoustic signatures',()=>{
 assert.equal(roomAt(-94,485.8,rooms).profile,'cellar');
 assert.equal(roomAt(-105,485.8,rooms).profile,'attic');
 assert.equal(ROOM_SOUND.cellar.roof,0);
 assert.ok(ROOM_SOUND.attic.roof>0);
 assert.notEqual(ROOM_SOUND.attic.echo,ROOM_SOUND.cellar.echo);
});
