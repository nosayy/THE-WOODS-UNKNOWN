// Render the actual ForestAudio graph into PCM. A state-reporting adapter
// lets the same runtime methods schedule into an offline AudioContext.
window.checkAudioMix=async()=>{
  const results={};
  const cases={
    "forest-step":a=>a.playFootstep("forest",false),
    "cave-step":a=>a.playFootstep("cave",false),
    "crouch-step":a=>a.playFootstep("cave",false,true),
    "monster-near":a=>{a.entityPan=.55;a.playEntityStep(.85);},
    "monster-far":a=>{a.entityPan=.55;a.playEntityStep(.12);},
    "monster-growl":a=>a.playEntityGrowl(.85),
    "attack-warning":a=>a.playEntityAttackTell(),
    "attack-impact":a=>a.playEntityAttackImpact(),
    "door":a=>a.playEffect("hinge"),"gate":a=>a.playEffect("gate"),
    "stone":a=>a.playStoneImpact(2,0,0,-1),
    "drip":a=>a.playEffect("drip"),
    "breath":a=>a.playEffect("breath"),
    "muted":a=>{a.master.gain.value=0;a.playEntityAttackTell();},
    "combined":a=>{a.playEntityAttackTell();a.playEntityAttackImpact();a.playLanding();a.playEffect("gate");a.playFootstep("forest",true);a.playEffect("story-knock");}
  };
  const Original=window.AudioContext,originalRandom=Math.random;
  try{
    for(const [name,play] of Object.entries(cases)){
      let seed=87341;
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
      const ctx=new OfflineAudioContext(2,48000*3,48000);
      window.AudioContext=function(){return new Proxy(ctx,{get(t,k){
        if(k==="state")return "running";
        const v=Reflect.get(t,k,t);return typeof v==="function"?v.bind(t):v;
      }});};
      const a=new ForestAudio();a.createGraph();a.active=true;
      a.windGain.disconnect();a.caveDroneGain.disconnect();
      // The ambient night oscillator remains in the previous graph. Filtering
      // at 220Hz evaluates audibility in a phone-sized speaker band.
      play(a);
      const out=await ctx.startRendering();let peak=0,sum=0,n=0;
      const bins=[];
      for(let c=0;c<2;c++){
        const d=out.getChannelData(c);let last=0,hp=0,energy=0;
        const alpha=1/(1+2*Math.PI*220/48000);
        for(let i=0;i<d.length;i++){
          peak=Math.max(peak,Math.abs(d[i]));
          hp=alpha*(hp+d[i]-last);last=d[i];
          if(i<Math.round(48000*(name==="gate"||name==="door"||name==="breath"||name==="combined"?1.5:.38))){energy+=hp*hp;n++;}
        }
        sum+=energy;bins.push(energy);
      }
      results[name]={peak:+peak.toFixed(4),phoneRms:+Math.sqrt(sum/n).toFixed(5),balance:+(bins[1]/Math.max(1e-12,bins[0])).toFixed(2)};
    }
  }finally{window.AudioContext=Original;Math.random=originalRandom;}
  if(!(results["monster-near"].peak>.12&&results["monster-near"].balance>2.5&&
     results["monster-near"].peak>results["monster-far"].peak*1.7&&
     results["attack-warning"].phoneRms>.045&&results["attack-impact"].peak>.18&&
     results["monster-growl"].peak>.15&&results["forest-step"].peak>.045&&
     results["cave-step"].peak>results["crouch-step"].peak*1.5&&
     results.door.peak>.095&&results.gate.peak>.22&&results.drip.peak>.07&&
     results.muted.peak===0&&Object.values(results).every(r=>r.peak<.88)))
    throw Error("Audio regression: "+JSON.stringify(results));
  return results;
};
