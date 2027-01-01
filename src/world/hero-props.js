import {createPropContactShadow} from "./contact-shadows.js";
import * as T from 'three';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {heroAtlasMaterial,remapHeroUV} from './hero-prop-materials.js';
import {PROP_ENVELOPES as E} from './hero-prop-layout.js';

// A single PBR mesh per static prop. All animation and interaction roots stay
// in the owning game system, so mesh swaps never alter saves or colliders.
const geometryCache=new Map();
function make(name,build){
 if(geometryCache.has(name))return new T.Mesh(geometryCache.get(name),heroAtlasMaterial());
 const parts=[];
 function part(geometry,kind,position=[0,0,0],rotation=[0,0,0]){
  geometry.rotateX(rotation[0]);geometry.rotateY(rotation[1]);geometry.rotateZ(rotation[2]);
  geometry.translate(...position);
  if(geometry.index){const non=geometry.toNonIndexed();geometry.dispose();geometry=non;}
  parts.push(remapHeroUV(geometry,kind));
 }
 const box=(kind,w,h,d,x=0,y=0,z=0,r=.006,rotation=[0,0,0])=>part(
  r>0&&Math.min(w,h,d)>=.022?new RoundedBoxGeometry(w,h,d,1,Math.min(r,w*.45,h*.45,d*.45)):new T.BoxGeometry(w,h,d),kind,[x,y,z],rotation);
 const plane=(kind,w,h,x,y,z,rotation=[0,0,0])=>part(new T.PlaneGeometry(w,h),kind,[x,y,z],rotation);
 const cyl=(kind,r1,r2,h,x,y,z,rotation=[0,0,0],segments=12)=>part(new T.CylinderGeometry(r1,r2,h,segments),kind,[x,y,z],rotation);
 const torus=(kind,r,t,x,y,z,rotation=[0,0,0],arc=Math.PI*2)=>part(new T.TorusGeometry(r,t,r>.3?8:5,r>.3?40:16,arc),kind,[x,y,z],rotation);
 const screw=(x,y,z,rot=[0,0,0],r=.009)=>cyl('steel',r,r,.004,x,y,z,rot,8);
 // Tailored sewn pouch: shaped panel corners, compressed zipper band, raised
 // fabric folds. A low-resolution longitudinal section preserves a soft silhouette.
 const sewnPouch=(kind,w,h,d,x,y,z)=>{
  const geometry=new T.SphereGeometry(1,28,16);
  const a=geometry.getAttribute('position');
  for(let i=0;i<a.count;i++){
   const px=a.getX(i),py=a.getY(i),pz=a.getZ(i);
   const squircle=q=>Math.sign(q)*Math.pow(Math.abs(q),.42);
   const fold=.035*Math.cos(px*13+pz*7)*Math.sin(py*11)*(1-py*py);
   a.setXYZ(i,squircle(px)*w*.5*(1+fold),squircle(py)*h*.5*(1+.06*Math.cos(px*8)),squircle(pz)*d*.5*(1+fold));
  }
  geometry.computeVertexNormals();part(geometry,kind,[x,y,z]);
 };
 build({part,box,plane,cyl,torus,screw,sewnPouch});
 const combined=mergeGeometries(parts,false);
 for(const p of parts)p.dispose();
 if(!combined)throw Error('Incompatible hero meshes '+name);
 // Keep UV seams and normal splits but reuse coincident vertex attributes.
 const merged=mergeVertices(combined,1e-5);combined.dispose();
 merged.computeBoundingBox();merged.computeBoundingSphere();geometryCache.set(name,merged);
 const mesh=new T.Mesh(merged,heroAtlasMaterial());mesh.name=name;mesh.receiveShadow=true;return mesh;
}
function add(parent,name,build){
 const mesh=make(name,build);parent.add(mesh);
 if(!/wheel|screwdriver|cabinet|terminal|cartridge|access card/i.test(name)){
   const bounds=mesh.geometry.boundingBox;
   if(bounds){
     const shade=createPropContactShadow((bounds.max.x-bounds.min.x)*1.24,(bounds.max.z-bounds.min.z)*1.24,bounds.min.y+.005);
     shade.position.x=(bounds.max.x+bounds.min.x)/2;shade.position.z=(bounds.max.z+bounds.min.z)/2;
     mesh.add(shade);
   }
 }
 return mesh;
}
const flat=[-Math.PI/2,0,0],forward=[Math.PI/2,0,0],across=[0,0,Math.PI/2];
export function addBatteryPack(root){
 const {width:w,height:h,depth:d,centerY:y}=E.battery;
 return add(root,'field-battery-pack',({box,plane,cyl})=>{
  // Cloth-padded twin D-cell sleeve, folded crimped edges and polarity label.
  box('enamel',w,h,d,0,y,0,.020);box('rubber',w*.93,.026,d*.96,0,y+h/2-.012,0,.005);
  box('anodized',.024,h*.92,d*.88,-w/2+.011,y,0,.004);box('anodized',.024,h*.92,d*.88,w/2-.011,y,0,.004);
  for(const z of [-d*.24,d*.24]){cyl('steel',.024,.024,.009,w/2+.002,y,z,across,10);cyl('steel',.024,.024,.006,-w/2-.001,y,z,across,10);}
  plane('battery-label',.13,d*.84,0,y+h/2+.002,0,flat);
  for(const x of [-.104,.104])box('rubber',.014,.009,d*.90,x,y+h/2+.003,0,.002);
 });
}
export function addMedicalPack(root){
 const {width:w,height:h,depth:d,centerY:y}=E.medkit;
 return add(root,'field-medical-pouch',({part,box,plane,torus,sewnPouch})=>{
  // Stuffed soft rescue pouch with a load-compressed zipper perimeter.
  sewnPouch('nylon',w*.98,h,d*.96,0,y,0);
  // One continuous zipper follows rounded textile corners, rather than a box
  // pasted around the case. Teeth are supplied by the existing textured cuff.
  const path=[];
  for(let i=0;i<=48;i++){
   const a=i/48*Math.PI*2,q=v=>Math.sign(v)*Math.pow(Math.abs(v),.48);
   path.push(new T.Vector3(q(Math.cos(a))*w*.495,y+h*.10,q(Math.sin(a))*d*.484));
  }
  part(new T.TubeGeometry(new T.CatmullRomCurve3(path),48,.005,5,false),'cuff');
  box('rubber',.04,.011,d*.88,-w*.31,y+h/2+.003,0,.003);
  box('rubber',.04,.011,d*.88,w*.31,y+h/2+.003,0,.003);
  plane('medkit-label',.18,.23,0,y+h/2+.002,0,flat);
  torus('cuff',.056,.009,0,y+.004,d*.47,[Math.PI,0,0],Math.PI);
  box('steel',.024,.012,.05,w*.35,y+h*.12,d*.49,.003);
 });
}
export function addRecorder(root){
 const {width:w,height:h,depth:d,centerY:y}=E.recorder,top=y+h/2;
 return add(root,'MC-04 field recorder',({box,plane,cyl,torus,screw})=>{
  box('bakelite',w,h,d,0,y,0,.013);
  box('anodized',w*.95,.009,d*.94,0,top-.004,0,.005);
  box('rubber',w*.84,.007,d*.86,0,y-h/2+.003,0,.002);
  // Cassette bay, recessed window, two visible spool hubs and tape strip.
  box('bakelite',.166,.010,.101,-.025,top+.001,-.017,.006);
  box('glass',.115,.007,.062,-.026,top+.008,-.020,.003);
  for(const x of [-.057,.006]){
   cyl('steel',.016,.016,.005,x,top+.012,-.020,[0,0,0],12);
   torus('rubber',.010,.002,x,top+.016,-.020,flat);
  }
  box('brass',.060,.003,.008,-.025,top+.013,-.009,.001);
  plane('recorder-label',.050,.069,.11,top+.005,-.032,flat);
  for(let i=0;i<5;i++){
   box(i===0?'rust':'rubber',.030,.015,.022,-.093+i*.046,top+.009,.064,.003);
   box('steel',.016,.003,.006,-.093+i*.046,top+.018,.064,.001);
  }
  for(let i=0;i<8;i++)box('rubber',.004,.012,.031,-.132+i*.010,y,.093,.001);
  screw(-.135,top+.004,-.080);screw(.135,top+.004,.080);
  cyl('steel',.005,.007,.15,.13,top+.024,-.077,[0,0,-1.34],8);
  cyl('rubber',.006,.006,.02,.20,top+.04,-.077,[0,0,-1.34],8);
 });
}
export function addRadioHousing(root){
 return add(root,'RX-04 field radio',({box,plane,cyl,screw})=>{
  box('enamel',.52,.28,.28,0,.18,0,.021);
  box('anodized',.49,.253,.023,0,.18,.137,.010);
  box('rubber',.44,.024,.24,0,.05,0,.006);
  box('steel',.46,.012,.24,0,.313,0,.004);
  box('bakelite',.229,.155,.018,-.133,.172,.151,.008);
  for(let i=0;i<9;i++)box('rubber',.012,.133,.008,-.216+i*.019,.17,.164,.002);
  // Existing signal lamp/dial are separate state-driven pieces, not baked here.
  cyl('rubber',.052,.052,.025,.16,.20,.153,forward,12);
  for(const x of [.045,.082]){cyl('rubber',.018,.018,.023,x,.103,.155,forward,10);}
  plane('radio-label',.098,.110,.098,.25,.151);
  for(const x of [-.232,.232])for(const y of [.071,.289])screw(x,y,.155,forward);
  cyl('steel',.011,.016,.29,.19,.42,-.07,[0,0,-.42],8);
  cyl('rubber',.013,.013,.043,.19,.335,-.07,[0,0,-.42],8);
 });
}
export function addKeycard(root){
 const {width:w,height:h,depth:d,centerY:y}=E.keycard;
 return add(root,'LUMEN access card',({box,plane,torus})=>{
  box('enamel',w,h,d,0,y,0,.003);plane('card-label',w*.92,d*.90,0,y+h/2+.0008,0,flat);
  box('brass',.018,.0018,.013,-.026,y+h/2+.001,-.005,.0005);
  torus('steel',.010,.0018,.052,y+.003,-.012,flat);
 });
}
export function addKey(root){
 return add(root,'cast brass cabin key',({box,torus,cyl})=>{
  // Real bit key: ring bow, narrow cylindrical-looking shaft, cut teeth.
  torus('brass',.045,.009,-.058,0,0,flat);
  box('brass',.11,.013,.017,.016,0,0,.004);
  box('brass',.042,.013,.028,.058,0,.010,.002);
  box('brass',.017,.012,.018,.044,0,.026,.002);
  box('brass',.013,.011,.014,.072,0,.026,.002);
 });
}
export function addCabinDocument(root){
 return add(root,'folded cabin note',({box,plane})=>{
  box('paper',.27,.018,.21,0,-.009,0,.003);plane('paper-note',.254,.195,0,.001,0,flat);
  box('paper',.19,.004,.014,0,.002,.095,.001);
 });
}
export function addNotebook(root,existingPageMaterial){
 const body=add(root,'field notebook binding',({box,plane,torus})=>{
  box('leather',.49,.036,.32,0,-.017,0,.009);
  for(const x of [-.119,.119]){
   box('paper',.23,.024,.298,x,.013,0,.003,[0,0,x<0?.035:-.035]);
   for(let j=0;j<4;j++)box('paper',.222,.002,.295,x,.006+j*.004,0,.001);
  }
  box('leather',.023,.043,.32,0,-.003,0,.007);
  for(let j=0;j<5;j++)box('cuff',.028,.002,.005,0,.026,-.125+j*.061,.001);
  box('brass',.020,.002,.076,.187,.027,-.105,.001);
 });
 // Existing authored narrative page (not a new clue or new text).
 const pages=new T.PlaneGeometry(.457,.292,18,8);
 const coordinates=pages.getAttribute('position');
 for(let i=0;i<coordinates.count;i++){
  const x=coordinates.getX(i),z=coordinates.getY(i);
  const curl=.004*Math.sin(Math.abs(x)/.2285*Math.PI)+.0035*Math.pow(Math.abs(x)/.2285,8)*(1+.4*Math.sin(z*12));
  coordinates.setZ(i,curl);
 }
 pages.computeVertexNormals();
 const page=new T.Mesh(pages,existingPageMaterial);
 page.rotation.x=-Math.PI/2;page.position.y=.028;root.add(page);
 return body;
}
export function addGateWheel(root){
 return add(root,'cast gate handwheel',({box,cyl,torus,screw})=>{
  torus('steel',.38,.043,0,0,0);torus('rust',.353,.016,0,0,-.022);
  for(let k=0;k<8;k++){
   const a=k*Math.PI/4+.18;
   cyl(k%2?'brass':'steel',.022,.026,.008,.376*Math.cos(a),.376*Math.sin(a),-.042,forward,8);
  }
  cyl('rust',.115,.105,.17,0,0,0,forward,16);
  cyl('steel',.063,.063,.20,0,0,0,forward,12);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.18;
   box('anodized',.060,.29,.055,-Math.sin(a)*.215,Math.cos(a)*.215,0,.012,[0,0,a]);
   screw(-Math.sin(a)*.08,Math.cos(a)*.08,-.095,forward,.012);
  }
  // Existing wheel's rotation remains the physical gate state. Offset crank
  // has a short steel axle and rounded rubber hand grip, no floating handle.
  cyl('steel',.027,.027,.12,0,.38,-.035,forward,10);
  cyl('bakelite',.044,.044,.145,0,.38,-.14,forward,12);
 });
}
export function addServiceTool(root,inserted=false){
 return add(root,inserted?'inserted service screwdriver':'wall service screwdriver',({box,cyl,torus})=>{
  if(inserted){
   cyl('steel',.012,.012,.115,-.047,0,0,across,10);
   cyl('rubber',.038,.036,.095,-.12,0,0,across,12);
   torus('steel',.034,.006,-.077,0,0,[0,Math.PI/2,0]);
  }else{
   cyl('steel',.015,.013,.24,0,.11,0,[0,0,0],10);
   cyl('rubber',.047,.042,.16,0,-.065,0,[0,0,0],12);
   for(const y of [-.13,-.09,-.05,-.01])torus('bakelite',.043,.005,0,y,0,flat);
   box('steel',.017,.038,.034,0,.242,0,.003);
   torus('steel',.035,.007,0,.013,0,flat);
  }
 });
}
export function addLumenCartridge(root){
 return add(root,'M-07 service cartridge',({box,plane,screw})=>{
  box('anodized',.48,.21,.23,0,0,0,.012);
  box('enamel',.35,.025,.21,0,.101,0,.006);
  box('enamel',.32,.115,.018,0,0,-.119,.004);
  plane('module-label',.108,.158,0,.118,0,flat);
  for(const side of [-1,1]){
   box('brass',.075,.22,.245,side*.195,0,0,.008);
   box('steel',.044,.17,.011,side*.195,0,.126,.003);
  }
  for(const x of [-.145,-.101,.101,.145])box('steel',.022,.010,.135,x,.123,0,.002);
  // Keyed contact face remains within the original socket envelope.
  box('rubber',.29,.108,.015,0,0,.122,.003);
  for(let i=0;i<7;i++)box('brass',.024,.043,.004,-.105+i*.035,0,.131,.001);
  for(const x of [-.16,.16])screw(x,.116,-.081,[0,0,0],.007);
 });
}

