import * as T from 'three';
import {strataTexels} from './cave-strata-data.js';
import {geologicalSection,portalApronPoint} from './structural-art-data.js';
import {applyMatteHighlights} from './matte-material.js';
import {structuralPbrTextures} from './architecture-materials.js';
const cache=new Map();
export function strataMaterial(kind='cave',options={}){
 if(!cache.has(kind)){
  cache.set(kind,structuralPbrTextures(strataTexels(kind,256),.60));
 }
 return applyMatteHighlights(new T.MeshStandardMaterial({...cache.get(kind),color:0xffffff,roughness:1,normalScale:new T.Vector2(.60,.60),...options}));
}
function surface(rows,columns,point,texturePoint,tint){
 const p=[],uv=[],colors=[],indices=[];
 for(let i=0;i<=rows;i++)for(let j=0;j<=columns;j++){
  const u=i/rows,v=j/columns,xyz=point(u,v);p.push(...xyz);uv.push(...texturePoint(u,v,xyz));colors.push(...tint(u,v,xyz));
  if(i&&j){const k=i*(columns+1)+j,prev=k-columns-1;indices.push(prev-1,k-1,k,prev-1,k,prev);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
// Connected weathering surface around the existing portal. Inner ring is
// precisely the tunnel front, outer ring joins the full rock mass/flanks.
// This replaces fabricated-looking piles of separately scaled polyhedra.
export function createPortalMass(mine=false,shadow=false){
 const root=new T.Group();root.name='continuous-geological-portal';
 const style=mine?'mine':'cave',material=strataMaterial(style,{side:T.DoubleSide,vertexColors:true});
 const face=surface(7,32,(t,v)=>{
  const a=v*Math.PI,outer=portalApronPoint(a,t,mine),ideal=portalApronPoint(a,0,mine),inner=geologicalSection(0,a,2.38,3.98,false,style);
  const strata=.25*Math.sin(t*21+a*3)*Math.sin(Math.PI*t)*Math.sin(a)**.65;
  return [outer[0]+(inner[0]-ideal[0])*(1-t),outer[1]+(inner[1]-ideal[1])*(1-t),outer[2]-.07*(1-t)+strata];
 },(u,v,p)=>[p[0]/2.55,p[1]/2.25],(t,v,p)=>{
  const k=.74+.075*Math.sin(v*31+t*10)+.11*t+(p[1]>.6?.08:0);
  return shadow?[k*.87,k*.94,k*.89]:mine?[k*1.02,k*.96,k*.85]:[k,k,k*.93];
 });
 root.add(new T.Mesh(face,material));
 const body=surface(20,32,(t,v)=>{
  const a=v*Math.PI,front=portalApronPoint(a,1,mine),d=t*12.7;
  const spread=1+.09*Math.sin(d*.72)*Math.sin(Math.PI*t)+.028*Math.sin(a*7+d*2.7)*Math.sin(Math.PI*t);
  const crown=.35*Math.sin(d*.63)*Math.sin(Math.PI*t)+.16*Math.sin(d*1.85+a*4)*Math.sin(Math.PI*t);
  return [front[0]*spread,front[1]+crown*Math.sin(a),front[2]-d];
 },(u,v,p)=>[u*12.7/2.55,v*15/2.3],(t,v,p)=>{
  const shade=.78+.12*Math.sin(v*27+t*13)+.08*Math.sin(t*31)*Math.sin(v*Math.PI);
  return shadow?[shade*.87,shade*.94,shade*.89]:mine?[shade,shade*.96,shade*.86]:[shade,shade,shade*.92];
 });
 root.add(new T.Mesh(body,material));
 return root;
}
// Sparse uneven shallow chips, not regular jewel-like gemstones. Unit shape
// remains bounded for the decorative gravel only; never used for collision.
export function sedimentChipGeometry(){
 const g=new T.IcosahedronGeometry(1,0),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=.89+.10*Math.sin(x*11+y*7-z*6);
  p.setXYZ(i,x*r+.12*y,y*.77*r,z*r);
 }
 g.computeVertexNormals();return g;
}
export function dampPatchGeometry(){
 const p=[0,0,0],uv=[.5,.5],idx=[];for(let i=0;i<18;i++){
  const a=i/18*Math.PI*2,r=.82+.13*Math.sin(i*2.63)+.04*Math.sin(i*6.14),x=Math.cos(a)*r,z=Math.sin(a)*r;
  p.push(x,0,z);uv.push(x*.5+.5,z*.5+.5);
 }
 for(let i=0;i<18;i++)idx.push(0,1+(i+1)%18,1+i);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
