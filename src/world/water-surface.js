// Tileable, analytic normal field from four differently oriented wave bands.
// Integer modes make both axes periodic; phase warping breaks the marching
// checkerboard highlights while preserving a bounded, gentle slope.
export function waterNormalTexel(u,v){
  const turn=Math.PI*2;
  u=(u%1+1)%1*turn;v=(v%1+1)%1*turn;
  let sx=0,sy=0;
  for(const [a,b,warp,c,d,phase,amplitude] of [
    [3,8,.75,2,-1,.4,.013],
    [-7,5,.53,1,3,1.2,.009],
    [11,3,.68,-3,2,2.7,.008],
    [4,-13,.48,2,1,-.8,.005],
  ]){
    const shift=c*u+d*v,theta=a*u+b*v+warp*Math.sin(shift)+phase;
    const slope=amplitude*Math.cos(theta),bend=warp*Math.cos(shift);
    sx+=slope*(a+c*bend);sy+=slope*(b+d*bend);
  }
  const norm=Math.hypot(sx,sy,1),byte=x=>Math.round((x*.5+.5)*255);
  return [byte(-sx/norm),byte(-sy/norm),byte(1/norm),255];
}
