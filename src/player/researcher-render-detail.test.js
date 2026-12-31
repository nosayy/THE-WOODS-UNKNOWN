import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createResearcherRenderDetail} from './researcher-render-detail.js';
import {RESEARCHER_LOD,decodeResearcherFarIndices} from './researcher-lod-indices.js';

test('researcher LOD hysteresis avoids reversible threshold jitter and resets invalid inputs',()=>{
 const d=createResearcherRenderDetail();
 assert.equal(d.select({distance:12}),'full');
 assert.equal(d.select({distance:18}),'full');
 assert.equal(d.select({distance:23.9}),'full');
 assert.equal(d.select({distance:24}),'far');
 assert.equal(d.select({distance:21}),'far');
 assert.equal(d.select({distance:18}),'full');
 assert.equal(d.select({distance:20,limitedVisibility:true}),'far');
 assert.equal(d.select({distance:18,low:true}),'far');
 assert.equal(d.select({distance:16,low:true}),'full');
 assert.equal(d.select({distance:20,low:true}),'far');
 assert.equal(d.select({distance:NaN}),'full');
});
test('index-only researcher LOD matches exact V3 binary, preserves every primitive and keeps torch full',()=>{
 const file=readFileSync(new URL('../../assets/characters/researcher.glb',import.meta.url));
 assert.equal(createHash('sha256').update(file).digest('hex'),RESEARCHER_LOD.sourceSha256);
 const length=file.readUInt32LE(12),doc=JSON.parse(file.toString('utf8',20,20+length));
 const primitives=doc.meshes[0].primitives;
 assert.equal(primitives.length,RESEARCHER_LOD.entries.length);
 for(const p of primitives){
  const name=doc.materials[p.material].name,entry=RESEARCHER_LOD.entries.find(e=>e.name===name);
  assert.ok(entry);
  assert.equal(entry.fullTriangles*3,doc.accessors[p.indices].count);
  assert.equal(entry.vertexCount,doc.accessors[p.attributes.POSITION].count);
  if(entry.changed){
   const indices=decodeResearcherFarIndices(name);
   assert.equal(indices.length,entry.farTriangles*3);
   assert.ok(indices.every(i=>i<entry.vertexCount));
   for(let i=0;i<indices.length;i+=3)assert.equal(new Set(indices.subarray(i,i+3)).size,3);
  }else{
   assert.equal(decodeResearcherFarIndices(name),null);
   assert.equal(entry.fullTriangles,entry.farTriangles);
  }
  assert.ok(entry.farTriangles>0);
 }
 assert.equal(RESEARCHER_LOD.fullTriangles,9788);
 assert.ok(RESEARCHER_LOD.farTriangles<RESEARCHER_LOD.fullTriangles*.6);
 for(const name of ['Torch lens','Buckles and torch'])assert.equal(RESEARCHER_LOD.entries.find(e=>e.name===name).changed,false);
});
