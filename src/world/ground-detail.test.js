import test from "node:test";
import assert from "node:assert/strict";
import { distantIndices } from "./ground-detail.js";

test("distant terrain covers a whole chunk with upward faces and full-resolution borders", () => {
  const size = 48,
    row = size + 1;
  const ids = distantIndices();
  assert.equal(ids.length / 3, 720);
  const edges = new Map();
  let area = 0;
  for (let i = 0; i < ids.length; i += 3) {
    const [a, b, c] = ids.slice(i, i + 3);
    const x = (n) => n % row,
      z = (n) => Math.floor(n / row);
    const twice = (z(b) - z(a)) * (x(c) - x(a)) - (x(b) - x(a)) * (z(c) - z(a));
    assert.ok(twice > 0);
    area += twice / 2;
    for (const [u, v] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const key = Math.min(u, v) * row * row + Math.max(u, v);
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
  }
  assert.equal(area, size * size);
  let borders = 0;
  for (const [key, count] of edges) {
    if (count === 2) continue;
    assert.equal(count, 1);
    const u = Math.floor(key / (row * row)),
      v = key % (row * row);
    assert.ok(
      (v - u === 1 && (v < row || u >= size * row)) || (v - u === row && (u % row === 0 || u % row === size)),
    );
    borders++;
  }
  assert.equal(borders, size * 4);
});

import { outdoorSurfaceSample, outdoorTexels, terrainLayerWeights } from './ground-detail.js';
test('original exterior textures are deterministic seamless packed height fields and physically distinct',()=>{
  const kinds=['forest','trail','deck'];
  const buffers=kinds.map(k=>outdoorTexels(k,64));
  for(let n=0;n<kinds.length;n++){
    const kind=kinds[n],data=buffers[n];
    assert.equal(data.length,64*64*4);assert.deepEqual(data,outdoorTexels(kind,64));
    assert.ok(new Set(data.filter((_v,i)=>i%4===0)).size>18,'varied colour '+kind);
    assert.ok(new Set(data.filter((_v,i)=>i%4===3)).size>14,'varied height '+kind);
    for(const v of [.014,.132,.468,.771]){
      assert.deepEqual(outdoorSurfaceSample(kind,0,v),outdoorSurfaceSample(kind,1,v));
      assert.deepEqual(outdoorSurfaceSample(kind,v,0),outdoorSurfaceSample(kind,v,1));
    }
  }
  const average=d=>d.reduce((sum,v,i)=>sum+(i%4===0?v:0),0)/(64*64);
  assert.ok(average(buffers[1])>average(buffers[0])*1.2,'gravel is recognizable from soil');
  assert.notDeepEqual(buffers[0],buffers[1]);assert.notDeepEqual(buffers[1],buffers[2]);
});
test('terrain material follows the actual trail and bank distances, with bounded soft edges',()=>{
  const weights=(distance,pier,shore,x=0,z=0)=>terrainLayerWeights(distance,pier,shore,x,z);
  assert.ok(weights(0,90,90).trail>0.95);assert.equal(weights(5,90,90).trail,0);
  assert.ok(weights(90,.15,90).trail>0.95);assert.ok(weights(1.7,90,90).trail>0&&weights(1.7,90,90).trail<1);
  assert.ok(weights(90,90,.2).bank>0.5);assert.equal(weights(90,90,6).bank,0);
  for(let i=0;i<60;i++)for(const n of Object.values(weights(i/15,60-i,8-i*.15,i*1.3,-i*.36)))assert.ok(Number.isFinite(n)&&n>=0&&n<=1);
});

import {terrainMask,terrainIndices} from './ground-detail.js';
test('mixed terrain has full shared borders, no cracks, correct winding and bounded hysteresis',()=>{
 const mixed=terrainMask(46,-43);
 assert.ok(mixed>0&&mixed<65535);
 assert.equal(terrainMask(0,0),65535);
 assert.equal(terrainMask(-93,0),0);
 assert.ok(terrainMask(-93,0,65535)>0);
 for(const mask of [mixed,0,0x5555,0xa5a5,0xffff]){
  const ids=terrainIndices(mask),count=new Map();let area=0;
  for(let i=0;i<ids.length;i+=3){
   const a=ids[i],b=ids[i+1],c=ids[i+2];
   const x=n=>n%49,z=n=>Math.floor(n/49);
   const t=(z(b)-z(a))*(x(c)-x(a))-(x(b)-x(a))*(z(c)-z(a));
   assert.ok(t>0);area+=t;
   for(const [u,v] of [[a,b],[b,c],[c,a]]){
    const key=Math.min(u,v)*2401+Math.max(u,v);
    count.set(key,1+(count.get(key)??0));
   }
  }
  assert.equal(area,2*48*48);
  assert.equal([...count.values()].filter(n=>n===1).length,192);
  assert.ok([...count.values()].every(n=>n<=2));
 }
});
