import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createKitPoseMotion} from './kit-pose-motion.js';

// Single batched viewmodel: tailored sleeve, glove, thumb and compact field
// torch. It is presentation-only, never an additional light or collision shape.
export function createFirstPersonKit(){
  const group=new THREE.Group();group.name='field-kit-viewmodel';
  const parts=[];
  // Vertex lighting/material detail is baked into the one merged draw. A
  // separate dynamic point light would wash out the kit and cost mobile GPU time.
  const key=new THREE.Vector3(-.5,.75,.48).normalize();
  const fill=new THREE.Vector3(.6,.1,.79).normalize();
  const spec=new THREE.Vector3(-.45,.52,.73).normalize();
  function part(geometry,color,position=[0,0,0],rotation=[0,0,0],scale=[1,1,1],kind='cloth'){
    const q=rotation.isQuaternion?rotation:new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));
    const matrix=new THREE.Matrix4().compose(new THREE.Vector3(...position),q,new THREE.Vector3(...scale));
    geometry.applyMatrix4(matrix);
    if(geometry.index){const expanded=geometry.toNonIndexed();geometry.dispose();geometry=expanded;}
    const v=geometry.attributes.position.count, c=new Float32Array(v*3),rgb=new THREE.Color(color),normals=geometry.attributes.normal,positions=geometry.attributes.position;
    const n=new THREE.Vector3();
    for(let i=0;i<v;i++){
      n.fromBufferAttribute(normals,i).normalize();
      const xx=positions.getX(i),yy=positions.getY(i),zz=positions.getZ(i);
      const grain=Math.sin(xx*311+yy*199+zz*277)*Math.cos(xx*103-yy*157+zz*211);
      // Soft broad highlights on padded leather, tight brushed-metal rims,
      // and understated fibre variation in the hand-stitched field jacket.
      const metal=kind==='metal'||kind==='torch',leather=kind==='leather';
      let shade=.31+.62*Math.max(0,n.dot(key))+.20*Math.max(0,n.dot(fill))+(metal?.025:leather?.055:.085)*grain;
      if(kind==='torch'){
        // Three grip lands alternate brushed aluminium and recessed black
        // rubber; real profile rings (not dots floating above the handle).
        const alongZ=-zz-.048;
        if(alongZ>=-.002&&alongZ<=.057)shade*=Math.cos((alongZ-.015)*Math.PI*2/.016)>.1?1.18:.45;
        if(alongZ<-.12)shade*=.66;
      }
      if(kind==='cloth')shade*=.93+.09*Math.sin(xx*44+yy*73+zz*51);
      const shine=Math.pow(Math.max(0,n.dot(spec)),metal?16:leather?7:4)*(metal?.105:leather?.024:.008);
      c[i*3]=rgb.r*shade+shine;c[i*3+1]=rgb.g*shade+shine*.94;c[i*3+2]=rgb.b*shade+shine*.85;
    }
    geometry.setAttribute('color',new THREE.BufferAttribute(c,3));
    parts.push(geometry);
  }
  const ell=(w=10,h=6)=>new THREE.SphereGeometry(1,w,h);
  const lathe=(profile,radial=14)=>new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),radial);
  function along(profile,start,end,color,radial=14,kind='cloth'){
    const a=new THREE.Vector3(...start),b=new THREE.Vector3(...end),axis=b.clone().sub(a);
    const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.clone().normalize());
    part(lathe(profile,radial),color,a.toArray(),q,[1,axis.length(),1],kind);
  }
  // Seamless shaped forearm runs from the lower camera edge to the wrist.
  const fore=[.186,-.234,.23],wrist=[.049,-.018,.066];
  along([[.073,0],[.072,.16],[.080,.22],[.074,.34],[.070,.48],[.066,.56],[.071,.63],[.061,.72],[.052,.83],[.049,1]],fore,wrist,0x586348,14);
  const cuffEnd=[.038,.003,.048];
  along([[.051,0],[.052,.12],[.047,.30],[.046,.82],[.044,1]],wrist,cuffEnd,0x28332a,14,'cloth');
  // Palm/back of the glove and tactile padded knuckle area.
  part(ell(12,7),0x363e3a,[.038,.023,.042],[.1,-.15,-.38],[.036,.047,.061],'leather');
  part(ell(10,6),0x414c46,[.047,.016,.076],[.3,-.25,-.36],[.024,.033,.039],'leather');
  // Curled glove fingers: continuous low-poly radial sections around the
  // handle, each with a separate rounded tip rather than disconnected balls.
  function finger(points,radii,color){
    const rings=points.map(p=>new THREE.Vector3(...p)),verts=[],norm=[];
    const sides=8;
    for(let i=0;i<rings.length;i++){
      const tangent=rings[Math.min(i+1,rings.length-1)].clone().sub(rings[Math.max(0,i-1)]).normalize();
      const side=new THREE.Vector3().crossVectors(tangent,new THREE.Vector3(0,0,1)).normalize();
      const binormal=new THREE.Vector3().crossVectors(side,tangent).normalize();
      for(let j=0;j<sides;j++){
        const angle=j/sides*Math.PI*2,n=side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(binormal,Math.sin(angle)).normalize();
        verts.push(...rings[i].clone().addScaledVector(n,radii[i]).toArray());norm.push(...n.toArray());
      }
    }
    const idx=[];for(let i=0;i<rings.length-1;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides,c=a+sides,d=b+sides;idx.push(a,c,b,b,c,d);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));geo.setIndex(idx);
    // Geometry merging requires shared attributes with standard primitives.
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(verts.length/3*2),2));
    part(geo,color,[0,0,0],[0,0,0],[1,1,1],'leather');
  }
  for(let i=0;i<4;i++){
    const z=.059-i*.021, r=i===0?.010:.012;
    finger([[.045,.019,z],[.040,-.004,z],[.017,-.015,z],[-.008,-.009,z],[-.025,.007,z],[-.031,.02,z]],[r*.75,r,r,r,r*.79,.0025],i%2===0?0x28342f:0x343d36);
    part(ell(8,4),0x485a50,[.049,.022,z],[.1,0,-.18],[.013,.018,.010],'leather');
  }
  // Index-side thumb lies across the upper handle, tapering over its switch.
  finger([[.047,.032,.029],[.039,.057,.020],[.022,.073,.014],[.002,.074,.005],[-.015,.064,-.003]],[.015,.016,.014,.011,.003],0x414d45);
  // Field flashlight: stepped anodised aluminium shoulders and tail cap.
  // Local lathe axis maps toward the beam (-Z) via -PI/2.
  const torchPos=[0,.036,-.048],torchRot=[-Math.PI/2,0,0];
  part(lathe([[0,-.143],[.028,-.143],[.035,-.138],[.036,-.124],[.032,-.120],[.032,-.04],[.035,.001],[.033,.007],[.034,.015],[.033,.022],[.035,.03],[.033,.038],[.035,.046],[.033,.054],[.042,.065],[.048,.088],[.048,.123],[.046,.128],[.039,.131],[.037,.122],[0,.122]],16),0x444b48,torchPos,torchRot,[1,1,1],'torch');
  // An extra narrow high-wear rim and inset reflectors create the familiar
  // machined bezel and recessed lens without emissive bloom or another draw.
  part(lathe([[.046,.107],[.049,.108],[.049,.113],[.046,.114]],16),0x82877a,torchPos,torchRot,[1,1,1],'metal');
  part(lathe([[.047,.124],[.048,.129],[.045,.134],[.039,.134],[.037,.127]],16),0x787e70,torchPos,torchRot,[1,1,1],'metal');
  part(lathe([[.038,.125],[.030,.119],[.014,.102],[.008,.102],[0,.105]],16),0x586963,torchPos,torchRot,[1,1,1],'metal');
  part(lathe([[0,.105],[.008,.105],[.010,.11],[0,.111]],10),0xc7c8b3,torchPos,torchRot,[1,1,1],'metal');
  part(ell(8,5),0x262b28,[0,.069,-.01],[0,0,0],[.014,.008,.022],'leather');
  // Belt clip creates a slender edge highlight along the side of the grip.
  part(new THREE.BoxGeometry(.012,.009,.061),0x70766b,[.032,.039,-.056],[0,0,-.12],[1,1,1],'metal');
  const geometry=mergeGeometries(parts,false);
  for(const p of parts)p.dispose();
  const material=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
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
  return {group,update,triangles:geometry.attributes.position.count/3};
}
