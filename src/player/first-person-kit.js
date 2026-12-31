import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Single batched viewmodel: tailored sleeve, glove, thumb and compact field
// torch. It is presentation-only, never an additional light or collision shape.
export function createFirstPersonKit(){
  const group=new THREE.Group();group.name='field-kit-viewmodel';
  const parts=[];
  function part(geometry,color,position,rotation=[0,0,0],scale=[1,1,1]){
    const matrix=new THREE.Matrix4().compose(new THREE.Vector3(...position),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),new THREE.Vector3(...scale));
    geometry.applyMatrix4(matrix);
    if(geometry.index){const expanded=geometry.toNonIndexed();geometry.dispose();geometry=expanded;}
    const v=geometry.attributes.position.count, c=new Float32Array(v*3),rgb=new THREE.Color(color), normals=geometry.attributes.normal;
    // Bake a modest diffuse falloff for first-person presentation; the
    // headlamp's high near intensity must not bleach its own grip.
    for(let i=0;i<v;i++){
      const shade=Math.max(.43,Math.min(1,.70+.24*normals.getY(i)-.12*normals.getZ(i)+.08*normals.getX(i)));
      c[i*3]=rgb.r*shade;c[i*3+1]=rgb.g*shade;c[i*3+2]=rgb.b*shade;
    }
    geometry.setAttribute('color',new THREE.BufferAttribute(c,3));
    parts.push(geometry);
  }
  const ell=()=>new THREE.SphereGeometry(1,10,7);
  const sleeve=new THREE.LatheGeometry([
    new THREE.Vector2(.055,-.15),new THREE.Vector2(.067,-.12),new THREE.Vector2(.063,-.055),
    new THREE.Vector2(.053,.06),new THREE.Vector2(.047,.105),new THREE.Vector2(.045,.15)
  ],12);
  part(sleeve,0x4e5e49,[.10,-.125,.075],[.58,0,-.55]);
  part(ell(),0x323d38,[.012,-.013,.028],[.3,.22,.35],[.053,.066,.079]);
  part(ell(),0x36413b,[-.031,.015,.013],[.1,0,-.35],[.020,.044,.036]);
  for(let i=0;i<4;i++)part(ell(),0x28322f,[.026,-.008,-.03+i*.021],[0,0,.4],[.027,.023,.013]);
  const torch=new THREE.LatheGeometry([
    new THREE.Vector2(0,-.143),new THREE.Vector2(.036,-.143),new THREE.Vector2(.039,-.125),
    new THREE.Vector2(.032,-.10),new THREE.Vector2(.032,.05),new THREE.Vector2(.042,.067),
    new THREE.Vector2(.049,.095),new THREE.Vector2(.049,.121),new THREE.Vector2(.037,.135),new THREE.Vector2(0,.135)
  ],14);
  part(torch,0x3c4742,[0,.037,-.047],[Math.PI/2,0,0]);
  for(const z of [-.055,-.075,-.095,-.115]){
    part(new THREE.CylinderGeometry(.034,.034,.007,12),0x212b26,[0,.037,z],[Math.PI/2,0,0]);
  }
  part(new THREE.CylinderGeometry(.050,.050,.009,14),0x66736b,[0,.037,-.168],[Math.PI/2,0,0]);
  part(new THREE.CylinderGeometry(.036,.036,.012,14),0x99a79b,[0,.037,-.178],[Math.PI/2,0,0]);
  part(ell(),0x282e2b,[0,.069,-.01],[0,0,0],[.015,.009,.023]);
  const geometry=mergeGeometries(parts,false);
  for(const p of parts)p.dispose();
  const material=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=false;mesh.receiveShadow=false;
  group.add(mesh);group.visible=false;
  let gait=0;
  function update(delta,{active=false,flashlight=true,speed=0,crouching=false,reducedMotion=false,aspect=1.8}={}){
    group.visible=active;
    if(!active)return;
    const movement=Math.min(1,Math.max(0,Number(speed)||0)/6.1);
    if(!reducedMotion)gait+=Math.min(.1,Math.max(0,delta||0))*(2.5+movement*9);
    const bob=reducedMotion?0:Math.sin(gait)*.008*movement;
    // Keep the entire kit in the lower-right safe edge, away from objectives
    // and interaction target; no view sway when reduced motion is enabled.
    group.position.set(Math.min(.43,.285*aspect/1.8),-.26+bob-(flashlight?0:.085),-.57);
    group.rotation.set(-.04+(crouching?.08:0)+(flashlight?0:-.15),.015,bob*.65);
  }
  return {group,update,triangles:geometry.attributes.position.count/3};
}
