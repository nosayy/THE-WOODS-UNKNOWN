// Occupation-specific set dressing using the same spatial batches as the world.
// Solid props are declared once, beside their meshes; the centre escape lane
// and the established supply crate near the entrance remain free.
export function hutRole(id,index=0){
  return ({'fishers-camp':'fishers','hut201':'boat-repair','hut187':'forest-service','hut1200':'ranger'})[id]
    ?? ['quarters','workshop','provisions'][index%3];
}

export function dressHut(part,block,x,z,role){
  const wood=0x59493b, dark=0x352e26, steel=0x49514d, cloth=0x68705b, canvas=0x8c816a;
  const p=(u,y,v,w,h,d,c=wood,t='arch-wood',yaw=0,tilt=0)=>part(t,x+u,y,z+v,w,h,d,c,yaw,tilt);
  const solid=(u,v,w,d)=>{block(x+u,z+v,w,d);p(u,.041,v,w+.32,1,d+.32,0xffffff,'arch-shadow');};
  // The actual wall plane stays fixed. Individual inner boards, a recessed
  // window cavity and exposed posts match its exterior skin and collider.
  const lining=role==='quarters'?'arch-plaster':['fishers','forest-service','workshop','boat-repair'].includes(role)?'arch-painted':'arch-wood';
  // Distinct worn paint/wood colours at shoulder and boot height. Existing
  // board geometry/materials stay unchanged; no new light or texture passes.
  const wallPalette={
    fishers:[0xa0b9b9,0x597c86],             // faded marine blue
    'boat-repair':[0x989d91,0x575e5c],      // damp, unpainted repair shed
    'forest-service':[0xa4ad91,0x586952],   // old service-green paint
    ranger:[0xb49b77,0x725542],             // stained field-station timber
    quarters:[0xc0b7a5,0xa39a81],           // dusty cream plaster
    workshop:[0x939589,0x424e49],          // soot and machine oil below
    provisions:[0xb5a179,0x886b46],         // dry storage boards
  };
  const [upper,lower]=wallPalette[role]??wallPalette.provisions;
  function wallStrip(u,v,w,h,y,rot=0,t=lining){p(u,y,v,w,h,.076,y<1.08?lower:upper,t,rot);}
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      const y=(i+.5)*2.88/8;
      wallStrip(s*3.23,0,5.92,2.88/8+.008,y,Math.PI/2);
      if(s>0){
        if(role==="workshop"&&y<2.25){for(const d of [-1,1])wallStrip(d*2.235,-2.84,2.15,2.88/8+.008,y);}
        else wallStrip(0,-2.84,6.64,2.88/8+.008,y);
      }
    }
    const center=s*2.44,lo=s>0?1.50:-3.40,hi=s>0?3.40:-1.50;
    const a=center-.55,b=center+.55,yl=1.65-.39,yh=1.65+.39;
    for(const [u0,u1,y0,y1] of [[lo,a,0,2.88],[b,hi,0,2.88],[a,b,0,yl],[a,b,yh,2.88]]){
      const count=Math.max(1,Math.ceil((y1-y0)/.36));
      for(let i=0;i<count;i++)wallStrip((u0+u1)/2,2.84,u1-u0,(y1-y0)/count+.007,y0+(i+.5)*(y1-y0)/count);
    }
    for(const v of [-2.7,-.9,.9,2.7])p(s*3.15,1.44,v,.105,2.84,.13,dark,'arch-beam');
    p(s*3.13,.14,0,.14,.24,5.8,dark,'arch-beam');
    for(const d of [-1,1]){
      p(center+d*.57,1.65,2.78,.09,.91,.11,dark,'arch-beam');
      p(center,1.65+d*.41,2.78,1.28,.09,.12,dark,'arch-beam');
    }
    p(center,1.66,2.72,1.25,.18,.07,0x71624b,'arch-wood',0,s*.14);
    p(s*1.52,1.17,2.84,.13,2.34,.18,dark,'arch-beam');
  }
  p(0,2.36,2.82,3.15,.18,.22,dark,'arch-beam');
  p(0,.026,2.92,3.02,.04,.23,wood);
  // Real plank shelf instead of the same anonymous solid cube in each shelter.
  solid(-2,-1.80,2,.92);
  p(-2,.77,-1.8,2.05,.10,.9,dark);
  for(const u of [-2.85,-1.15])for(const v of [-2.1,-1.48])p(u,.36,v,.14,.72,.14,wood);
  p(-2,.24,-1.8,1.98,.08,.8,wood);
  for(const y of [1.32,1.91,2.30])p(-2,y,-2.57,2.2,.085,.43,dark);
  for(const u of [-3.02,-.98])p(u,1.46,-2.58,.11,1.93,.14,wood);
  const crate=(u,y,v,w=.43,h=.33,d=.39,tint=0x806344)=>{
    p(u,y+h/2,v,w,h,d,tint);
    // Crate framing, actual timber slat joints and exposed small steel nails.
    for(const s of [-1,1])p(u+s*w*.32,y+h/2,v+d*.51,.05,h+.025,.035,dark,'arch-beam');
    p(u,y+h+.02,v,w+.04,.05,d+.025,dark,'arch-beam');
    if(w>.45&&h>.24&&(role!=='provisions'||(u<-2.5&&w<.6))){
     for(const yy of [.32,.66])p(u,y+h*yy,v+d*.509,w*.94,.016,.018,dark,'arch-beam');
     for(const s of [-1,1])for(const yy of [.12,.87])p(u+s*w*.32,y+h*yy,v+d*.54,.020,.020,.017,steel,'arch-stud');
    }
  };
  const tin=(u,y,v,r=.15,h=.27,tint=steel)=>{
    p(u,y+h*.5,v,r*2,h,r*2,tint,'prop-cylinder');
    p(u,y+h,v,r*2.08,.035,r*2.08,dark,'prop-cylinder');
  };
  // The repeated left-hand shelf now tells each room's story as much as its
  // right-hand workstation. Reuse the same box/cylinder batches, with fewer
  // instances than the old identical crate rows. The right of the table is
  // deliberately bare for the existing paper, CRT or radio interaction.
  const flatPack=(u,y,v,w,h,d,tint,band=0x5c5546)=>{
    p(u,y+h/2,v,w,h,d,tint);
    p(u,y+h+.009,v,w*.96,.018,d*.95,band);
  };
  const shelves={
    fishers(){
      crate(-2.76,.82,-1.90,.43,.22,.38,0x6d827f);
      flatPack(-2.17,.82,-1.88,.59,.13,.38,0xa89b73,0x74664a);
      // Cork floats and spare line coiled on short wooden spools.
      for(let i=0;i<4;i++)tin(-2.78+i*.48,1.37,-2.57,i%2?.13:.16,i%2?.12:.21,i%2?0x9c5e40:0x9e9271);
      crate(-2.73,1.96,-2.55,.54,.27,.39,0x748780);
      flatPack(-1.70,1.96,-2.55,1.13,.21,.37,0x756d55,0xad956b);
    },
    'boat-repair'(){
      flatPack(-2.50,.82,-1.88,.91,.09,.38,0x535f5b,0x797861);
      crate(-1.93,.82,-1.89,.32,.18,.36,0x786c56);
      for(let i=0;i<3;i++)tin(-2.78+i*.53,1.37,-2.57,.12+i*.018,.16+i*.038,0x69716a);
      // Spare plank sections are stacked flat, not more fish baskets.
      for(let i=0;i<3;i++)flatPack(-2,1.96+i*.058,-2.55,1.8-i*.11,.045,.36,0x8e7958,0x746048);
    },
    'forest-service'(){
      flatPack(-2.72,.82,-1.90,.49,.075,.36,0x53624c,0x8e8d75);
      flatPack(-2.25,.82,-1.90,.37,.11,.34,0x6e765a,0x4d5543);
      tin(-2.78,1.37,-2.57,.14,.26,0x696b58);
      tin(-1.34,1.37,-2.57,.11,.20,0x82775e);
      // Field-service records stand upright in the rear shelf.
      for(let i=0;i<5;i++){p(-2.80+i*.27,2.095,-2.55,.19,.27,.31,i%2?0x687a62:0x94866c);p(-2.80+i*.27,2.14,-2.38,.13,.045,.018,0xb6ab8e);}
    },
    ranger(){
      flatPack(-2.81,.82,-1.95,.28,.05,.22,0x96917b,0x6c654e);
      // Leave space for the already-present backpack and radio.
      tin(-1.35,1.37,-2.57,.13,.25,0x7b927b);
      flatPack(-1.81,1.37,-2.56,.40,.10,.34,0x5d694f,0x9c9574);
      crate(-2.58,1.96,-2.55,.74,.27,.38,0x77785b);
      flatPack(-1.52,1.96,-2.55,.65,.13,.36,0x9c9374,0x5e644d);
    },
    quarters(){
      flatPack(-2.82,.82,-1.94,.27,.11,.31,0xa29680,0x5e6a51);
      tin(-1.42,1.37,-2.57,.13,.16,0xa4a28d);
      // Folded blanket layers and spare linen in a compact stack.
      for(let i=0;i<3;i++)p(-2.52,1.993+i*.082,-2.55,.77-i*.05,.065,.37,i%2?0x9b9983:0x687661,'arch-padded',i*.018);
      p(-1.51,2.08,-2.55,.63,.24,.37,0xa59a84,'arch-padded',-.04);
    },
    workshop(){
      flatPack(-2.68,.82,-1.89,.47,.12,.32,0x53605a,0x7b827b);
      crate(-2.10,.82,-1.88,.54,.19,.37,0x6e5740);
      for(let i=0;i<4;i++)tin(-2.79+i*.48,1.37,-2.57,.10+i*.014,.13+i*.04,i%2?0x59645f:0x826348);
      crate(-2.68,1.96,-2.55,.64,.27,.39,0x4f5651);
      flatPack(-1.55,1.96,-2.55,.66,.20,.38,0x676758,0x444c48);
    },
    provisions(){
      crate(-2.74,.82,-1.90,.49,.25,.38,0x806344);
      crate(-2.08,.82,-1.88,.55,.26,.38,0x99805b);
      for(let i=0;i<4;i++)tin(-2.8+i*.49,1.37,-2.57,.16-i*.012,.26-i*.024,i%2?0x8a6547:0x8c916c);
      crate(-2.65,1.96,-2.55,.68,.27,.39,0x977955);
      crate(-1.60,1.96,-2.55,.68,.27,.39,0x685a43);
    },
  };
  (shelves[role]??shelves.provisions)();
  // Back-right workstation: distinct silhouettes, never block the centre lane.
  if(role==='quarters'||role==='ranger'){
    solid(2.15,-1.68,1.44,2.1);
    p(2.15,.63,-1.68,1.44,.15,2.1,dark);
    for(const u of [1.55,2.75])for(const v of [-2.54,-.84])p(u,.33,v,.12,.66,.13,wood);
    p(2.15,.77,-1.68,1.34,.19,2.02,0x948b76,'arch-padded');
    p(2.16,.91,-2.26,1.06,.22,.46,0xb0a58b,'arch-padded',.04);
    p(2.15,.91,-1.33,1.32,.12,1.19,cloth,'arch-padded');
    // Fabric quilt folds and real soft piping, not rigid green beams.
    for(let i=0;i<4;i++)p(1.72+i*.29,.972,-1.33,.065,.024,1.07,0x59604d,'arch-padded',.019*(i-1));
    p(2.15,1.09,-2.69,1.43,.88,.12,wood,'arch-beam');
    // Drapes are wavy 3D surfaces, still concealing the crouched body without
    // filling the original free hide entrance on the inner side.
    p(2.79,.65,-1.42,1.8,.57,.08,cloth,'arch-drape',Math.PI/2);
    p(2.15,.65,-.66,1.33,.57,.075,cloth,'arch-drape');
    p(-2.52,.98,-1.7,.45,.18,.47,cloth,'arch-padded',.12);
    p(-2.55,1.38,-2.38,.46,.54,.23,canvas,'arch-padded',-.07);
    for(let i=0;i<2;i++)p(-2.75+i*.24,.34,-1.75,.18,.22,.36,0x383630,'beam');
  }else if(role==='fishers'||role==='boat-repair'){
    solid(2.08,-1.93,2.1,1.13);
    p(2.08,.71,-1.93,2.1,.12,1.13,wood);
    for(const u of [1.2,2.95])for(const v of [-2.35,-1.53])p(u,.35,v,.14,.68,.14,dark);
    for(const s of [-1,1]){
      p(2,1.66,-2.66,.08,2.06,.10,wood,'plank',0,s*.72);
      p(2+s*.65,1.0,-2.65,.23,.54,.08,0x9b805b,'plank',0,s*.72);
    }
    tin(2.65,.8,-1.82,.29,.45);
    p(1.58,.82,-1.9,.76,.08,.51,canvas,'arch-padded',.18);
    // Genuine sagging, intersecting cord strands fixed to the existing rack.
    p(2.02,1.72,-2.70,1.88,1.02,.16,canvas,'arch-net',0,-.045);
    for(let i=0;i<4;i++)p(2.85,.78+i*.058,-2.25,.58,.07,.45,canvas,'prop-cylinder');
  }else if(role==='provisions'){
    solid(2.06,-1.75,2.08,1.45);
    for(let j=0;j<2;j++)for(let i=0;i<2;i++)crate(1.5+i*1.02,j*.65,-1.98,.95,.6,.96,0x6b5b43);
    tin(2.6,.02,-.95,.36,.8,steel);
    tin(1.65,.02,-.94,.31,.64,0x645b48);
    for(let j=0;j<3;j++)p(2.1,.2+j*.25,-2.72,2.22,.10,.13,wood);
  }else{
    solid(2.05,-1.85,2.15,1.08);
    p(2.05,.86,-1.85,2.15,.13,1.08,wood);
    for(const u of [1.14,2.93])for(const v of [-2.28,-1.44])p(u,.42,v,.15,.83,.15,dark);
    p(2.06,1.61,-2.68,2.19,1.34,.08,0x4d4334);
    for(let i=0;i<(role==="workshop"?2:5);i++){
      p(1.25+i*.40,1.71,-2.60,.07,.64,.06,0x998365,'beam',0,(i-2)*.12);
      p(1.25+i*.40,2.0,-2.59,.23,.14,.055,steel,'beam');
    }
    tin(2.76,.94,-1.97,.19,.3,steel);
    p(1.56,1.00,-1.85,.62,.18,.4,0x353933,'beam');
    p(1.56,1.12,-1.85,.37,.09,.26,steel,'beam');
  }
  // Distinct evidence of the work done here, not interchangeable empty shells.
  if(role==="ranger"){
    // Functional close-range radio is attached here by interior-atmosphere-art.
  }else if(role==="quarters"){
    p(2.55,.99,-1.14,.42,.16,.50,0x9c906e,'beam');
    p(2.55,1.085,-1.14,.38,.04,.45,canvas,'beam');
  }else if(role==="boat-repair"){
    p(1.42,.84,-1.60,.13,.12,.62,steel,'beam',.36);
    p(1.42,.85,-1.60,.32,.16,.12,dark,'beam',.36);
    tin(2.15,.84,-2.16,.22,.31,0x606451);
  }else if(role==="forest-service"){
    p(2.35,.965,-1.64,.72,.07,.17,0x8c7855,'plank',.34);
    p(2.63,1.03,-1.56,.25,.16,.20,steel,'beam',.34);
  }else if(role==="workshop"){
    p(2.81,.44,-1.86,1.03,.73,.075,cloth,'arch-drape',Math.PI/2);
    p(2.29,.40,-1.31,1.48,.65,.07,cloth,'arch-drape');
    p(2.50,.40,-2.37,1.10,.65,.07,cloth,'arch-drape');
    p(2.5,1.07,-1.7,.49,.25,.37,0x474747,'beam');
    p(2.3,1.22,-1.7,.11,.14,.42,steel,'beam');
    p(2.7,1.22,-1.7,.11,.14,.42,steel,'beam');
  }
  // Silhouettes at eye level derived from each occupation, fixed on the
  // side/rear wall above the existing furniture. Keep the centre escape
  // lane and the ranger's ladder landing completely free.
  if(role==="fishers"){
    p(3.10,1.95,-.85,.13,.09,1.67,wood,'arch-beam');
    for(let i=0;i<5;i++){
      p(3.07,1.76,-1.55+i*.28,.08,.37,.09,canvas,'arch-padded');
      p(3.09,2.07,-1.55+i*.28,.105,.15,.13,steel,'arch-stack');
    }
    p(3.07,1.95,-1.02,1.42,.66,.05,canvas,'arch-net',Math.PI/2);
  }else if(role==="boat-repair"){
    for(let i=0;i<3;i++)p(2.19+i*.29,2.18,-2.62,.12,1.1,.07,0x9a815e,'arch-beam',0,.55+i*.11);
    p(2.37,2.42,-2.63,1.32,.095,.13,0x76664e,'arch-beam');
    p(3.07,1.55,-1.97,.08,.30,1.05,steel,'arch-beam');
  }else if(role==="forest-service"){
    p(2.04,2.21,-2.60,1.95,.28,.10,0x747e65,'arch-wood');
    for(let i=0;i<4;i++)p(1.38+i*.42,2.05,-2.52,.25,.09,.16,0x686c63,'arch-metal');
    p(3.05,1.83,-1.73,.12,.67,.47,0x858b73,'arch-drape',Math.PI/2);
  }else if(role==="ranger"){
    p(3.07,1.99,-1.52,.15,.11,1.47,wood,'arch-beam');
    p(3.04,1.56,-1.34,.10,.81,.62,0x83775b,'arch-drape',Math.PI/2,.04);
    p(3.05,1.79,-2.0,.10,.52,.39,0x616d57,'arch-drape',Math.PI/2);
  }else if(role==="quarters"){
    p(3.08,2.27,-1.54,.11,.11,1.82,wood,'arch-beam');
    p(3.04,1.79,-1.76,1.10,.88,.12,0xa9a090,'arch-drape',Math.PI/2);
  }else if(role==="workshop"){
    p(3.08,1.66,-1.84,.12,.89,1.35,0x737768,'arch-painted');
    for(let i=0;i<5;i++){
      const z=-2.36+i*.25;
      p(2.98,1.56,z,.055,.53,.065,steel,'arch-metal');
      p(2.95,1.83,z,.07,.10,.16,steel,'arch-metal');
    }
  }else{
    p(3.08,2.13,-1.78,.23,.11,1.92,wood,'arch-beam');
    for(let i=0;i<3;i++)p(2.97,2.27,-2.30+i*.51,.29,.26,.38,0x90947b,'arch-padded');
  }
  // The actual hanging lamp is moved independently by the atmosphere scene.
}
