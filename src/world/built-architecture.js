import * as T from 'three';
// Closed profiled boards with tapered lap edges, real bevels and split end grain.
// Local x is the long axis, y the board height, z its cross-section thickness.
export function lapBoardGeometry(){
 const cross=[[-.50,-.32],[-.43,-.50],[.35,-.28],[.50,-.12],[.50,.12],[.35,.28],[-.43,.50],[-.50,.32]];
 const positions=[],uv=[];
 const corner=(x,i)=>[x+.012*Math.sin(i*3.1+x*7),cross[i][0]+.008*Math.cos(i*17+x*3),cross[i][1]];
 const face=(a,b,c)=>{positions.push(...a,...b,...c);for(const q of [a,b,c])uv.push(q[0]+.5,q[1]+.5);};
 for(let i=0;i<cross.length;i++){
  const j=(i+1)%cross.length,a=corner(-.5,i),b=corner(.5,i),c=corner(.5,j),d=corner(-.5,j);
  face(a,c,b);face(a,d,c);
  if(i>=1&&i<cross.length-1){face(corner(-.5,0),corner(-.5,i),corner(-.5,j));face(corner(.5,0),corner(.5,j),corner(.5,i));}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
// Standing-seam steel sheet: actual ridges run down the pitched roof. Thin
// edge lips are closed and visible from the underside/eaves.
export function standingSeamGeometry(){
 const z=[-.5,-.476,-.465,-.44,-.426,-.18,-.16,-.145,-.12,.12,.145,.16,.18,.426,.44,.465,.476,.5];
 const height=z.map((_,i)=>[1,2,6,7,10,11,15,16].includes(i)?.49:-.20);
 const verts=[],uv=[],indices=[];
 for(const top of [true,false])for(const x of [-.5,.5])for(let i=0;i<z.length;i++){
  verts.push(x+(top?.003:0)*Math.sin(i*3),height[i]-(top?0:.15),z[i]);uv.push(x+.5,z[i]+.5);
 }
 const N=z.length;
 for(let j=0;j<N-1;j++){
  indices.push(j,N+j,j+1,j+1,N+j,N+j+1);
  const k=2*N+j;indices.push(k,k+1,k+N,k+1,k+N+1,k+N);
  for(const x of [0,N]){const k=x+j,m=k+2*N;indices.push(k,m,k+1,k+1,m,m+1);}
 }
 for(const j of [0,N-1])indices.push(j,j+2*N,j+N,j+N,j+2*N,j+3*N);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
// Real rubble block silhouette rather than octahedral faceted stones. A range
// of irregular inset faces creates masonry bedding while fitting old envelope.
export function splitStoneGeometry(){
 const g=new T.BoxGeometry(1,1,1,3,2,2),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=Math.sin(x*13.7+y*21.1+z*9.3)*.07;
  const s=.84+.12*Math.cos(x*7+y*3+z*9);
  p.setXYZ(i,x*s+n,y*(.91+.06*Math.sin(z*12+x*9))+n*.4,z*s+n*.7);
 }
 g.computeVertexNormals();return g;
}
