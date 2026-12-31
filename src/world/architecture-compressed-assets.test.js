import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {architectureCompressedName,architectureTransfer} from './architecture-compressed-policy.js';
const root=new URL('../../assets/materials/architecture/',import.meta.url),compressed=new URL('ktx2/',root);
const manifest=JSON.parse(readFileSync(new URL('MANIFEST.json',compressed),'utf8'));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
test('30 audited compressed derivatives retain source checksums, KTX2 dimensions, mips and transfer semantics',()=>{
 assert.equal(manifest.length,30);
 assert.equal(new Set(manifest.map(x=>x.file)).size,30);
 for(const entry of manifest){
   const kind=entry.source.match(/-(color|normal|orm)\.jpg$/)?.[1];
   const name=entry.source.split('-')[0];
   assert.equal(entry.file,architectureCompressedName(name,kind));
   assert.equal(entry.transfer,architectureTransfer(kind));
   assert.equal(entry.sourceLicense,'CC0-1.0');
   assert.equal(hash(readFileSync(new URL(entry.source,root))),entry.sourceSha256);
   const bytes=readFileSync(new URL(entry.file,compressed));
   assert.equal(bytes.length,entry.bytes);
   assert.equal(hash(bytes),entry.sha256);
   assert.deepEqual([...bytes.subarray(0,12)],[0xab,0x4b,0x54,0x58,0x20,0x32,0x30,0xbb,0x0d,0x0a,0x1a,0x0a]);
   assert.equal(bytes.readUInt32LE(20),512);assert.equal(bytes.readUInt32LE(24),512);
   assert.equal(bytes.readUInt32LE(40),10);
   const descriptorOffset=bytes.readUInt32LE(48);
   const transfer=bytes[descriptorOffset+14];
   assert.equal(transfer,kind==='color'?2:1,entry.file+' transfer');
 }
});
