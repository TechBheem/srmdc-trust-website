(() => {
  "use strict";
  const gate = document.getElementById("loginView") || document.getElementById("villageGate") || document.getElementById("srmdcLoginPanel");
  if (!gate) return;
  const village = gate.id === "villageGate", publicSite = gate.id === "srmdcLoginPanel";
  const card = village ? gate.querySelector(".gate-card") : gate;
  const form = card.querySelector("form");
  if (!form || card.querySelector(".srmdc-devotion")) return;
  const base = new URL("../video/", document.currentScript.src);
  const panel = document.createElement("aside");
  panel.className = "srmdc-devotion";
  const video = document.createElement("video");
  video.poster = new URL("hanuma-dhyanam.jpg", base).href;
  video.loop = true; video.muted = true; video.defaultMuted = true; video.playsInline = true;
  video.preload = "none"; video.volume = 0.5;
  video.setAttribute("aria-label","Lord Hanuman in meditation");
  const sound = document.createElement("button");
  sound.type="button"; sound.className="srmdc-clip-toggle";
  sound.append(video); panel.append(sound);
  const status = document.createElement("span");
  status.className="srmdc-devotion-sr-only"; status.setAttribute("role","status"); panel.append(status);
  const content = document.createElement("div"); content.className="srmdc-login-content";
  while(card.firstChild) content.append(card.firstChild);
  card.append(panel,content); card.classList.add("srmdc-video-login");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let animate = !reduced.matches, audible = false, inView = !publicSite, failed = false;
  const gateOpen = () => !gate.closest("[hidden],.hidden") && gate.getClientRects().length > 0;
  const active = () => gateOpen() && !document.hidden && inView;
  function render(){
    sound.setAttribute("aria-label", audible ? "Stop devotional chant" : "Play devotional chant");
    sound.setAttribute("aria-pressed",String(audible));
    sound.disabled = failed;
  }
  function reset(){video.pause(); video.muted=true; audible=false; if(video.readyState) video.currentTime=0; render();}
  function sync(){
    if(!gateOpen()){reset();return;}
    if(!active() || failed || (!animate && !audible)){video.pause();return;}
    if(!video.src) video.src=new URL("hanuma-dhyanam.mp4",base).href;
    video.muted=!audible;
    video.play().then(()=>{if(!active() || (!animate&&!audible))video.pause();}).catch(()=>{
      if(audible){audible=false;video.muted=true;render();status.textContent="Tap the video to retry sound.";}
    });
  }
  // Pointer focus on a viewport-sized button can scroll the page; keep keyboard activation intact.
  sound.addEventListener("mousedown", event => event.preventDefault());
  sound.addEventListener("click",()=>{audible=!audible;if(audible)animate=true; else if(reduced.matches)animate=false;status.textContent="";render();sync();});
  video.addEventListener("error",()=>{failed=true;reset();status.textContent="Video unavailable; showing devotional image.";});
  new MutationObserver(sync).observe(gate,{attributes:true,attributeFilter:["class","hidden"]});
  if(publicSite){
    new MutationObserver(sync).observe(document.getElementById("srmdcGuestAccount"),{attributes:true,attributeFilter:["hidden","class"]});
    new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;sync();},{threshold:0.1}).observe(panel);
  }
  document.addEventListener("visibilitychange",sync);
  window.addEventListener("pagehide",reset);
  window.addEventListener("pageshow",sync);
  render();sync();
})();
