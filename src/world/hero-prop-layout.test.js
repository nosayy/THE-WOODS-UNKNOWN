import test from 'node:test';
import assert from 'node:assert/strict';
import {HERO_ATLAS_TILES,heroUV,PROP_ENVELOPES,patchHeroIrradiance} from './hero-prop-layout.js';
test('each physical surface has an isolated UV tile and safe mip gutter',()=>{
 const ranges=Object.keys(HERO_ATLAS_TILES).map(key=>[heroUV(key,0,0),heroUV(key,1,1)]);
 for(const [a,b] of ranges)assert.ok(a[0]>=0&&a[1]>=0&&b[0]<=1&&b[1]<=1&&a[0]<b[0]&&a[1]<b[1]);
 for(let i=0;i<ranges.length;i++)for(let j=i+1;j<ranges.length;j++){
  const [a,b]=ranges[i],[c,d]=ranges[j];
  assert.ok(b[0]<c[0]||d[0]<a[0]||b[1]<c[1]||d[1]<a[1]);
 }
});
test('hero pickups preserve anchor bottom and credible adult hand scale',()=>{
 for(const [kind,m] of Object.entries(PROP_ENVELOPES)){
  assert.ok(m.width>0&&m.height>0&&m.depth>0&&m.scale>0,kind);
  assert.ok(m.width*m.scale<.6,kind);
  assert.ok(Math.abs((m.centerY-m.height/2)*m.scale-m.anchorBottom*m.scale)<1e-8,kind);
 }
 assert.equal(PROP_ENVELOPES.battery.anchorBottom,-.19);
 assert.equal(PROP_ENVELOPES.medkit.anchorBottom,-.19);
 assert.equal(PROP_ENVELOPES.recorder.anchorBottom,-.085);
});

test('hero material compression changes only direct reflected lobes, never ambient or game light',()=>{
 const source='vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;\nvec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;';
 const kit=patchHeroIrradiance(source,true),world=patchHeroIrradiance(source,false);
 assert.match(kit,/0\.24/);assert.match(world,/1\.05/);
 for(const shader of [kit,world]){
  assert.match(shader,/directDiffuse \* heroDiffuseGain \+ reflectedLight.indirectDiffuse/);
  assert.match(shader,/directSpecular \* heroSpecularGain \+ reflectedLight.indirectSpecular/);
 }
 assert.equal(patchHeroIrradiance('unrelated fragment'), 'unrelated fragment');
});
