// Original periodic rain recording synthesized offline at AudioContext creation.
// Circular indexing makes each transient cross the loop seam without a click.
export function rainSamples(sampleRate,seconds=4,seed=46913){
 if(!Number.isFinite(sampleRate)||sampleRate<8000||sampleRate>96000)throw RangeError('rain sample rate');
 const n=Math.floor(sampleRate*seconds),air=new Float32Array(n),roof=new Float32Array(n);
 const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 let sm=0;for(let i=0;i<n;i++){const w=next()*2-1;sm=sm*.86+w*.14;air[i]=.15*w+.22*sm;}
 // Independent droplets, broader in the air; the roof layer has a short
 // elastic response and at no point forms a periodic note or melody.
 for(let i=0;i<Math.floor(seconds*53);i++){
  const start=Math.floor(next()*n),duration=Math.floor(sampleRate*(.015+.043*next())),amp=.12+.26*next();let low=0;
  for(let j=0;j<duration;j++){
   const k=(start+j)%n,w=next()*2-1;low=.71*low+.29*w;
   const env=Math.exp(-j/(duration*.19))*Math.min(1,j/(sampleRate*.0008));
   air[k]+=amp*.27*(w-low*.6)*env;roof[k]+=amp*(.76*low+.24*w)*env;
  }
 }
 for(let i=0;i<n;i++){air[i]=Math.max(-.84,Math.min(.84,air[i]));roof[i]=Math.max(-.84,Math.min(.84,roof[i]));}
 return {air,roof};
}
