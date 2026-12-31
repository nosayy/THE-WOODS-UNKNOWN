import {radialInput} from './touch-preferences.js';

const BUTTONS=Object.freeze({jump:0,crouch:1,interact:2,light:3,stone:4,sprint:5,pause:9,up:12,down:13,left:14,right:15});
export function createGamepadReader(){
  let selected=null,previous={};
  return (pads,deadzone=.16)=>{
    const pad=Array.from(pads||[]).find(p=>p?.connected&&p.mapping==='standard'&&p.index===selected)
      || Array.from(pads||[]).find(p=>p?.connected&&p.mapping==='standard');
    const same=pad&&selected===pad.index;
    const edge={};
    const held={};
    for(const [name,index] of Object.entries(BUTTONS)){
      held[name]=Boolean(pad?.buttons?.[index]?.pressed);
      edge[name]=Boolean(same&&held[name]&&!previous[name]);
    }
    selected=pad?.index??null;previous=held;
    return {
      connected:!!pad,edge,
      move:radialInput(pad?.axes?.[0]??0,pad?.axes?.[1]??0,deadzone),
      look:radialInput(pad?.axes?.[2]??0,pad?.axes?.[3]??0,deadzone),
      sprint:held.sprint,
    };
  };
}
