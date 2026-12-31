// Stable visual seeds do not consume the world/obstacle generation RNG.
export function forestVariant(x,z) {
  const n = Math.imul(Math.round(x*97), 2654435761) ^ Math.imul(Math.round(z*131), 1597334677);
  return (n>>>0)%3;
}

export function branchLayout(lod, variant) {
  let seed=9103+variant*7231;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const levels=8, branches=5, output=[];
  for(let i=0;i<levels;i++){
    const t=i/(levels-1);
    const y=.27+t*.67+(rand()-.5)*.032;
    const spread=(.26-.224*t)*(variant===1?.83:variant===2?1.12:1)*(i===0?.79:1);
    const rotation=rand()*Math.PI*2;
    for(let j=0;j<branches;j++){
      const radius=spread*(.77+.34*rand());
      const detail={y: Math.min(.98,y+(rand()-.5)*.035),angle: rotation+j*Math.PI*2/branches+(rand()-.5)*.33,
        radius,width:Math.min(.16,radius*(.46+.18*rand())),droop:(.015+.05*(1-t))*(.5+rand()),roll:(rand()-.5)*.6};
      // All LODs are subsets of the same tree, never separately randomized.
      if(lod===0||(lod===1&&[0,1,3,4,6,7].includes(i)&&[0,2,4].includes(j))
        ||(lod===2&&[0,1,3,6,7].includes(i)&&[0,2].includes(j)))output.push(detail);
    }
  }
  return output;
}

// Smooth transitions centered on the previous distances. The 2m guard
// keeps both representations available between spatial pool updates.
export const forestLodBands=mobile=>mobile?{near:[9,17],far:[24,34]}:{near:[18,30],far:[45,65]};
const blend=(a,b,d)=>{const t=Math.max(0,Math.min(1,(d-a)/(b-a)));return t*t*(3-2*t);};
export function forestLodWeights(distance,mobile,range){
  const {near,far}=forestLodBands(mobile);
  const a=blend(...near,distance),b=blend(...far,distance),edge=1-blend(range-10,range,distance);
  return [1-a,a*(1-b),b*edge];
}
export function forestLodLevels(distance,mobile,range){
  const {near,far}=forestLodBands(mobile),guard=2.01;
  if(distance>range+guard)return [];
  const levels=[];
  if(distance<=near[1]+guard)levels.push(0);
  if(distance>=near[0]-guard&&distance<=far[1]+guard)levels.push(1);
  if(distance>=far[0]-guard)levels.push(2);
  return levels;
}
