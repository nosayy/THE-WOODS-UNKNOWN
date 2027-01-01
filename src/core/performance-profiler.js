// Debug-only, bounded sampling. Frame cadence is start-to-start elapsed
// monotonic time; JS frame work is measured separately (not GPU time).
const DEFAULT_CAPACITY=600;
const MAX_CAPACITY=3600;
const HISTOGRAM_STEP=.5;
const HISTOGRAM_MAX_MS=1000;
const HISTOGRAM_LAST=Math.round(HISTOGRAM_MAX_MS/HISTOGRAM_STEP);
const COUNTER_KEYS=["drawCalls","triangles","geometries","textures","jsHeapMiB"];
const round=(value,places=2)=>Number(value.toFixed(places));
const numberOrNull=value=>Number.isFinite(value)&&value>=0?value:null;
const countOrNull=value=>Number.isSafeInteger(value)&&value>=0?value:null;
const emptyCounters=()=>Object.fromEntries(COUNTER_KEYS.map(key=>[key,null]));

function createRing(capacity){
  const values=new Float64Array(capacity);
  let length=0,next=0;
  return {
    add(value){values[next]=value;next=(next+1)%capacity;length=Math.min(capacity,length+1);},
    clear(){length=next=0;},
    summary(){
      if(!length)return {count:0,sum:0,average:null,p95:null,max:null};
      // Summary is requested at UI/report cadence, not every rendered frame.
      const sorted=values.slice(0,length).sort();
      let sum=0;for(let i=0;i<length;i++)sum+=sorted[i];
      return {count:length,sum,average:round(sum/length),
        p50:round(sorted[Math.ceil(.50*length)-1]),p95:round(sorted[Math.ceil(.95*length)-1]),p99:round(sorted[Math.ceil(.99*length)-1]),max:round(sorted[length-1])};
    },
  };
}

