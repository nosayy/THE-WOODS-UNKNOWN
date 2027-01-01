import * as T from 'three';
import {seedAt} from './woodland-data.js';

// Far trees keep a tapered wood core and offset branch tiers. Only the
// branch sprays are cutouts from the same atlas as the close source tree.
export function crownGeometry(species){
 const pos=[],uv=[],col=[];
 function quad(a,b,c,d,rect,shade){
  const [x,y,z,w]=rect;
  for(const i of [0,1,2,0,2,3]){
   pos.push(...[a,b,c,d][i]);uv.push(i===1||i===2?z:x,i<2?y:w);col.push(shade,shade,shade);
  }
 }
 const ring=(i,y,r)=>[Math.cos(i*Math.PI*2/3)*r,y,Math.sin(i*Math.PI*2/3)*r];
 for(let i=0;i<3;i++)quad(ring(i,-.018,.021),ring(i+1,-.018,.021),ring(i+1,.925,.004),ring(i,.925,.004),[.77,.51,.92,.99],.79);
 const base=[.39,.24,.29][species];
 for(let i=0;i<9;i++){
  const t=i/9,a=i*2.39996,h=base+t*(.94-base);
  const reach=((species===0?.19:.216)*(1-.59*t)+.024)*(.76+.31*seedAt(i,15));
  const w=(.143-.051*t)*(.91+.21*seedAt(i,3));
  const dx=Math.cos(a),dz=Math.sin(a),s=Math.sin(i*1.72)*.84;
  const point=(d,l,y)=>[d*dx-l*dz,h+y+l*s,d*dz+l*dx];
  const u=(species*512+(i%2)*256)/2048;
  quad(point(-.023,-w*.65,-.095),point(-.023,w*.65,-.095),point(reach,w,.064+.06*t),point(reach,-w,.064+.06*t),[u+.004,.509,u+.121,.994],.76+.22*t);
 }
 // Interleaved upright clusters connect the tiers when seen from ground level.
 for(let i=0;i<5;i++){
  const a=i*2.39996+.61,k=i/5,h=base+k*(.87-base),w=(.193-.075*k);
  const x=Math.cos(a)*w,z=Math.sin(a)*w,u=species*.25;
  quad([-x*.42,h-.04,-z*.42],[x*.86,h-.087,z*.86],[x*.58,h+.225,z*.58],[-x*.52,h+.186,-z*.52],[u+.042,.196,u+.205,.492],.76+k*.29);
 }
 const g=new T.BufferGeometry();
 for(const [name,v,n] of [['position',pos,3],['uv',uv,2],['color',col,3]])g.setAttribute(name,new T.Float32BufferAttribute(v,n));
 g.computeVertexNormals();return g;
}
