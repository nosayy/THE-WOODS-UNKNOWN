// Fixed world-coordinate hash independent of every gameplay generation RNG.
const hash=(x,z,s)=>{let n=Math.imul(x+711*s,0x45d9f3b)^Math.imul(z-331*s,0x119de1f3);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;};
export const UNDERSTORY_STEP=2.1,UNDERSTORY_RANGE=23,UNDERSTORY_GUARD=2.01;
export function understoryCell(i,j,env){
 const x=(i+.18+.64*hash(i,j,1))*UNDERSTORY_STEP,z=(j+.18+.64*hash(i,j,2))*UNDERSTORY_STEP;
 const trail=env.trail(x,z),density=.62+.24*Math.sin(x*.071+z*.109)+.19*Math.cos(z*.123-x*.063);
 if(trail<3.0||hash(i,j,3)>Math.min(.92,density+(trail<8?.23:0))||!env.allowed(x,z))return [];
 const output=[];
 const count=2+(hash(i,j,4)<.57?1:0);
 // Groups rather than a uniform lawn: one fern center and nearby grasses, or
 // sparse grass-only clumps in patches. All roots stay off the walkable trail.
 for(let k=0;k<count;k++){
  const a=hash(i,j,8+k)*Math.PI*2,r=k?.42+.52*hash(i,j,12+k):0;
  const px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;
  if(env.trail(px,pz)<3.0||!env.allowed(px,pz))continue;
  const fern=(k===0&&hash(i,j,20)<.76)||(k===1&&hash(i,j,24)<.22), scale=fern?1.12+.55*hash(i,j,21+k):.89+.65*hash(i,j,22+k);
  output.push({x:px,z:pz,y:env.height(px,pz),fern,scale,yaw:hash(i,j,30+k)*Math.PI*2,tint:.74+.26*hash(i,j,40+k)});
 }
 return output;
}
