import test from 'node:test';
import assert from 'node:assert/strict';
import {weatheredRockPoint} from './landscape-art.js';
test('rock deformation bounded within existing unit radius and not a uniform scale',()=>{
 let values=[];
 for(let i=0;i<30;i++){
 const y=-1+2*i/29, a=i*2.399, r=Math.sqrt(1-y*y),p=[Math.cos(a)*r,y,Math.sin(a)*r];
 const q=weatheredRockPoint(...p);
 assert.deepEqual(q,weatheredRockPoint(...p));
 assert.ok(Math.hypot(...q)<=1.00001);
 values.push(Math.hypot(...q));
 }
 assert.ok(Math.max(...values)-Math.min(...values)>.15);
});
