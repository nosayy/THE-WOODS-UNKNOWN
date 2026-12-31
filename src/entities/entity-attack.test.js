import test from "node:test";
import assert from "node:assert/strict";
import {createEntityAttack} from "./entity-attack.js";

test("an overlapping player cannot permanently jam the attack sequence",()=>{
  const attack=createEntityAttack();
  assert.ok(attack.start({entityX:0,entityZ:0,targetX:0,targetZ:0, facingX:1,facingZ:0}));
  let damage=0;
  for(let i=0;i<50;i++)damage+=attack.update(.05,{entityX:0,entityZ:0,playerX:0,playerZ:0}).damage;
  assert.equal(damage,35);
  assert.equal(attack.getSnapshot().phase,"idle");
});

test('uneven simulation deltas preserve authored attack timeline and one-time impact',()=>{
 const attack=createEntityAttack();attack.start({entityX:0,entityZ:0,targetX:1,targetZ:0});
 let elapsed=0,damage=0,contact,finish;
 for(let i=0;i<60;i++){
  const dt=[.073,.094,.049][i%3];elapsed+=dt;
  const r=attack.update(dt,{entityX:0,entityZ:0,playerX:1,playerZ:0});
  damage+=r.damage;
  if(r.strikeStarted)contact=elapsed-r.phaseTime;
  if(r.resolved){finish=elapsed;break;}
 }
 assert.ok(Math.abs(contact-.9)<1e-8,contact);
 assert.ok(finish>=2.13&&finish<2.23,finish);
 assert.equal(damage,35);
});

test('missing target at contact misses even if it becomes valid during active window',()=>{
 const attack=createEntityAttack();attack.start({entityX:0,entityZ:0,targetX:1,targetZ:0});
 let damage=0;
 for(let i=0;i<9;i++)damage+=attack.update(.1,{entityX:0,entityZ:0,playerX:NaN,playerZ:0}).damage;
 for(let i=0;i<20;i++)damage+=attack.update(.1,{entityX:0,entityZ:0,playerX:1,playerZ:0}).damage;
 assert.equal(damage,0);assert.equal(attack.getSnapshot().phase,'idle');
});

test('strike cannot hit a target on an elevated ledge, while close same-floor dodge remains fair',()=>{
 for(const [height,expected] of [[0,35],[.8,35],[2.5,0],[-2.5,0]]){
  const attack=createEntityAttack();attack.start({entityX:0,entityZ:0,targetX:1,targetZ:0});
  let damage=0;
  for(let i=0;i<30;i++)damage+=attack.update(.1,{entityX:0,entityZ:0,playerX:1,playerZ:0,entityFootY:0,playerFootY:height}).damage;
  assert.equal(damage,expected,`foot height ${height}`);
 }
});
