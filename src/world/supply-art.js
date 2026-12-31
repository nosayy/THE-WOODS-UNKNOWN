import * as T from 'three';
import {createEnvironmentalProp} from './environmental-props.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { cabinBoardTexture } from './cabin-art.js';
let materials;
function crateMaterials(){
  if(materials)return materials;
  const label=(title,code)=>{
    const c=document.createElement('canvas');c.width=256;c.height=96;const g=c.getContext('2d');
    g.fillStyle='#5d5948';g.fillRect(0,0,256,96);g.strokeStyle='#403c30';g.lineWidth=4;g.strokeRect(4,4,248,88);
    g.fillStyle='#252b26';g.font='bold 27px monospace';g.textAlign='center';g.fillText(title,128,40,232);g.font='18px monospace';g.fillText(code,128,71);
    for(let i=0;i<80;i++){g.fillStyle=i%2?'#393a2d37':'#a595683b';g.fillRect((i*73.9)%256,(i*39.7)%96,2+i%8,1+i%3);}
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({map:t,roughness:.98});
  };
  materials={wood:new T.MeshStandardMaterial({map:cabinBoardTexture(),color:0x60533e,roughness:.96}),
    iron:new T.MeshStandardMaterial({color:0x343b35,metalness:.37,roughness:.81}),
    medical:label('PRVÁ POMOC','NÚDZOVÉ ZÁSOBY'),battery:label('VÝSTROJ','LESNÁ HLIADKA')};
  return materials;
}
export function createSupplyCrate(p,floor){
  const root=new T.Group();root.name='supply-crate';root.position.set(p.x,floor,p.z);
  const m=crateMaterials(),wood=[],iron=[],w=p.width,d=p.depth,h=p.top;
  function box(list,a,b,c,x,y,z){const g=new T.BoxGeometry(a,b,c);g.translate(x,y,z);list.push(g);}
  box(wood,w-.045,h-.085,d-.045,0,(h-.085)/2+.024,0);
  box(wood,w,.065,d,0,h-.0325,0);
  for(const x of [-w*.40,w*.40]){
    box(iron,.066,h-.012,d+.018,x,h/2,0);
    box(wood,.12,.038,d+.02,x,.019,0);
    for(const z of [-d/2-.014,d/2+.014])box(iron,.075,.09,.019,x,h-.115,z);
  }
  box(iron,.16,.075,.032,0,h-.12,d/2+.018);
  const fallback=new T.Group();
  for(const [g,mat] of [[wood,m.wood],[iron,m.iron]]){fallback.add(new T.Mesh(mergeGeometries(g),mat));g.forEach(x=>x.dispose());}
  root.add(createEnvironmentalProp(p.kind==='battery'?'crate-a':'crate-b',{width:w,height:h,depth:d},fallback));
  const mark=new T.Mesh(new T.PlaneGeometry(w*.38,.10),p.kind==='battery'?m.battery:m.medical);
  mark.rotation.x=-Math.PI/2;mark.position.set(-w*.24,h+.005,d*.26);root.add(mark);
  return root;
}
