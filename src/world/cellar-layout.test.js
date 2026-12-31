import test from 'node:test';
import assert from 'node:assert/strict';
import {CELLAR,inCellar,ATTIC,inAttic} from './cellar-layout.js';
import {blocked,floorAt} from './valley.js';
test('the isolated workshop cellar has a real floor and bounded access, disconnected from existing tunnel',()=>{
 for(const p of [CELLAR.arrival,CELLAR.ladder,CELLAR.battery,CELLAR.medkit]){
  assert.ok(inCellar(p.x,p.z));assert.equal(blocked(p.x,p.z),false);assert.equal(floorAt(p.x,p.z),0);
 }
 assert.equal(blocked(CELLAR.x+CELLAR.halfX,CELLAR.z),true);
 assert.equal(blocked(-85,CELLAR.z),true);
 assert.equal(blocked(-76,CELLAR.z),false);
});

test('ranger attic is another bounded interior, not an unexplained corridor connection',()=>{
 for(const p of [ATTIC.arrival,ATTIC.ladder,ATTIC.note]){
  assert.ok(inAttic(p.x,p.z));assert.equal(blocked(p.x,p.z),false);assert.equal(floorAt(p.x,p.z),0);
 }
 assert.equal(blocked(-100,ATTIC.z),true);
 assert.equal(blocked(ATTIC.x,ATTIC.z+ATTIC.halfZ),true);
});
