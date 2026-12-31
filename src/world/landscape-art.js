// Stable weathered strata within the original unit envelope; visual only.
export function weatheredRockPoint(x,y,z){
 const r=.90+.07*Math.sin(x*11+y*7-z*6)+.025*Math.cos(z*17+x*4);
 const p=[x*r+.055*Math.sin(y*4),y*r*.91,z*r],l=Math.max(1,Math.hypot(...p));
 return p.map(v=>v/l);
}
