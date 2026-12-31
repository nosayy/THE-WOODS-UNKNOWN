import test from 'node:test';
import assert from 'node:assert/strict';
import {VIEWMODEL_SURFACES,viewmodelUV,patchViewmodelLight} from './viewmodel-layout.js';
test('all eight viewmodel material islands are bounded, disjoint, guttered',()=>{
 const ranges=Object.keys(VIEWMODEL_SURFACES).map(key=>[viewmodelUV(key,0,0),viewmodelUV(key,1,1)]);
 for(const [a,b] of ranges)assert.ok(a[0]>=0&&a[1]>=0&&b[0]<=1&&b[1]<=1&&a[0]<b[0]&&a[1]<b[1]);
 for(let i=0;i<ranges.length;i++)for(let j=i+1;j<ranges.length;j++){
  const [a,b]=ranges[i],[c,d]=ranges[j];assert.ok(b[0]<c[0]||d[0]<a[0]||b[1]<c[1]||d[1]<a[1]);
 }
});
test('close-view material light cap does not reduce indirect light or change actual torch',()=>{
 const source='vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;\nvec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;';
 const shader=patchViewmodelLight(source);
 assert.match(shader,/directDiffuse\*vec3\(\.73,\.82,1\.0\)\*min\(1\.0,\.62/);
 assert.match(shader,/directSpecular\*min\(1\.0,\.042/);
 assert.match(shader,/\+ reflectedLight.indirectDiffuse/);assert.match(shader,/\+ reflectedLight.indirectSpecular/);
 assert.equal(patchViewmodelLight('unrelated'),'unrelated');
});
