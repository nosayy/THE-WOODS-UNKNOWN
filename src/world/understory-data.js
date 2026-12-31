// Fixed world-coordinate hash independent of every gameplay generation RNG.
const hash=(x,z,s)=>{let n=Math.imul(x+711*s,0x45d9f3b)^Math.imul(z-331*s,0x119de1f3);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;};
export const UNDERSTORY_STEP=2.1,UNDERSTORY_RANGE=26,UNDERSTORY_GUARD=2.01;
export function understoryCell(i,j,env){
 const x=(i+.18+.64*hash(i,j,1))*UNDERSTORY_STEP,z=(j+.18+.64*hash(i,j,2))*UNDERSTORY_STEP;
 const trail=env.trail(x,z),dark=x>150&&z<160;
 // Coherent wet hollows and quiet glades leave generous natural gaps.
 const density=.58+.24*Math.sin(x*.071+z*.109)+.19*Math.cos(z*.123-x*.063)+(dark?.17:0);
 if(trail<1.9||hash(i,j,3)>Math.min(.94,density+(trail<8?.23:0))||!env.allowed(x,z,"litter"))return [];
 const output=[];
 const count=2+(hash(i,j,4)<.57?1:0);
 for(let k=0;k<count;k++){
  const a=hash(i,j,8+k)*Math.PI*2,r=k?.42+.52*hash(i,j,12+k):0;
  const px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;
  const d=env.trail(px,pz),roll=hash(i,j,20+k);
  let kind=k===0?(roll<.20?'fern':roll<(dark?.59:.51)?'shrub':roll<(dark?.88:.75)?'sapling':'grass'):k===1?'litter':roll<.55?'grass':'fern';
  if(d<3.6)kind='litter';
  if(d<(kind==='litter'?1.9:3.0)||(kind==='sapling'&&d<4.2)||!env.allowed(px,pz,kind))continue;
  const base={fern:1.7,grass:1.5,shrub:1.5,sapling:2.35,litter:1.1}[kind];
  const scale=base*(.72+.65*hash(i,j,21+k));
  output.push({x:px,z:pz,y:env.height(px,pz),fern:kind==='fern',kind,scale,yaw:hash(i,j,30+k)*Math.PI*2,tint:.77+.23*hash(i,j,40+k),dark});
 }
 return output;
}
