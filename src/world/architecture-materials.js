import * as T from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { architectureTexels, mapsFromHeight } from "./architecture-texture-data.js";
import {applyMatteHighlights} from "./matte-material.js";

const textures=new Map(),shared=new Map();
function tex(bytes,size,color=false){
 const t=new T.DataTexture(bytes,size,size,T.RGBAFormat);
 t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t;
}
export function architectureSurface(kind){
 if(!textures.has(kind)){
  const a=architectureTexels(kind,256);
  textures.set(kind,{map:tex(a.albedo,a.size,true),normalMap:tex(a.normal,a.size),roughnessMap:tex(a.roughness,a.size),normalScale:new T.Vector2(.7,.7)});
 }
 return textures.get(kind);
}
export function architectureMaterial(kind,tint=0xffffff,opts={}){
 const material=new T.MeshStandardMaterial({...architectureSurface(kind),color:tint,roughness:1,metalness:kind==="steel"?.36:kind==="roof"?.06:0,...opts});
 return ["timber","boards","floor","plaster"].includes(kind)?applyMatteHighlights(material):material;
}
export function sharedArchitectureMaterial(kind){
 if(!shared.has(kind))shared.set(kind,architectureMaterial(kind));
 return shared.get(kind);
}
// Seamless albedo supplied by the existing authored concrete/steel generator.
export function facilityRelief(albedo,kind,size=256){
 const h=new Float32Array(size*size),r=new Float32Array(size*size);
 for(let i=0;i<h.length;i++){const p=i*4;h[i]=(albedo[p]*.2126+albedo[p+1]*.7152+albedo[p+2]*.0722)/255;r[i]=kind==="steel"?Math.min(.94,.48+(255-albedo[p])*.0016):.90-(255-albedo[p])*.0006;}
 const a=mapsFromHeight(albedo,h,r,size,kind==="steel"?1.3:2.1);
 return {map:tex(a.albedo,size,true),normalMap:tex(a.normal,size),roughnessMap:tex(a.roughness,size),normalScale:new T.Vector2(.55,.55)};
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
export function architectureShapes(mobile=false){
 const wood=chamfer(.04,.008,mobile),beam=chamfer(.075,.006,mobile),tile=chamfer(.07,.012,mobile),stone=mobile?new T.IcosahedronGeometry(.61,0):chamfer(.15,.024);
 const log=new T.CylinderGeometry(.5,.48,1,mobile?6:8,1,false);log.rotateZ(Math.PI/2);
 // Roots are the same low-triangle lean tapered cylinder, scaled/rotated by the caller.
 const root=new T.CylinderGeometry(.32,.54,1,6,1,false);
 return {'arch-wood':wood,'arch-beam':beam,'arch-log':log,'arch-stone':stone,'arch-roof':tile,'arch-roof-metal':tile,'arch-roof-base':wood,'arch-roof-base-metal':wood,'arch-metal':beam,'arch-concrete':wood,'arch-plaster':wood,'arch-moss':stone,'arch-root':root,'arch-stack':new T.CylinderGeometry(.5,.5,1,12)};
}
const mapKind={'arch-wood':'boards','arch-beam':'timber','arch-log':'timber','arch-stone':'stone','arch-roof':'roof','arch-roof-metal':'steel','arch-roof-base':'roof','arch-roof-base-metal':'steel','arch-metal':'steel','arch-concrete':'concrete','arch-plaster':'plaster','arch-moss':'moss','arch-root':'timber','arch-stack':'steel'};
export function architecturePartMaterial(type){return mapKind[type]?sharedArchitectureMaterial(mapKind[type]):null;}
