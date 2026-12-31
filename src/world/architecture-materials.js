import * as T from "three";
import {wallDampTexels,glassWearTexels} from "./architecture-layout.js";
import {lapBoardGeometry,standingSeamGeometry,splitStoneGeometry} from "./built-architecture.js";
import {scannedArchitectureSurface} from "./scanned-architecture.js";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { architectureTexels, mapsFromHeight } from "./architecture-texture-data.js";
import {applyMatteHighlights} from "./matte-material.js";
import {STRUCTURAL_MATERIALS,patchMetricUvVertex} from "./structural-art-data.js";
import {fabricCushionGeometry,hangingClothGeometry,gutterGeometry,vaultRibGeometry,fishingNetGeometry} from "./structural-geometry.js";

const textures=new Map(),shared=new Map();
// The mobile viewport repeats metric grain across actual metres; 256px tiles
// retain the same pattern while saving ~6.75 MiB of raw texture data.
const touchTextures=typeof navigator!=='undefined'&&navigator.maxTouchPoints>0;
function tex(bytes,size,color=false){
 const t=new T.DataTexture(bytes,size,size,T.RGBAFormat);
 t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t;
}
export function structuralPbrTextures(a,normal=.54){
 // A single linear ORM image: standard Three roughness reads G, AO reads R.
 // Do not upload a second full atlas merely for a different channel.
 const packed=new Uint8Array(a.roughness.length);
 for(let i=0;i<packed.length;i+=4){packed[i]=a.ao[i];packed[i+1]=a.roughness[i+1];packed[i+2]=0;packed[i+3]=255;}
 const orm=tex(packed,a.size);
 return {map:tex(a.albedo,a.size,true),normalMap:tex(a.normal,a.size),roughnessMap:orm,aoMap:orm,aoMapIntensity:.7,normalScale:new T.Vector2(normal,normal)};
}
export function architectureSurface(kind){
 if(!textures.has(kind))textures.set(kind,scannedArchitectureSurface(kind)??structuralPbrTextures(architectureTexels(kind,touchTextures?256:(STRUCTURAL_MATERIALS[kind]?.size??256))));
 return textures.get(kind);
}
export function architectureMaterial(kind,tint=0xffffff,opts={}){
 const material=new T.MeshStandardMaterial({...architectureSurface(kind),color:tint,roughness:1,metalness:(kind==="steel"||kind==="roofMetal")?.72:kind==="roof"?.06:0,...opts});
 return ["timber","boards","floor","plaster","painted","linen","canvas"].includes(kind)?applyMatteHighlights(material):material;
}
// Only structural batched geometry consumes projected metric trim. Bespoke
// hero props keep their authored UV layout; no global material mutation.
const metricApplied=new WeakSet();
export function applyMetricTrim(material,kind){
 if(metricApplied.has(material))return material;
 const profile=STRUCTURAL_MATERIALS[kind]??STRUCTURAL_MATERIALS.steel;
 const prior=material.onBeforeCompile,key=material.customProgramCacheKey;
 material.onBeforeCompile=function(shader,renderer){prior?.call(this,shader,renderer);shader.vertexShader=patchMetricUvVertex(shader.vertexShader,profile);};
 material.customProgramCacheKey=function(){return (key?.call(this)??'')+'|metric-structure-v1:'+kind;};
 material.userData.metricTrim=kind;metricApplied.add(material);return material;
}
function contactMaterial(){
 const size=64,bytes=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const r=Math.hypot((x+.5)/size*2-1,(y+.5)/size*2-1),i=(y*size+x)*4;
  bytes[i]=19;bytes[i+1]=15;bytes[i+2]=12;bytes[i+3]=Math.round(155*Math.max(0,1-r)**1.55);
 }
 return new T.MeshBasicMaterial({map:tex(bytes,size,true),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
}
export function sharedArchitectureMaterial(kind){
 if(!shared.has(kind)){
  if(kind==='contact')shared.set(kind,contactMaterial());
  else if(kind==='window-glass')shared.set(kind,new T.MeshStandardMaterial({map:tex(glassWearTexels(),128,true),color:0xffffff,transparent:true,opacity:.85,depthWrite:false,roughness:.36,metalness:.18,envMapIntensity:.35,side:T.DoubleSide}));
  else if(kind==='wall-damp')shared.set(kind,new T.MeshStandardMaterial({map:tex(wallDampTexels(),128,true),color:0xffffff,transparent:true,depthWrite:false,roughness:.97,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  else{
   const source=kind==='gutter'?'steel':kind;
   const material=architectureMaterial(source,0xffffff,['linen','gutter'].includes(kind)?{side:T.DoubleSide}:{});
   shared.set(kind,applyMetricTrim(material,source));
  }
 }
 return shared.get(kind);
}
// Seamless albedo supplied by the existing authored concrete/steel generator.
export function facilityRelief(albedo,kind,size=256){
 const h=new Float32Array(size*size),r=new Float32Array(size*size);
 for(let i=0;i<h.length;i++){const p=i*4;h[i]=(albedo[p]*.2126+albedo[p+1]*.7152+albedo[p+2]*.0722)/255;r[i]=kind==="steel"?Math.min(.94,.48+(255-albedo[p])*.0016):.90-(255-albedo[p])*.0006;}
 const a=mapsFromHeight(albedo,h,r,size,kind==="steel"?1.3:2.1);
 return {...structuralPbrTextures(a,.55),aoMapIntensity:.65};
}
// Chamfered structural kit: 24 shared convex points, bevelled edges without
// a costly high-segment rounded-box. UVs follow the dominant face axis.
function chamfer(c=.065,irregular=0,light=false){
 const pts=[];for(let axis=0;axis<3;axis++)for(const a of [-1,1])for(const b of [-1,1])for(const d of [-1,1]){
  const v=[a*(.5-c),b*(.5-c),d*(.5-c)];v[axis]=Math.sign(v[axis])*.5;
  if(irregular)for(let k=0;k<3;k++)v[k]+=irregular*Math.sin((axis*13+a*3+b*7+d*11+k*5)*1.37);
  pts.push(new T.Vector3(...v));
 }
 if(light){
  // Eight irregular corners: weathered planks/tiles keep their true thickness
  // and skewed silhouette, while normals carry grain and chips on mobile.
  pts.length=0;
  for(const a of [-1,1])for(const b of [-1,1])for(const d of [-1,1])
   pts.push(new T.Vector3(a*(.5-(b>0?c*.42:0))+d*irregular,b*.5+a*d*irregular,c*.25*b+d*(.5-c*.20)));
 }
 const g=new ConvexGeometry(pts);const pos=g.attributes.position,n=g.attributes.normal,uv=[];
 for(let i=0;i<pos.count;i++){
  const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),c=Math.abs(n.getZ(i)),x=pos.getX(i)+.5,y=pos.getY(i)+.5,z=pos.getZ(i)+.5;
  uv.push(...(a>b&&a>c?[z,y]:b>c?[x,z]:[x,y]));
 }
 g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));return g;
}
const shapeCache=new Map();
export function architectureShapes(mobile=false){
 if(shapeCache.has(Boolean(mobile)))return shapeCache.get(Boolean(mobile));
 const wood=chamfer(.04,.008,mobile),beam=chamfer(.075,.006,mobile),tile=chamfer(.07,.012,mobile),stone=mobile?new T.IcosahedronGeometry(.61,0):chamfer(.15,.024);
 const log=new T.CylinderGeometry(.5,.48,1,mobile?10:14,1,false);log.rotateZ(Math.PI/2);
 // Roots are the same low-triangle lean tapered cylinder, scaled/rotated by the caller.
 const root=new T.CylinderGeometry(.32,.54,1,6,1,false);
 const shapes={'arch-wood':wood,'arch-beam':beam,'arch-log':log,'arch-stone':stone,'arch-roof':tile,'arch-roof-metal':tile,'arch-roof-base':wood,'arch-roof-base-metal':wood,'arch-metal':beam,'arch-concrete':wood,'arch-plaster':wood,'arch-moss':stone,'arch-root':root,'arch-stack':new T.CylinderGeometry(.5,.5,1,12),
  'arch-lapboard':lapBoardGeometry(),'arch-lap-painted':lapBoardGeometry(),'arch-standing-seam':standingSeamGeometry(),'arch-rubble':splitStoneGeometry(),'arch-painted':wood,'arch-floor':wood,'arch-padded':fabricCushionGeometry(mobile?12:16),'arch-drape':hangingClothGeometry(),
  'arch-gutter':gutterGeometry(),'arch-vault-rib':vaultRibGeometry(),'arch-net':fishingNetGeometry(),'arch-shadow':new T.PlaneGeometry().rotateX(-Math.PI/2),'arch-damp-wall':new T.PlaneGeometry(),'arch-window-glass':new T.PlaneGeometry(),
  'arch-stud':new T.CylinderGeometry(.5,.5,1,6,1,false).rotateX(Math.PI/2)};
 shapeCache.set(Boolean(mobile),Object.freeze(shapes));return shapes;
}
const mapKind={'arch-wood':'timber','arch-beam':'timber','arch-log':'timber','arch-stone':'stone','arch-roof':'roof','arch-roof-metal':'roofMetal','arch-roof-base':'roof','arch-roof-base-metal':'roofMetal','arch-metal':'steel','arch-concrete':'concrete','arch-plaster':'plaster','arch-moss':'moss','arch-root':'timber','arch-stack':'steel',
 'arch-lapboard':'timber','arch-lap-painted':'painted','arch-standing-seam':'roofMetal','arch-rubble':'stone','arch-painted':'painted','arch-floor':'floor','arch-padded':'linen','arch-drape':'linen','arch-net':'linen','arch-gutter':'gutter','arch-vault-rib':'steel','arch-shadow':'contact','arch-damp-wall':'wall-damp','arch-window-glass':'window-glass','arch-stud':'steel'};
export function architecturePartMaterial(type){return mapKind[type]?sharedArchitectureMaterial(mapKind[type]):null;}