export function createPerformanceProfiler({capacity=DEFAULT_CAPACITY}={}){
  const limit=Number.isFinite(capacity)?Math.max(1,Math.min(MAX_CAPACITY,Math.floor(capacity))):DEFAULT_CAPACITY;
  const intervals=createRing(limit),work=createRing(limit),world=createRing(limit),submit=createRing(limit),reflection=createRing(limit);
  // Fixed histogram adds a long-session p95 with half-millisecond resolution
  // while all individual frame samples remain bounded by the rolling ring.
  const histogram=new Uint32Array(HISTOGRAM_LAST+2);
  let previous=null,pending=null,gameplayFrames=0,frameIntervals=0;
  let activeMs=0,sessionMax=null,slowFrames=0,late60=0,missed60=0;
  let first=emptyCounters(),latest=emptyCounters(),peak=emptyCounters();

  function pause(){previous=pending=null;}
  function reset(){
    pause();intervals.clear();work.clear();world.clear();submit.clear();reflection.clear();histogram.fill(0);
    gameplayFrames=frameIntervals=slowFrames=late60=missed60=0;activeMs=0;sessionMax=null;
    first=emptyCounters();latest=emptyCounters();peak=emptyCounters();
  }
  function beginFrame(now,active=true){
    if(!active||!Number.isFinite(now)){pause();return false;}
    if(pending!==null||previous!==null&&now<=previous)pause();
    pending=now;return true;
  }
  function updateCounters(metrics={}){
    for(const key of COUNTER_KEYS){
      const value=key==="jsHeapMiB"?numberOrNull(metrics?.[key]):countOrNull(metrics?.[key]);
      // Heap is sampled at report cadence. Missing heap in a non-sampling
      // frame must not erase the last real measurement.
      if(key!=="jsHeapMiB"||value!==null)latest[key]=value;
      if(gameplayFrames===1||first[key]===null&&key==="jsHeapMiB")first[key]=value;
      if(value!==null&&(peak[key]===null||peak[key]<value))peak[key]=value;
    }
  }
  function endFrame(now,metrics,stages={}){
    if(pending===null)return false;
    const start=pending;
    pending=null;
    if(!Number.isFinite(now)||now<start){pause();return false;}
    gameplayFrames++;
    work.add(now-start);
    if(numberOrNull(stages.worldMs)!==null)world.add(stages.worldMs);
    if(numberOrNull(stages.submitMs)!==null)submit.add(stages.submitMs);
    if(numberOrNull(stages.reflectionMs)!==null)reflection.add(stages.reflectionMs);
    if(previous!==null&&start>previous){
      const ms=start-previous;
      intervals.add(ms);frameIntervals++;
      activeMs+=ms;
      sessionMax=sessionMax===null?ms:Math.max(sessionMax,ms);
      if(ms>33.333)slowFrames++;
      if(ms>18)late60++;
      // Relative to the 60 Hz target only. Browser callbacks cannot tell
      // us whether the compositor actually dropped or presented a frame.
      missed60+=Math.max(0,Math.round(ms*60/1000)-1);
      histogram[Math.min(HISTOGRAM_LAST+1,Math.max(1,Math.ceil(ms/HISTOGRAM_STEP)))]++;
    }
    previous=start;
    updateCounters(metrics);
    return true;
  }
  function snapshot(){
    const sample=intervals.summary(),cpu=work.summary(),worldStats=world.summary(),submitStats=submit.summary(),reflectionStats=reflection.summary();
    function quantile(q){
      if(!frameIntervals)return null;
      const target=Math.ceil(frameIntervals*q);
      let count=0;
      for(let index=1;index<=HISTOGRAM_LAST;index++){
        count+=histogram[index];
        if(count>=target)return index*HISTOGRAM_STEP;
      }
      return null;
    }
    const sessionP95FrameMs=quantile(.95);
    const sessionP95AboveMs=frameIntervals&&sessionP95FrameMs===null?HISTOGRAM_MAX_MS:null;
    return {
      gameplayFrames,frameIntervals,sampleCapacity:limit,sampleCount:sample.count,
      fps:sample.sum>0?round(sample.count*1000/sample.sum):null,
      averageFrameMs:sample.average,p50FrameMs:sample.p50??null,p95FrameMs:sample.p95,p99FrameMs:sample.p99??null,maxFrameMs:sample.max,
      cpuWorkSampleCount:cpu.count,cpuWorkAverageMs:cpu.average,cpuWorkP95Ms:cpu.p95,cpuWorkMaxMs:cpu.max,
      stages:{worldP95Ms:worldStats.p95,worldMaxMs:worldStats.max,submitP95Ms:submitStats.p95,submitMaxMs:submitStats.max,reflectionP95Ms:reflectionStats.p95,reflectionMaxMs:reflectionStats.max},
      sessionActiveMs:round(activeMs),sessionFps:activeMs>0?round(frameIntervals*1000/activeMs):null,
      sessionAverageFrameMs:frameIntervals?round(activeMs/frameIntervals):null,
      sessionP50FrameMs:quantile(.50),sessionP95FrameMs,sessionP95AboveMs,sessionP99FrameMs:quantile(.99),
      sessionHistogramMaxMs:HISTOGRAM_MAX_MS,intervalsOver18Ms:late60,estimatedMissed60HzSlots:missed60,
      sessionMaxFrameMs:sessionMax===null?null:round(sessionMax),slowFramesOver33Ms:slowFrames,
      counters:{first:{...first},latest:{...latest},peak:{...peak}},
    };
  }
  return Object.freeze({beginFrame,endFrame,pause,reset,snapshot});
}

export function captureRenderCounters(renderer,clock=globalThis.performance,{sampleHeap=true}={}){
  let heap=null;
  try {
    if(sampleHeap){
      const used=numberOrNull(clock?.memory?.usedJSHeapSize);
      if(used!==null)heap=round(used/1048576);
    }
  }catch{ /* Non-standard JS heap data is optional. */ }
  const render=renderer?.info?.render,memory=renderer?.info?.memory;
  return {
    drawCalls:countOrNull(render?.calls),triangles:countOrNull(render?.triangles),
    geometries:countOrNull(memory?.geometries),textures:countOrNull(memory?.textures),
    jsHeapMiB:heap,
  };
}

// Read the renderer name only to classify obvious software implementations.
// Never return/store/log the full GPU name or claim this is a physical device.
export function renderBackendEvidence(gl){
  try{
    if(!gl)return "unknown";
    const debug=gl.getExtension?.("WEBGL_debug_renderer_info");
    const identifier=gl.getParameter?.(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER);
    if(typeof identifier!=="string"||!identifier.trim())return "unknown";
    if(/swiftshader|llvmpipe|lavapipe|softpipe|software raster|software renderer|microsoft basic render driver|warp\b/i.test(identifier))return "software";
    return debug?"hardware-unverified":"unknown";
  }catch{return "unknown";}
}

export function buildLabel(text){
  const version=typeof text==="string"?/\bHORROR\s+UPDATE\s+(\d{1,4}(?:\.\d{1,4}){0,3})(?![.\d])/i.exec(text)?.[1]:null;
  return version?"HORROR-"+version:"unknown";
}
