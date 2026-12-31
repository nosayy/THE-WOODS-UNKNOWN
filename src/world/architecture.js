import * as T from "three";

import {houseSpec,roofProfile,facadeRecipe} from "./architecture-layout.js";
export {roofProfile};

// Architectural kit coordinates are local to the already-existing collision hull.
// The centre lane and every original doorway are never filled by decorative parts.
export function buildHouse(part,x,z,kind,role=kind==="story"?"story":kind==="fishers-camp"?"fishers":"quarters"){
 const s=houseSpec(role),story=role==="story",half=s.half,depth=s.depth,top=s.height,gap=s.opening;
 // Source scan has calibrated real surface colour: use gentle role tint,
 // not a second near-black multiplier that hides the photographed grain.
 const soften=(hex,amount)=>new T.Color(hex).lerp(new T.Color(0xffffff),amount).getHex();
 const timber=soften(s.wood,.42),trim=soften(s.trim,.28),roofTint=soften(s.slate,.36);
 let seed=(Math.abs(Math.round(x*193+z*131))|0)+179;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const shade=(c,f)=>new T.Color(c).multiplyScalar(f).getHex();
 const p=(type,u,y,v,w,h,d,c=timber,yaw=0,tilt=0)=>part(type,x+u,y,z+v,w,h,d,c,yaw,tilt);
 const beam=(u,y,v,w,h,d,c=trim,yaw=0,tilt=0)=>p("arch-beam",u,y,v,w,h,d,c,yaw,tilt);
 const stone=(u,y,v,w,h,d,c=0x6d7161,yaw=0)=>p("arch-rubble",u,y,v,w,h,d,c,yaw);
 const roof=(u,y,v,w,h,d,c=roofTint,yaw=0,tilt=0,type="arch-roof")=>p(type,u,y,v,w,h,d,c,yaw,tilt);
 const root=(a,b,r,c)=>{const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);
  p("arch-root",(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,c,Math.atan2(-dz,dx),-Math.atan2(Math.hypot(dx,dz),dy));};
 // Face-local coordinates: rotate side faces but preserve all four wall planes.
 // Stone/plaster substrate supports a recessed window rather than a painted rectangle.
 function faceRect(face,u0,u1,y0,y1,style=s.style){
  if(u1-u0<.04||y1-y0<.04)return;
  const isSide=face.axis==="x",yaw=isSide?Math.PI/2:0;
  const put=(type,u,y,w,h,d,c,tilt=0,o=0)=>isSide?
    p(type,face.sign*(half+o),y,u,w,h,d,c,yaw,tilt):
    p(type,u,y,face.sign*(depth+o),w,h,d,c,yaw,tilt);
  const c0=style==="framed"?0x9b947d:style==="stone"?0x767462:timber;
  if(style==="framed"||style==="stone"){
    const lower=style==="stone"?Math.min(y1,.99):y0;
    if(style==="stone"&&lower>y0){
      const rows=Math.max(1,Math.ceil((lower-y0)/.24));
      for(let j=0;j<rows;j++){
        const a=y0+j*(lower-y0)/rows,b=y0+(j+1)*(lower-y0)/rows;
        let u=u0;while(u<u1-.03){const w=Math.min(u1-u,.33+random()*.31);put("arch-stone",u+w/2,(a+b)/2,w+.013,b-a+.022,.18,shade(c0,.79+random()*.31),0,.014);u+=w;}
      }
    }
    const a=style==="stone"?Math.max(y0,lower):y0;
    if(y1>a){
      if(style==="framed"){
        put("arch-plaster",(u0+u1)/2,(a+y1)/2,u1-u0,y1-a,.12,c0,0,-.015);
        for(let u=u0+.12;u<u1-.1;u+=.93)put("arch-beam",u,(a+y1)/2,.12,y1-a,.16,trim,0,.03);
        // Diagonal exposed frame above the foundation and outside all apertures.
        if(u1-u0>.75&&y1-a>.77){const len=Math.hypot(u1-u0-.18,y1-a-.14);
          put("arch-beam",(u0+u1)/2,(a+y1)/2,len,.12,.17,trim,(face.sign)*Math.atan2(y1-a-.14,u1-u0-.18),.03);}
      }else faceRect(face,u0,u1,a,y1,"horizontal");
    }
    return;
  }
  const vertical=style==="vertical",logs=style==="logs";
  const n=Math.max(1,Math.ceil((vertical?u1-u0:y1-y0)/(vertical?.27:logs?.25:.22)));
  for(let i=0;i<n;i++){
   const k=i/n,kn=(i+1)/n,c=shade(timber,.75+random()*.42);
   const painted=(role==="fishers"||role==="forest-service"||role==="boat-repair")?"arch-painted":"arch-wood";
   if(vertical){
     const u=u0+(u1-u0)*(k+kn)/2;put(painted,u,(y0+y1)/2,(u1-u0)/n+.006,y1-y0,.13,c,0,.006);
     if(i%4===0)put("arch-beam",u+.06,(y0+y1)/2,.035,y1-y0,.035,trim,0,.077);
   }else{
     const y=y0+(y1-y0)*(k+kn)/2;
     // Stagger the seam between individual boards/logs. Plank seams are actual bevels.
     let u=u0;while(u<u1-.02){
      const w=Math.min(u1-u,1.35+random()*1.25);
      put(logs?"arch-log":painted==="arch-painted"?"arch-lap-painted":"arch-lapboard",u+w/2,y,w+.011,(y1-y0)/n+.019,logs?.23:.17,c,0,logs?.00:.009);
      u+=w;
     }
   }
  }
 }
 const front={axis:"z",sign:1},back={axis:"z",sign:-1};
 const yBase=.24,wy=s.windowY,ww=s.windowW/2,wh=s.windowH/2;
 // Sides are solid; all collision and retreat lanes have precisely their old bounds.
 for(const side of [-1,1]){
  const face={axis:"x",sign:side};
  faceRect(face,-depth,depth,yBase,top,s.style);
  const w=s.windowX*side,lo=side>0?gap:-half,hi=side>0?half:-gap;
  faceRect(front,lo,w-ww,yBase,top);
  faceRect(front,w+ww,hi,yBase,top);
  faceRect(front,w-ww,w+ww,yBase,wy-wh);
  faceRect(front,w-ww,w+ww,wy+wh,top);
  // Recessed weathered glazing is a lightweight transparent plane inside
  // the existing aperture, behind the actual shutters and timber joinery.
  // Sight lines and the original solid wall collision are intentionally unchanged.
  p("arch-window-glass",w,wy,depth-.08,s.windowW-.035,s.windowH-.035,1,0xffffff);
  // Real slat gaps admit visual inspection; the original wall collision remains solid.
  for(const a of [-1,1]){
   beam(w+a*(ww+.045),wy,depth+.045,.115,s.windowH+.22,.15);
   beam(w,wy+a*(wh+.045),depth+.045,s.windowW+.22,.105,.17);
  }
  beam(w,wy-wh-.085,depth+.095,s.windowW+.34,.12,.28,trim);
  beam(w,wy,depth-.04,.065,s.windowH,.07,0x3e4238);
  // Split shutter / broken boards. Kept in wall envelope, no new path.
  const shutter=role==="ranger"||role==="story"||side<0;
  if(shutter){for(let j=0;j<3;j++)p("arch-wood",w+side*(.10+j*.115),wy,depth+.11,.108,s.windowH*.98,.075,shade(trim,.95+j*.12),0,(j-1)*.025);}
  beam(w,wy-.12,depth+.13,s.windowW+.18,.115,.076,shade(timber,.81),0,side*(role==="workshop"?.04:.28));
  if(role==="workshop"||role==="boat-repair"){beam(w,wy+.13,depth+.14,s.windowW+.03,.07,.07,0x4c5550,0,side*.12);}
  // Recessed metal shutter straps and actual rivet heads, flush to the wall.
  for(const yy of [wy-.26,wy+.26]){
   p("arch-metal",w+side*(ww-.065),yy,depth+.185,.24,.055,.025,0x57534a);
   for(const dx of [-.075,.075])p("arch-stud",w+side*(ww-.065)+dx,yy,depth+.206,.028,.028,.022,0x6e6755);
  }
  // Corner posts are flush to existing walls; roof can overhang above heads.
  for(const end of [-1,1]){
   beam(side*(half-.02),top/2,end*(depth-.015),.23,top,.23,trim);
   beam(side*(half-.01),.31,end*(depth-.015),.29,.19,.29,shade(trim,.81));
   beam(side*(half-.01),top-.15,end*(depth-.015),.29,.17,.29,shade(trim,.93));
  }
  // Alternating exposed, notched log ends at the original wall corners.
  // The interlocking tails are short and contained in the corner-post margin.
  if(s.style==="logs")for(const end of [-1,1])for(let i=0;i<10;i++){
   const y=.38+i*.255;
   if(i%2===0)p("arch-log",side*(half-.06),y,end*(depth-.015),.35,.20,.20,shade(timber,.92));
   else p("arch-log",side*(half-.02),y,end*(depth-.045),.35,.20,.20,shade(timber,1.04),Math.PI/2);
  }
  beam(side*(half-.01),top-.13,0,.24,.21,2*depth+.18,trim);
  beam(side*(half-.025),.30,0,.21,.17,2*depth+.12,trim);
  // Ashlar base flush with side/front colliders and no stone in centre opening.
  for(let v=-depth+.22;v<=depth-.15;v+=.48){
   stone(side*(half-.035),.12,v,.25,.29+random()*.12,.48,shade(0x737064,.78+random()*.36),random()*.14);
   if(random()>.65)p("arch-moss",side*(half+.07),.19,v,.09,.13,.24,0x556338,0);
  }
  for(let u=gap+.22;u<half-.06;u+=.43){
   stone(side*u,.12,depth-.025,.46,.31,.25,shade(0x737064,.79+random()*.29));
   if(random()>.4)p("arch-moss",side*u,.24,depth+.07,.29,.12,.09,0x55643a);
  }
  // Small wall-bound roots climb from the stone foundation into the wooden grain.
  for(let j=0;j<3;j++){
   let u=side*(half-.20-j*.16),y=.05;
   for(let q=0;q<4;q++){
    const a=[u,y,depth+.07],b=[u+side*.07*Math.sin(q*2+j),y+.12+random()*.23,depth+.08];
    root(a,b,.055*(1-q*.14),j%2?0x51412e:0x43382a);u=b[0];y=b[1];
   }
  }
  beam(side*(gap+.075),1.18,depth+.04,.145,2.36,.18,trim);
  for(const yy of [.27,2.12])p("arch-stud",side*(gap+.07),yy,depth+.145,.046,.046,.028,0x766c55);
  // Adjustable only visually, no step height in the centre walking lane.
  if(!story)for(let j=0;j<2;j++)beam(side*(gap+.38),.025,depth+.24+j*.16,.67,.05,.29,timber);
 }
 if(role==="workshop"){
  faceRect(back,-half,-1.1,yBase,top);faceRect(back,1.1,half,yBase,top);
  faceRect(back,-1.1,1.1,2.25,top);
  beam(0,2.28,-depth-.04,2.4,.15,.19,trim);
  for(const sgn of [-1,1])beam(sgn*1.16,1.12,-depth-.04,.13,2.24,.19,trim);
 }else faceRect(back,-half,half,yBase,top);
 for(let u=-half+.25;u<half;u+=.47)if(role!=="workshop"||Math.abs(u)>1.34)stone(u,.13,-depth+.025,.48,.29,.25,shade(0x6a6b60,.8+random()*.35));
 beam(0,2.38,depth+.015,gap*2+.32,.17,.22,trim);
 faceRect(front,-gap,gap,2.48,top,"horizontal");
 // Real roof plane plus staggered three-dimensional shingles. Both roof
 // pitches have the same continuous ridge and flush weatherproof backing.
 const span=half+.38,pitch=s.pitch,eave=top-.12,{ridge,center,length}=roofProfile(span,eave,pitch);
 for(const side of [-1,1]){
  roof(side*span*.5,center,0,length+.035,.15,depth*2+.92,roofTint,0,-side*pitch,s.roof==="rust"||role==="workshop"?"arch-roof-base-metal":"arch-roof-base");
  // Long standing-seam sheets on working sheds, smaller layered slate
  // courses on dwellings. Underlay retains complete silhouette at low LOD.
  const sheet=s.roof==="rust"||role==="workshop";
  if(sheet){
    const cols=9,step=(depth*2+.90)/cols;
    for(let j=0;j<cols;j++)roof(side*span*.50,center+.12,-depth-.45+(j+.50)*step,length+.10,.12,step+.025,shade(roofTint,.90+random()*.18),0,-side*pitch,"arch-standing-seam");
  }
  const rows=sheet?0:3,cols=17;
  for(let i=0;i<rows;i++){
   const f=.77+(i+.5)*.23/rows,u=side*span*f,y=ridge-span*f*Math.tan(pitch)+.105,ld=length*.23/rows+.13;
   const step=(2*depth+.86)/cols;
   for(let j=0;j<cols+1;j++){
    const v=-depth-.44+(j+.50-.5*(i%2))*step;
    if(v<-depth-.53||v>depth+.53)continue;
    roof(u,y+.015*Math.sin(j*13+i),v,ld,.040+random()*.02,step+.026,shade(roofTint,.84+random()*.26),0,-side*pitch,"arch-roof");
   }
  }
  // Exposed rafter ends and heavy barge boards frame the pitched silhouette.
  for(const end of [-1,1]){
    beam(side*span*.5,center-.035,end*(depth+.43),length+.08,.23,.13,trim,0,-side*pitch);
    beam(side*(span-.035),eave-.07,end*(depth+.39),.21,.19,.22,trim);
  }
  for(let j=0;j<9;j++)beam(side*(half+.26),eave-.13,-depth+j*(depth*2/8),.54,.15,.13,trim);
  beam(side*(span-.02),eave-.11,0,.14,.18,depth*2+.9,trim);
  // Weathered sheet gutter and flush downpipe distinguish the working sheds
  // from timber dwellings. The open channel is real geometry, above head height.
  if(["fishers","boat-repair","workshop","forest-service"].includes(role)){
   p("arch-gutter",side*(span+.055),eave+.012,0,.20,.21,2*depth+.92,0x56655f);
   p("arch-stack",side*(half+.12),top*.50,-depth+.17,.115,top-.24,.115,0x5b6258);
   for(const yy of [.62,top-.55])p("arch-metal",side*(half+.12),yy,-depth+.17,.16,.075,.16,0x665d4c);
  }
 }
 for(const end of [-1,1]){
  const rise=ridge-eave,rows=9;
  for(let j=0;j<rows;j++){
   const y=eave+(j+.5)*rise/rows,hw=Math.max(.07,(span*(1-(j+.5)/rows))-.025);
   p("arch-wood",0,y,end*(depth-.02),hw*2,rise/rows+.023,.14,shade(timber,.80+random()*.33));
  }
  beam(0,eave+rise*.45,end*(depth+.06),.17,rise*.89,.19,trim);
  beam(0,eave-.035,end*(depth+.06),half*2,.19,.20,trim);
 }
 roof(0,ridge+.08,0,.22,.21,depth*2+1.01,shade(roofTint,.80),0,0,s.roof==="rust"?"arch-metal":"arch-wood");
 // Distinct silhouettes: chimney stacks, exposed gable lattice and worn vents.
 if(!story&&["quarters","forest-service","ranger","provisions"].includes(role)){
   const cx=-half*.58,cz=-depth*.36,y0=eave+(span-Math.abs(cx))*Math.tan(pitch)-.04;
   for(let i=0;i<6;i++)stone(cx,y0+.11+i*.19,cz,.49+i*.008,.22,.52,shade(0x6b6b59,.77+random()*.35),i*.02);
   stone(cx,y0+1.29,cz,.66,.17,.68,0x535447);
 }else if(!story){
   const cx=half*.54,cy=eave+(span-cx)*Math.tan(pitch)+.13;
   p("arch-metal",cx,cy,-depth*.34,.57,.17,.68,0x4d5650,0,-pitch);
   for(let j=0;j<4;j++)p("arch-metal",cx,cy+.11+j*.105,-depth*.34,.47,.055,.59,0x454c46);
 }
 // Genuine shallow porch hood and corbel joinery above the established
 // entrance: no ground posts or false new blocked lane. Role-specific depth
 // changes facade silhouette while retaining the collision footprint.
 const facade=facadeRecipe(role),porchW=facade.hoodWidth,porchDepth=facade.hood;
 const porchBack=top-.12,porchFront=Math.max(2.30,porchBack-.26),porchAngle=Math.atan2(porchBack-porchFront,porchDepth);
 const canopyZ=depth+porchDepth*.48,canopyY=(porchBack+porchFront)*.5;
 // The roof's local X is the slope direction; yaw translates that slope
 // towards the approach. Long depth runs along the entire facade.
 p(s.roof==="rust"?"arch-standing-seam":"arch-roof-base",0,canopyY,canopyZ,porchDepth+.15,.12,porchW,roofTint,Math.PI/2,porchAngle);
 for(let i=0;i<Math.ceil(porchW/.46);i++){
   const u=-porchW*.5+.23+i*.46;
   if(u>porchW*.5)break;
   beam(u,canopyY-.11,canopyZ,porchDepth+.07,.11,.08,trim,Math.PI/2,porchAngle);
 }
 // Continuous gutter profile follows the new verandah, not the walking lane.
 if(s.roof==="rust"||role==="workshop")
   p("arch-gutter",0,porchFront+.005,depth+porchDepth+.08,.18,.18,porchW+.14,0x69716a,Math.PI/2);
 // Role-specific gable treatments at high level: former dwelling shutters,
 // workshop hoist, ventilation louvres and exposed timber framing.
 const gableY=eave+(ridge-eave)*.36,gableZ=depth+.14;
 if(facade.detail==="dormer"){
   p("arch-metal",0,gableY,gableZ,1.08,.72,.10,0x373c32);
   for(const side of [-1,1]){
     beam(side*.58,gableY,gableZ+.07,.11,.84,.13,facade.c);
     beam(side*.29,gableY+.44,gableZ+.06,.74,.15,.25,trim,0,-side*.54);
     for(let i=0;i<3;i++)p("arch-lapboard",side*.26,gableY-.26+i*.245,gableZ+.11,.47,.23,.05,facade.c);
   }
   beam(0,gableY-.38,gableZ+.06,1.24,.12,.17,trim);
   beam(0,gableY+.45,gableZ+.18,.14,.12,.23,trim);
 }else if(facade.detail==="vent"){
   p("arch-beam",0,gableY,gableZ,1.74,.72,.16,trim);
   p("arch-metal",0,gableY,gableZ+.09,1.54,.56,.035,0x2d3934);
   for(let j=0;j<5;j++)p("arch-metal",0,gableY-.23+j*.113,gableZ+.13,1.47,.085,.12,facade.c);
 }else if(facade.detail==="cross"){
   for(const side of [-1,1]){
     beam(side*.82,gableY-.05,gableZ,1.62,.17,.15,trim,0,side*.54);
     beam(side*.82,gableY-.05,gableZ,1.62,.17,.15,facade.c,0,-side*.54);
   }
   beam(0,gableY-.05,gableZ+.04,.17,1.22,.16,trim);
 }else {
   // Old overhead lifting rail and brackets, physically fixed to gable;
   // no dangling chain or hazard crossing the opening.
   beam(0,gableY-.10,gableZ+.07,3.8,.22,.29,trim);
   for(const side of [-1,1]){
     p("arch-metal",side*1.52,gableY-.10,gableZ+.22,.31,.32,.13,facade.c);
     p("arch-stud",side*1.52,gableY-.10,gableZ+.30,.075,.075,.045,0x95978c);
   }
   p("arch-metal",.72,gableY-.22,gableZ+.23,.44,.28,.21,0x62584a);
   p("arch-stack",.72,gableY-.42,gableZ+.22,.13,.20,.13,0x4f5651);
 }
 for(const side of [-1,1]){
  const u=side*(porchW*.5-.16);
  // The triangular wall corbel starts at the jamb and ends overhead, outside the aperture.
  beam(u,porchBack-.22,depth+.045,.16,.48,.18,trim);
  beam(u,porchFront-.12,canopyZ,.15,.13,porchDepth+.10,trim);
  const length=Math.hypot(porchDepth*.73,.47);
  beam(u,porchFront-.31,depth+porchDepth*.37,length,.105,.11,trim,Math.PI/2,-Math.atan2(.47,porchDepth*.73));
 }
 beam(0,porchFront-.06,depth+porchDepth,porchW+.09,.15,.13,trim);
 // Recessed plinth apron under each solid jamb creates a built foundation.
 for(const side of [-1,1]){
  const width=half-gap-.15;
  stone(side*(gap+.12+width*.50),.06,depth+.05,width,.12,.41,0x93918a);
 }
 // Rain streaks are interrupted by attachment surfaces; building
 // functions read from their silhouette, not from an extra floating icon.
 const fx=half-.34;
 if(role==="fishers"||role==="boat-repair"){
   for(const side of [-1,1]){
     p("arch-beam",side*fx,1.12,depth+.07,.13,1.51,.13,trim);
     p("arch-net",side*fx,1.62,depth+.135,.31,.52,.045,0xa69b7c);
   }
 }else if(role==="workshop"||role==="forest-service"){
   p("arch-metal",-fx,1.46,depth+.13,.34,.68,.12,0x717970);
   for(let i=0;i<3;i++)p("arch-metal",-fx,1.25+i*.18,depth+.21,.25,.045,.02,0x444e46);
 }else{
   beam(-fx,2.38,depth+.13,.35,.15,.24,facade.c);
   beam(fx,2.38,depth+.13,.35,.15,.24,facade.c);
 }
 // Wet ground darkens only the bottom portion of the facade. A thin
 // alpha-masked mottled texture sits against the actual rough cladding,
 // with irregular moisture height and clear upper boards. All entrances
 // and existing raised stone plinths retain their original bounds.
 const splashOffset=s.style==="logs"?.123:s.style==="stone"?.113:s.style==="framed"?.070:.104;
 for(const side of [-1,1]){
   p("arch-damp-wall",side*(half+splashOffset),.62,0,depth*2-.38,.84,1,0xffffff,Math.PI/2);
   p("arch-damp-wall",side*(gap+.10+(half-gap-.22)*.5),.62,depth+splashOffset,half-gap-.22,.84,1,0xffffff);
   if(role==="workshop")p("arch-damp-wall",side*(1.20+(half-1.42)*.5),.62,-depth-splashOffset,half-1.42,.84,1,0xffffff);
 }
 if(role!=="workshop")p("arch-damp-wall",0,.62,-depth-splashOffset,half*2-.36,.84,1,0xffffff);
 // Interior floor: individual staggered planks sit at the existing level.
 if(!story){
  for(let j=0;j<22;j++){
   const v=-depth+.13+j*(2*depth-.26)/21;
   for(const side of [-1,1])p("arch-wood",side*(half-.1)*.5,.018,v,half-.1,.036,(2*depth-.23)/21,shade(0x776451,.8+random()*.22));
  }
  // Structural joists over 2.6m; existing walking height is preserved.
  for(let j=0;j<5;j++)beam(0,top-.12,-depth+.55+j*(2*depth-1.10)/4,2*half-.21,.19,.16,trim);
 }
}

