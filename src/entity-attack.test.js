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
