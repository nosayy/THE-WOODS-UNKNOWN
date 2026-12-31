const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
export function nightSkyWeather(rain=0,detail=1,reducedMotion=false){
 const wet=Number.isFinite(rain)?clamp(rain):0;
 const tier=Number.isFinite(detail)?clamp(Math.round(detail),0,2):1;
 return {detail:tier, cloudOpacity:.14+.60*wet,moonVisibility:1-.77*wet,starOpacity:.72*(1-.89*wet),drift:reducedMotion?0:.0016};
}
const smooth=t=>t*t*(3-2*t);
function noise(u,v,n,m,seed){
 const x=u*n,y=v*m,ix=Math.floor(x),iy=Math.floor(y),fx=smooth(x-ix),fy=smooth(y-iy);
 const hash=(a,b)=>{
  const k=((a%n+n)%n)+(((b%m+m)%m)*n);
  let z=Math.imul(k+seed,0x45d9f3b);z=Math.imul(z^(z>>>16),0x45d9f3b);
  return ((z^(z>>>16))>>>0)/4294967295;
 };
 const a=hash(ix,iy)*(1-fx)+hash(ix+1,iy)*fx,b=hash(ix,iy+1)*(1-fx)+hash(ix+1,iy+1)*fx;
 return a*(1-fy)+b*fy;
}
export function skyNoise(u,v){
 return .55*noise(u,v,8,4,43)+.28*noise(u,v,19,9,83)+.17*noise(u,v,47,19,129);
}
