// UI-only: do not infer quest, threat, inventory or co-op state from layout.
const objective = document.querySelector("#objective-hud");
const details = document.querySelector("#objective-details-toggle");
const status = document.querySelector("#scene-status");
if (objective && details) {
  const setOpen=open=>{
    objective.classList.toggle("is-expanded",open);
    details.setAttribute("aria-expanded",String(open));
  };
  const toggle=()=>setOpen(!objective.classList.contains("is-expanded"));
  details.addEventListener("click",toggle);
  // Desktop pointer lock prevents clicking HUD controls; H opens the same
  // optional clues without interrupting movement or changing game state.
  window.addEventListener("keydown",event=>{
    if(event.code==="KeyH"&&!event.repeat&&document.pointerLockElement
       &&document.body.classList.contains("is-playing")
       &&["journal-overlay","inventory-overlay","evidence-archive-overlay","pause-menu"].every(id=>document.getElementById(id)?.hidden!==false)){
      event.preventDefault();toggle();
    }
  });
  // Keep the new clue optional. Close the prior panel when the objective
  // changes or when the player leaves active gameplay.
  new MutationObserver(()=>setOpen(false)).observe(document.querySelector("#objective-text"),{childList:true,characterData:true,subtree:true});
  new MutationObserver(()=>{
    if(!document.body.classList.contains("is-playing"))setOpen(false);
  }).observe(document.body,{attributes:true,attributeFilter:["class"]});
}
if (status) {
  let timer;
  let previous;
  const refresh = () => {
    const value = status.textContent;
    if (value === previous) return;
    previous = value;
    clearTimeout(timer);
    if(!value.trim()){
      status.classList.remove("is-current","is-urgent");
      return;
    }
    // Important warnings remain visible longer than ordinary updates.
    const urgent = /NEBEZPEČENSTVO|ÚTOK|UHNI|UTEKAJ|VYRADEN|ZASIAHNUT|VYPÁTRALA|OBA HRÁČI|OBAJA HRÁČI|DANGER|ATTACK|DODGE|\bRUN\b|DOWNED|\bHIT\b|FOUND YOU|BOTH PLAYERS/i.test(value);
    status.classList.toggle("is-urgent", urgent);
    status.classList.add("is-current");
    timer = setTimeout(() => status.classList.remove("is-current"), urgent ? 9000 : 5500);
  };
  new MutationObserver(refresh).observe(status, { childList: true, characterData: true, subtree: true });
  refresh();
}
