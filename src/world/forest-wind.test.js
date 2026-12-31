import test from 'node:test';
import assert from 'node:assert/strict';
import {createForestWind,updateForestWind,forestWindStrength,applyForestWindShader} from './forest-wind.js';
test('rain wind strengthens gently and reduced motion is static',()=>{
 assert.ok(forestWindStrength(0,false)>0);
 assert.ok(forestWindStrength(1,false)>forestWindStrength(0,false));
 assert.equal(forestWindStrength(1,true),0);
 assert.equal(forestWindStrength(10,false),forestWindStrength(1,false));
 assert.equal(forestWindStrength(-3,false),forestWindStrength(0,false));
});
test('shared wind uniforms update every frame without rebuilding or mutating shader instances',()=>{
 const w=createForestWind(),time=w.woodsWindTime,strength=w.woodsWindStrength;
 updateForestWind(w,12,.8,false);
 assert.equal(w.woodsWindTime,time);assert.equal(w.woodsWindStrength,strength);
 assert.equal(time.value,12);assert.ok(strength.value>0);
 updateForestWind(w,13,1,true);assert.equal(strength.value,0);assert.equal(time.value,13);
});
test('shader applies only a vertex displacement with stationary root mask; two size profiles',()=>{
 const shader=()=>({uniforms:{},vertexShader:'#include <common>\nvoid main(){\n#include <begin_vertex>\n}',fragmentShader:'unchanged'});
 const w=createForestWind(),tree=shader(),plants=shader();
 applyForestWindShader(tree,w,'tree');applyForestWindShader(plants,w,'plant');
 assert.equal(tree.fragmentShader,'unchanged');assert.equal(plants.fragmentShader,'unchanged');
 for(const s of [tree,plants]){
  assert.match(s.vertexShader,/instanceMatrix\[3\]/);
  assert.match(s.vertexShader,/smoothstep\(/);
  assert.match(s.vertexShader,/woodsWindStrength/);
  assert.match(s.vertexShader,/transformed\.xz/);
  assert.equal(s.uniforms.woodsWindTime,w.woodsWindTime);
 }
 assert.notEqual(tree.vertexShader,plants.vertexShader);
});