export function addPaperEvidence(root,name,w,d,pageMaterial){
 const body=add(root,name,({box})=>{
  box('paper',w,.019,d,0,-.008,0,.003);
  box('paper',w*.96,.005,d*.97,0,.005,0,.001,[0,.015,0]);
 });
 const page=new T.Mesh(new T.PlaneGeometry(w*.96,d*.96),pageMaterial);
 page.rotation.x=-Math.PI/2;page.position.y=.008;root.add(page);return body;
}
export function addPowerConsoleHousing(root){
 return add(root,'LUMEN power cabinet',({box,plane,cyl,screw})=>{
  box('enamel',.50,1.10,1.80,0,.25,0,.028);
  box('anodized',.028,1.01,1.70,.242,.25,0,.012);
  for(const z of [-.78,.78])box('steel',.035,.94,.055,.266,.25,z,.005);
  box('steel',.032,.065,1.66,.268,.77,0,.005);
  box('bakelite',.032,.42,.67,.266,.10,-.44,.008);
  for(let i=0;i<8;i++)box('rubber',.014,.028,.59,.286,-.025+i*.036,-.44,.002);
  box('bakelite',.033,.45,.65,.267,.10,.45,.008);
  for(let i=0;i<4;i++){box('steel',.025,.06,.10,.289,.027,.24+i*.12,.003);box('rubber',.021,.031,.083,.301,.027,.24+i*.12,.001);}
  for(const y of [-.20,.69])for(const z of [-.72,.72])screw(.284,y,z,[0,0,-Math.PI/2],.013);
  box('steel',.046,.075,.39,.273,.58,.28,.009);
  // Dynamic existing physical lamp and button are retained outside this mesh.
 });
}
export function addTerminalHousing(root){
 return add(root,'LUMEN archive terminal shell',({box,screw})=>{
  box('enamel',.34,1.35,1.55,0,.12,0,.035);
  box('anodized',.045,1.30,1.47,.157,.12,0,.016);
  box('rubber',.031,.72,1.21,.183,.42,0,.010);
  for(const z of [-.67,.67])box('steel',.035,1.19,.063,.17,.12,z,.007);
  box('bakelite',.055,.27,1.06,.185,-.23,-.08,.012);
  for(let i=0;i<5;i++)for(let j=0;j<2;j++)box('rubber',.023,.048,.12,.221,-.29+j*.10,-.47+i*.18,.002);
  for(const y of [-.45,.71])for(const z of [-.69,.69])screw(.179,y,z,[0,0,-Math.PI/2],.012);
 });
}

