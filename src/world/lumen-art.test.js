import test from "node:test";
import assert from "node:assert/strict";
import { facilityTexels, facilityLighting } from "./lumen-art-data.js";
test("weathered facility tiles are deterministic, opaque and tile at the seams",()=>{
  for(const kind of ["concrete","floor","steel"]){
    const size=64,a=facilityTexels(kind,size),b=facilityTexels(kind,size);
    assert.deepEqual(a,b);assert.equal(a.length,size*size*4);
    assert.ok(new Set(a.filter((_,i)=>i%4===0)).size>15);
    for(let i=0;i<size;i++){
      assert.equal(a[(i*size)*4],a[(i*size+size-1)*4]);
      assert.equal(a[i*4],a[((size-1)*size+i)*4]);
      assert.equal(a[i*4+3],255);
    }
  }
  assert.notDeepEqual(facilityTexels("concrete",64),facilityTexels("steel",64));
});
test("emergency and restored circuits have clearly different, bounded illumination",()=>{
  const off=facilityLighting(false),on=facilityLighting(true);
  assert.ok(off.intensity>0 && on.intensity>off.intensity*2 && on.intensity<=12);
  assert.notEqual(off.color,on.color);
  assert.notEqual(off.panel,on.panel);
  assert.equal(facilityLighting(true).intensity,on.intensity);
});
test("near-field torch response protects close surfaces without dimming distant targets",async()=>{
  const { torchNearFactor }=await import("./lumen-art-data.js");
  assert.ok(torchNearFactor(.5)<.12);
  assert.ok(torchNearFactor(1)<.25);
  assert.ok(torchNearFactor(1.7)>torchNearFactor(1));
  assert.equal(torchNearFactor(3),1);
  assert.equal(torchNearFactor(Infinity),1);
});

test('facility role labels identify evacuation, service and scientific spaces without inventing interaction IDs',async()=>{
 const {FACILITY_MARKINGS,LUMEN_MODULE_MARK}=await import('./lumen-art-data.js');
 assert.equal(LUMEN_MODULE_MARK,'M-07');
 const labels=Object.values(FACILITY_MARKINGS);
 assert.equal(new Set(labels.map(x=>x[0])).size,labels.length);
 assert.match(FACILITY_MARKINGS.evacuation[0],/EVAKUÁCIA/);
 assert.match(FACILITY_MARKINGS.service[0],/SERVIS/);
 assert.match(FACILITY_MARKINGS.observation[0],/OBSERVÁCIA/);
 assert.match(FACILITY_MARKINGS.archive[0],/ARCHÍV/);
});
test('module visual state never duplicates a cartridge and indicates mounted separately from powered',async()=>{
 const {lumenHardwareVisual}=await import('./lumen-art-data.js');
 const untouched=lumenHardwareVisual({moduleRecovered:false,moduleMounted:false});
 const inventory=lumenHardwareVisual({moduleRecovered:true,moduleMounted:false});
 const inserted=lumenHardwareVisual({moduleRecovered:true,moduleMounted:true,powered:false,route:'quiet'});
 const powered=lumenHardwareVisual({moduleRecovered:true,moduleMounted:true,powered:true,route:'quiet'});
 assert.deepEqual([untouched.loose,untouched.mounted],[true,false]);
 assert.deepEqual([inventory.loose,inventory.mounted],[false,false]);
 assert.deepEqual([inserted.loose,inserted.mounted],[false,true]);
 assert.notEqual(inserted.socketLamp,untouched.socketLamp);
 assert.equal(inserted.socketLamp,powered.socketLamp);
 assert.equal(inserted.quietLamp,powered.quietLamp);
 assert.notEqual(inserted.quietLamp,inserted.brightLamp);
});

test('photographed aggregate retains the authored facility macro contrast and contributes physical relief',async()=>{
 const {facilityPbrTexels,combineFacilityScan}=await import('./lumen-art-data.js');
 const size=32,base=facilityPbrTexels('concrete',size),a=new Uint8Array(size*size*4),n=new Uint8Array(a.length),orm=new Uint8Array(a.length);
 for(let i=0;i<a.length;i+=4){const v=i%20?160:65;a.set([v,v,v,255],i);n.set([i%16?135:96,120,254,255],i);orm.set([170,210,0,255],i);}
 const result=combineFacilityScan(base,{albedo:a,normal:n,orm},'concrete');
 assert.notDeepEqual(result.albedo,base.albedo);assert.notDeepEqual(result.normal,base.normal);assert.ok(result.normal.every((x,i)=>i%4!==2||x>=128));
 assert.ok(new Set(result.albedo.filter((_,i)=>i%4===0)).size>40);
});
