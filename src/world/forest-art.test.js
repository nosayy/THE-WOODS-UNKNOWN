import test from "node:test";
import assert from "node:assert/strict";
import { forestVariant, branchLayout } from "./forest-art.js";
test("forest variants are stable at the same coordinate, diverse across a stand",()=>{
  assert.equal(forestVariant(-8, 3), forestVariant(-8, 3));
  assert.equal(new Set(Array.from({length:24},(_,i)=>forestVariant(i*1.7,-i*3.1))).size,3);
});
test("near boughs are varied, bounded, and reduce detail by distance",()=>{
  const counts=[];
  for(let lod=0;lod<3;lod++){
    const a=branchLayout(lod,1);
    assert.deepEqual(a,branchLayout(lod,1));
    assert.notDeepEqual(a,branchLayout(lod,2));
    counts.push(a.length);
    for(const b of a){
      assert.ok(Object.values(b).every(Number.isFinite));
      assert.ok(b.y>=.24 && b.y<=1);
      assert.ok(b.radius>0 && b.radius<=.31);
      assert.ok(b.width>0 && b.width<=.18);
    }
    assert.ok(new Set(a.map(b=>b.y)).size>3);
  }
  assert.ok(counts[0]>counts[1] && counts[1]>counts[2]);
  assert.ok(counts[0]<=65 && counts[2]<=20);
});

test("tree LOD shares the same branch anchors across detail levels",()=>{
  for(let variant=0;variant<3;variant++){
    const near=branchLayout(0,variant),mid=branchLayout(1,variant),far=branchLayout(2,variant);
    for(const branch of mid)assert.ok(near.some(b=>JSON.stringify(b)===JSON.stringify(branch)));
    for(const branch of far)assert.ok(mid.some(b=>JSON.stringify(b)===JSON.stringify(branch)));
  }
});
test("tree detail transitions overlap and blend continuously on movement",async()=>{
  const {forestLodBands,forestLodWeights,forestLodLevels}=await import("./forest-art.js");
  for(const mobile of [true,false]){
    const range=mobile?72:102,bands=forestLodBands(mobile);
    const [a,b]=bands.near,[c,d]=bands.far;
    assert.deepEqual(forestLodWeights(0,mobile,range),[1,0,0]);
    assert.deepEqual(forestLodWeights((a+b)/2,mobile,range),[.5,.5,0]);
    assert.deepEqual(forestLodWeights((c+d)/2,mobile,range),[0,.5,.5]);
    assert.deepEqual(forestLodWeights(range,mobile,range),[0,0,0]);
    for(let distance=0;distance<=range+2;distance+=.25){
      const weights=forestLodWeights(distance,mobile,range);
      assert.ok(weights.every(w=>w>=0&&w<=1));
      if(distance<range-10)assert.ok(Math.abs(weights.reduce((s,w)=>s+w,0)-1)<1e-8);
      // The GPU fades smoothly between CPU pool refreshes: all levels with
      // positive coverage must already exist for up to 2m of movement.
      for(const offset of [-1.99,0,1.99]){
        const levels=forestLodLevels(Math.max(0,distance+offset),mobile,range);
        weights.forEach((w,i)=>{if(w>0)assert.ok(levels.includes(i),[distance,offset,i]);});
      }
    }
  }
});

