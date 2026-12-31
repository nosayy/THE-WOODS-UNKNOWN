// Debug-only, sparse, non-blocking WebGL2 elapsed-time query.
// Never finish the GPU, wait for an unavailable result or export identifiers.
export function createGpuFrameTimer(gl,{stride=8,maxPending=4,capacity=120}={}){
 let ext=null,active=null,frame=0;
 try{ext=gl?.getExtension?.("EXT_disjoint_timer_query_webgl2")??null;}catch{}
 let supported=Boolean(ext&&gl?.createQuery&&gl?.beginQuery&&gl?.endQuery&&gl?.getQueryParameter);
 const pending=[],values=new Float64Array(Math.max(1,capacity));let count=0,next=0,latestMs=null;
 const lost=()=>Boolean(gl?.isContextLost?.());
 const drop=q=>{try{gl.deleteQuery(q);}catch{}};
 function clearPending(){for(const q of pending)drop(q);pending.length=0;active=null;}
 function reset(){
  if(active&&!lost())try{gl.endQuery(ext.TIME_ELAPSED_EXT);drop(active);}catch{}
  clearPending();count=next=frame=0;latestMs=null;
 }
 function poll(){
  if(!supported)return;
  if(lost()){reset();return;}
  if(!pending.length)return;
  try{
   // Ordered submission means a later query does not need polling while
   // the earliest is pending. Only check disjoint when a sample is ready.
   if(!gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE))return;
   if(gl.getParameter(ext.GPU_DISJOINT_EXT)){clearPending();count=next=0;latestMs=null;return;}
   while(pending.length){
    const q=pending[0];if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))break;
    pending.shift();const ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;drop(q);
    if(Number.isFinite(ms)&&ms>=0){values[next]=ms;next=(next+1)%values.length;count=Math.min(values.length,count+1);latestMs=ms;}
   }
  }catch{clearPending();supported=false;}
 }
 function begin(){
  if(!supported||lost())return false;
  poll();
  if(active||pending.length>=maxPending||frame++%stride!==0)return false;
  let q=null;try{q=gl.createQuery();if(!q)return false;gl.beginQuery(ext.TIME_ELAPSED_EXT,q);active=q;return true;}
  catch{if(q)drop(q);supported=false;clearPending();return false;}
 }
 function end(){
  if(!active)return;
  const q=active;active=null;
  try{gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(q);}catch{drop(q);supported=false;clearPending();}
 }
 function snapshot(){
  const sorted=values.slice(0,count).sort(),p95=count?Number(sorted[Math.ceil(.95*count)-1].toFixed(2)):null;
  return {supported,samples:count,p95Ms:p95,latestMs:latestMs===null?null:Number(latestMs.toFixed(2))};
 }
 return {begin,end,poll,reset,snapshot};
}
