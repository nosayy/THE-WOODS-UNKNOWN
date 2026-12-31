import {MAP_ROUTES} from './map-layout.js';
import {pixelToWorld} from './map-projection.js';
const STORY=[[3.7,-29.8],[5,-32.5],[6.8,-35.2],[8.6,-38],[10,-41],[12.1,-44],[14,-47.2]];
const clamp=x=>Math.min(1,Math.max(0,x));
const hash=n=>{const h=Math.sin(n*57.713+3.91)*43758.5453;return h-Math.floor(h);};
export function clearOfStoryTrace(x,z){
 return STORY.every(([a,b])=>Math.hypot(x-a,z-b)>5.5);
}
// Short disconnected traces are environmental wear, never a breadcrumb
// trail. Discard entire group if it would cross the authored investigation.
export function ambientTraceLayout({allowed,shore,trail}){
 const result=[],keys=new Set();
 const add=(x,z,a,kind,seed,where)=>{
  const size=kind==='boot'?4:3;
  const items=[];
  for(let j=0;j<size;j++){
   const off=(j%2?1:-1)*(.13+.035*hash(seed+j));
   const along=(j-(size-1)/2)*(.54+.1*hash(seed+j*4));
   const px=x+Math.sin(a)*along+Math.cos(a)*off,pz=z+Math.cos(a)*along-Math.sin(a)*off;
   if(!clearOfStoryTrace(px,pz)||!allowed(px,pz))return;
   if(where==='river'&&(shore(px,pz)<.85||shore(px,pz)>4.4))return;
   if(where==='road'&&trail(px,pz)>2.35)return;
   items.push({x:px,z:pz,angle:a+(hash(seed+j*9)-.5)*.24,kind,side:j%2?1:-1,strength:.62+.28*hash(seed+j*11),where});
  }
  const key=Math.floor(x/9)+','+Math.floor(z/9);if(keys.has(key))return;keys.add(key);result.push(...items);
 };
 // Only on the unobstructed west side of the camp, away from story prints.
 for(const [x,z,a] of [[-5,-19,1.3],[-9,-23,.83],[-6,-35,-1.7],[-12,-30,.2],[0,-17,-.55]])add(x,z,a,'boot',x+z,'camp');
 for(const route of MAP_ROUTES){
  if(route.id==='lost-tracks'||!['trail','river'].includes(route.kind))continue;
  const nodes=route.centerline.map(p=>pixelToWorld(p.x,p.y));
  for(let i=0;i<nodes.length-1;i++){
   const p=nodes[i],q=nodes[i+1],dx=q.x-p.x,dz=q.z-p.z,len=Math.hypot(dx,dz);if(len<7)continue;
   const a=Math.atan2(dx,dz),nx=dz/len,nz=-dx/len;
   for(let d=8;d<len-5;d+=route.kind==='river'?22:31){
    const j=d+i*71+route.id.length*31,kind=hash(j)>.79?'scrape':'boot',side=hash(j+17)>.5?1:-1;
    const x=p.x+dx*d/len,z=p.z+dz*d/len;
    if(route.kind==='river'){
     for(const s of [side,-side])for(let o=2;o<18;o+=.65){
      const px=x+nx*s*o,pz=z+nz*s*o,dist=shore(px,pz);
      if(dist>1.3&&dist<3.6){add(px,pz,a+(hash(j+4)-.5)*.8,kind,j,'river');break;}
     }
    }else{
     const offset=side*(.8+hash(j+8)*.8);
     add(x+nx*offset,z+nz*offset,a+(hash(j+2)-.5)*.45,kind,j,'road');
    }
   }
  }
 }
 return result.slice(0,320);
}
// Soft-edged irregular imprint alpha, with physically separated heel and
// lug tread. A predator scuff is an indistinct broken drag, not a quest mark.
export function mudTracePixel(u,v,kind='boot'){
 const edge=(x,r)=>clamp((1-Math.abs(x)/r)*4.3);
 const noise=.78+.22*hash(Math.floor(u*87)+Math.floor(v*129)*62);
 const xx=u-.5,yy=v-.5;
 if(kind==='scrape'){
  const shape=edge(xx+.075*Math.sin(v*13),.19)*edge(yy,.40);
  const grooves=.44+.44*Math.sin(u*61+v*5)**2;
  return [87,76,58,Math.round(105*shape*grooves*noise)];
 }
 const toe=Math.max(0,Math.min(1,(v-.43)*8));
 const heel=Math.max(0,Math.min(1,(.39-v)*12));
 const sole=edge(xx+.025*Math.sin(v*9),.29)*edge(yy-.095,.33)*toe;
 const heelShape=edge(xx,.235)*edge(yy+.285,.175)*heel;
 const shape=Math.max(sole,heelShape);
 const lug=Math.sin(v*54+Math.abs(xx)*11)**2>.42&&Math.abs(xx)>.035?1:.45;
 const rim=shape*(1-shape)*.9;
 return [Math.round(81+rim*36),Math.round(70+rim*27),Math.round(53+rim*18),Math.round((shape*lug*116+rim*35)*noise)];
}
// The rendered terrain uses the same 2m diagonal; sample its actual vertices.
export function traceSurfaceHeight(x,z,vertex){
 const ix=Math.floor(x/2)*2,iz=Math.floor(z/2)*2,a=(x-ix)/2,b=(z-iz)/2;
 if(a+b<=1)return vertex(ix,iz)*(1-a-b)+vertex(ix+2,iz)*a+vertex(ix,iz+2)*b;
 return vertex(ix+2,iz+2)*(a+b-1)+vertex(ix+2,iz)*(1-b)+vertex(ix,iz+2)*(1-a);
}
