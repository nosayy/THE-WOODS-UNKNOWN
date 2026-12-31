import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const path=new URL('../../assets/entities/forest-predator-v4.glb',import.meta.url);
const file=readFileSync(path);
const jlen=file.readUInt32LE(12);
const json=JSON.parse(file.toString('utf8',20,20+jlen));
const bin=file.subarray(28+jlen);
const required={Idle:120,Walk:31,Run:19,Attack:84,Death:89,Listen:60,Search:90,Roar:72,Stagger:36,Retreat:42,Crawl:60,TurnLeft:24,TurnRight:24,Pounce:60};
function accessorData(i){
  const a=json.accessors[i],v=json.bufferViews[a.bufferView];const n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];const size={5121:1,5123:2,5125:4,5126:4}[a.componentType];const off=(v.byteOffset??0)+(a.byteOffset??0);const stride=v.byteStride??n*size;
  return Array.from({length:a.count},(_,j)=>Array.from({length:n},(_,k)=>{
    const at=off+j*stride+k*size;return a.componentType===5121?bin.readUInt8(at):a.componentType===5123?bin.readUInt16LE(at):a.componentType===5125?bin.readUInt32LE(at):bin.readFloatLE(at);
  }));
}
test('isolated predator GLB is embedded glTF 2.0 with one mobile skin and 49,300 triangles',()=>{
  assert.equal(file.toString('ascii',0,4),'glTF');assert.equal(file.readUInt32LE(4),2);assert.equal(file.readUInt32LE(8),file.length);
  assert.equal(json.meshes.length,1);assert.equal(json.meshes[0].primitives.length,1);assert.equal(json.materials.length,1);assert.equal(json.skins.length,1);assert.equal(json.skins[0].joints.length,51);
  const p=json.meshes[0].primitives[0],attrs=p.attributes;
  assert.equal(json.accessors[p.indices].count/3,49300);
  assert.ok(!attrs.JOINTS_1&&!attrs.WEIGHTS_1&&attrs.NORMAL!==undefined&&attrs.TEXCOORD_0!==undefined&&attrs.TANGENT!==undefined);
  assert.equal(json.accessors[attrs.WEIGHTS_0].type,'VEC4');assert.equal(json.accessors[attrs.WEIGHTS_0].normalized,true);
  for(const w of accessorData(attrs.WEIGHTS_0))assert.equal(w.reduce((s,x)=>s+x,0),65535);
  for(const j of accessorData(attrs.JOINTS_0))assert.ok(j.every(x=>x>=0&&x<51));
  const box=json.accessors[attrs.POSITION];assert.ok(Math.abs(box.max[1]-1.9)<1e-5&&Math.abs(box.min[1])<1e-5);
  assert.ok(file.length<15_000_000);
});
test('all 14 actions retain exact authored frame counts and fixed Root',()=>{
  assert.deepEqual(json.animations.map(x=>x.name).sort(),Object.keys(required).sort());
  const root=json.nodes.findIndex(n=>n.name==='Root');assert.ok(root>=0);
  for(const a of json.animations){
    const duration=Math.max(...a.samplers.map(s=>json.accessors[s.input].max[0]));
    assert.ok(Math.abs(duration-required[a.name]/30)<1e-5,a.name);
    for(const c of a.channels.filter(c=>c.target.node===root)){
      const keys=accessorData(a.samplers[c.sampler].output);const f=keys[0];
      assert.ok(keys.every(k=>k.every((v,i)=>Math.abs(v-f[i])<1e-6)),a.name+': '+c.target.path);
    }
  }
});
test('one material embeds base color, tangent normal, combined roughness/AO and eye emission',()=>{
  const m=json.materials[0];assert.ok(m.pbrMetallicRoughness.baseColorTexture&&m.normalTexture&&m.emissiveTexture);
  assert.equal(m.occlusionTexture.index,m.pbrMetallicRoughness.metallicRoughnessTexture.index);
  assert.equal(json.images.length,4);assert.ok(json.images.every(i=>i.bufferView!==undefined&&!i.uri));
  assert.ok(json.extensionsRequired.includes('EXT_texture_webp'));assert.ok(json.extensionsUsed.includes('KHR_materials_emissive_strength'));
});
test('predator test maps only its own loader and separate save database',()=>{
  const testPage=readFileSync(new URL('../../predator-test.html',import.meta.url),'utf8');
  const normalPage=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
  assert.equal(JSON.parse(testPage.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports["./src/entities/entity-model.js"],"./src/entities/entity-model-predator.js");
  assert.equal(JSON.parse(testPage.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports["./src/persistence/save-system.js"],"./src/persistence/save-system-predator-test.js");
  assert.doesNotMatch(normalPage,/entity-model-predator/);
  const original=readFileSync(new URL('../persistence/save-system.js',import.meta.url),'utf8');
  const variant=readFileSync(new URL('../persistence/save-system-predator-test.js',import.meta.url),'utf8');
  assert.equal(variant,original.replace('the-woods-unknown-saves','the-woods-unknown-predator-v4-test-saves'));
  assert.match(original,/createSaveRepository\(DATABASE_NAME\)/);
  assert.match(variant,/createSaveRepository\(DATABASE_NAME\)/);
  assert.match(original,/from '\.\/save-core\.js'/);
});

test('production loader selects predator with legacy fallback and original save database intact',()=>{
 const loader=readFileSync(new URL('./entity-model.js',import.meta.url),'utf8');
 assert.match(loader,/loadForestEntityModel as loadPredator/);
 assert.match(loader,/return await loadPredator\(\)/);
 assert.match(loader,/return loadLegacyForestEntityModel\(\)/);
 const original=readFileSync(new URL('../persistence/save-system.js',import.meta.url),'utf8');
 assert.match(original,/the-woods-unknown-saves/);
 assert.doesNotMatch(original,/predator-v4-test-saves/);
});
