// A short optional field note: observes actual actions, never changes gameplay,
// quest milestones, difficulty or predator simulation.
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const yawDistance=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
export function createTrainingCoach(){
  let initial=null,near=false,active=false;
  const learned=new Set();
  return {
    observe(state){
      const p=state.position;
      active=Boolean(state.active);
      near=Boolean(p&&Math.abs(p.x)<44&&p.z>=-72&&p.z<=29);
      if(!active||!near)return;
      if(!initial)initial={position:{x:p.x,z:p.z},yaw:state.yaw,torch:state.torch};
      if(distance(p,initial.position)>.65)learned.add('walk');
      if(yawDistance(state.yaw,initial.yaw)>.2)learned.add('look');
      if(state.torch!==initial.torch)learned.add('light');
      if(state.interacted)learned.add('interact');
      if(state.crouched)learned.add('quiet');
    },
    hint({enabled=true,mode='desktop',leftHanded=false}={}){
      if(!enabled||!near||!active)return '';
      const actions=mode==='touch'?[
        ['walk',`Pohyb: ${leftHanded?'pravým':'ľavým'} joystickom.`],
        ['look',`Obzri okolie potiahnutím ${leftHanded?'ľavej':'pravej'} strany obrazovky.`],
        ['light','Svetlo: tlačidlo SVETLO. V tme šetri batériou.'],
        ['interact','Priblíž sa k zápisníku. Keď sa zobrazí akcia, dotkni sa jej.'],
        ['quiet','SKRČ SA: kroky budú tichšie.']
      ]:mode==='gamepad'?[
        ['walk','Pohyb: ľavá páčka.'],['look','Rozhliadanie: pravá páčka.'],
        ['light','Y: baterka; v tme šetri energiou.'],['interact','Priblíž sa k zápisníku; X otvorí ponúknutú akciu.'],
        ['quiet','B: skrčenie, tichšie kroky.']
      ]:[
        ['walk','Pohyb: WASD.'],['look','Obzri okolie myšou.'],['light','F: baterka; v tme šetri energiou.'],
        ['interact','Priblíž sa k zápisníku; E spustí ponúknutú akciu.'],['quiet','C: skrčenie, tichšie kroky.']
      ];
      return actions.find(([id])=>!learned.has(id))?.[1]??'';
    }
  };
}
