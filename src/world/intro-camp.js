import * as T from "three";
import {createEnvironmentalProp} from "./environmental-props.js";
import {mergeGeometries,mergeVertices} from "three/addons/utils/BufferGeometryUtils.js";
import {architectureSurface,sharedArchitectureMaterial} from "./architecture-materials.js";
import {metricBoxGeometry,fabricCushionGeometry} from "./structural-geometry.js";
import {applyMatteHighlights} from "./matte-material.js";
import {stoneMassGeometry} from "./cave-art.js";
import {INTRO_CAMP,campPosts} from "./intro-camp-layout.js";

function texture(draw,w=512,h=512){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const g=c.getContext("2d");draw(g,w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function campSign(){
  return texture((g,w,h)=>{
    g.fillStyle="#746a4b";g.fillRect(0,0,w,h);
    for(let i=0;i<130;i++){g.fillStyle=i%2?"#332d243a":"#b8a77c49";g.fillRect((i*71.3)%w,(i*17.8)%h,10+(i*19.7)%100,1+(i%3));}
    g.strokeStyle="#332e25";g.lineWidth=6;g.strokeRect(8,8,w-16,h-16);
    g.textAlign="center";g.fillStyle="#d2c19a";g.font="bold 44px monospace";g.fillText("LESNÁ HLIADKA",w/2,80,w-32);
    g.fillStyle="#302b20";g.fillRect(32,100,w-64,55);g.fillStyle="#c7b98d";g.font="bold 31px monospace";g.fillText("TÁBOR 04",w/2,140);
    g.font="19px monospace";g.fillText("ZÁZEMIE / SEVERNÁ TRASA",w/2,205,w-24);
  },512,248);
}
function groundMark(){
  return texture((g,w,h)=>{
    const d=g.createRadialGradient(w/2,h/2,w*.1,w/2,h/2,w*.48);
    d.addColorStop(0,"#352c20bf");d.addColorStop(.6,"#5446319b");d.addColorStop(1,"#52432e00");
    g.fillStyle=d;g.fillRect(0,0,w,h);
    for(let i=0;i<900;i++){
      const x=(i*127.3)%w,y=(i*91.7)%h,dist=Math.hypot(x-w/2,y-h/2)/w;
      if(dist>.44)continue;
      g.fillStyle=i%3?"#2b261b55":"#9d876b44";g.fillRect(x,y,1+i%6,1+i%3);
    }
  });
}
function surface(gridX,gridZ,point){
  const vertices=[],uv=[],indices=[];
  for(let j=0;j<=gridZ;j++)for(let i=0;i<=gridX;i++){
    const u=i/gridX,v=j/gridZ;vertices.push(...point(u,v));uv.push(u,1-v);
  }
  for(let j=0;j<gridZ;j++)for(let i=0;i<gridX;i++){
    const a=j*(gridX+1)+i,b=a+1,c=a+gridX+1;indices.push(a,c,b,b,c,c+1);
  }
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
export function createIntroCamp(floorAt){
  const root=new T.Group(),details=new T.Group();root.name="intro-camp";details.name="intro-camp-details";root.add(details);
  const textileHigh=new T.Group(),textileLow=new T.Group();textileHigh.name="camp-textile-high";textileLow.name="camp-textile-low";root.add(textileHigh,textileLow);textileLow.visible=false;
  const {shelter:s,tent:t,hearth:h,cargo:c}=INTRO_CAMP;
  const clothScan=architectureSurface("canvas"),clothProps={...clothScan};
  for(const key of ["map","normalMap","roughnessMap","aoMap"]){const map=clothScan[key].clone();map.repeat.set(5,7);map.needsUpdate=true;clothProps[key]=map;}
  const cloth=applyMatteHighlights(new T.MeshStandardMaterial({...clothProps,vertexColors:true,side:T.DoubleSide,roughness:1,normalScale:new T.Vector2(.65,.65)}));
  const wood=applyMatteHighlights(new T.MeshStandardMaterial({...architectureSurface("timber"),color:0xb1a18c,vertexColors:true,roughness:1}));
  const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
  const metal=new T.MeshStandardMaterial({...architectureSurface("steel"),vertexColors:true,roughness:.88,metalness:.32});
  const batches=new Map(),tmp=new T.Color();
  // One shared draw per material per detail group; all geometry includes
  // deterministic color variation and uses indexed-to-nonindexed conversion.
  function part(geometry,material,color,parent=root){
    const g=geometry.index?geometry.toNonIndexed():geometry;
    if(g!==geometry)geometry.dispose();
    tmp.set(color);const rgb=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3){
      const a=i/3,p=g.attributes.position;
      // Broad damp staining follows real canvas tension and gravity; scan
      // supplies the weave, not a synthetic fabric grid.
      const stain=geometry.userData.canvasWeather?(.84+.08*Math.sin(p.getX(a)*3.2+p.getZ(a)*2.1)+.08*Math.sin(p.getZ(a)*5.7+p.getY(a)*2.1)):1;
      rgb[i]=tmp.r*stain;rgb[i+1]=tmp.g*stain;rgb[i+2]=tmp.b*stain;
    }
    g.setAttribute("color",new T.BufferAttribute(rgb,3));
    const key=parent.name+material.uuid;
    if(!batches.has(key))batches.set(key,{parent,material,geos:[]});
    batches.get(key).geos.push(g);
  }
  function structuralTextile(nx,nz,point,color){
    const high=surface(nx,nz,point),low=surface(Math.max(5,Math.round(nx*.53)),Math.max(5,Math.round(nz*.53)),point);
    high.userData.canvasWeather=low.userData.canvasWeather=true;
    part(high,cloth,color,textileHigh);part(low,cloth,color,textileLow);
  }
  function box(x,y,z,w,h,d,m,color,parent=details,yaw=0){
    const g=m===cloth?fabricCushionGeometry(12).scale(w,h,d):metricBoxGeometry(w,h,d,m===wood?"timber":m===metal?"steel":"stone");g.rotateY(yaw);g.translate(x,y,z);part(g,m,color,parent);
  }
  function oval(x,y,z,w,h,d,m,color,parent=details,yaw=0){
    const g=new T.SphereGeometry(1,10,6);g.scale(w,h,d);g.rotateY(yaw);g.translate(x,y,z);part(g,m,color,parent);
  }
  function rod(a,b,r,m,color,parent=root,segments=7){
    const av=new T.Vector3(...a),bv=new T.Vector3(...b),dir=bv.clone().sub(av);
    const g=new T.CylinderGeometry(r*.9,r,dir.length(),segments);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
    g.translate(...av.clone().add(bv).multiplyScalar(.5));part(g,m,color,parent);
  }
  // Actual stretched, panel-sewn fly: the ridge is tensioned, the eave
  // scallops between four anchors and each span sags between structural ribs.
  const base=floorAt(s.x,s.z),top=base+s.ridge+.10;
  const tarpPoint=(side,u,v)=>{
    const bay=Math.sin(Math.PI*v*3)**2,bow=Math.sin(Math.PI*u),x=s.x+side*(s.width*.5*u-.10*Math.sin(v*Math.PI)*u*u);
    const z=s.z+(v-.5)*s.depth+.075*Math.sin(u*Math.PI*2)*Math.sin(v*Math.PI);
    const y=top-(s.ridge+.10-s.eave)*u-.32*bow*bay+.11*u*u*bay+.025*Math.sin(u*39+v*22)*bow*bay;
    return [x,y,z];
  };
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      structuralTextile(16,12,(u,v)=>tarpPoint(side,u,(i+v)/3),side<0?0x788b79:0x9ca48b);
    }
    for(const seam of [0,1/3,2/3,1]){
      for(let j=0;j<14;j++)rod(tarpPoint(side,j/14,seam),tarpPoint(side,(j+1)/14,seam),.018,cloth,0x69745a,root,5);
    }
    const eave=surface(3,30,(u,v)=>{const a=tarpPoint(side,1,v);return [a[0]+side*.07*Math.sin(u*Math.PI),a[1]-.12*u,a[2]];});eave.userData.canvasWeather=true;part(eave,cloth,0x657154,root);
    for(let i=0;i<30;i++)rod(tarpPoint(side,1,i/30),tarpPoint(side,1,(i+1)/30),.031,cloth,0x59644d,root,5);
  }
  // Four physical post anchors stay at the original exact collision points.
  // Steel boots, lashing ropes and diagonal braces carry the roof rather than
  // leaving four thin bare sticks propping up a rigid rectangle.
  for(const [x,z] of campPosts()){
    const y=floorAt(x,z),side=x<s.x?-1:1,front=z<s.z?-1:1;
    rod([x,y,z],[x,base+s.eave+.02,z],.065,wood,0xb1a188,root,10);
    rod([x,y+.035,z],[x,y+.26,z],.079,metal,0x63675d,root,10);
    for(let i=0;i<4;i++){const wrap=new T.TorusGeometry(.064,.013,4,10).rotateX(Math.PI/2);wrap.translate(x,base+s.eave-.13+i*.027,z);part(wrap,cloth,0xaaa485,root);}
    rod([x,base+s.eave-.17,z],[x-side*.47,base+s.eave+.24,z-front*.29],.047,wood,0xa69b82,root,8);
    const ax=x+side*.62,az=z+front*.22;
    rod([x,base+s.eave-.13,z],[ax,floorAt(ax,az)+.055,az],.013,solid,0x756955,details,5);
    rod([ax,floorAt(ax,az)+.02,az],[ax,floorAt(ax,az)+.18,az],.022,metal,0x766c54,details);
  }
  for(const side of [-1,1]){
    const x=s.x+side*(s.width/2-.16);
    rod([x,base+s.eave,s.z-s.depth/2],[x,base+s.eave,s.z+s.depth/2],.039,wood,0x918a74);
    for(const z of [s.z-s.depth/2+.18,s.z+s.depth/2-.18])rod([x,base+s.eave,z],[s.x,top-.035,z],.043,wood,0xa49b85);
  }
  rod([s.x,top-.04,s.z-s.depth/2],[s.x,top-.04,s.z+s.depth/2],.047,wood,0xa79b83);
  // Sewn end gables turn the canopy into a recognizable field shelter,
  // not a freestanding umbrella. The fabric is fixed to the roof plane;
  // even the lower scalloped edge stays above 2.20m across both approaches.
  for(const end of [-1,1]){
    const z=s.z+end*(s.depth*.5-.035);
    for(const side of [-1,1]){
      const w=s.width*.5;
      structuralTextile(16,12,(u,v)=>{
        const x=s.x+side*u*w;
        const edge=top-(top-base-s.eave)*u;
        return [x,base+2.20+(Math.max(base+2.20,edge-.025)-base-2.20)*v,z+end*.045*Math.sin(u*19)*Math.sin(v*Math.PI)];
      },end<0?0x89977c:0x9ca486);
      for(let j=0;j<20;j++){
        const a=j/20,b=(j+1)/20;
        rod([s.x+side*w*a,base+2.21,z],[s.x+side*w*b,base+2.21,z],.019,cloth,0x626e53,root,5);
      }
    }
  }
  // Strong diagonals and tied transverse beams are visibly load bearing;
  // all additional solid members are overhead; the four post colliders
  // are the only permanent supports on the ground.
  for(const v of [-.333,0,.333]){
    const z=s.z+s.depth*v;
    rod([s.x-s.width*.5+.17,base+2.27,z],[s.x+s.width*.5-.17,base+2.27,z],.042,wood,0x8e836b);
    rod([s.x-s.width*.5+.17,base+2.27,z],[s.x,top-.10,z],.041,wood,0x9f9077);
    rod([s.x+s.width*.5-.17,base+2.27,z],[s.x,top-.10,z],.041,wood,0x9f9077);
  }
  // Individual ground sheets at the writing and communications stations
  // are fitted directly to the existing terrain, rather than a flat plane
  // hovering above wet ground. Fabric breaks the monotonous open clearing.
  for(const [x,z,w,d] of [[2.35,-26.5,2.38,1.94],[4.65,-31.4,2.32,1.64]]){
    const sheet=surface(16,14,(u,v)=>{
      const xx=x+(u-.5)*w+.035*Math.sin(v*18),zz=z+(v-.5)*d+.038*Math.cos(u*23);
      return [xx,floorAt(xx,zz)+.019+.004*Math.sin(u*23+v*16),zz];
    });
    sheet.userData.canvasWeather=true;part(sheet,cloth,0x686b55,details);
    for(const end of [-1,1]){
      for(let i=0;i<12;i++){
        const a=x+(i/12-.5)*w,b=x+((i+1)/12-.5)*w,zz=z+end*d*.5;
        rod([a,floorAt(a,zz)+.025,zz],[b,floorAt(b,zz)+.025,zz],.014,cloth,0x4f5544,details,5);
      }
    }
  }
  // Visible entrance sign hung from the front support; walking clearance >2m.
  const signZ=s.z+s.depth*.5+.15,signY=base+2.43;
  box(s.x,signY,signZ,1.88,.47,.055,wood,0xb0a186,root);
  const sign=new T.Mesh(new T.PlaneGeometry(1.82,.44),new T.MeshStandardMaterial({
    map:campSign(),roughness:.95,emissive:0x6d5f3b,emissiveIntensity:.32}));
  sign.position.set(s.x,signY,signZ+.031);root.add(sign);
  for(const dx of [-.66,.66])rod([s.x+dx,signY+.22,signZ],[s.x+dx,top-.24,s.z+s.depth*.5-.05],.014,solid,0x403b30,details,5);
  // Hanging lamp is the landmark, not a glowing narrative pickup.
  const lx=s.x,lz=s.z-.12,ly=base+2.48;
  rod([lx,top-.03,lz],[lx,ly+.18,lz],.016,metal,0x5e584a);
  const oldLamp=new T.Group();oldLamp.name="fallback-hanging-lamp";
  // A stamped circular field lantern with a glass globe, wire guards and
  // stepped top cap. Retains the exact existing light position/intensity.
  function lampBody(rt,rb,height,y,color){const g=new T.CylinderGeometry(rt,rb,height,12);g.translate(lx,y,lz);part(g,metal,color,oldLamp);}
  lampBody(.116,.139,.065,ly-.17,0x46483e);lampBody(.139,.128,.045,ly+.123,0x4c4940);lampBody(.068,.13,.09,ly+.185,0x5b594a);
  for(let i=0;i<6;i++){
    const a=i/6*Math.PI*2,dx=Math.cos(a)*.12,dz=Math.sin(a)*.12;
    rod([lx+dx,ly-.15,lz+dz],[lx+dx*.92,ly+.12,lz+dz*.92],.011,metal,0x5d5643,oldLamp,5);
  }
  // Legacy parts use world coordinates: offset them into the replacement group.
  oldLamp.position.set(-lx,-ly+.19,-lz);
  const lampArt=createEnvironmentalProp("hurricane-lantern",{width:.25,height:.44,depth:.20},oldLamp);
  lampArt.position.set(lx,ly-.19,lz);root.add(lampArt);
  const glow=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshBasicMaterial({color:0xc9a469}));
  glow.scale.set(.048,.072,.048);glow.position.set(lx,ly-.014,lz);root.add(glow);
  const lamp=new T.PointLight(0xffc48b,7.2,12,2);lamp.position.set(lx,ly-.15,lz);root.add(lamp);
  // Closed two-wall expedition tent: front vestibule, angular ridge, draped
  // panel joins and sagging rain-fly. The old rectangular collider is kept.
  const tb=floorAt(t.x,t.z);
  const tentPoint=(u,v,side,lift=0)=>{
    const tapered=.91+.09*Math.sin(Math.PI*v),vestibule=Math.max(0,(v-.70)/.30),height=t.height*(.96-.19*vestibule);
    // Full expedition hoop profile rather than the old narrow A-frame:
    // standing room along the centre, near-vertical sidewalls and a
    // broad rainfly. The rectangular blocker remains exactly unchanged.
    const yaw=.033*Math.sin(v*7),arch=Math.pow(Math.max(0,Math.cos(u*Math.PI*.5)),.77);
    const sag=.10*Math.sin(Math.PI*u)*Math.sin(v*Math.PI*3)**2;
    const pleat=(.026*Math.sin(u*43+v*20)+.025*Math.sin(v*42-u*9))*Math.sin(Math.PI*u)*Math.sin(v*Math.PI*3)**2;
    return [t.x+side*(t.width*.49*tapered*u-sag*.44+lift)+yaw,tb+.035+height*arch-sag+pleat,t.z+(v-.5)*t.depth];
  };
  for(const side of [-1,1]){
    for(let panel=0;panel<3;panel++){
      structuralTextile(25,18,(u,v)=>tentPoint(u,(panel+v)/3,side),panel===2?0x9b9d7b:side<0?0x87917b:0xa0a58a);
    }
    // Separate rainfly covers the upper body, leaving the darker lower
    // tent wall visible. Its folded hem stands off the inner fabric.
    structuralTextile(19,22,(u,v)=>{
      const q=tentPoint(u*.70,.04+v*.92,side);
      return [q[0]+side*.035*Math.sin(u*Math.PI),q[1]+.045+.02*Math.sin(v*22)*u,q[2]];
    },0x9a9e80);
    for(let i=0;i<25;i++){
      const a=tentPoint(.70,.04+i*.92/25,side),b=tentPoint(.70,.04+(i+1)*.92/25,side);
      a[1]+=.04;b[1]+=.04;
      rod(a,b,.021,cloth,0x646e54,details,5);
    }
    // Real reinforced lower skirt and three exterior pole sleeves.
    part(surface(5,24,(u,v)=>{const a=tentPoint(.91+.09*u,v,side,.009);return [a[0],a[1]-u*.014,a[2]];}),cloth,0x424e40,root);
    for(const section of [.05,.34,.69,.97])for(let i=0;i<18;i++)rod(tentPoint(i/18,section,side,.012),tentPoint((i+1)/18,section,side,.012),.013,cloth,0x4c594a,details,6);
    // Tensioned webbing tails and ring fasteners stay inside tent footprint.
    for(const section of [.06,.35,.69,.94]){
      const p=tentPoint(.96,section,side,.012),q=tentPoint(1,section,side,-.11);q[1]=tb+.03;
      rod(p,q,.012,solid,0x544e41,details,5);
      rod([q[0],tb+.015,q[2]],[q[0]+side*.025,tb+.115,q[2]],.012,metal,0x827d67,details,6);
    }
  }
  // Enclosed vestibule panel and sewn inward door zipper; the doorway is
  // immediately readable as closed canvas and not a fake traversable space.
  for(const front of [-1,1]){
    const v=front<0?0:1,edgeZ=t.z+front*t.depth/2;
    part(surface(24,12,(u,w)=>{
      const a=(u-.5)*2,point=tentPoint(Math.abs(a),v,a<0?-1:1);
      return [point[0],tb+.035+(point[1]-tb-.035)*w,edgeZ-front*.075*Math.sin(w*Math.PI)*Math.cos(a*Math.PI*.5)];
    }),cloth,front>0?0x68735b:0x798066);
    if(front>0){
      const z= edgeZ+.009;
      // Broad zipper starts near floor and arches toward the central top seam.
      const zip=(u)=>[t.x+.71*Math.sin(u*Math.PI),tb+.075+1.15*u,z-.022*Math.sin(u*Math.PI)];
      for(let j=0;j<23;j++){rod(zip(j/23),zip((j+1)/23),.015,solid,0x2d352c,details,6);}
      box(t.x+.11,tb+.57,z+.019,.038,.075,.026,metal,0xa49b85);
      // Folded storm flap: substantial draped extra cloth at one side.
      part(surface(6,20,(u,v)=>{const a=zip(v);return [a[0]+u*.095,a[1]+.014*Math.sin(Math.PI*u),a[2]+.025*Math.sin(u*Math.PI)+.007*Math.sin(v*25)];}),cloth,0xa2a78a,details);
      // Roof vent flap over a darker textile backing, genuinely triangular.
      part(surface(10,5,(u,v)=>[t.x+(u-.5)*.52*(1-v),tb+1.23+v*.20,z+.035+.055*Math.sin(u*Math.PI)]),cloth,0x3f4b39,details);
    }
  }
  // Cold fire ring, charred logs and fallen cookware. No fresh fire or pickup.
  const hy=floorAt(h.x,h.z);
  oval(h.x,hy+.014,h.z,h.radius*.8,.016,h.radius*.76,solid,0x25231e);
  for(let i=0;i<13;i++){
    const a=i*Math.PI*2/13,r=h.radius*.83+.025*Math.sin(i*9);
    const g=stoneMassGeometry();
    g.scale(.13+.05*Math.sin(i*2)**2,.085+.035*Math.cos(i*3)**2,.115+.025*Math.sin(i*5)**2);
    g.rotateY(i*2.39);g.translate(h.x+r*Math.cos(a),hy+.071,h.z+r*Math.sin(a));
    part(g,solid,i%3?0x393e37:0x363b34,details);
  }
  for(let i=0;i<5;i++){
    const a=i*2.39,r=.22+.055*i;
    rod([h.x-r*Math.cos(a),hy+.05,h.z-r*Math.sin(a)],[h.x+r*Math.cos(a),hy+.125,h.z+r*Math.sin(a)],.052,wood,0x28251e,details,7);
  }
  // A folding stool dropped crooked beside the writing station. Keep its
  // silhouette inside the original collider rather than litter the path.
  const stool=INTRO_CAMP.stool,sy=floorAt(stool.x,stool.z);
  const oldStool=new T.Group();oldStool.name="fallback-oldStool";
  const seat=fabricCushionGeometry(12).scale(.37,.064,.37);
  seat.rotateZ(-.64);seat.translate(stool.x,sy+.23,stool.z);part(seat,cloth,0x82765d,oldStool);
  for(const dz of [-.14,.14]){
    rod([stool.x-.18,sy+.035,stool.z+dz],[stool.x+.16,sy+.30,stool.z+dz],.022,wood,0x81725b,oldStool);
    rod([stool.x+.15,sy+.03,stool.z+dz],[stool.x-.14,sy+.18,stool.z+dz],.022,wood,0x81725b,oldStool);
  }
  rod([stool.x-.03,sy+.11,stool.z-.15],[stool.x-.03,sy+.11,stool.z+.15],.016,metal,0x4c4940,oldStool);
  oldStool.position.set(-stool.x,-sy,-stool.z);
  const stoolArt=createEnvironmentalProp("folding-stool",{width:.42,height:.37,depth:.42},oldStool);
  stoolArt.position.set(stool.x,sy,stool.z);details.add(stoolArt);
  const cy=floorAt(c.x,c.z);
  // One field case was opened to pack and never finished. Actual cavity
  // and a raised lid, rather than a solid box with another box on top.
  const cx=c.x-.31,cz=c.z;
  const oldCargo=new T.Group();oldCargo.name="fallback-oldCargo";
  box(cx,cy+.045,cz,.83,.09,.75,wood,0x655842,oldCargo);
  for(const dx of [-.38,.38])box(cx+dx,cy+.28,cz,.07,.45,.75,wood,0x94826a,oldCargo);
  for(const dz of [-.34,.34])box(cx,cy+.28,cz+dz,.69,.45,.07,wood,0x86755f,oldCargo);
  box(cx,cy+.11,cz,.68,.045,.60,solid,0x2d302a,oldCargo);
  const lidAngle=1.36,lidDepth=.74,lid=new T.BoxGeometry(.85,.065,lidDepth);
  lid.rotateX(-lidAngle);
  lid.translate(cx,cy+.49+Math.sin(lidAngle)*lidDepth*.5,cz-.35+Math.cos(lidAngle)*lidDepth*.5);
  part(lid,wood,0xa29174,oldCargo);
  for(const dx of [-.28,.28]){
    box(cx+dx,cy+.28,cz+.38,.075,.42,.025,metal,0x696b58,oldCargo);
    // Unlatched buckles hang down; neither case is a gameplay interaction.
    const clasp=new T.BoxGeometry(.073,.12,.028);
    clasp.rotateX(-.36);clasp.translate(cx+dx,cy+.43,cz+.41);part(clasp,metal,0x797461,oldCargo);
  }
  // Crumpled folded supplies inside the cavity and a discarded strap draped
  // across the front lip. Muted fabric, no luminous or collectible shapes.
  box(cx-.17,cy+.25,cz,.28,.16,.37,cloth,0x797d66,oldCargo,.20);
  box(cx+.12,cy+.31,cz-.06,.24,.25,.25,cloth,0x9b8b68,oldCargo,-.36);
  rod([cx+.10,cy+.33,cz+.06],[cx+.24,cy+.51,cz+.30],.018,solid,0x514b38,oldCargo,5);
  rod([cx+.24,cy+.51,cz+.30],[cx+.19,cy+.25,cz+.39],.018,solid,0x514b38,oldCargo,5);
  const oldCrate=new T.Group();oldCrate.name="fallback-closed-crate";
  box(c.x+.43,cy+.21,c.z,.58,.42,.55,metal,0x697263,oldCrate,-.06);
  box(c.x+.43,cy+.43,c.z,.62,.045,.58,metal,0x837d67,oldCrate,-.06);
  // Bedroll half-unwound on the adjacent case, a single loose strap.
  oval(c.x+.42,cy+.54,c.z-.04,.24,.115,.23,cloth,0x817963,oldCrate,.38);
  const looseFlap=surface(4,4,(u,v)=>[c.x+.15+u*.53,cy+.49+.035*Math.sin(u*6+v*5),c.z-.18+v*.39]);
  part(looseFlap,cloth,0xa1926d,oldCrate);
  box(c.x+.55,cy+.55,c.z-.04,.027,.20,.43,solid,0x3f4337,oldCrate,.38);
  oldCargo.position.set(-cx,-cy,-cz);
  const cargoArt=createEnvironmentalProp("open-toolbox",{width:.80,height:.78,depth:.67},oldCargo);
  cargoArt.position.set(cx,cy,cz);details.add(cargoArt);
  oldCrate.position.set(-c.x-.43,-cy,-c.z);
  const crateArt=createEnvironmentalProp("crate-a",{width:.58,height:.44,depth:.55},oldCrate);
  crateArt.position.set(c.x+.43,cy,c.z);details.add(crateArt);
  // Packed sleeping roll and folded canvas tied with leather straps:
  // form a coherent load of equipment on top of the original closed crate.
  // They are independent of asynchronous replacement asset success.
  const rollX=c.x+.41,rollY=cy+.56,rollZ=c.z+.10;
  rod([rollX-.24,rollY,rollZ],[rollX+.24,rollY+.015,rollZ],.11,cloth,0x98957c,details,12);
  for(const dx of [-.16,.16]){
    const strap=new T.TorusGeometry(.111,.014,5,16).rotateY(Math.PI/2);
    strap.translate(rollX+dx,rollY,rollZ);part(strap,solid,0x514b39,details);
  }
  box(c.x+.44,cy+.49,c.z-.10,.40,.10,.27,cloth,0xa29578,details,-.13);
  const thermos=createEnvironmentalProp("field-thermos",{width:.14,height:.25,depth:.11});
  thermos.position.set(c.x+.43,cy+.44,c.z-.08);details.add(thermos);
  // Cold kettle knocked into an awkward position within the hearth's existing
  // footprint. A soot-darkened, non-interactive prop (not a fresh flame).
  const kettleX=h.x+.12,kettleY=hy+.19,kettleZ=h.z+.02;
  const oldKettle=new T.Group();oldKettle.name="fallback-oldKettle";
  oval(kettleX,kettleY,kettleZ,.13,.115,.12,metal,0x444c43,oldKettle,.4);
  oval(kettleX-.035,kettleY+.102,kettleZ,.08,.028,.08,metal,0x343b34,oldKettle);
  rod([kettleX+.09,kettleY-.045,kettleZ],[kettleX+.23,kettleY-.075,kettleZ+.03],.031,metal,0x555d51,oldKettle);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/8,b=(i+1)*Math.PI/8;
    rod([kettleX+.105*Math.cos(a)-.035,kettleY+.067+.112*Math.sin(a),kettleZ],
        [kettleX+.105*Math.cos(b)-.035,kettleY+.067+.112*Math.sin(b),kettleZ],.011,metal,0x3e433b,oldKettle,5);
  }
  oldKettle.position.set(-kettleX,-hy-.04,-kettleZ);
  const potArt=createEnvironmentalProp("enamel-pot",{width:.34,height:.24,depth:.24},oldKettle);
  potArt.position.set(kettleX,hy+.04,kettleZ);details.add(potArt);
  // Ground moisture / used clearing: feathered color, no height or physics change.
  // Contact patches share one depth-safe draw, beneath the existing solid
  // camp objects. No geometry enters the free walking lane.
  const contact=new T.InstancedMesh(new T.PlaneGeometry().rotateX(-Math.PI/2),sharedArchitectureMaterial('contact'),4),pose=new T.Object3D();
  [[t.x,t.z,t.width+.34,t.depth+.34],[c.x,c.z,c.width+.37,c.depth+.23],[stool.x,stool.z,.65,.65],[h.x,h.z,1.9,1.75]].forEach(([x,z,w,d],i)=>{pose.position.set(x,floorAt(x,z)+.018,z);pose.scale.set(w,1,d);pose.updateMatrix();contact.setMatrixAt(i,pose.matrix);});
  contact.instanceMatrix.needsUpdate=true;details.add(contact);
  const patch=new T.Mesh(new T.PlaneGeometry(7.5,9.3),new T.MeshStandardMaterial({
    map:groundMark(),transparent:true,opacity:.52,depthWrite:false,roughness:1}));
  patch.rotation.x=-Math.PI/2;patch.position.set(s.x,base+.022,s.z);details.add(patch);
  for(const {parent,material,geos} of batches.values()){
    const combined=mergeGeometries(geos),indexed=mergeVertices(combined,1e-5);
    const mesh=new T.Mesh(indexed,material);mesh.receiveShadow=true;parent.add(mesh);
    combined.dispose();geos.forEach(g=>g.dispose());
  }
  return {root,details,update(x,z,tier=1){
    const d=Math.hypot(x-s.x,z-s.z);
    // Structural silhouette stays visible well before the clearing; tiny props
    // are culled only at a distance where they occupy a few pixels in the fog.
    root.visible=d<(root.visible?66:64);
    // Keep the entire tent, frame and low canopy. Sewing, pegs and small
    // table props do not need to be submitted through 30 m of valley fog.
    details.visible=d<(details.visible?27:24);
    textileHigh.visible=tier>0&&d<27;textileLow.visible=!textileHigh.visible;
  }};
}
