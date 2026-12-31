import * as T from "three";

import {houseSpec,roofProfile} from "./architecture-layout.js";
export {roofProfile};

export function grainTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const g = c.getContext("2d"),
    im = g.createImageData(c.width, c.height);
  let seed = 781;
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 512; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const u = (x * Math.PI) / 256,
        v = (y * Math.PI) / 64;
      const warp =
        2 * Math.sin(u + v) +
        Math.sin(3 * u - v) +
        4 * Math.exp(-((x - 169) ** 2 / 2400 + (y - 55) ** 2 / 180));
      const a =
        201 +
        18 * Math.sin(v * 17 + warp) +
        11 * Math.cos(v * 37 + warp * 2) +
        (seed / 4294967296 - 0.5) * 53;
      im.data.set([a, a, a, 255], (y * 512 + x) * 4);
    }
  g.putImageData(im, 0, 0);
  const texture = new T.CanvasTexture(c);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  const photo=new Image();
  photo.onload=()=>{g.drawImage(photo,0,0,c.width,c.height);texture.needsUpdate=true;};
  photo.src=new URL("../../assets/textures/dark-wood-grain.webp",import.meta.url).href;
  return texture;
}

// Architectural kit coordinates are local to the already-existing collision hull.
// The centre lane and every original doorway are never filled by decorative parts.
export function buildHouse(part,x,z,kind,role=kind==="story"?"story":kind==="fishers-camp"?"fishers":"quarters"){
 const s=houseSpec(role),story=role==="story",half=s.half,depth=s.depth,top=s.height,gap=s.opening;
 const timber=s.wood,trim=s.trim,roofTint=s.slate;
 let seed=(Math.abs(Math.round(x*193+z*131))|0)+179;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const shade=(c,f)=>new T.Color(c).multiplyScalar(f).getHex();
 const p=(type,u,y,v,w,h,d,c=timber,yaw=0,tilt=0)=>part(type,x+u,y,z+v,w,h,d,c,yaw,tilt);
 const beam=(u,y,v,w,h,d,c=trim,yaw=0,tilt=0)=>p("arch-beam",u,y,v,w,h,d,c,yaw,tilt);
 const stone=(u,y,v,w,h,d,c=0x6d7161,yaw=0)=>p("arch-stone",u,y,v,w,h,d,c,yaw);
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
   if(vertical){
     const u=u0+(u1-u0)*(k+kn)/2;put("arch-wood",u,(y0+y1)/2,(u1-u0)/n+.006,y1-y0,.13,c,0,.006);
     if(i%4===0)put("arch-beam",u+.06,(y0+y1)/2,.035,y1-y0,.035,trim,0,.077);
   }else{
     const y=y0+(y1-y0)*(k+kn)/2;
     // Stagger the seam between individual boards/logs. Plank seams are actual bevels.
     let u=u0;while(u<u1-.02){
      const w=Math.min(u1-u,1.35+random()*1.25);
      put(logs?"arch-log":"arch-wood",u+w/2,y,w+.011,(y1-y0)/n+.013,logs?.23:.12,c,0,logs?.00:.009);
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
  // Corner posts are flush to existing walls; roof can overhang above heads.
  for(const end of [-1,1]){
   beam(side*(half-.02),top/2,end*(depth-.015),.23,top,.23,trim);
   beam(side*(half-.01),.31,end*(depth-.015),.29,.19,.29,shade(trim,.81));
   beam(side*(half-.01),top-.15,end*(depth-.015),.29,.17,.29,shade(trim,.93));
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
  roof(side*span*.5,center,0,length+.035,.15,depth*2+.92,roofTint,0,-side*pitch,s.roof==="rust"?"arch-roof-base-metal":"arch-roof-base");
  const rows=5,cols=role==="workshop"||role==="boat-repair"?7:9;
  for(let i=0;i<rows;i++){
   const f=(i+.5)/rows,u=side*span*f,y=ridge-span*f*Math.tan(pitch)+.10,ld=length/rows+.115;
   const step=(2*depth+.86)/cols;
   for(let j=0;j<cols+1;j++){
    const v=-depth-.44+(j+.50-.5*(i%2))*step;
    if(v<-depth-.53||v>depth+.53)continue;
    roof(u,y+.012*Math.sin(j*13+i),v,ld,.065+random()*.024,step+.06,shade(roofTint,.70+random()*.44),0,-side*pitch,s.roof==="rust"?"arch-roof-metal":"arch-roof");
   }
  }
  // Exposed rafter ends and heavy barge boards frame the pitched silhouette.
  for(const end of [-1,1]){
    beam(side*span*.5,center-.035,end*(depth+.43),length+.08,.23,.13,trim,0,-side*pitch);
    beam(side*(span-.035),eave-.07,end*(depth+.39),.21,.19,.22,trim);
  }
  for(let j=0;j<9;j++)beam(side*(half+.26),eave-.13,-depth+j*(depth*2/8),.54,.15,.13,trim);
  beam(side*(span-.02),eave-.11,0,.14,.18,depth*2+.9,trim);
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
   for(const sy of [-1,1])p("arch-metal",sx*2+sy*.24,1.2+j*3,sz*2,.075,.09,.09,iron);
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
  for(let i=0;i<4;i++)p("arch-metal",side*6,5.47+i*1.12,-2,1.72,.12,1.72,rust);
  p("arch-metal",side*6,10.48,-2,1.88,.23,1.88,steel);
  p("arch-metal",side*6,10.77,-2,1.06,.35,1.06,dark);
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
 p("arch-metal",0,4.64,5.89,4.52,.23,1.98,steel);
 p("lamp",0,4.45,6.52,2.74,.095,.15,0x966041);
 p("arch-metal",0,4.16,5.36,3.58,.17,.20,rust);
 function shadeRoof(j){return j%3?0x59655c:0x4d5951;}
}
