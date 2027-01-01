// Appended only to offline fixtures built by build-mobile-qa.py.
// A timed camera path with identical input, profiler and percentile definitions.
{
  const panel=document.getElementById('qa');
  const shortRun=new URLSearchParams(location.search).get('smoke')==='1';
  const dwell=30000;
  const scenes=[
    ['Lesná cesta',-.5,3,-2,-7,-2.5],
    ['Tábor',1,-19.8,5.5,-28.6,-.4],
    ['Most',bridges[0].x,bridges[0].z,bridges[0].x-4,bridges[0].z-7,-.8],
    ['Osada',village.x-.32,village.z+4.4,village.x-.1,village.z,0],
    ['Chata',village.x-1.85,village.z+1.25,village.x+1.9,village.z+1.15,-.48],
    ['LUMEN',-71.6,487.95,-71.6,486.4,-.1],
  ];
  const back=()=>{const a=document.createElement('a');a.textContent='Späť na testy';a.href='./test.html';panel.append(a);};
  function show(message){panel.textContent=message;back();}
  const metrics=()=>({dt:[],calls:[],triangles:[],dpr:[],cpu:[]});
  const all=metrics(),parts=scenes.map(metrics);
  function summarize(v){
    const summary={};
    for(const [key,data] of Object.entries(v)){
      if(!data.length){summary[key]=null;continue;}
      const sorted=data.slice().sort((x,y)=>x-y);
      const q=p=>Number(sorted[Math.ceil(sorted.length*p)-1].toFixed(2));
      summary[key]={p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),min:sorted[0]};
    }
    const total=v.dt.reduce((a,b)=>a+b,0);
    return {...summary,frames:v.calls.length,fps:total?Number((1000*v.dt.length/total).toFixed(2)):null,
      over18:v.dt.filter(t=>t>18).length,over33:v.dt.filter(t=>t>1000/30).length,
      estimatedMissed60HzSlots:v.dt.reduce((a,b)=>a+Math.max(0,Math.round(.06*b)-1),0)};
  }
  let viewport=null;
  let ended=false,t0=null,prev=null,display=-1,frames=0;
  function abort(){
    if(ended)return;
    ended=true;
    show('Meranie zrušené pre stratu obrazu, zmenu orientácie alebo skrytie karty.');
  }
  function finish(){
    ended=true;
    const total=summarize(all);
    const complete=parts.every(row=>row.calls.length>0);
    const fraction=total.over33/Math.max(1,all.dt.length);
    const report={viewport,isolation:window.qaOff,fixedDPR:window.qaScale,over33Percent:100*fraction,
      timingTarget:!complete||shortRun||window.qaOff!=='none'||!total.dt?null:
        total.dt.p95<=18&&total.dt.p99<=25&&fraction<.005&&total.dpr.p50>=1.25,
      type:'camera-only',smoke:shortRun,complete,secondsPerScene:shortRun?null:dwell/1000,build:performanceBuild,
      drawingBuffer:[renderer.domElement.width,renderer.domElement.height],
      programs:renderer.info.programs?.length,textures:renderer.info.memory.textures,
      total,scenes:Object.fromEntries(scenes.map(([name],i)=>[name,summarize(parts[i])])),
      runtime:performanceReport()};
    const result=JSON.stringify(report,null,2);
    show((!complete?'NEÚPLNÉ · ':shortRun?'Krátka skúška · ':'')+performanceBuild+' · '+total.fps+' FPS · p95 '+(total.dt?.p95??'—')+' ms · p99 '+(total.dt?.p99??'—')+' ms');
    const download=document.createElement('a');
    download.href=URL.createObjectURL(new Blob([result],{type:'application/json'}));
    download.download='woods-'+performanceBuild+'-'+window.qaOff+'-'+(window.qaScale??'auto')+'.json';
    download.textContent='Stiahnuť JSON';panel.append(download);
    const box=document.createElement('textarea');box.readOnly=true;box.value=result;box.onclick=()=>box.select();panel.append(box);
  }
  function tick(now){
    if(ended)return;
    if(document.hidden||innerHeight>=innerWidth||innerWidth!==viewport.width||innerHeight!==viewport.height||!rendererRecovery.canAdvance())return abort();
    t0??=now;
    const elapsed=shortRun?frames*dwell:now-t0;
    if(elapsed>=dwell*scenes.length)return finish();
    const i=Math.floor(elapsed/dwell),phase=2*Math.PI*(elapsed%dwell)/dwell;
    const [name,x,z,tx,tz,dy]=scenes[i];
    const y=floorAt(x,z)+PLAYER_EYE_HEIGHT;
    camera.position.set(x,y,z);
    camera.lookAt(tx,y+dy+.08*Math.sin(phase*2),tz);
    camera.rotation.y+=.4*Math.sin(phase);
    clock.elapsedTime=4+elapsed/1000;
    const start=performance.now();
    qaRender(now);
    const cpu=performance.now()-start;
    const rendered=frameCap.snapshot().rendered;
    if(rendered!==frames){
      if(window.qaScale!==null&&renderer.getPixelRatio()!==window.qaScale)return abort();
      frames=rendered;
      for(const row of [all,parts[i]]){
        if(prev!==null)row.dt.push(start-prev);
        row.calls.push(renderer.info.render.calls);
        row.triangles.push(renderer.info.render.triangles);
        row.dpr.push(renderer.getPixelRatio());
        row.cpu.push(cpu);
      }
      prev=start;
    }
    const second=shortRun?frames:Math.floor(elapsed/1000);
    if(display!==second){
      display=second;
      panel.textContent=performanceBuild+'　/　'+name+'　·　'+second+(shortRun?' / 6':' / 180 s');
    }
    requestAnimationFrame(tick);
  }
  function prepare(){
    if(enterButton.disabled){setTimeout(prepare,120);return;}
    if(!performanceDebug||frameCap.snapshot().targetFps!==60){
      show('Spusti trasu cez test.html.');return;
    }
    panel.replaceChildren();
    const start=document.createElement('button');
    start.textContent='Spustiť '+performanceBuild+' · '+window.qaOff+' · DPR '+(window.qaScale??'auto')+' · '+(shortRun?'krátka skúška':'180 s');
    panel.append(start);back();
    start.onclick=()=>{
      if(innerHeight>innerWidth){start.textContent='Otoč displej na šírku a spusti znova';return;}
      viewport={width:innerWidth,height:innerHeight,devicePixelRatio:window.devicePixelRatio};
      panel.textContent='Pripravujem meranie…';
      document.addEventListener('visibilitychange',abort,{once:true});
      sceneStarted=true;touchPlaying=false;entityGroup.visible=false;setFlashlightEnabled(true);
      renderer.domElement.style.visibility='visible';
      clock.getDelta=()=>1/60;
      requestAnimationFrame(tick);
    };
  }
  prepare();
}
