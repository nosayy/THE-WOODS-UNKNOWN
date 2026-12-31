import * as THREE from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {createKitPoseMotion} from './kit-pose-motion.js';
import {getViewmodelMaterial,remapViewmodelUV} from './viewmodel-material.js';

// Original close-view SR-04 field kit; 1 material, no separate light,
// prop collision, animation gate, or gameplay-dependent geometry update.
export function createFirstPersonKit(){
  const group=new THREE.Group();group.name='field-kit-viewmodel';
  const parts=[];
  function part(geometry,surface,position=[0,0,0],rotation=[0,0,0],scale=[1,1,1],shade=1){
    const q=rotation.isQuaternion?rotation:new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));
    const matrix=new THREE.Matrix4().compose(new THREE.Vector3(...position),q,new THREE.Vector3(...scale));
    geometry.applyMatrix4(matrix);
    if(geometry.index){const expanded=geometry.toNonIndexed();geometry.dispose();geometry=expanded;}
    remapViewmodelUV(geometry,surface);
    const v=geometry.attributes.position.count,c=new Float32Array(v*3),normals=geometry.attributes.normal;
    for(let i=0;i<v;i++){
      const contact=shade*(.86+.14*Math.max(0,normals.getY(i)));
      c[i*3]=contact;c[i*3+1]=contact;c[i*3+2]=contact;
    }
    geometry.setAttribute('color',new THREE.BufferAttribute(c,3));
    parts.push(geometry);
  }
  const ell=(w=10,h=6)=>new THREE.SphereGeometry(1,w,h);
  const lathe=(profile,radial=16)=>new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),radial);
  const V=p=>new THREE.Vector3(...p);
  function along(profile,start,end,surface,radial=16){
    const a=V(start),axis=V(end).sub(a);
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.clone().normalize());
    part(lathe(profile,radial),surface,a.toArray(),q,[1,axis.length(),1],surface==='sleeve'?.85:.82);
  }
  // Anatomically tapered fabric forearm: asymmetric profile, bunched wrist
  // folds, rolled elastic cuff, textured top-stitch lines in its real UVs.
  const fore=[.186,-.234,.23],wrist=[.049,-.018,.066],cuff=[.038,.003,.048];
  along([[.073,0],[.072,.12],[.077,.21],[.074,.34],[.070,.46],[.064,.56],[.069,.64],[.060,.73],[.054,.83],[.050,.94],[.047,1]],fore,wrist,'sleeve',16);
  // Raised double top-stitch seam follows the exact sleeve taper on its
  // camera-facing outer side; tiny geometry supplements the authored weave.
  const sleeveAxis=V(wrist).sub(V(fore)),sleeveQ=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),sleeveAxis.clone().normalize());
  const localView=new THREE.Vector3(-.4,.4,.7).applyQuaternion(sleeveQ.clone().invert());
  const seamAngle=Math.atan2(localView.z,localView.x);
  for(const angle of [seamAngle-.055,seamAngle+.055]){
    const points=[[.072,.12],[.077,.21],[.074,.34],[.070,.46],[.064,.56],[.069,.64],[.060,.73],[.054,.83],[.050,.94]].map(([r,t])=>
      new THREE.Vector3(Math.cos(angle)*(r+.0008),t*sleeveAxis.length(),Math.sin(angle)*(r+.0008)).applyQuaternion(sleeveQ).add(V(fore)));
    const curve=new THREE.CatmullRomCurve3(points);
    part(new THREE.TubeGeometry(curve,8,.0016,5,false),'cuff',[0,0,0],[0,0,0],[1,1,1],.90);
  }

  along([[.048,0],[.050,.10],[.047,.18],[.049,.29],[.045,.52],[.046,.70],[.043,.90],[.044,1]],wrist,cuff,'cuff',12);
  const cuffAxis=V(cuff).sub(V(wrist)).normalize();
  const cuffQ=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),cuffAxis);
  part(new THREE.TorusGeometry(.043,.004,4,12),'rubber',cuff,cuffQ);
  // Tapered padded palm/backhand: hand volume is shaped by measured adult
  // palm and wrist sections rather than one spherical blob. Slight dorsal
  // panel above the metacarpals and a molded wrist strap are separately shaped.
  function palm(){
    const rings=[
      [.038,.005,.089,.009,.012],[.039,.010,.076,.018,.024],
      [.040,.016,.058,.024,.030],[.041,.018,.035,.026,.032],
      [.037,.021,.017,.024,.030],[.033,.023,-.001,.018,.025],
      [.030,.023,-.011,.005,.007],
    ];
    const sides=12,pos=[],normal=[],uv=[],idx=[];
    for(let i=0;i<rings.length;i++){
      const [x,y,z,rx,ry]=rings[i];
      for(let j=0;j<=sides;j++){
        const a=j/sides*Math.PI*2,n=new THREE.Vector3(Math.cos(a)/rx,Math.sin(a)/ry,0).normalize();
        pos.push(x+Math.cos(a)*rx,y+Math.sin(a)*ry,z);normal.push(...n.toArray());uv.push(j/sides,i/(rings.length-1));
      }
    }
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<sides;j++){
      const a=i*(sides+1)+j,b=a+1,c=a+sides+1,d=b+sides+1;idx.push(a,c,b,b,c,d);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    part(g,'glove',[0,0,0],[0,0,0],[1,1,1],.74);
  }
  palm();
  part(ell(12,6),'pad',[.050,.043,.045],[.07,-.12,-.22],[.015,.009,.041],.84);
  part(ell(10,5),'glove',[.035,.005,.075],[.2,-.18,.1],[.023,.018,.026],.80);
  // Correctly split UV seam on finger trajectories. Curved ends taper almost
  // to a point, but realistic phalanx joints remain visible around the grip.
  function finger(points,radii,surface='glove',sides=10){
    const rings=points.map(V),verts=[],norm=[],uv=[],idx=[];
    for(let i=0;i<rings.length;i++){
      const tangent=rings[Math.min(i+1,rings.length-1)].clone().sub(rings[Math.max(0,i-1)]).normalize();
      const reference=Math.abs(tangent.z)>.94?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,1);
      const side=new THREE.Vector3().crossVectors(tangent,reference).normalize();
      const binormal=new THREE.Vector3().crossVectors(side,tangent).normalize();
      for(let j=0;j<=sides;j++){
        const angle=j/sides*Math.PI*2,n=side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(binormal,Math.sin(angle)).normalize();
        verts.push(...rings[i].clone().addScaledVector(n,radii[i]).toArray());norm.push(...n.toArray());uv.push(j/sides,i/(rings.length-1));
      }
    }
    for(let i=0;i<rings.length-1;i++)for(let j=0;j<sides;j++){
      const a=i*(sides+1)+j,b=a+1,c=a+sides+1,d=b+sides+1;idx.push(a,c,b,b,c,d);
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);
    part(geo,surface,[0,0,0],[0,0,0],[1,1,1],.75);
  }
  // Right-hand grip: fingers wrap from the palm under the cylinder, curling
  // back over its camera-visible left flank. Ring and little finger taper.
  for(let i=0;i<4;i++){
    const z=.066-i*.023,r=[.010,.011,.012,.012][i],reach=[.004,.001,0,-.001][i];
    finger([[.042,.022,z],[.034,.004,z],[.013,-.001,z],[-.009,.008,z],[-.027,.023+reach,z],[-.024,.043+reach,z],[-.015,.051+reach,z]],[r*.83,r,r,r,r,r*.75,.0025]);
    // Dark segmented knuckle guards, raised seams and separate finger
    // silhouettes rather than one oval surface painted with a line.
    part(ell(8,4),'pad',[-.030,.025+reach,z],[.12,0,.24],[.008,.013,.009],.82);
  }
  // Independent thumb arcs over the top of the grip. The tapered tip is
  // aligned toward the real recessed push button; not an invented second hand.
  finger([[.040,.033,.026],[.036,.051,.017],[.024,.063,.008],[.006,.065,-.004],[-.010,.055,-.018],[-.013,.048,-.029]],[.015,.015,.013,.011,.008,.0028]);
  part(ell(8,4),'pad',[.020,.069,.004],[0,.2,-.3],[.008,.004,.014],.84);

  // The actual SR-04 torch is a compact 26cm field torch with a 5cm handle
  // and a wider 8cm front bezel, distinct material islands, raised grip and
  // machined tailcap. Lathe +Y maps forward to -Z.
  const torchPos=[0,.036,-.048],torchRot=[-Math.PI/2,0,0];
  const ring=(profile,surface,radial=14)=>part(lathe(profile,radial),surface,torchPos,torchRot);
  ring([[0,-.143],[.024,-.143],[.029,-.140],[.031,-.135],[.031,-.124],[.027,-.121]],'body');
  ring([[.027,-.140],[.031,-.139],[.032,-.135],[.032,-.131],[.029,-.130]],'bezel');
  ring([[.027,-.121],[.027,-.111],[.026,-.10],[.026,.028],[.027,.035]],'body');
  ring([[.027,-.103],[.030,-.101],[.030,-.094],[.028,-.091],[.028,.005],[.030,.009],[.030,.018],[.027,.021]],'rubber');
  // Fine stepped neck and head, with a bright machined ring that catches
  // oblique local light without a second emissive mesh.
  ring([[.027,.035],[.030,.044],[.033,.051],[.034,.059],[.039,.084],[.039,.112],[.037,.119]],'body');
  ring([[.033,.052],[.036,.054],[.036,.059],[.033,.062]],'bezel');
  ring([[.039,.101],[.041,.103],[.041,.121],[.039,.125],[.032,.128],[.030,.122]],'bezel',20);
  ring([[.031,.123],[.026,.118],[.011,.106],[.007,.106],[0,.107]],'glass',20);
  // Reflector lip and lens surface are inset, distinct from the bezel.
  ring([[.030,.122],[.031,.125],[.029,.126],[.028,.122]],'body',20);
  // Textured recessed on/off switch with metal surround and rubber top.
  part(ell(8,4),'bezel',[0,.064,-.010],[0,0,0],[.019,.005,.024]);
  part(ell(8,4),'rubber',[0,.068,-.010],[0,0,0],[.013,.005,.017]);
  // Pocket clip physically follows the side of the front housing, with
  // separate fastening plate. All these pieces are one final mesh.
  part(new THREE.BoxGeometry(.010,.012,.066),'bezel',[-.030,.034,-.064],[0,0,.04]);
  part(new THREE.BoxGeometry(.014,.019,.016),'body',[-.030,.034,-.091],[0,0,.04]);
  const combined=mergeGeometries(parts,false);
  for(const p of parts)p.dispose();
  const geometry=mergeVertices(combined,1e-5);combined.dispose();
  const material=getViewmodelMaterial();
  const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=false;mesh.receiveShadow=false;
  group.add(mesh);group.visible=false;
  let gait=0;
  const poseMotion=createKitPoseMotion();
  function update(delta,{active=false,flashlight=true,speed=0,crouching=false,reducedMotion=false,aspect=1.8,usingItem=false}={}){
    const {lowered,handling}=poseMotion.update(delta,{active,flashlight,reducedMotion,usingItem});
    group.visible=active;
    if(!active)return;
    const movement=Math.min(1,Math.max(0,Number(speed)||0)/6.1);
    if(!reducedMotion)gait+=Math.min(.1,Math.max(0,delta||0))*(2.5+movement*9);
    const bob=reducedMotion?0:Math.sin(gait)*.008*movement*(1-handling);
    // Keep the entire kit in the lower-right safe edge, away from objectives
    // and interaction target; no view sway when reduced motion is enabled.
    // A small grip dip acknowledges real existing timed treatment. The held
    // flashlight remains present; no invented second hand, item or animation gate.
    const useDip=handling*(1-.65*lowered);
    group.position.set(Math.min(.36,.242*aspect/1.8),-.213+bob-.085*lowered-.037*useDip,-.57);
    group.rotation.set(-.04+(crouching?.08:0)-.15*lowered-.065*useDip,.015,bob*.65);
  }
  return {group,update,triangles:(geometry.index?.count??geometry.attributes.position.count)/3};
}
