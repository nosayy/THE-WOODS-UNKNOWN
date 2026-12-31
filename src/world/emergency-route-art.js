import * as T from 'three';
import {emergencyRouteMarkers} from './emergency-route.js';

// A single instanced set of small faded mine-route markings. It reflects the
// emergency egress even with a depleted flashlight and adds no dynamic lighting.
export function emergencyRouteArt(undergroundZ){
 const coords=emergencyRouteMarkers(undergroundZ),g=new T.BufferGeometry();
 // A flat strip with a triangular point, y=0 plane; double-facing for material
 // stability, but below the player's eye and above the existing floor.
 g.setAttribute('position',new T.Float32BufferAttribute([
  -.30,0,-.045,.02,0,-.045,.02,0,.045,
  -.30,0,-.045,.02,0,.045,-.30,0,.045,
  -.13,0,-.14,.28,0,0,-.13,0,.14,
 ],3));
 const material=new T.MeshBasicMaterial({color:0x687763,side:T.DoubleSide});
 const mesh=new T.InstancedMesh(g,material,coords.length);mesh.name='passive-emergency-egress';
 const marker=new T.Object3D();
 for(let i=0;i<coords.length;i++){
  const p=coords[i];marker.position.set(p.x,.032,p.z-undergroundZ);
  marker.rotation.y=p.direction>0?0:Math.PI;marker.updateMatrix();mesh.setMatrixAt(i,marker.matrix);
 }
 mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();mesh.visible=false;return mesh;
}
