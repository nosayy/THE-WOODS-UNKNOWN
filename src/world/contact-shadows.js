import * as T from 'three';
import {contactShadowOpacity} from './visual-lighting.js';
// Two light-weight soft patches instead of a dynamic mobile shadow pass.
// Depth testing and the ground normal keep patches attached to existing terrain.
export function createActorContactShadows(scene,floorAt,actors){
 const size=48,pixels=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const r=Math.hypot((x+.5)/size*2-1,(y+.5)/size*2-1),i=4*(y*size+x);
  pixels[i]=pixels[i+1]=pixels[i+2]=0;
  pixels[i+3]=Math.round(255*Math.pow(Math.max(0,1-r*r),2.3));
 }
 const map=new T.DataTexture(pixels,size,size,T.RGBAFormat);
 map.magFilter=map.minFilter=T.LinearFilter; map.needsUpdate=true;
 const geometry=new T.PlaneGeometry(1,1);
 const patches=actors.map(({actor,width,length})=>{
  const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const mesh=new T.Mesh(geometry,material);
  mesh.name='actor-contact-shadow'; mesh.scale.set(width,length,1);mesh.visible=false;
  scene.add(mesh);return {actor,mesh};
 });
 const norm=new T.Vector3(),forward=new T.Vector3(0,0,1);
 return (listener,enabled)=>{
  for(const {actor,mesh} of patches){
   const {x,y,z}=actor.position;
   const floor=floorAt(x,z);
   const opacity=contactShadowOpacity({enabled,visible:actor.visible,distance:Math.hypot(listener.x-x,listener.z-z),height:y-floor});
   mesh.visible=opacity>.01&&Math.abs(listener.y-floor)<12;
   if(!mesh.visible)continue;
   const nx=(floorAt(x+.3,z)-floorAt(x-.3,z))/.6,nz=(floorAt(x,z+.3)-floorAt(x,z-.3))/.6;
   // Do not stretch it on discontinuities (bridge edges or a wall).
   if(Math.abs(nx)>1.3||Math.abs(nz)>1.3){mesh.visible=false;continue;}
   norm.set(-nx,1,-nz).normalize();
   mesh.quaternion.setFromUnitVectors(forward,norm);
   mesh.position.set(x,floor+.022,z);
   mesh.material.opacity=opacity;
  }
 };
}

// Shared soft contact decal for small props on existing support surfaces.
let propShadowGeometry,propShadowMaterial;
export function createPropContactShadow(width,depth,y=0){
 if(!propShadowMaterial){
  const size=32,pixels=new Uint8Array(size*size*4);
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const r=Math.hypot((i+.5)/size*2-1,(j+.5)/size*2-1);
   pixels[(j*size+i)*4+3]=Math.round(255*Math.pow(Math.max(0,1-r*r),2));
  }
  const map=new T.DataTexture(pixels,size,size,T.RGBAFormat);
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  propShadowGeometry=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  propShadowMaterial=new T.MeshBasicMaterial({map,transparent:true,opacity:.43,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 }
 const mesh=new T.Mesh(propShadowGeometry,propShadowMaterial);
 mesh.name="prop-contact-shadow";mesh.position.y=y;mesh.scale.set(width,1,depth);
 return mesh;
}
