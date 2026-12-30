// UI-only: do not infer quest, threat, inventory or co-op state from layout.
const objective = document.querySelector("#objective-hud");
const details = document.querySelector("#objective-details-toggle");
const status = document.querySelector("#scene-status");
if (objective && details) {
  details.addEventListener("click", () => {
    const open = objective.classList.toggle("is-expanded");
    details.setAttribute("aria-expanded", String(open));
  });
  // Keep the side objective available, but don't leave its extra lines open
  // after closing a journal/menu or returning to active gameplay.
  new MutationObserver(() => {
    if (!document.body.classList.contains("is-touch-playing")) {
      objective.classList.remove("is-expanded");
      details.setAttribute("aria-expanded", "false");
    }
  }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
}
if (status) {
  let timer;
  let previous;
  const refresh = () => {
    const value = status.textContent;
    if (value === previous) return;
    previous = value;
    clearTimeout(timer);
    // Important warnings remain visible longer than ordinary updates.
    const urgent = /NEBEZPEČENSTVO|ÚTOK|UHNI|UTEKAJ|VYRADEN|ZASIAHNUT|VYPÁTRALA|OBA HRÁČI|OBAJA HRÁČI/i.test(value);
    status.classList.toggle("is-urgent", urgent);
    status.classList.add("is-current");
    timer = setTimeout(() => status.classList.remove("is-current"), urgent ? 9000 : 5500);
  };
  new MutationObserver(refresh).observe(status, { childList: true, characterData: true, subtree: true });
  refresh();
}