// Salvaged open-reel survey deck with an inverted lid as a resonator.
// One cached mesh across all four sites, plus a short strip only on return.
export function addSurveyDeck(root){
 const deck=add(root,'survey deck 07',({box,cyl,torus,screw})=>{
  box('leather',.54,.136,.37,0,.076,0,.026);
  box('anodized',.516,.02,.348,0,.15,0);
  box('recorder-label',.184,.015,.069,.083,.162,.116,0);
  box('leather',.52,.343,.035,0,.286,-.2,.014,[-.29,0,0]);
  box('paper-note',.27,.205,.007,-.021,.285,-.177,0,[-.29,0,.085]);
  for(const sign of [-1,1]){
   const x=sign*.125;
   cyl('rubber',.097,.097,.022,x,.181,-.039,[0,0,0],18);
   torus('brass',.095,.008,x,.198,-.039,[Math.PI/2,0,0]);
   cyl('steel',.022,.025,.049,x,.19,-.039);
   for(let i=0;i<3;i++){
    const a=sign*.47+i*2.094;
    box('steel',.028,.009,.087,x+.051*Math.sin(a),.2,-.039+.051*Math.cos(a),0,[0,a,0]);
   }
   for(const z of [-.145,.145])screw(sign*.23,.161,z);
  }
  for(let i=0;i<4;i++)box(i?'bakelite':'rust',.027,.023,.05,-.207+i*.038,.17,.121,0);
  cyl('steel',.165,.144,.029,.343,.018,.213,[0,0,0],16);
  torus('rust',.164,.009,.343,.034,.213,[Math.PI/2,0,0]);
 });
 const strip=add(root,'leader out',({box})=>{
  box('rust',.023,.008,.21,.128,.21,.05,0,[.01,0,-.18]);
  box('rust',.023,.19,.008,.128,.111,.17,0,[-.18,0,0]);
  box('rust',.023,.009,.32,.067,.018,.32,0,[0,-.42,0]);
  box('paper',.027,.01,.081,-.012,.021,.5,0,[0,-.42,0]);
 });
 strip.visible=false;
 return {deck,strip};
}
