import test from 'node:test';
import assert from 'node:assert/strict';
import {createShoreField,sampleShoreField,visualWaterAt,shoreWaterHeight,shoreMeshCells} from './shore-render.js';
import {shoreDistance,terrain,wet,bridges,onBridge,blocked,floorAt} from './valley.js';
import {MAP_ROUTES} from './map-layout.js';
import {pixelToWorld} from './map-projection.js';
import {WATER_Y} from './water-layout.js';

test('one compact signed field follows the immutable wet trace at nine cross sections',()=>{
 const field=createShoreField(shoreDistance);let visualOnly=0,wetOnly=0;
 assert.equal(field.data.length,field.width*field.height);assert.ok(field.data.byteLength<4_000_000);
 const points=MAP_ROUTES.find(r=>r.id==='main-river').centerline.map(p=>pixelToWorld(p.x,p.y));
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],len=Math.hypot(b.x-a.x,b.z-a.z),nx=-(b.z-a.z)/len,nz=(b.x-a.x)/len;
  const x=(a.x+b.x)/2,z=(a.z+b.z)/2;
  for(let d=-10;d<=10;d+=.25){const px=x+nx*d,pz=z+nz*d,w=wet(px,pz),r=visualWaterAt(field,px,pz);visualOnly+=r&&!w;wetOnly+=w&&!r;}
 }
 assert.equal(visualOnly,0);assert.ok(wetOnly<=12,wetOnly);
 assert.ok(sampleShoreField(field,bridges[0].x,bridges[0].z)<-1.2);
});
test('water near edge conforms to physical ground while the channel is level and bridge traversal unchanged',()=>{
 assert.equal(shoreWaterHeight(-3,-1),WATER_Y);
 assert.ok(Math.abs(shoreWaterHeight(0,.35)-.35)<.012);
 assert.ok(Math.abs(shoreWaterHeight(0,-.8)+.8)<.012);
 for(const bridge of bridges){assert.ok(onBridge(bridge.x,bridge.z));assert.ok(!blocked(bridge.x,bridge.z));assert.equal(floorAt(bridge.x,bridge.z),.16);}
});
test('compact adaptive water cells refine the lip, not the deep interior',()=>{
 const dist=(x,z)=>Math.abs(z-3)-6;
 const cells=shoreMeshCells({x:0,z:-6,size:12},dist);
 assert.ok(cells.length>6&&cells.length<160,cells.length);
 assert.ok(cells.some(c=>c.size<=1.5));assert.ok(cells.some(c=>c.size>=3));
 assert.ok(cells.every(c=>[c.x,c.z,c.size].every(Number.isFinite)&&c.size>=1.5));
 assert.ok(cells.every(c=>dist(c.x+c.size/2,c.z+c.size/2)<=Math.SQRT2*c.size/2+.5));
});
