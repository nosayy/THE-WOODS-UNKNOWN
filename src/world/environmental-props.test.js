import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const root=new URL("../../assets/environment/cc0-camp/",import.meta.url);
const manifest=JSON.parse(readFileSync(new URL("manifest.json",root)));
test("nine licensed real furnishings fit the mobile asset budget",()=>{
  assert.equal(Object.keys(manifest).length,9);
  let bytes=0,triangles=0;
  for(const [id,entry] of Object.entries(manifest)){
    const glb=readFileSync(new URL(id+".glb",root));
    assert.equal(glb.toString("utf8",0,4),"glTF");
    assert.equal(glb.readUInt32LE(4),2);
    const json=JSON.parse(glb.toString("utf8",20,20+glb.readUInt32LE(12)));
    const tris=json.meshes.flatMap(m=>m.primitives).reduce((sum,p)=>sum+json.accessors[p.indices].count/3,0);
    assert.equal(tris,entry.triangles);
    assert.equal(glb.length,entry.bytes);
    assert.equal(entry.license,"CC0-1.0");
    assert.ok(entry.page.startsWith("https://polyhaven.com/a/"));
    assert.ok(Object.keys(entry.source.info.authors).length>0);
    assert.ok(json.images.length>=2);
    assert.ok(json.materials.every(m=>m.pbrMetallicRoughness.baseColorTexture));
    assert.ok(entry.dimensions_m.every(x=>Number.isFinite(x)&&x>0));
    triangles+=tris;bytes+=glb.length;
  }
  assert.ok(triangles<12000); assert.ok(bytes<2500000);
});
