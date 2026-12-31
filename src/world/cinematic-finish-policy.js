// Final grade is small and stable on every graphics tier. It does not adjust
// gameplay light calculations, exposure settings or story power state.
export const AMBIENT_ART_MULTIPLIER=.6;
export const ambientArtIntensity=base=>base*AMBIENT_ART_MULTIPLIER;
const clamp=x=>Math.max(0,Math.min(1,x));
export function grainAmplitude(luma) {
 const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
 return .006*smooth(.018,.075,luma)*(1-smooth(.11,.25,luma));
}
export function patchFilmGrain(source){
 if(typeof source!=='string')return null;
 if(source.includes('woodsDarkGrain'))return source;
 const anchor='gl_FragColor = linearToOutputTexel( gl_FragColor );';
 if(source.split(anchor).length!==2)return null;
 return source.replace(anchor,anchor+`
 // Tiny stationary grain in dark midtones only; no temporal strobe/noise.
 float woodsLuma=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
 float woodsDarkGrain=.006*smoothstep(.018,.075,woodsLuma)*(1.0-smoothstep(.11,.25,woodsLuma));
 float woodsGrain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))-.5;
 gl_FragColor.rgb=max(vec3(0.0),gl_FragColor.rgb+woodsGrain*woodsDarkGrain);
 `);
}
export function practicalGlow({intensity=0,range=0,distance=Infinity,visible=false,warm=false}={}){
 if(!visible||range<=0||range>=15||distance<1.4||distance>22||intensity<3.1)return 0;
 return (.12+.08*Number(warm))*clamp((intensity-2.8)/6)*clamp((distance-1.4)/.8)*clamp((22-distance)/8);
}

// Cosmetic bursts are sparse, dim and non-repeating within the visible
// pulse. Accessibility settings disable all electrical flashes.
export function electricalSparkPhase(elapsed,offset=0,reduced=false){
 if(reduced||!Number.isFinite(elapsed)||elapsed<0)return -1;
 const period=13.7+offset*.39;
 const phase=((elapsed+offset*3.23)%period+period)%period;
 return phase<.34?phase/.34:-1;
}
export function localFxWeight(distance,full=6,far=12){
 if(!Number.isFinite(distance)||distance>=far)return 0;
 const t=clamp((distance-full)/(far-full));
 return 1-t*t*(3-2*t);
}