export function dressTower(part,x,z){
 const p=(t,u,y,v,w,h,d,c,yaw=0,tilt=0)=>part(t,x+u,y,z+v,w,h,d,c,yaw,tilt);
 const iron=0x545e59,wood=0x755a41,rust=0x86563d;
 // Clamped timbers and corrosion straps remain in the original four columns.
 for(const sx of [-1,1])for(const sz of [-1,1]){
  for(let j=0;j<4;j++){
   p("arch-metal",sx*2,1.2+j*3,sz*2,.53,.26,.54,rust);
   for(const sy of [-1,1]){
    p("arch-stud",sx*2+sy*.18,1.2+j*3,sz*2+.283,.075,.075,.036,iron);
    p("arch-stud",sx*2+sy*.18,1.2+j*3,sz*2-.283,.075,.075,.036,iron);
   }
  }
  p("arch-stone",sx*2,.12,sz*2,.72,.26,.72,0x74766a);
  p("arch-beam",sx*2.83,13.8,sz*2.83,.24,3.35,.24,wood);
  p("arch-metal",sx*2.83,12.49,sz*2.83,.3,.22,.30,iron);
 }
 for(const side of [-1,1]){
  // Half paneling under the deck guard rails; ladder gap stays open.
  for(let j=0;j<8;j++){
   const v=-2.56+j*.73;
   p("arch-wood",side*2.88,12.51,v,.10,.53,.69,0x67543f);
   p("arch-wood",v,12.51,-2.88,.69,.53,.10,0x67543f);
  }
  for(let j=0;j<3;j++){
   const y=2+j*4;
   p("arch-beam",0,y,side*2.12,5.63,.19,.20,wood,0,-side*.78);
   p("arch-beam",side*2.12,y,0,5.63,.19,.20,wood,Math.PI/2,side*.78);
  }
  p("arch-metal",side*.49,12.85,3.06,.124,.85,.155,0xc48933);
 }
 // Replace flat cap and cone with a real gable roof, staggered slate, open lookout.
 const span=3.45,pitch=.38,eave=15.48,{ridge,center,length}=roofProfile(span,eave,pitch);
 for(const side of [-1,1]){
  p("arch-wood",side*span/2,center,0,length,.18,6.86,0x4d5751,0,-side*pitch);
  for(let i=0;i<6;i++)for(let j=0;j<10;j++){
   const frac=(i+.5)/6;
   p("arch-roof",side*span*frac,ridge-span*frac*Math.tan(pitch)+.115,-3.15+j*.69,length/6+.12,.078,.715,(i+j)%3?0x58605a:0x414c48,0,-side*pitch);
  }
  for(const end of [-1,1])p("arch-beam",side*span*.5,center-.04,end*3.43,length+.12,.23,.15,wood,0,-side*pitch);
  p("arch-beam",side*span,eave-.10,0,.18,.19,6.9,wood);
 }
 // Steel triangular gussets, staggered diagonal bracing at each support
 // panel, and exposed decking joists below the existing walkable deck.
 for(const side of [-1,1]){
   for(let j=0;j<3;j++){
     const y=2+j*4;
     p("arch-beam",0,y,side*2.08,5.63,.16,.17,wood,0,side*.78);
     p("arch-metal",side*2.17,y,0,5.60,.14,.15,iron,Math.PI/2,-side*.78);
     p("arch-metal",0,y,side*2.22,.31,.31,.14,rust);
   }
   if(side>0)for(let j=0;j<7;j++)p("arch-beam",0,11.86,-2.62+j*.86,5.75,.26,.18,wood);
   p("arch-beam",side*2.80,12.99,0,.16,.17,5.64,wood);
 }
 p("arch-metal",0,13.16,-2.82,5.68,.14,.14,iron);
 p("arch-metal",0,ridge+.09,0,.24,.22,7.0,iron);
 p("lamp",0,ridge+.34,0,.25,.43,.25,0xfa3016);
 p("lamp",0,15.2,0,.34,.31,.34,0xf2bd67);
 // Actual mast, sectional antenna and mount, above head/camera area.
 p("arch-metal",-2.56,16.3,-2.58,.08,4.7,.08,iron);
 for(let j=0;j<4;j++)p("arch-metal",-2.56,17.5+j*.30,-2.58,1.4-j*.22,.05,.05,iron);
 p("lamp",-2.56,18.75,-2.58,.115,.22,.115,0xe94427);
}
export function dressFacility(part,x,z){
 const p=(t,u,y,v,w,h,d,c,yaw=0,tilt=0)=>part(t,x+u,y,z+v,w,h,d,c,yaw,tilt);
 const concrete=0x848f84,steel=0x586761,rust=0x86523c,dark=0x333e39;
 // Concrete precast facade and plinth panels avoid the existing 2.8m clear portal.
 for(const side of [-1,1]){
  for(let i=0;i<4;i++){
   const u=side*(2.45+i*1.72);
   p("arch-concrete",u,.75,5.18,1.62,1.42,.16,i%2?concrete:0x788377);
   p("arch-concrete",u,2.08,5.18,1.62,1.09,.16,concrete);
   p("arch-concrete",u,4.42,5.18,1.62,.92,.16,0x879286);
   p("arch-metal",u,3.39,5.22,1.36,.85,.13,dark);
   for(const v of [-1,1]){
    p("arch-metal",u+v*.75,3.39,5.31,.13,1.05,.20,steel);
    p("arch-metal",u,3.39+v*.48,5.31,1.62,.13,.23,steel);
   }
   for(let k=0;k<4;k++)p("arch-metal",u-.50+k*.33,3.39,5.33,.038,.82,.055,0x445850);
   // Damaged dark screen under existing light source.
   p("arch-metal",u,3.22,5.39,1.18,.13,.075,rust,0,side*.10);
  }
  for(let j=0;j<6;j++){
   const v=-4.5+j*1.80;
   p("arch-concrete",side*9.17,2.50,v,.26,4.96,.29,concrete);
   p("arch-metal",side*9.32,4.66,v,.08,.54,.34,steel);
  }
  for(let j=0;j<4;j++){
   const v=-3.9+j*2.6;
   p("arch-concrete",side*9.19,.33,v,.31,.63,2.46,0x6c786d);
   p("arch-metal",side*9.28,3.9,v,.11,.14,2.48,rust);
  }
  // Portal piers/hinges outside clearance, deep industrial canopy overhead.
  p("arch-concrete",side*1.55,2.38,5.27,.28,4.76,.46,concrete);
  p("arch-metal",side*1.55,1.60,5.49,.22,3.15,.12,steel);
  for(let i=0;i<7;i++)p("arch-metal",side*1.55,.30+i*.44,5.57,.23,.12,.045,0xa48b4f,0,side*.38);
  p("arch-beam",side*2.03,4.38,5.90,1.63,.19,1.39,steel,0,side*.46);
  // Corroded cylindrical exhaust stacks replace the anonymous square columns.
  for(let i=0;i<4;i++)p("arch-stack",side*6,5.47+i*1.12,-2,1.72,.12,1.72,rust);
  p("arch-stack",side*6,10.48,-2,1.88,.23,1.88,steel);
  p("arch-stack",side*6,10.77,-2,1.06,.35,1.06,dark);
  // Rooftop safety parapet and equipment compartments inside roof footprint.
  p("arch-concrete",side*9.02,5.38,0,.27,.68,10.16,concrete);
  for(let j=0;j<6;j++)p("arch-metal",side*(3.28+j*.83),5.66,4.43,.055,.74,.075,rust);
  p("arch-metal",side*5.2,6.04,4.43,4.84,.075,.09,steel);
 }
 for(let j=0;j<9;j++){
  const u=-8+j*2;
  p("arch-metal",u,5.26,0,1.89,.13,9.78,shadeRoof(j),0,0);
  p("arch-concrete",u,5.38,-5.02,1.96,.65,.27,concrete);
 }
 // The front now reads as a heavy industrial portal with a layered
 // concrete lintel and weathered set-back cable service conduit.
 for(const side of [-1,1]){
   p("arch-concrete",side*3.71,4.02,5.43,4.1,.38,.42,concrete);
   p("arch-metal",side*4.25,4.12,5.72,5.3,.085,.10,steel);
   p("arch-stack",side*7.0,2.41,5.51,.18,3.78,.18,steel);
   for(let j=0;j<4;j++)p("arch-metal",side*7.0,.95+j*.92,5.53,.32,.095,.34,rust);
   p("arch-metal",side*3.15,2.1,5.43,.56,1.27,.14,0x59645b);
   for(let j=0;j<8;j++)p("arch-metal",side*3.15,1.55+j*.145,5.54,.48,.075,.09,dark);
 }
 p("arch-metal",0,4.64,5.89,4.52,.23,1.98,steel);
 p("lamp",0,4.45,6.52,2.74,.095,.15,0x966041);
 p("arch-metal",0,4.16,5.36,3.58,.17,.20,rust);
 function shadeRoof(j){return j%3?0x59655c:0x4d5951;}
}
