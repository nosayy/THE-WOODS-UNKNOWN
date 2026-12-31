import test from 'node:test';
import assert from 'node:assert/strict';
import {torchVertexData} from './scanned-torch-data.js';
import {readFileSync} from 'node:fs';
test('CC0 scan is an aligned low budget UV-preserving triangle stream',()=>{
 const bytes=Uint8Array.from(atob(torchVertexData),c=>c.charCodeAt(0));
 const f=new Float32Array(bytes.buffer);
 const manifest=JSON.parse(readFileSync(new URL('../../assets/models/viewmodel/TORCH-SOURCE.json',import.meta.url)));
 assert.equal(f.length/(8*3),manifest.triangles);
 assert.ok(manifest.triangles<1200);assert.equal(manifest.license,'CC0-1.0');
 const pos=[[],[],[]];
 for(let i=0;i<f.length;i+=8){
  for(let j=0;j<3;j++)pos[j].push(f[i+j]);
  assert.ok(f[i+6]>=0&&f[i+6]<.5&&f[i+7]>=0&&f[i+7]<.5);
  assert.ok(Math.abs(Math.hypot(f[i+3],f[i+4],f[i+5])-1)<.01);
 }
 assert.ok(Math.min(...pos[2])>-.19&&Math.max(...pos[2])<.10);
 assert.ok(Math.min(...pos[1])>=0&&Math.max(...pos[1])<.08);
});
