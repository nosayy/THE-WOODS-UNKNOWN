import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldUseArchitectureCompression,architectureCompressedName,architectureTransfer} from './architecture-compressed-policy.js';
test('KTX2 only selected if the WebGL renderer supports a hardware compressed format',()=>{
 assert.equal(shouldUseArchitectureCompression(()=>false),false);
 assert.equal(shouldUseArchitectureCompression(n=>n==='WEBGL_compressed_texture_etc'),true);
 assert.equal(shouldUseArchitectureCompression(n=>n==='WEBGL_compressed_texture_astc'),true);
 assert.equal(shouldUseArchitectureCompression(n=>n==='WEBGL_compressed_texture_s3tc'),true);
});
test('architecture derivative names and transfer exactly match original map meaning',()=>{
 assert.equal(architectureCompressedName('boards','color'),'boards-color.ktx2');
 assert.equal(architectureCompressedName('boards','normal'),'boards-normal.ktx2');
 assert.equal(architectureTransfer('color'),'srgb');
 assert.equal(architectureTransfer('normal'),'linear');
 assert.equal(architectureTransfer('orm'),'linear');
 assert.throws(()=>architectureCompressedName('../escape','color'));
 assert.throws(()=>architectureCompressedName('boards','unknown'));
});
