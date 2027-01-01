import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rainVisualDetail } from './rain-surface-data.js';
import { INTRO_CAMP } from './intro-camp-layout.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { cluePlacement,shouldObserveRoom,roomAt,weatherAt,clawNearWall } from './interior-atmosphere-layout.js';

// All decorations are shallow wall decals or attached to existing furniture.
// No geometry introduced here enters a new collision envelope.
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,metalness:.08});
const cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(.5,.5,1,8,1);
const dummy=new T.Object3D(), tint=new T.Color();
function meshFromParts(parts){
 const gs=parts.map(([x,y,z,w,h,d,c,rx=0,ry=0,rz=0,type='box'])=>{
  const g=(type==='cylinder'?cylinder:cube).clone();dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();g.applyMatrix4(dummy.matrix);
  const a=new Float32Array(g.attributes.position.count*3);tint.set(c);for(let i=0;i<a.length;i+=3){a[i]=tint.r;a[i+1]=tint.g;a[i+2]=tint.b;}g.setAttribute('color',new T.BufferAttribute(a,3));return g;
 });
 const geometry=mergeGeometries(gs,false);for(const g of gs)g.dispose();return new T.Mesh(geometry,material);
}
function texture(draw,w=256,h=256){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;
}
function clawTexture(fresh){
 return texture((g,w,h)=>{
  g.clearRect(0,0,w,h);
  for(let i=0;i<4;i++){const x=48+i*45,y=33+Math.sin(i*2.7)*7;
   g.lineCap='round';g.lineJoin='round';
   const trace=(shift)=>{g.beginPath();g.moveTo(x+shift,y);g.bezierCurveTo(x-15+shift,73,x+10+shift,137,x-22+shift,211+i*5);};
   g.strokeStyle=fresh?'#9c7d4870':'#b5986460';g.lineWidth=fresh?12:9;trace(2);g.stroke();
   g.strokeStyle=fresh?'#211a16ee':'#27231eba';g.lineWidth=7;trace(0);g.stroke();
   g.strokeStyle=fresh?'#d2bb7bba':'#7b685464';g.lineWidth=1.5;trace(-4);g.stroke();
  }
 });
}
const clawMaps={old:null,fresh:null};
function claws(fresh=false){
 const key=fresh?'fresh':'old';clawMaps[key]??=new T.MeshStandardMaterial({map:clawTexture(fresh),transparent:true,alphaTest:.03,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2});
 return new T.Mesh(new T.PlaneGeometry(fresh?.96:.7,fresh?1.06:.83),clawMaps[key]);
}
let paperMat,posterMat,crackMat;
function paperTexture(){
 return texture((g,w,h)=>{
  g.fillStyle='#b8a786';g.fillRect(0,0,w,h);g.fillStyle='#88734c';
  for(let i=0;i<14;i++){g.globalAlpha=.22;g.beginPath();g.arc((i*71)%w,(i*39)%h,8+(i*3)%23,0,Math.PI*2);g.fill();}
  g.globalAlpha=1;g.fillStyle='#2e342a';g.font='bold 17px sans-serif';g.fillText('HLIADKA / 03',15,29);
  g.lineWidth=1.5;g.strokeStyle='#514935';
  for(let i=0;i<7;i++){const y=45+i*13;g.beginPath();g.moveTo(16,y);for(let j=0;j<12;j++)g.lineTo(16+j*11,y+Math.sin(i*3+j*4)*2);g.stroke();}
  g.strokeStyle='#694b3b';g.lineWidth=3;g.strokeRect(17,157,48,36);g.fillStyle='#704c3f';g.font='bold 12px sans-serif';g.fillText('NÁLEZ',20,178);
 });
}
function noticeTexture(){
 return texture((g,w,h)=>{
  g.fillStyle='#b2a183';g.fillRect(0,0,w,h);g.fillStyle='#55452f';g.fillRect(7,7,w-14,h-14);g.fillStyle='#c1ab80';g.fillRect(11,11,w-22,h-22);
  g.fillStyle='#33362f';g.font='bold 19px sans-serif';g.textAlign='center';g.fillText('NEZVESTNÍ',w/2,36);g.font='bold 10px sans-serif';g.fillText('ZÁZNAM LESNEJ HLIADKY',w/2,53);
  for(let i=0;i<2;i++){const x=29+i*106;g.fillStyle='#7d7969';g.fillRect(x,69,92,103);g.fillStyle='#3f423a';g.beginPath();g.ellipse(x+46,100,21,26,0,0,Math.PI*2);g.fill();g.beginPath();g.ellipse(x+46,145,35,28,0,0,Math.PI*2);g.fill();g.fillStyle='#504435';g.fillRect(x,180,92,6);}
  g.font='11px sans-serif';g.fillStyle='#534b3a';g.fillText('NEVYRAZTE ZA HLASOM',w/2,216);g.lineWidth=2;g.strokeStyle='#73533d';g.beginPath();g.moveTo(32,228);g.lineTo(222,224);g.stroke();
 });
}
function crackedGlass(){
 return texture((g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#b3b9a82e';g.fillRect(0,0,w,h);g.strokeStyle='#b8c5b7a0';g.lineWidth=1.5;
 for(const [x,y] of [[15,0],[0,38],[210,0],[256,154],[0,235],[146,256]]){g.beginPath();g.moveTo(96,148);g.lineTo((96+x)*.54,(148+y)*.46);g.lineTo(x,y);g.stroke();}
 for(let i=0;i<30;i++){g.fillStyle='#73614a38';g.beginPath();g.arc((i*71)%w,(i*17)%h,2+(i*11)%16,0,Math.PI*2);g.fill();}
 });
}
function addPaper(group,p){
 paperMat??=new T.MeshStandardMaterial({map:paperTexture(),roughness:.94});
 const paper=new T.Mesh(new T.PlaneGeometry(.30,.19),paperMat);paper.position.set(p.x,p.y+.004,p.z+.22);paper.rotation.set(-Math.PI/2,0,-.17);group.add(paper);
 return paper;
}
function addPoster(group,r){
 posterMat??=new T.MeshStandardMaterial({map:noticeTexture(),roughness:.95});
 const p=new T.Mesh(new T.PlaneGeometry(.42,.55),posterMat);p.position.set(r.type==='story'?-2.45:-3.182,1.52,.62);p.rotation.y=Math.PI/2;group.add(p);
}
function lamp(height=2.76){
 const g=new T.Group();g.position.set(0,height,-1.25);
 const m=meshFromParts([[0,-.19,0,.052,.39,.052,0x35423e],[0,-.40,0,.45,.18,.45,0x57635d,0,0,0,'cylinder'],[0,-.50,0,.33,.06,.33,0x282e29,0,0,0,'cylinder']]);g.add(m);
 const glow=new T.Mesh(new T.CircleGeometry(.15,10),new T.MeshBasicMaterial({color:0xbba77b}));glow.rotation.x=Math.PI/2;glow.position.y=-.534;g.add(glow);
 return g;
}
function addMirror(g,mobile,room){
 const plane=new T.PlaneGeometry(.56,.74),frame=meshFromParts([
  [-3.15,1.62-.405,.30,.09,.07,.63,0x665342],[-3.15,1.62+.405,.30,.09,.07,.63,0x665342],
  [-3.15,1.62,-.015,.09,.75,.07,0x665342],[-3.15,1.62,.615,.09,.75,.07,0x665342]
 ]);g.add(frame);
 const mirror=new Reflector(plane,{color:0x82968a,textureWidth:mobile?96:192,textureHeight:mobile?128:256,multisample:0,clipBias:.004});
 mirror.rotation.y=Math.PI/2;mirror.position.set(-3.091,1.62,.30);
 const render=mirror.onBeforeRender;let last=-Infinity,unsupported=false;
 mirror.onBeforeRender=function(renderer,scene,camera,...args){
  if(unsupported)return;
  if(!renderer.extensions.has('EXT_color_buffer_float')){unsupported=true;this.material=new T.MeshStandardMaterial({color:0x5d706b,metalness:.78,roughness:.29});return;}
  const now=performance.now();
  // One small reflection, only when in the actual viewing frustum. Limit
  // refresh to ~3Hz on mobile, without creating an alternate render camera loop.
  if(now-last<(mobile?340:95))return;
  last=now;
  // The actual opposite wall and furniture are reflected, not the entire
  // kilometre-wide valley. The room's existing instanced batches and any
  // nearby dynamic characters stay in the virtual camera; everything else
  // is restored immediately, even if a driver raises during the render.
  const hidden=[];
  for(const child of scene.children){
   if(!child.visible||child===g||child.isLight||child.isCamera)continue;
   const b=child.userData?.architectureBuilding;
   const own=Boolean(b&&Math.abs(b.x-room.x)<.01&&Math.abs(b.z-room.z)<.01);
   const nearby=!b&&Math.hypot(child.position.x-room.x,child.position.z-room.z)<5.2&&!child.isInstancedMesh;
   if(!own&&!nearby){hidden.push(child);child.visible=false;}
  }
  try{render.call(this,renderer,scene,camera,...args);}finally{for(const child of hidden)child.visible=true;}
 };
 g.add(mirror);
 crackMat??=new T.MeshBasicMaterial({map:crackedGlass(),transparent:true,depthWrite:false,alphaTest:.01,polygonOffset:true,polygonOffsetFactor:-1});
 const crack=new T.Mesh(plane,crackMat);crack.position.copy(mirror.position);crack.position.x+=.006;crack.rotation.copy(mirror.rotation);g.add(crack);
 return mirror;
}
function addDevice(g,p){
 const radio=p.kind==='radio',x=radio?-1.65:-1.55,y=radio?.83:.83,z=-1.87;
 const parts=radio?[
  [x,y+.14,z,.51,.28,.31,0x333d37],
  [x-.12,y+.14,z+.163,.21,.17,.018,0x141c19],
  [x+.13,y+.11,z+.165,.09,.09,.028,0x8c7c53,Math.PI/2,0,0,'cylinder'],
  [x+.13,y+.34,z-.10,.018,.45,.018,0x776a4b,0,0,-.26]
 ]:[
  [x,y+.23,z,.62,.46,.39,0x433e31],
  [x-.055,y+.24,z+.204,.43,.32,.034,0x222b29],
  [x+.25,y+.24,z+.205,.07,.20,.025,0x5d5547],
  [x-.17,y+.015,z,.13,.03,.23,0x252b27],[x+.17,y+.015,z,.13,.03,.23,0x252b27]
 ];if(radio)for(let i=0;i<5;i++)parts.push([x-.20+i*.035,y+.14,z+.175,.011,.13,.009,0x6a7165]);g.add(meshFromParts(parts));
 const screenMaterial=radio?new T.MeshBasicMaterial({color:0x263e34}):new T.ShaderMaterial({
  uniforms:{time:{value:0},on:{value:0}},
  vertexShader:'varying vec2 vUV;void main(){vUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vUV;uniform float time;uniform float on;
   float random(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   void main(){vec2 cell=floor(vUV*vec2(85.,52.));float n=random(cell+floor(time*13.));
   float scan=.68+.32*step(.5,fract(vUV.y*45.));float roll=.18*step(.92,fract(vUV.y+time*.15));
   vec3 off=vec3(.025,.037,.031);vec3 lit=vec3(.33,.51,.40)*(.19+.81*n)*scan+roll;
   gl_FragColor=vec4(mix(off,lit,on),1.);}`
 });
 const screen=new T.Mesh(new T.PlaneGeometry(radio?.07:.408,radio?.035:.298),screenMaterial);
 screen.position.set(radio?x+.16:x-.055,y+(radio?.19:.24),z+(radio?.179:.225));g.add(screen);
 return {screen,until:-Infinity,radio};
}
function createRain(scene,mobile,rooms){
 const capacity=mobile?144:208,g=new T.BufferGeometry(),positions=new Float32Array(capacity*6),colors=new Float32Array(capacity*6),seeds=[];
 g.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
 g.setAttribute('color',new T.BufferAttribute(colors,3).setUsage(T.DynamicDrawUsage));
 const tent={x:INTRO_CAMP.tent.x,z:INTRO_CAMP.tent.z,halfX:INTRO_CAMP.tent.width/2,halfZ:INTRO_CAMP.tent.depth/2,type:'tent'};
 const covers=[...rooms,tent];
 let seed=339749;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<capacity;i++)seeds.push([(random()-.5)*23,(random()-.5)*23,random(),.18+random()*.29,7+random()*4]);
 const mat=new T.LineBasicMaterial({color:0x91a9ad,vertexColors:true,transparent:true,opacity:.2,depthWrite:false});
 const rain=new T.LineSegments(g,mat);rain.name='woods-rain-streaks';rain.frustumCulled=false;rain.visible=false;scene.add(rain);
 let blockedDrops=0,activeDrops=0;
 return {rain,blocked:()=>blockedDrops,activeDrops:()=>activeDrops,update(camera,t,intensity,{detail=1,reducedMotion=false}={}){
  rain.visible=intensity>.035&&camera.position.z<400;
  blockedDrops=activeDrops=0;if(!rain.visible)return;
  // Rain still remains visible through open entrances when sheltered, but
  // any line entering the footprint beneath a roof is clipped to its cover.
  const profile=rainVisualDetail(detail,reducedMotion);
  const count=Math.min(capacity,Math.round(profile.dropCount*(mobile?1:1.35)));
  g.setDrawRange(0,count*2);activeDrops=count;
  const roots=covers.filter(r=>Math.abs(r.x-camera.position.x)<r.halfX+13&&Math.abs(r.z-camera.position.z)<r.halfZ+13);
  const base=camera.position.y-1.10;
  mat.opacity=(.12+.26*intensity)*(reducedMotion?.73:1);
  const wrap=v=>(v+11.5)%23<0?(v+11.5)%23+11.5:(v+11.5)%23-11.5;
  for(let i=0;i<count;i++){
   const [sx,sz,phase,len,speed]=seeds[i],drift=reducedMotion?0:t*.18;
   let x=wrap(sx+drift),z=wrap(sz-drift*.40),y=5.1-((t*speed/6+phase)%1)*6;
   const length=len*(reducedMotion?.65:1),j=i*6;
   const cover=roots.find(r=>Math.abs(r.x-camera.position.x-x)<r.halfX+.25&&Math.abs(r.z-camera.position.z-z)<r.halfZ+.25);
   const roof=cover?(cover.type==='shelter'?3.2:cover.type==='tent'?1.78:cover.type==='facility'?5.5:5.0):0;
   let hidden=false,remaining=length;
   if(cover&&y+base<roof){
    const shift=roof-y-base;
    blockedDrops++;
    if(shift>=length)hidden=true;
    else {remaining=length-shift;x-=.19*shift;z+=.075*shift;y+=shift;}
   }
   positions[j]=x;positions[j+1]=y;positions[j+2]=z;
   positions[j+3]=hidden?x:x-.19*remaining;positions[j+4]=hidden?y:y+remaining;positions[j+5]=hidden?z:z+.075*remaining;
   // Taper light along each short streak, dim near-camera lines and distant
   // weather; no white overlay and no extra render pass / particles.
   const distance=Math.hypot(x,z),near=Math.min(1,distance/2.5),far=Math.max(.22,1-distance/17);
   const shade=(.48+.38*phase)*near*far;
   colors[j]=shade;colors[j+1]=shade;colors[j+2]=shade;
   colors[j+3]=shade*.25;colors[j+4]=shade*.25;colors[j+5]=shade*.25;
  }
  g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;
  rain.position.set(camera.position.x,camera.position.y-1.10,camera.position.z);
 }};
}
export function createInteriorAtmosphere(scene,rooms,{mobile=true}={}){
 const entries=[],rain=createRain(scene,mobile,rooms);
 for(const room of rooms){
  if(room.type!=='hut'&&room.type!=='story')continue;
  const g=new T.Group();g.position.set(room.x,0,room.z);g.visible=false;scene.add(g);
  const old=claws(false);old.position.set(room.type==='story'?2.449:3.181,1.12+.35*Math.abs(Math.sin(room.x*.7)),1.18+.63*Math.cos(room.z*.22));old.rotation.y=-Math.PI/2;g.add(old);
  const fresh=claws(true);fresh.visible=false;
  // A second decal appears only after the actual creature reaches this wall.
  fresh.position.set(room.type==='story'?2.449:3.181,1.5,-.05);fresh.rotation.y=-Math.PI/2;g.add(fresh);
  if(['story','village-0','hut187'].includes(room.id))addPoster(g,room);
  // Repaired lower wall seams, oxidized fasteners, and worn boot marks
  // attached to the existing room envelope. No extra light or shadow.
  const inside=room.type==='story'?2.439:3.17;
  const seams=[];
  for(const side of [-1,1]){
   const x=inside*side;
   seams.push([x,.129,0,.043,.202,(room.halfZ-.28)*2,0x493829],
              [x-side*.016,.23,0,.063,.029,(room.halfZ-.28)*2,0x705238]);
   for(let i=-2;i<=2;i++){
    const z=i*.84;
    seams.push([x-side*.027,.168,z,.021,.026,.026,0x292925,0,0,Math.PI*.5,'cylinder']);
    if(Math.sin(room.z+z*13+side)>.18)seams.push([x-side*.034,.083,z,.032,.024,.48,0x271e18,Math.sin(i)*.08,0,0]);
   }
  }
  for(let k=0;k<14;k++){
   const x=.53*Math.sin(k*1.87+room.x)*(.55+.03*k),z=room.halfZ-.37-k*.108;
   seams.push([x,.014,z,.056+.042*Math.abs(Math.sin(k)),.006,.112,0x3e3224,0,.74*Math.sin(k+room.z),0]);
  }
  g.add(meshFromParts(seams));
  const hanging=lamp(room.type==='story'?3.02:2.79);g.add(hanging);
  const p=cluePlacement(room.id);let device=null,mirror=null;
  if(p){
   if(p.kind==='note')addPaper(g,p);else device=addDevice(g,p);
   // Flat scattered sheet, a torn tag and a broken handle on already-solid
   // tabletop, using one merged draw instead of several loose meshes.
   const clutter=[[-2.15,.823,-1.48,.29,.012,.17,0xa69b7a,0,.38,0],[-2.36,.826,-1.42,.22,.012,.045,0x70624c,0,-.53,0],[-2.71,.85,-1.53,.10,.045,.095,0x434a42,0,.18,.21]];
   // Broken stool and split board lean into the old left workbench's
   // collision footprint; no visually solid object enters the centre aisle.
   if(['village-1','hut201','village-2','fishers-camp'].includes(room.id))clutter.push(
    [-2.57,.14,-1.85,.37,.09,.43,0x4a3d2c,.24,.31,.34],
    [-2.52,.23,-1.81,.065,.51,.07,0x514333,0,-.28,.97],
    [-2.72,.27,-1.83,.07,.45,.07,0x65533b,.82,.16,.51],
    [-2.35,.20,-1.91,.56,.05,.22,0x5d503b,.15,.45,-.20]
   );
   g.add(meshFromParts(clutter));
  }
  if(room.id==='village-0')mirror=addMirror(g,mobile,room);
  entries.push({room,g,old,fresh,hanging,p,device,mirror,damage:false});
 }
 let current=null,currentRain=0,elapsed=0;
 function update(camera,t,creature=null,weatherVisual={}){
  elapsed=Number.isFinite(t)?t:elapsed;
  const {x,z}=camera.position;
  current=roomAt(x,z,rooms);currentRain=weatherAt(elapsed);
  for(const entry of entries){
   const {room,g,fresh,hanging,device,mirror}=entry;
   if(!entry.damage&&clawNearWall(room,creature)){
    entry.damage=true;
    const dx=creature.x-room.x,dz=creature.z-room.z;
    if(Math.abs(dx)>=room.halfX-.15){
     const side=Math.sign(dx);fresh.position.set(side*(room.type==='story'?2.449:3.181),1.5,Math.max(-room.halfZ+.65,Math.min(room.halfZ-.65,dz)));
     fresh.rotation.y=-side*Math.PI/2;
    }else{
     fresh.position.set(Math.max(-room.halfX+.65,Math.min(room.halfX-.65,dx)),1.5,-(room.type==='story'?2.245:2.796));fresh.rotation.y=0;
    }
   }
   const near=shouldObserveRoom(room,x,z);g.visible=near;
   if(!near)continue;
   fresh.visible=entry.damage;
   const phase=room.x*.17+room.z*.11,wind=.028+currentRain*.075;
   hanging.rotation.z=Math.sin(elapsed*1.29+phase)*wind;hanging.rotation.x=Math.sin(elapsed*.91+phase)*wind*.64;
   if(device){const on=elapsed<device.until;
    if(device.radio)device.screen.material.color.setHex(on?(Math.sin(elapsed*21)>.2?0xa9d2b9:0x5e7465):0x263e34);
    else {device.screen.material.uniforms.on.value=on?1:0;device.screen.material.uniforms.time.value=elapsed;}
   }
   if(mirror)mirror.visible=current?.id===room.id&&Math.hypot(x-(room.x-3.1),z-(room.z+.3))<3.0;
  }
  rain.update(camera,elapsed,currentRain,weatherVisual);
  return {room:current?.profile??'outdoor',rain:currentRain};
 }
 function register(interactions,{read,play,isInside,notice=()=>{}}){
  for(const entry of entries){
   const p=entry.p,r=entry.room;
   if(!p)continue;
   interactions.register({id:p.id,priority:1,radius:1.05,getPosition:()=>({x:r.x+p.x,y:p.y,z:r.z+p.z+.22}),
    isVisible:()=>isInside(r),getPrompt:()=>{
     const live=entry.device&&elapsed<entry.device.until;
     return {description:p.kind==='crt'?'Starý televízor':p.kind==='radio'?'Vysielačka strážcu':'Stopa z poslednej hliadky',actionLabel:p.kind==='note'||live?'PREČÍTAŤ ZÁZNAM':'ZAPNÚŤ',disabled:false,ariaLabel:p.kind==='note'||live?'Prečítať záznam':'Zapnúť prístroj'};
    },
    action:()=>{
     if(!isInside(r))return false;
     if(entry.device&&elapsed>=entry.device.until){
      entry.device.until=elapsed+18;play(p.kind,r,p);notice(p.kind);return true;
     }
     play('paper',r,p);return read(p);
    }
   });
  }
 }
 return {update,register,debug:()=>({room:current?.profile??'outdoor',rain:currentRain,rainVisible:rain.rain.visible,coveredDrops:rain.blocked(),rainDrops:rain.activeDrops(),visible:entries.filter(e=>e.g.visible).map(e=>e.room.id),damaged:entries.filter(e=>e.damage).map(e=>e.room.id),devices:entries.filter(e=>e.device&&elapsed<e.device.until).map(e=>e.room.id)})};
}
