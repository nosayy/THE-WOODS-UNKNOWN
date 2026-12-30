// Stable visual seeds do not consume the world/obstacle generation RNG.
export function forestVariant(x,z) {
  const n = Math.imul(Math.round(x*97), 2654435761) ^ Math.imul(Math.round(z*131), 1597334677);
  return (n>>>0)%3;
}

export function branchLayout(lod, variant) {
  let seed=9103+variant*7231;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const levels=[8,6,5][lod], branches=[5,3,2][lod], output=[];
  for(let i=0;i<levels;i++){
    const t=i/(levels-1);
    const y=.27+t*.67+(rand()-.5)*.032;
    const spread=(.26-.224*t)*(variant===1?.83:variant===2?1.12:1)*(i===0?.79:1);
    const rotation=rand()*Math.PI*2;
    for(let j=0;j<branches;j++){
      const radius=spread*(.77+.34*rand());
      output.push({y: Math.min(.98,y+(rand()-.5)*.035),angle: rotation+j*Math.PI*2/branches+(rand()-.5)*.33,
        radius,width:Math.min(.16,radius*(.46+.18*rand())),droop:(.015+.05*(1-t))*(.5+rand()),roll:(rand()-.5)*.6});
    }
  }
  return output;
}
