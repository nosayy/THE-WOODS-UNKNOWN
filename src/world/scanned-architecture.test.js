import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../../assets/materials/architecture/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('SOURCE.json',root),'utf8'));
test('all architecture PBR scans are verified local 512px CC0 derivatives',()=>{
 assert.equal(manifest.length,10);assert.equal(new Set(manifest.map(x=>x.material)).size,10);
 for(const row of manifest){
  assert.equal(row.license,'CC0-1.0');assert.match(row.page,/^https:\/\/polyhaven\.com\/a\//);assert.equal(row.maps.length,3);
  for(const map of row.maps){
   assert.match(map.source,/^https:\/\/dl\.polyhaven\.org\//);assert.match(map.md5,/^[a-f0-9]{32}$/);assert.deepEqual(map.derivative.size,[512,512]);
   const bytes=readFileSync(new URL(map.file,root));assert.equal(bytes.length,map.derivative.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),map.derivative.sha256);
   assert.ok(bytes[0]===0xff&&bytes[1]===0xd8);
  }
 }
});
