// Stable visual seeds do not consume the world/obstacle generation RNG.
export function forestVariant(x,z) {
  const n = Math.imul(Math.round(x*97), 2654435761) ^ Math.imul(Math.round(z*131), 1597334677);
  return (n>>>0)%3;
}

export function branchLayout(lod, variant) {
  let seed=9103+variant*7231;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const levels=7, branches=4, output=[];
  for(let i=0;i<levels;i++){
    const t=i/(levels-1);
    const y=[.25,.39,.33][variant]+t*[.70,.57,.64][variant]+(rand()-.5)*.032;
    const spread=(variant===0?.26-.224*t:variant===1?.07+.19*Math.sin(Math.PI*t)**1.4:.095+.19*Math.sin(Math.PI*t)**.8)*(i===0?.79:1);
    const rotation=rand()*Math.PI*2;
    for(let j=0;j<branches;j++){
      const radius=Math.min(.31,spread*(.62+.49*rand()));
      const detail={y: Math.min(.98,Math.max(.24,y+(rand()-.5)*.045)),angle: rotation+j*Math.PI*2/branches+(rand()-.5)*.33,
        radius,width:Math.min(.16,radius*(.34+.20*rand())),droop:(.015+.05*(1-t))*(.5+rand()),roll:(rand()-.5)*.6};
      // All LODs are subsets of the same tree, never separately randomized.
      if(lod===0||(lod===1&&[0,1,3,4,5,6].includes(i)&&[0,2].includes(j))
        ||(lod===2&&[0,1,3,5,6].includes(i)&&[0,2].includes(j)))output.push(detail);
    }
  }
  return output;
}

// Smooth transitions centered on the previous distances. The 2m guard
// keeps both representations available between spatial pool updates.
export const forestLodBands=(mobile,detail=1,source=false)=>{if(detail===2&&source)return mobile?{near:[5,8],far:[23,27]}:{near:[8,13],far:[42,52]};if(detail===2)return mobile?{near:[15,18],far:[31,35]}:{near:[27,32],far:[60,67]};const a=mobile?[9,17,24,34]:[18,30,45,65], shift=detail===0?(mobile?-3:-5):0;return {near:[a[0]+shift,a[1]+shift],far:[a[2]+shift,a[3]+shift]};};
const blend=(a,b,d)=>{const t=Math.max(0,Math.min(1,(d-a)/(b-a)));return t*t*(3-2*t);};
export function forestLodWeights(distance,mobile,range,detail=1,source=false){
  const {near,far}=forestLodBands(mobile,detail,source);
  const a=blend(...near,distance),b=blend(...far,distance),edge=1-blend(range-10,range,distance);
  return [1-a,a*(1-b),b*edge];
}
export function forestLodLevels(distance,mobile,range,detail=1,source=false){
  const {near,far}=forestLodBands(mobile,detail,source),guard=2.01;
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

// Horizontal projection of the entire perspective frustum, including pitch.
// The wide guard covers CPU refresh angle, movement, and the tallest tree
// envelope. Near instances remain submitted regardless of heading.
const VIEW_YAW_GUARD=10*Math.PI/180,VIEW_PITCH_GUARD=6*Math.PI/180;
export function forestViewCone(yaw,pitch,vfov,aspect,guardScale=1){
 if(![yaw,pitch,vfov,aspect].every(Number.isFinite)||vfov<=0||vfov>=Math.PI||aspect<=0)return null;
 const yawGuard=VIEW_YAW_GUARD*Math.max(1,Math.min(1.6,guardScale)),pitchGuard=VIEW_PITCH_GUARD*Math.max(1,Math.min(1.6,guardScale));
 const p=Math.min(Math.PI*.5,Math.abs(pitch)+pitchGuard),v=Math.tan(vfov*.5);
 const f=Math.cos(p)-v*Math.sin(p),margin=yawGuard+.036;
 const half=f<=0?Math.PI:Math.min(Math.PI,Math.atan2(v*aspect,f)+margin);
 return {yaw,pitch,vfov,aspect,half,yawGuard,pitchGuard,dx:Math.sin(yaw),dz:Math.cos(yaw)};
}
export function forestViewChanged(previous,next){
 if(!previous||!next)return previous!==next;
 const d=Math.atan2(Math.sin(previous.yaw-next.yaw),Math.cos(previous.yaw-next.yaw));
 return Math.abs(d)>(previous.yawGuard??VIEW_YAW_GUARD)||Math.abs(previous.pitch-next.pitch)>(previous.pitchGuard??VIEW_PITCH_GUARD)||previous.yawGuard!==next.yawGuard||previous.pitchGuard!==next.pitchGuard||
   previous.vfov!==next.vfov||previous.aspect!==next.aspect;
}
export function forestViewContains(view,dx,dz,distance,height,padding=.40){
 if(!view||view.half>=Math.PI||distance<=20)return true;
 // .40h is wider than every live/dead tree including root, tilted crown,
 // and instance scale. Add 2.01m movement before the next refresh.
 const allowance=Math.asin(Math.min(1,(height*padding+2.01)/distance));
 const limit=Math.min(Math.PI,view.half+allowance);
 return (dx*view.dx+dz*view.dz)>=distance*Math.cos(limit);
}

// Broad soil/moisture stands with a secondary deterministic seed for age and
// local diversity; never consume the generation RNG or change tree mounts.
export function forestEcology(x,z,dark){
 const stand=.56*Math.sin(x*.067+z*.035)+.44*Math.cos(z*.077-x*.031);
 const local=(forestVariant(x,z)===0?-.12:forestVariant(x,z)===1?.02:.14);
 const value=stand+local+(dark?-.42:0);
 const variant=value<-.18?0:value<.42?1:2;
 const age=.5+.5*Math.sin(x*2.9+z*5.7);
 const width=(variant===2?1.13:variant===0?1.20:1.04)+age*(dark?.30:.25);
 return {variant,width,depth:width*(.91+.14*Math.cos(x*3.1+z*2.4)**2),age};
}

// One mesh at a time; neighboring LODs are variations of the same CC0
// silhouette. Hysteresis covers the spatial refresh guard without literally
// perforating the canopy with screen-space dither across broad bands.
export function forestStableLod(distance,mobile,detail,previous=-1){
 const near=(mobile?4.5:7)*(detail===2?1:detail===1?.55:0);
 const far=(mobile?16:27)*(detail===2?1:detail===1?.85:.65);
 const guard=1.5;
 if(previous===0&&near>0&&distance<near+guard)return 0;
 if(previous===2&&distance>far-guard)return 2;
 if(near>0&&distance<(previous===1?near-guard:near))return 0;
 return distance<(previous===1?far+guard:far)?1:2;
}
