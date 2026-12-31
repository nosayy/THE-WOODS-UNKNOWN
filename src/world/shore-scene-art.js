import * as T from 'three';
import {shoreSceneLayout} from './shore-scene-layout.js';
import {scannedRockGeometries,scannedRockMaterial} from './rock-scan.js';

// Curved ribbons with fold ridge, papery leaves, blunt seed clusters on reed
// stems. The dense edge is irregular, but does not expand the walkable bank.
function sedgeGeometry(tall, detail){
 const vertices=[],colors=[];
 const tri=(a,b,c,color)=>{vertices.push(...a,...b,...c);for(let n=0;n<3;n++)colors.push(...color);};
 const col=new T.Color();
 for(let i=0;i<(detail?9:5);i++){
  const angle=i*2.399,dx=Math.cos(angle),dz=Math.sin(angle),h=(tall?.95:.48)+.22*Math.sin(i*12.23)**2,r=tall?.19:.51;
  const point=(t,side)=>{const w=(tall?.038:.065)*Math.sin(Math.PI*t)+.014*(1-t);return [dx*(.05+r*t*t)-dz*side*w,h*(t-(tall?0:.19)*t*t)+.012*(side===0?1:0),dz*(.05+r*t*t)+dx*side*w];};
  col.set(tall?(i%3===0?0x998253:0x877b4b):(i%3===0?0x747747:0x647344));const c=[col.r,col.g,col.b],back=c.map(v=>v*.76);
  const steps=detail?4:2;
  for(let n=0;n<steps;n++){
   const a=n/steps,b=(n+1)/steps;
   for(const side of [-1,1]){tri(point(a,0),point(a,side),point(b,side),side===1?c:back);tri(point(a,0),point(b,side),point(b,0),side===1?c:back);}
  }
  if(tall&&i%3===0){
   const [x,y,z]=point(1,0),a=.025,b=.15;col.set(0x756047);
   for(let j=0;j<(detail?5:3);j++){const n=detail?5:3,t=j*2*Math.PI/n,t1=(j+1)*2*Math.PI/n;tri([x+Math.cos(t)*a,y-b,z+Math.sin(t)*a],[x+Math.cos(t1)*a,y-b,z+Math.sin(t1)*a],[x,y+.035,z],[col.r,col.g,col.b]);}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();return g;
}
export function createShoreScene(scene,environment,woodMaterial,rockMaterial=scannedRockMaterial()){
 const rows=shoreSceneLayout(environment),patches=new Map(),tmp=new T.Object3D(),color=new T.Color();
 const high={reed:sedgeGeometry(true,true),sedge:sedgeGeometry(false,true),stone:scannedRockGeometries('stone4')[1],timber:new T.CylinderGeometry(.40,.54,1,9,2)};
 const low={reed:sedgeGeometry(true,false),sedge:sedgeGeometry(false,false),stone:scannedRockGeometries('stone4')[2],timber:new T.CylinderGeometry(.4,.54,1,6)};
 const plants=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92});
 const mats={reed:plants,sedge:plants,stone:rockMaterial,timber:woodMaterial};
 for(const row of rows){
  const key=[Math.floor(row.x/22),Math.floor(row.z/22),row.kind].join(':');
  if(!patches.has(key))patches.set(key,[]);
  patches.get(key).push(row);
 }
 const meshRows=[];
 for(const items of patches.values()){
  const kind=items[0].kind,mesh=new T.InstancedMesh(low[kind],mats[kind],items.length);
  mesh.name='shore-'+kind;
  items.forEach((p,i)=>{
   const s=p.size;tmp.position.set(p.x,p.y,p.z);tmp.rotation.set(0,p.yaw,0,'YXZ');
   if(kind==='timber'){tmp.position.y+=.10;tmp.rotation.z=1.48;tmp.scale.set(.19+s*.08,s,.20+s*.07);color.set(0x998570);}
   else if(kind==='stone'){tmp.scale.set(s,.23+s*.25,s*.76);color.set(p.identity==='silent'?0xb1b5b1:p.identity==='west'?0x999780:0xaab0a0);}
   else{tmp.scale.set(.96+s*.42,s,.88+s*.34);color.set(p.variant>.5?0xffffff:0xd9d3ba);}
   tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix);mesh.setColorAt(i,color);
  });
  mesh.computeBoundingSphere();mesh.receiveShadow=kind==='stone'||kind==='timber';mesh.visible=false;
  scene.add(mesh);meshRows.push({kind,mesh});
 }
 return {rows,update(x,z,detail,deck){
  for(const {kind,mesh} of meshRows){const sphere=mesh.boundingSphere,dist=Math.max(0,Math.hypot(x-sphere.center.x,z-sphere.center.z)-sphere.radius);
   mesh.visible=z<400&&dist<(detail===2?48:detail===1?32:22)+(deck?18:0);
   if(mesh.visible)mesh.geometry=dist<(detail===2?17:detail===1?9:0)?high[kind]:low[kind];
  }
 }};
}
