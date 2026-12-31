import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('original mobile researcher asset preserves nine clips and actual UV/PBR/soft skin data',()=>{
  const glb=readFileSync(new URL('../../assets/characters/researcher.glb',import.meta.url));
  assert.equal(glb.toString('ascii',0,4),'glTF');
  assert.equal(glb.readUInt32LE(4),2);
  assert.ok(glb.length<1_000_000);
  const bytes=glb.readUInt32LE(12);
  const data=JSON.parse(glb.toString('utf8',20,20+bytes));
  const binary=glb.subarray(28+bytes);
  assert.equal(data.skins[0].joints.length,17);
  assert.deepEqual(new Set(data.animations.map(a=>a.name)),new Set(['Idle','Walk','Run','CrouchIdle','CrouchWalk','Airborne','Downed','Interact','Revive']));
  assert.equal(data.images.length,3);
  assert.equal(data.textures.length,3);
  assert.ok(data.materials.some(m=>m.name==='Field jacket'&&m.normalTexture&&m.pbrMetallicRoughness.baseColorTexture&&m.pbrMetallicRoughness.metallicRoughnessTexture));
  assert.ok(data.materials.some(m=>m.name==='Iris and pupil'));
  const source=JSON.parse(readFileSync(new URL('../../tools/assets/researcher-face-cc0.json',import.meta.url),'utf8'));
  assert.equal(source.license,'CC0-1.0');
  assert.equal(source.source_sha256,'8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c');
  assert.equal(source.vertices.length,1634);
  assert.ok(source.vertices.every(([x,y,z])=>Math.abs(x)<.9&&y>=7.03&&y<=7.85&&z>=.65));
  let total=0,mixed=0;
  for(const primitive of data.meshes.flatMap(m=>m.primitives)){
    assert.ok('TEXCOORD_0' in primitive.attributes);
    assert.ok('COLOR_0' in primitive.attributes,'baked contact/tone shading exported');
    assert.ok('JOINTS_0' in primitive.attributes);
    const acc=data.accessors[primitive.attributes.WEIGHTS_0],view=data.bufferViews[acc.bufferView];
    assert.equal(acc.componentType,5126);
    for(let i=0;i<acc.count;i++){
      const offset=(view.byteOffset??0)+(acc.byteOffset??0)+i*(view.byteStride??16);
      const weights=Array.from({length:4},(_,j)=>binary.readFloatLE(offset+j*4));
      assert.ok(Math.abs(weights.reduce((a,b)=>a+b,0)-1)<1e-4);
      total++;
      if(weights.filter(w=>w>.001).length>1)mixed++;
    }
  }
  assert.ok(total>4000&&mixed>=480, {total,mixed});
});
