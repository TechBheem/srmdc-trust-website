(() => {
  "use strict";
  const gate = document.getElementById("loginView") || document.getElementById("villageGate");
  if (!gate) return;
  const village = gate.id === "villageGate";
  const card = village ? gate.querySelector(".gate-card") : gate;
  const form = card.querySelector("form");
  if (!form || card.querySelector(".srmdc-chant")) return;
  const panel = document.createElement("div");
  panel.className = "srmdc-chant";
  const copy = document.createElement("div");
  copy.className = "srmdc-chant-copy";
  const heading = document.createElement("strong");
  heading.textContent = "రామ నామం • హనుమ ధ్యానం";
  const note = document.createElement("span");
  note.textContent = village ? "రామ్… రామ్… రామ్… • ధ్యాన స్వరం" : "Ram… Ram… Ram… • Meditative chant";
  const button = document.createElement("button");
  button.type = "button";
  const status = document.createElement("span");
  status.setAttribute("role","status");
  status.style.cssText = "font-size:11px;width:100%;color:#665a42";
  copy.append(heading,note); panel.append(copy,button,status); form.before(panel);
  const audio = new Audio("../assets/audio/ram-dhyan-loop.mp3?v=20261210-phase28b2f");
  audio.loop = true; audio.preload = "none"; audio.volume = 0.35;
  let enabled = false, revision = 0;
  const visible = () => !gate.classList.contains("hidden") && !gate.hidden && !document.hidden;
  function render() {
    button.textContent = enabled ? (village ? "ఆపండి" : "Pause chant") : (village ? "▶ వినండి" : "▶ Play chant");
    button.setAttribute("aria-pressed", String(enabled));
    button.setAttribute("aria-label", enabled ? "Pause Ram chant" : "Play Ram chant");
  }
  function stop(reset) {
    revision++; audio.pause();
    if (reset) { enabled = false; audio.currentTime = 0; status.textContent = ""; }
    render();
  }
  async function play() {
    if (!enabled || !visible()) return;
    const attempt = ++revision;
    try { await audio.play(); if (attempt !== revision && (!enabled || !visible())) audio.pause(); }
    catch { if (attempt === revision) { enabled = false; status.textContent = village ? "ధ్వని కోసం మళ్లీ వినండి నొక్కండి." : "Tap Play chant to enable sound."; render(); } }
  }
  button.addEventListener("click", () => {
    status.textContent = "";
    if (enabled) { enabled = false; stop(false); }
    else { enabled = true; render(); play(); }
  });
  new MutationObserver(() => {
    if (gate.classList.contains("hidden") || gate.hidden) stop(true);
  }).observe(gate,{attributes:true,attributeFilter:["class","hidden"]});
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop(false);
    else if (enabled && visible()) play();
  });
  window.addEventListener("pagehide", () => stop(true));
  render();
})();
