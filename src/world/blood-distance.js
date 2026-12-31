// Opt-in experiment only. No WASM download or allocation for normal game.
// This adapter is for immutable, module-owned map segment arrays only.
export function createBloodDistance(instance) {
  const e=instance.exports;
  e.__wasm_call_ctors?.();
  const cached=new WeakMap();
  let calls=0;
  return {
    distance(lines,x,z) {
      if(!lines.length || !Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x)>1e6 || Math.abs(z)>1e6)return null;
      let slot=cached.get(lines);
      if(slot===undefined){
        const valid=lines.every(l=>[l.a.x,l.a.z,l.dx,l.dz,l.length2].every(Number.isFinite)&&l.length2>0);
        if(!valid){cached.set(lines,null);return null;}
        const data=Float64Array.from(lines.flatMap(l=>[l.a.x,l.a.z,l.dx,l.dz,l.length2]));
        const ptr=e.blood_alloc(data.byteLength,16)>>>0;
        if(!ptr){cached.set(lines,null);return null;}
        new Float64Array(e.memory.buffer,ptr,data.length).set(data);
        slot={ptr,length:data.length};cached.set(lines,slot);
      }
      if(!slot)return null;
      const d2=e.segment_distance2(slot.ptr,slot.length,x,z);
      if(!Number.isFinite(d2)||d2<0)return null;
      calls++;return Math.sqrt(d2);
    },
    get calls(){return calls;}
  };
}
export async function loadBloodDistance(url,fetcher=globalThis.fetch){
  const response=await fetcher(url);
  if(!response.ok)throw new Error(`Blood HTTP ${response.status}`);
  const {instance}=await WebAssembly.instantiate(await response.arrayBuffer(),{});
  return createBloodDistance(instance);
}
