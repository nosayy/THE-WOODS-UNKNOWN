import test from 'node:test';
import assert from 'node:assert/strict';
import {forestEcology,forestStableLod} from './forest-art.js';
import {understoryCell} from './understory-data.js';
test('tree species vary across ecological stands instead of every tree independently; distinct darkwood',()=>{
 let normal=0,dark=0,neighbors=0;
 for(let x=0;x<160;x+=3)for(let z=0;z<80;z+=3){
  const a=forestEcology(x,z,false),b=forestEcology(x,z,true);
  assert.deepEqual(a,forestEcology(x,z,false));
  assert.ok(a.width>=.9&&a.width<=1.55);
  normal+=+(a.variant===0);dark+=+(b.variant===0);
  neighbors+=+(a.variant===forestEcology(x+1,z+1,false).variant);
 }
 assert.ok(dark>normal*1.1);assert.ok(neighbors>54*27*.6);
});
test('single authored LOD with hysteresis and no level overlap on all presets',()=>{
 for(let detail=0;detail<=2;detail++)for(let d=0;d<72;d+=.3)assert.ok([0,1,2].includes(forestStableLod(d,true,detail)));
 assert.equal(forestStableLod(3,true,2),0);
 assert.equal(forestStableLod(5,true,2,0),0);
 assert.equal(forestStableLod(7,true,2,0),1);
 assert.equal(forestStableLod(5,true,2,1),1);
 assert.equal(forestStableLod(45,true,0),2);
});
test('clumped ecological layers include shrub, sapling and leaf ground-cover beside safe path edges',()=>{
 const env={trail:(x,z)=>Math.abs(x),height:()=>.1,allowed:()=>true};
 const counts={};
 let shoulder=0,empty=0;
 for(let i=-20;i<20;i++)for(let j=-20;j<20;j++){
  const plants=understoryCell(i,j,env);
  if(!plants.length)empty++;
  for(const p of plants){
   assert.ok(p.x*p.x>=(p.kind==='litter'?1.9**2:2.8**2));
   counts[p.kind]=(counts[p.kind]||0)+1;
   shoulder+=+(p.kind==='litter'&&Math.abs(p.x)<3);
  }
 }
 for(const kind of ['litter','grass','fern','shrub','sapling'])assert.ok(counts[kind]>10,kind);
 assert.ok(shoulder>0&&empty>100);
});
