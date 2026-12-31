import test from 'node:test';
import assert from 'node:assert/strict';
import {dressHut,hutRole} from './hut-interiors.js';
test('each of seven shelters has a deliberate identifiable function',()=>{
 const roles=[...['fishers-camp','hut201','hut187','hut1200'].map(id=>hutRole(id)),...[0,1,2].map(i=>hutRole('valley-outpost',i))];
 assert.equal(new Set(roles).size,7);
});
test('all solid furnishing footprints leave central lane and supply crate unobstructed',()=>{
 for(const role of ['fishers','boat-repair','forest-service','ranger','quarters','workshop','provisions']){
  const boxes=[],parts=[];
  dressHut((...a)=>parts.push(a),(...a)=>boxes.push(a),0,0,role);
  assert.ok(parts.length>=70);
  const strips=parts.filter(p=>["arch-wood","arch-plaster","arch-painted"].includes(p[0])&&Math.abs(p[1])===3.23&&p[2]>0);
  assert.ok(strips.length>=16,"each side wall consists of real boards");
  // No wall or decorative trim may intrude into the open entry lane at walking height.
  const entrance=parts.filter(([,x,y,z,w,h,d])=>Math.abs(z-2.84)<.14&&y-h/2>.07&&y+h/2<2.1);
  assert.ok(entrance.every(([,x,y,z,w])=>Math.abs(x)-w/2>1.35),role);
  for(const [x,z,w,d] of boxes){
   assert.ok(Math.abs(x)-w/2-.38>.4);
   assert.ok(Math.abs(x-.95)>w/2+.5 || Math.abs(z-1.15)>d/2+.5);
  }
  assert.ok(parts.every(([,x,y,z,w,h,d])=>[x,y,z,w,h,d].every(Number.isFinite)&&w>0&&h>0&&d>0));
 }
});

test('seven roles have distinct wall palettes and distinct stocked shelf silhouettes within prior instance budgets',()=>{
 const budgets={fishers:173,'boat-repair':177,'forest-service':155,ranger:153,quarters:163,workshop:173,provisions:164};
 const palettes=new Set(),shelves=new Set();
 for(const [role,budget] of Object.entries(budgets)){
  const parts=[];dressHut((...a)=>parts.push(a),()=>{},0,0,role);
  assert.ok(parts.length<=budget,role);
  const walls=parts.filter(p=>Math.abs(p[1])===3.23&&p[2]>0&&['arch-wood','arch-plaster','arch-painted'].includes(p[0]));
  palettes.add(JSON.stringify(walls.map(p=>[p[0],p[7]])));
  const shelf=parts.filter(p=>p[1]<-.96&&p[3]<-1.4&&p[2]>.82&&p[2]<2.30&&p[4]<1&&p[5]<.6);
  assert.ok(shelf.length>=5,role);
  shelves.add(JSON.stringify(shelf.map(p=>[p[0],...p.slice(1,7)])));
 }
 assert.equal(palettes.size,7);
 assert.equal(shelves.size,7);
});
