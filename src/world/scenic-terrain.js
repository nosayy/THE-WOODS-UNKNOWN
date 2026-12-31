// Stable metre-space art fields. No shared physics lattice or generation seed
// is modified. Positive shallow relief never leaves more than 12cm deviation.
const saturate=x=>Math.max(0,Math.min(1,x));
const ramp=(x,a,b)=>{const t=saturate((x-a)/(b-a));return t*t*(3-2*t);};
const broad=(x,z)=>.5+.22*Math.sin(x*.17+z*.035+Math.sin(z*.19)*1.1)+.19*Math.sin(z*.29-x*.051+Math.cos(x*.13)*1.3)+.09*Math.cos(x*.43+z*.38);
// The width of each exclusion has a 2m margin for coarse lattice triangles.
export function scenicRelief(x,z,h,site,trail,pier,shore){
 if(h<0)return 0;
 const camp=Math.hypot((x-5)*.8,z+29);
 const safe=ramp(site,14,24)*ramp(Math.min(trail,pier),6,11)*ramp(shore,9,16)*ramp(camp,12,20);
 const raised=ramp(broad(x,z),.18,.88);
 const micro=.7+.3*Math.sin(x*.77+Math.sin(z*.43))**2;
 return .12*safe*raised*micro;
}
export function scenicBiome(x,z,h,slope,trail,shore){
 const mineral=ramp(slope,.12,.43)*(.33+.67*ramp(broad(x*.76+65,z*.78-54),.28,.75));
 const weathered=ramp(broad(x,z),.24,.74);
 const hummus=ramp(broad(x*.84-71,z*.9+26),.2,.72);
 const dry=ramp(shore,3,14),offPath=ramp(trail,1.3,4.6);
 return [saturate(weathered*.85+hummus*.15)*offPath*dry,
  saturate((mineral+.32*ramp(h,9,36))*offPath*dry),
  saturate(hummus),saturate(1-dry)];
}
// Continuous eroded shoulder. u across the side apron, v along the entrance;
// the low edge buries into the old floor and the crown joins the rock shell.
// Distinct bedding, asymmetric fracture and elevation at the rear.
export function portalShoulderPoint(side,u,v,mine){
 u=saturate(u);v=saturate(v);
 const outer=6.77-.17*Math.sin(v*9+side);
 const inner=2.85+.22*Math.sin(v*6.8+side)**2;
 const x=side*(inner+(outer-inner)*u);
 const z=1.84-v*13.72;
 const longitudinal=ramp(v,0,.24)*(1-.32*ramp(v,.8,1));
 const shoulder=(1-u)**.91;
 const rough=Math.sin(v*21+u*5+side*.8)*.21+Math.cos(v*37-u*7+side)*.11;
 const ledge=mine?.7:.45;
 const bedding=ledge*Math.sin(u*19-v*5+side)*Math.sin(Math.PI*u)**.8;
 const y=-.08+longitudinal*(4.15*shoulder+(bedding+rough)*Math.sin(Math.PI*u)+.78*Math.sin(Math.PI*v)*shoulder)*(side===1?.92:1.04);
 return [x,Math.max(-.12,y),z];
}