test("spruce atlas uses short varied needle strokes inside its original UV region",async()=>{
  const {spruceBoughStrokes}=await import("./forest-art.js");
  const strokes=spruceBoughStrokes();
  assert.deepEqual(strokes,spruceBoughStrokes());
  assert.ok(strokes.length>1000&&strokes.length<6000);
  const needles=strokes.filter(s=>s.kind==="needle");
  assert.ok(needles.length>1000);
  for(const s of strokes){
    assert.ok([s.x,s.y,s.a,s.b,s.width].every(Number.isFinite));
    assert.ok([s.x,s.a].every(x=>x>=6&&x<=505),s);
    assert.ok([s.y,s.b].every(y=>y>=6&&y<=375),s);
  }
  assert.ok(needles.every(s=>Math.hypot(s.a-s.x,s.b-s.y)<25));
  assert.ok(new Set(needles.map(s=>s.shade)).size>=5);
});
test("forest species have distinct crown geometry and bounded quality bands",async()=>{
 const {forestLodBands,forestLodLevels,forestLodWeights}=await import("./forest-art.js");
 const mean=v=>branchLayout(0,v).reduce((s,b)=>s+b.y,0)/branchLayout(0,v).length;
 assert.ok(mean(1)>mean(0)+.07);
 assert.ok(mean(2)>mean(0)+.03);
 for(const mobile of [true,false]){
  const low=forestLodBands(mobile,0),base=forestLodBands(mobile,1),high=forestLodBands(mobile,2);
  assert.ok(low.near[1]<base.near[1]&&base.near[1]<high.near[1]);
  for(const detail of [0,1,2])for(let d=0;d<60;d+=.25){
   const weights=forestLodWeights(d,mobile,72,detail);
   weights.forEach((w,i)=>{if(w>0)assert.ok(forestLodLevels(d+1.9,mobile,72,detail).includes(i));});
  }
 }
});
test("conservative view cone never drops an on-screen tree over rapid yaw/pitch and wide aspect",async()=>{
 const {forestViewCone,forestViewContains,forestViewChanged}=await import("./forest-art.js");
 const deg=Math.PI/180;
 for(const aspect of [1.4,2.16,3])for(const pitch of [0,.45,-.65,1.1]){
  const old=forestViewCone(.1,pitch,65*deg,aspect);
  // Source horizontal screen edges at any vertical screen position, expanded
  // to include angular drift, tree radius, and translation between refreshes.
  for(const yawDelta of [-.16,0,.16])for(const pitchDelta of [-.09,0,.09]){
   const angle=pitch+pitchDelta,v=Math.tan(65*deg/2);
   for(const sy of [-1,0,1])for(const sx of [-1,0,1]){
    const f=Math.cos(angle)-sy*v*Math.sin(angle);
    const bearing=.1+yawDelta+Math.atan2(sx*v*aspect,f);
    assert.ok(forestViewContains(old,Math.sin(bearing)*70,Math.cos(bearing)*70,70,10));
   }
  }
  assert.ok(forestViewContains(old,0,-9,9,10));
 }
 const view=forestViewCone(0,0,65*deg,2.16);
 assert.equal(forestViewContains(view,0,-70,70,8),false);
 assert.equal(forestViewChanged(view,forestViewCone(Math.PI*2-.005,0,65*deg,2.16)),false);
 assert.equal(forestViewChanged(view,forestViewCone(.26,0,65*deg,2.16)),true);
 assert.equal(forestViewChanged(view,forestViewCone(0,0,65*deg,2.2)),true);
});
test('mobile guard permits a larger coasting angle without dropping visible trees',async()=>{
 const {forestViewCone,forestViewContains,forestViewChanged}=await import('./forest-art.js');
 const deg=Math.PI/180;
 const view=forestViewCone(0,0,65*deg,2.16,1.5);
 assert.equal(forestViewChanged(view,forestViewCone(13*deg,0,65*deg,2.16,1.5)),false);
 assert.equal(forestViewChanged(view,forestViewCone(16*deg,0,65*deg,2.16,1.5)),true);
 for(const pitch of [0,.45,-.65])for(const yawDelta of [-.25,0,.25])for(const pitchDelta of [-.14,0,.14]){
  const anchor=forestViewCone(.1,pitch,65*deg,2.16,1.5),angle=pitch+pitchDelta,v=Math.tan(65*deg/2);
  for(const sy of [-1,0,1])for(const sx of [-1,0,1]){
   const f=Math.cos(angle)-sy*v*Math.sin(angle),bearing=.1+yawDelta+Math.atan2(sx*v*2.16,f);
   assert.ok(forestViewContains(anchor,Math.sin(bearing)*70,Math.cos(bearing)*70,70,10));
  }
 }
});
