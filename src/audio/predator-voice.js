// Original synthetic voice effect, rendered locally with libflite and
// processed into a creature's distorted, spatial call. Not a real person's voice.
export function createPredatorVoice({url=new URL('../../assets/audio/entity-mimic.ogg',import.meta.url),fetcher=globalThis.fetch}={}){
 let context=null,buffer=null,pending=null;
 function prepare(audio){
  const next=audio?.context;
  if(!next||typeof fetcher!=='function')return Promise.resolve(false);
  if(next!==context){context=next;buffer=null;pending=null;}
  if(pending)return pending;
  pending=(async()=>{try{
   const response=await fetcher(url);if(!response.ok)return false;
   const decoded=await next.decodeAudioData(await response.arrayBuffer());
   if(context!==next||decoded.duration>5||decoded.duration<.2)return false;
   buffer=decoded;return true;
  }catch{return false;}})();
  return pending;
 }
 function play(audio,distance,pan=0,occluded=false){
  if(!buffer||audio?.context!==context||!audio.canPlay?.()||!audio.threatBus
    ||!Number.isFinite(distance)||distance>18||distance<0)return false;
  const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain(),panner=context.createStereoPanner();
  source.buffer=buffer;filter.type='lowpass';filter.frequency.value=occluded?1400:3400;filter.Q.value=.7;
  gain.gain.value=(1-distance/18)**.72*(occluded?.6:1)*.92;
  panner.pan.value=Math.max(-1,Math.min(1,Number.isFinite(pan)?pan:0));
  source.connect(filter).connect(gain).connect(panner).connect(audio.threatBus);
  source.onended=()=>{for(const n of [source,filter,gain,panner])n.disconnect();};
  source.start();
  if(audio.soundStats)audio.soundStats.threat++;
  return true;
 }
 return Object.freeze({prepare,play});
}
