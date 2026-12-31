import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {cabinBoardTexture} from "./cabin-art.js";
import {architectureSurface} from "./architecture-materials.js";
import {stoneMassGeometry} from "./cave-art.js";
import {INTRO_CAMP,campPosts} from "./intro-camp-layout.js";

function texture(draw,w=512,h=512){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  const g=c.getContext("2d");draw(g,w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function canvasCloth(){
  return texture((g,w,h)=>{
    g.fillStyle="#88846b";g.fillRect(0,0,w,h);
    let seed=127;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for(let i=0;i<320;i++){
      const x=rand()*w,y=rand()*h,r=4+rand()*55;
      const d=g.createRadialGradient(x,y,0,x,y,r);d.addColorStop(0,i%3?"#363e2f26":"#c3ba9544");d.addColorStop(1,"#65594400");
      g.fillStyle=d;g.fillRect(x-r,y-r,r*2,r*2);
    }
    for(let i=0;i<w;i+=4){g.fillStyle=i%8?"#372f2221":"#b3a68e22";g.fillRect(i,0,1,h);g.fillRect(0,i,w,1);}
    // Stitched textile seams and rain streaks.
    g.strokeStyle="#4a4937";g.lineWidth=3;
    for(const x of [6,w*.5,w-6]){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
    g.strokeStyle="#a5a08a";g.lineWidth=1;g.setLineDash([4,5]);
    for(const x of [10,w*.5+4,w-10]){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
    g.setLineDash([]);
    for(let i=0;i<70;i++){g.fillStyle="#292f2526";g.fillRect(rand()*w,rand()*h,1+rand()*3,12+rand()*60);}
  });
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
  const {shelter:s,tent:t,hearth:h,cargo:c}=INTRO_CAMP;
  const cloth=new T.MeshStandardMaterial({...architectureSurface("canvas"),map:canvasCloth(),vertexColors:true,side:T.DoubleSide,roughness:1});
  const wood=new T.MeshStandardMaterial({...architectureSurface("timber"),map:cabinBoardTexture(),vertexColors:true,roughness:1});
  const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.9});
  const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.79,metalness:.27});
  const batches=new Map(),tmp=new T.Color();
  // One shared draw per material per detail group; all geometry includes
  // deterministic color variation and uses indexed-to-nonindexed conversion.
  function part(geometry,material,color,parent=root){
    const g=geometry.index?geometry.toNonIndexed():geometry;
    if(g!==geometry)geometry.dispose();
    tmp.set(color);const rgb=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<rgb.length;i+=3){rgb[i]=tmp.r;rgb[i+1]=tmp.g;rgb[i+2]=tmp.b;}
    g.setAttribute("color",new T.BufferAttribute(rgb,3));
    const key=parent.name+material.uuid;
    if(!batches.has(key))batches.set(key,{parent,material,geos:[]});
    batches.get(key).geos.push(g);
  }
  function box(x,y,z,w,h,d,m,color,parent=details,yaw=0){
    const g=new T.BoxGeometry(w,h,d);g.rotateY(yaw);g.translate(x,y,z);part(g,m,color,parent);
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
  // Rain tarp with cupped eaves and irregular fabric tension, not a rigid roof.
  const base=floorAt(s.x,s.z),top=base+s.ridge;
  for(const side of [-1,1]){
    const g=surface(8,12,(u,v)=>{
      const x=s.x+side*u*s.width/2,z=s.z+(v-.5)*s.depth;
      const y=top-(s.ridge-s.eave)*u-.13*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)
        +.045*Math.sin(v*17)*u+.028*Math.sin((u+v)*20)*Math.sin(Math.PI*v);
      return [x,y,z];
    });
    part(g,cloth,side<0?0x858d77:0x9a9677);
  }
  for(const [x,z] of campPosts()){
    const y=floorAt(x,z);
    rod([x,y,z],[x,base+s.eave+.02,z],.061,wood,0x7d7660);
    rod([x,y+.035,z],[x,y+.24,z],.077,metal,0x514f43);
    // Guy line goes out sideways; clear of the main walking corridor.
    const side=x<s.x?-1:1,ax=x+side*.62,az=z+(z<s.z?-.22:.22);
    rod([x,base+s.eave-.13,z],[ax,floorAt(ax,az)+.055,az],.013,solid,0x514d39,details,5);
    rod([ax,floorAt(ax,az)+.02,az],[ax,floorAt(ax,az)+.18,az],.022,metal,0x766c54,details);
  }
  for(const side of [-1,1]){
    const x=s.x+side*(s.width/2-.16);
    rod([x,base+s.eave,s.z-s.depth/2],[x,base+s.eave,s.z+s.depth/2],.039,wood,0x706756);
    for(const z of [s.z-s.depth/2+.18,s.z+s.depth/2-.18])
      rod([x,base+s.eave,z],[s.x,top-.035,z],.043,wood,0x7b705a);
  }
  rod([s.x,top-.04,s.z-s.depth/2],[s.x,top-.04,s.z+s.depth/2],.047,wood,0x7d745b);
  // Visible entrance sign hung from the front support; walking clearance >2m.
  const signZ=s.z+s.depth*.5-.09,signY=base+2.42;
  box(s.x,signY,signZ,1.88,.47,.055,wood,0xb0a186,root);
  const sign=new T.Mesh(new T.PlaneGeometry(1.82,.44),new T.MeshStandardMaterial({
    map:campSign(),roughness:.95,emissive:0x6d5f3b,emissiveIntensity:.32}));
  sign.position.set(s.x,signY,signZ+.031);root.add(sign);
  for(const dx of [-.66,.66])rod([s.x+dx,signY+.22,signZ],[s.x+dx,top-.24,signZ],.014,solid,0x403b30,details,5);
  // Hanging lamp is the landmark, not a glowing narrative pickup.
  const lx=s.x,lz=s.z-.12,ly=base+2.48;
  rod([lx,top-.03,lz],[lx,ly+.18,lz],.016,metal,0x5e584a);
  box(lx,ly-.19,lz,.26,.08,.23,metal,0x46483e,root);
  box(lx,ly+.16,lz,.25,.075,.22,metal,0x4c4940,root);
  for(const dx of [-.108,.108])for(const dz of [-.086,.086])rod([lx+dx,ly-.15,lz+dz],[lx+dx,ly+.12,lz+dz],.014,metal,0x5d5643);
  const glow=new T.Mesh(new T.BoxGeometry(.185,.24,.14),new T.MeshBasicMaterial({color:0xc9a469}));
  glow.position.set(lx,ly,lz);root.add(glow);
  const lamp=new T.PointLight(0xffc48b,7.2,12,2);lamp.position.set(lx,ly-.15,lz);root.add(lamp);
  // Dark, half-deflated sleeping tent. The closed flap prevents a false
  // promise of a playable interior. Original mud/stitching texture.
  const tb=floorAt(t.x,t.z);
  for(const side of [-1,1]){
    part(surface(11,10,(u,v)=>{
      const a=u*Math.PI*.5,x=t.x+side*Math.sin(a)*t.width*.5;
      const z=t.z+(v-.5)*t.depth;
      const y=tb+Math.cos(a)*t.height*(.94+.06*Math.sin(v*Math.PI))+.035*Math.sin(u*19+v*11)*Math.sin(a);
      return [x,y+.04,z];
    }),cloth,side<0?0x6f7860:0x858368);
  }
  // A roughly torn outer canvas seam facing the shelter. The dark
  // backing remains closed, so it never promises an explorable tent.
  const tornCanvas=(u,v,lift=0)=>{
    const a=u*Math.PI*.5;
    return [t.x-Math.sin(a)*t.width*.5-lift,tb+Math.cos(a)*t.height*(.94+.06*Math.sin(v*Math.PI))+.035*Math.sin(u*19+v*11)*Math.sin(a)+.04,
      t.z+(v-.5)*t.depth];
  };
  part(surface(5,8,(u,v)=>tornCanvas(.37+.32*v+(u-.5)*(.08+.06*Math.sin(Math.PI*v)+.025*Math.cos(v*37)),.35+.24*v,.025)),cloth,0x353c32,details);
  part(surface(3,8,(u,v)=>tornCanvas(.37+.32*v+(.048+.025*Math.cos(v*37))+u*.064,.35+.24*v,.03+.065*Math.sin(Math.PI*u)*Math.sin(Math.PI*v))),cloth,0xa69b78,details);
  for(const side of [-1,1]){
    const endZ=t.z+side*t.depth/2;
    part(surface(24,5,(u,v)=>{
      const a=(u-.5)*Math.PI,x=t.x+Math.sin(a)*t.width/2;
      return [x,tb+.035+Math.cos(a)*t.height*.94*v,endZ-.05*(1-v)];
    }),cloth,side>0?0x525b50:0x77785d);
  }
  for(const dz of [-t.depth/2,t.depth/2]){
    for(let i=0;i<16;i++){
      const a=-Math.PI/2+i*Math.PI/16,b=a+Math.PI/16;
      rod([t.x+Math.sin(a)*t.width/2,tb+.05+Math.cos(a)*t.height*.94,t.z+dz],
          [t.x+Math.sin(b)*t.width/2,tb+.05+Math.cos(b)*t.height*.94,t.z+dz],.018,solid,0x31372d,root,5);
    }
  }
  // Folded flap seam, zip and scuffed lower skirt.
  rod([t.x,tb+.06,t.z+t.depth/2+.015],[t.x,tb+t.height*.88,t.z+t.depth/2+.015],.019,solid,0x32382d,details,5);
  box(t.x,tb+.18,t.z+t.depth/2+.019,.065,.09,.024,metal,0x86785b);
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
  const seat=new T.BoxGeometry(.37,.064,.37);
  seat.rotateZ(-.64);seat.translate(stool.x,sy+.23,stool.z);part(seat,cloth,0x82765d,details);
  for(const dz of [-.14,.14]){
    rod([stool.x-.18,sy+.035,stool.z+dz],[stool.x+.16,sy+.30,stool.z+dz],.022,wood,0x81725b,details);
    rod([stool.x+.15,sy+.03,stool.z+dz],[stool.x-.14,sy+.18,stool.z+dz],.022,wood,0x81725b,details);
  }
  rod([stool.x-.03,sy+.11,stool.z-.15],[stool.x-.03,sy+.11,stool.z+.15],.016,metal,0x4c4940,details);
  const cy=floorAt(c.x,c.z);
  // One field case was opened to pack and never finished. Actual cavity
  // and a raised lid, rather than a solid box with another box on top.
  const cx=c.x-.31,cz=c.z;
  box(cx,cy+.045,cz,.83,.09,.75,wood,0x655842);
  for(const dx of [-.38,.38])box(cx+dx,cy+.28,cz,.07,.45,.75,wood,0x94826a);
  for(const dz of [-.34,.34])box(cx,cy+.28,cz+dz,.69,.45,.07,wood,0x86755f);
  box(cx,cy+.11,cz,.68,.045,.60,solid,0x2d302a);
  const lidAngle=1.36,lidDepth=.74,lid=new T.BoxGeometry(.85,.065,lidDepth);
  lid.rotateX(-lidAngle);
  lid.translate(cx,cy+.49+Math.sin(lidAngle)*lidDepth*.5,cz-.35+Math.cos(lidAngle)*lidDepth*.5);
  part(lid,wood,0xa29174,details);
  for(const dx of [-.28,.28]){
    box(cx+dx,cy+.28,cz+.38,.075,.42,.025,metal,0x696b58);
    // Unlatched buckles hang down; neither case is a gameplay interaction.
    const clasp=new T.BoxGeometry(.073,.12,.028);
    clasp.rotateX(-.36);clasp.translate(cx+dx,cy+.43,cz+.41);part(clasp,metal,0x797461,details);
  }
  // Crumpled folded supplies inside the cavity and a discarded strap draped
  // across the front lip. Muted fabric, no luminous or collectible shapes.
  box(cx-.17,cy+.25,cz,.28,.16,.37,cloth,0x797d66,details,.20);
  box(cx+.12,cy+.31,cz-.06,.24,.25,.25,cloth,0x9b8b68,details,-.36);
  rod([cx+.10,cy+.33,cz+.06],[cx+.24,cy+.51,cz+.30],.018,solid,0x514b38,details,5);
  rod([cx+.24,cy+.51,cz+.30],[cx+.19,cy+.25,cz+.39],.018,solid,0x514b38,details,5);
  box(c.x+.43,cy+.21,c.z,.58,.42,.55,metal,0x697263,details,-.06);
  box(c.x+.43,cy+.43,c.z,.62,.045,.58,metal,0x837d67,details,-.06);
  // Bedroll half-unwound on the adjacent case, a single loose strap.
  oval(c.x+.42,cy+.54,c.z-.04,.24,.115,.23,cloth,0x817963,details,.38);
  const looseFlap=surface(4,4,(u,v)=>[c.x+.15+u*.53,cy+.49+.035*Math.sin(u*6+v*5),c.z-.18+v*.39]);
  part(looseFlap,cloth,0xa1926d,details);
  box(c.x+.55,cy+.55,c.z-.04,.027,.20,.43,solid,0x3f4337,details,.38);
  // Cold kettle knocked into an awkward position within the hearth's existing
  // footprint. A soot-darkened, non-interactive prop (not a fresh flame).
  const kettleX=h.x+.12,kettleY=hy+.19,kettleZ=h.z+.02;
  oval(kettleX,kettleY,kettleZ,.13,.115,.12,metal,0x444c43,details,.4);
  oval(kettleX-.035,kettleY+.102,kettleZ,.08,.028,.08,metal,0x343b34);
  rod([kettleX+.09,kettleY-.045,kettleZ],[kettleX+.23,kettleY-.075,kettleZ+.03],.031,metal,0x555d51,details);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/8,b=(i+1)*Math.PI/8;
    rod([kettleX+.105*Math.cos(a)-.035,kettleY+.067+.112*Math.sin(a),kettleZ],
        [kettleX+.105*Math.cos(b)-.035,kettleY+.067+.112*Math.sin(b),kettleZ],.011,metal,0x3e433b,details,5);
  }
  // Ground moisture / used clearing: feathered color, no height or physics change.
  const patch=new T.Mesh(new T.PlaneGeometry(7.5,9.3),new T.MeshStandardMaterial({
    map:groundMark(),transparent:true,opacity:.64,depthWrite:false,roughness:1}));
  patch.rotation.x=-Math.PI/2;patch.position.set(s.x,base+.022,s.z);details.add(patch);
  for(const {parent,material,geos} of batches.values()){
    const mesh=new T.Mesh(mergeGeometries(geos),material);mesh.receiveShadow=true;parent.add(mesh);
    geos.forEach(g=>g.dispose());
  }
  return {root,details,update(x,z){
    const d=Math.hypot(x-s.x,z-s.z);
    // Structural silhouette stays visible well before the clearing; tiny props
    // are culled only at a distance where they occupy a few pixels in the fog.
    root.visible=d<64;details.visible=d<34;
  }};
}
