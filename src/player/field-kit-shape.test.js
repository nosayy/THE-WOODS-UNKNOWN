import test from 'node:test';
import assert from 'node:assert/strict';
import {sleeveSection} from './field-kit-shape.js';
test('forearm taper and folds stay bounded and smoothly asymmetric',()=>{
  let max=0;
  for(let i=0;i<32;i++) for(let j=0;j<24;j++){
    const a=2*Math.PI*j/24,t=i/32;
    const [x,y,z]=sleeveSection(t,a);
    assert.ok(Math.hypot(x,z)>.03&&Math.hypot(x,z)<.09);
    assert.equal(y,t);
    const [xx,,zz]=sleeveSection(t+.01,a);
    max=Math.max(max,Math.hypot(x-xx,z-zz));
  }
  assert.ok(max>.001&&max<.006);
  const radius=(t,a)=>Math.hypot(...sleeveSection(t,a).filter((_,i)=>i!==1));
  assert.ok(radius(0,0)>radius(1,0));
  assert.notEqual(radius(.8,0),radius(.8,Math.PI));
});
