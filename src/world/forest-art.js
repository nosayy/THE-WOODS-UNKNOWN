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

// Original needle atlas in the same 512x384 region and fixed seed. Short,
// tapered needles follow asymmetric curved secondary shoots rather than
// repeating long parallel teeth. No world RNG or geometry/LOD changes.
export function spruceBoughStrokes(){
  let seed=19463;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const strokes=[],clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
  const add=(kind,x,y,a,b,width,shade)=>strokes.push({kind,x:clamp(x,6,505),y:clamp(y,6,375),a:clamp(a,6,505),b:clamp(b,6,375),width,shade});
  const palette=["#253d2d","#354f38","#49654a","#60765a","#52674e","#395840"];
  const needle=(x,y,angle,length,width)=>{
    add("needle",x,y,x+Math.cos(angle)*length,y+Math.sin(angle)*length,width,palette[Math.floor(rand()*palette.length)]);
  };
  add("stem",15,192,493,177,5,"#5a5141");
  for(let j=0;j<20;j++){
    const t=(j+.75)/21,x=19+t*447+(rand()-.5)*8,y=192-t*15+Math.sin(j*.77)*3;
    for(const side of [-1,1]){
      const len=(Math.sin(Math.PI*t)*.78+.12)*(90+rand()*74)*(side===1?.92:1);
      const dx=20+len*(.34+rand()*.28),dy=side*len;
      const curve=f=>[x+dx*f+.10*len*Math.sin(f*Math.PI),y+dy*f-.09*len*Math.sin(f*Math.PI)];
      let previous=curve(0);
      for(let k=1;k<=5;k++){
        const point=curve(k/5);add("stem",...previous,...point,2.7-.28*k,"#525b43");previous=point;
      }
      for(let k=0;k<19;k++){
        const f=(k+.5)/20,[bx,by]=curve(f);
        for(const sign of [-1,1]){
          const angle=Math.atan2(dy,dx)+sign*(.43+.58*rand());
          needle(bx,by,angle,(8+rand()*14)*(1-.48*f),1.3+rand()*1.25);
        }
      }
      // Secondary shoots create staggered clusters and small gaps in the
      // outline; the terminal tip remains tapered, not a row of equal tines.
      for(let k=0;k<5;k++){
        const f=.17+k*.14+(rand()-.5)*.045,[sx,sy]=curve(f);
        const angle=Math.atan2(dy,dx)+(k%2?1:-1)*(.46+rand()*.62),branchLength=(16+rand()*26)*(1-.41*f);
        const ex=sx+Math.cos(angle)*branchLength,ey=sy+Math.sin(angle)*branchLength;
        add("stem",sx,sy,ex,ey,1.3,"#59634a");
        for(let l=0;l<5;l++){
          const g=(l+.65)/6,px=sx+(ex-sx)*g,py=sy+(ey-sy)*g;
          for(const sign of [-1,1])needle(px,py,angle+sign*(.47+rand()*.65),(7+rand()*10)*(1-.40*g),1.2+rand()*1.15);
        }
      }
    }
  }
  return strokes;
}
