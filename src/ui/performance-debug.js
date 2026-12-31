function displayMetric(value,fallback="–"){
  return Number.isFinite(value)?String(value):fallback;
}

// All extra controls exist only in the opt-in performance profile. The HUD
// line never intercepts touches; copying belongs to the existing pause screen.
export function mountPerformanceDebug({root,pausePanel,getReport,clipboard=globalThis.navigator?.clipboard}){
  const stageDiagnostics=new URLSearchParams(globalThis.location?.search??"").get("stages")==="1";
  const overlay=document.createElement("output");
  overlay.id="performance-overlay";
  overlay.setAttribute("aria-live","off");
  overlay.style.cssText="position:fixed;bottom:max(5px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:8000;max-width:95vw;padding:4px 8px;border-radius:4px;background:#06110de0;color:#d7e8d8;font:10px/1.1 monospace;white-space:nowrap;pointer-events:none";
  overlay.textContent="FPS: meriam…";
  overlay.hidden=true;
  root.append(overlay);

  const button=document.createElement("button");
  button.id="performance-copy";
  button.className="settings-button";
  button.type="button";
  button.textContent="VÝKON · KOPÍROVAŤ REPORT";
  const feedback=document.createElement("p");
  feedback.id="performance-report-feedback";
  feedback.setAttribute("role","status");
  feedback.hidden=true;
  feedback.style.cssText="margin:3px 0!important;font-size:12px!important;color:#d7e8d8";
  const field=document.createElement("textarea");
  field.id="performance-report-text";
  field.readOnly=true;
  field.hidden=true;
  field.rows=5;
  field.setAttribute("aria-label","Diagnostika výkonu · report na ručné kopírovanie");
  field.style.cssText="width:100%;min-height:74px;background:#070f0b;color:#d7e8d8;border:1px solid #769780;padding:6px;resize:vertical;font:11px/1.3 monospace";
  const hint=pausePanel.querySelector(".pause-menu__hint");
  const controlsParent=hint?.parentElement??pausePanel;
  controlsParent.insertBefore(button,hint);
  controlsParent.insertBefore(feedback,hint);
  controlsParent.insertBefore(field,hint);

  button.addEventListener("click",async()=>{
    const report=JSON.stringify(getReport(),null,2);
    // Browser clipboard writes can be denied on some Android/WebView builds.
    // Present precisely the same local-only report as a readable, selectable
    // fallback, with no network transfer or silent persistence.
    try{
      if(typeof clipboard?.writeText!=="function")throw new Error("clipboard_unavailable");
      await clipboard.writeText(report);
      field.hidden=true;field.value="";
      feedback.textContent="REPORT VÝKONU SKOPÍROVANÝ.";
    }catch{
      field.value=report;field.hidden=false;
      try{field.focus({preventScroll:true});field.select();}catch{}
      feedback.textContent="AUTOMATICKÉ KOPÍROVANIE NEDOSTUPNÉ. OZNAČ A SKOPÍRUJ REPORT.";
    }
    feedback.hidden=false;
  });

  function setActive(active){
    if(overlay.hidden===active)overlay.hidden=!active;
    if(active && !field.hidden){field.hidden=true;field.value="";}
    if(active && !feedback.hidden)feedback.hidden=true;
  }
  function update(report){
    const counters=report.counters.latest;
    const compact=displayMetric(report.fps)+" FPS · p95 "+displayMetric(report.p95FrameMs)+" ms · "
      +displayMetric(counters.drawCalls)+" DC · "
      +(Number.isFinite(counters.triangles)?Math.round(counters.triangles/1000)+"k tris":"– tris")
      +" · "+displayMetric(report.pixelRatio)+"× · "+(report.graphics?.runtimeRevision??"starší kód")+(report.frameCap?.targetFps?" · CAP"+report.frameCap.targetFps:"")
      +(stageDiagnostics?" · W/R "+displayMetric(report.stages?.worldP95Ms)+"/"+displayMetric(report.stages?.submitP95Ms)+" ms · G "+displayMetric(report.gpu?.p95Ms)+" · AA"+displayMetric(report.msaaSamples)+(report.edgeAA?" + EDGE":report.graphics?.sharp?" + SHARP":""):"");
    if(overlay.textContent!==compact)overlay.textContent=compact;
  }
  return Object.freeze({setActive,update});
}
