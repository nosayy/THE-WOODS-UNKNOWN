import test from 'node:test';
import assert from 'node:assert/strict';
import {createPredatorRenderDetail,createAssetReadiness} from './predator-render-detail.js';
test('distance hysteresis uses full geometry nearby and reduced mesh at long ranges',()=>{
 const detail=createPredatorRenderDetail();
 assert.equal(detail.select({distance:8,inFrustum:true}),"full");
 assert.equal(detail.select({distance:29,inFrustum:true}),"full");
 assert.equal(detail.select({distance:32,inFrustum:true}),"far");
 assert.equal(detail.select({distance:29,inFrustum:true}),"far");
 assert.equal(detail.select({distance:24,inFrustum:true}),"full");
 assert.equal(detail.select({distance:50,inFrustum:false}),"culled");
 assert.equal(detail.select({distance:15,inFrustum:true}),"full");
});
test('unknown positions and frustum cannot accidentally suppress an actor',()=>{
 const detail=createPredatorRenderDetail();
 assert.equal(detail.select({distance:NaN,inFrustum:true}),"full");
 assert.equal(detail.select({distance:50}),"far");
 assert.equal(detail.select({distance:0,inFrustum:false}),"full");
});
test('model gate stays pending until final asset success; no premature fallback',async()=>{
 let resolve;const gate=createAssetReadiness({load:()=>new Promise(r=>resolve=r),timeoutMs:1000});
 await Promise.resolve();
 assert.equal(gate.state,'loading');
 resolve({rig:true});
 assert.deepEqual(await gate.result,{state:'ready',asset:{rig:true}});
 assert.equal(gate.state,'ready');
});
test('a rejected or timed-out model permits fallback once; late success cannot swap rig',async()=>{
 const failed=createAssetReadiness({load:()=>Promise.reject(Error('broken')),timeoutMs:1000});
 assert.equal((await failed.result).state,'fallback');
 let resolve,deadline,disposed=null;
 const timed=createAssetReadiness({load:()=>new Promise(r=>resolve=r),setTimer:f=>(deadline=f,7),clearTimer:()=>{},onLateAsset:asset=>disposed=asset});
 await Promise.resolve();deadline();
 assert.equal((await timed.result).state,'fallback');
 resolve({late:true});await Promise.resolve();await Promise.resolve();
 assert.deepEqual(disposed,{late:true});
 assert.equal(timed.state,'fallback');
});
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PREDATOR_LOD,decodePredatorFarIndices} from './predator-lod-indices.js';
test('far topology is bound to the exact original rig and only uses existing vertices',()=>{
 const source=readFileSync(new URL('../../assets/entities/forest-predator-v4.glb',import.meta.url));
 assert.equal(createHash('sha256').update(source).digest('hex'),PREDATOR_LOD.sourceSha256);
 const indices=decodePredatorFarIndices();
 assert.equal(indices.length/3,PREDATOR_LOD.farTriangles);
 assert.ok(PREDATOR_LOD.farTriangles>=10000&&PREDATOR_LOD.farTriangles<15000);
 assert.ok(indices.every(i=>i<PREDATOR_LOD.vertexCount));
 assert.equal(PREDATOR_LOD.fullTriangles,49300);
});
import {predatorBeamTint} from './predator-render-detail.js';
test('material exposure rolloff only applies under a close bright flashlight beam',()=>{
 const at4={distance:4,beamDot:.999,intensity:138,visible:true};
 assert.ok(predatorBeamTint(at4)>.4&&predatorBeamTint(at4)<.65);
 assert.equal(predatorBeamTint({...at4,visible:false}),1);
 assert.equal(predatorBeamTint({...at4,distance:12}),1);
 assert.equal(predatorBeamTint({...at4,beamDot:.5}),1);
 assert.equal(predatorBeamTint({...at4,intensity:0}),1);
 assert.ok(predatorBeamTint({...at4,distance:8})>predatorBeamTint(at4));
 assert.ok(predatorBeamTint({...at4,intensity:40})>predatorBeamTint(at4));
 assert.equal(predatorBeamTint({...at4,distance:NaN}),1);
});
