import {FOLEY_MANIFEST} from './foley-manifest.js';
// One compact, same-origin Ogg Opus. The old procedural audio remains available
// during the first download and when a mobile browser cannot decode assets.
export class FoleyBank{
 constructor(context,{url=new URL('../../assets/audio/foley-bank.ogg',import.meta.url),fetcher=globalThis.fetch,limit=14,random=Math.random}={}){
  this.context=context;this.url=url;this.fetcher=(...args)=>fetcher(...args);this.limit=limit;this.random=random;this.buffer=null;this.loading=null;this.active=new Set();this.last=new Map();this.plays=0;this.dropped=0;this.lastDrop=false;
 }
 load(){
  if(this.loading)return this.loading;
  this.loading=(async()=>{try{const response=await this.fetcher(this.url);if(!response.ok)throw Error(`HTTP ${response.status}`);const buffer=await this.context.decodeAudioData(await response.arrayBuffer());
   const last=Math.max(...Object.values(FOLEY_MANIFEST).flat().map(x=>x.start+x.duration));if(buffer.duration<last-.04)throw Error(`decoded duration ${buffer.duration} < ${last}`);this.buffer=buffer;return true;
  }catch(error){this.error=String(error?.message??error);return false;}})();return this.loading;
 }
 choose(name){const clips=FOLEY_MANIFEST[name];if(!clips?.length)return null;let index=Math.floor(this.random()*clips.length)%clips.length;if(clips.length>1&&index===this.last.get(name))index=(index+1)%clips.length;this.last.set(name,index);return clips[index];}
 play(name,destination,{gain=1,pan=0,rate=1,cutoff=10000,priority=1}={}){
  this.lastDrop=false;if(!this.buffer||!destination||!Number.isFinite(gain)||gain<=0)return false;
  const clip=this.choose(name);if(!clip||clip.loop)return false;
  if(this.active.size>=this.limit){const lower=[...this.active].find(item=>item.priority<priority);if(!lower){this.dropped++;this.lastDrop=true;return false;}try{lower.source.stop();}catch{}this.active.delete(lower);}
  const ctx=this.context,source=ctx.createBufferSource(),amp=ctx.createGain(),panner=ctx.createStereoPanner();
  source.buffer=this.buffer;rate=Math.max(.55,Math.min(1.7,rate));source.playbackRate.value=rate;panner.pan.value=Math.max(-1,Math.min(1,pan));amp.gain.value=Math.min(1.25,gain);
  let filter=null;source.connect(amp);if(cutoff<9000){filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=Math.max(300,cutoff);filter.Q.value=.7;amp.connect(filter).connect(panner);}else amp.connect(panner);panner.connect(destination);
  const item={source,priority};this.active.add(item);this.plays++;
  source.onended=()=>{this.active.delete(item);for(const n of [source,amp,filter,panner])try{n?.disconnect();}catch{}};
  source.start(ctx.currentTime,clip.start,clip.duration);return true;
 }
 loop(name,destination){if(!this.buffer||!destination)return null;const p=FOLEY_MANIFEST[name]?.[0];if(!p?.loop)return null;const source=this.context.createBufferSource();source.buffer=this.buffer;source.loop=true;source.loopStart=p.start;source.loopEnd=p.start+p.duration;source.connect(destination);source.start(this.context.currentTime,p.start);return source;}
}
