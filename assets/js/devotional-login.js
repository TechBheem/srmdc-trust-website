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
  const heading = document.createElement("strong"); heading.textContent = "రామ్… రామ్… రామ్…";
  const note = document.createElement("span"); note.className="srmdc-devotion-note"; note.textContent = "హనుమ ధ్యానం • Hanuma Dhyanam";
  const controls = document.createElement("div"); controls.className="srmdc-devotion-controls";
  const sound = document.createElement("button"); sound.type="button";
  const motion = document.createElement("button"); motion.type="button";
  const volume = document.createElement("input"); volume.type="range"; volume.min="0"; volume.max="1"; volume.step="0.05"; volume.value="0.5"; volume.setAttribute("aria-label","Chant volume");
  const status = document.createElement("span"); status.setAttribute("role","status");
  controls.append(sound,motion,volume); panel.append(video,heading,note,controls,status);
  const content = document.createElement("div"); content.className="srmdc-login-content";
  while(card.firstChild) content.append(card.firstChild);
  card.append(panel,content); card.classList.add("srmdc-video-login");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let animate = !reduced.matches, audible = false, inView = !publicSite, failed = false;
  const gateOpen = () => !gate.closest("[hidden],.hidden") && gate.getClientRects().length > 0;
  const active = () => gateOpen() && !document.hidden && inView;
  function render(){
    sound.textContent = audible ? "🔇 Mute chant" : "🔊 Enable chant";
    sound.setAttribute("aria-pressed",String(audible));
    motion.textContent = animate ? "Pause video" : "Play video";
    motion.setAttribute("aria-pressed",String(animate));
    sound.disabled = failed; motion.disabled = failed; volume.disabled = failed;
  }
  function reset(){video.pause(); video.muted=true; audible=false; if(video.readyState) video.currentTime=0; render();}
  function sync(){
    if(!gateOpen()){reset();return;}
    if(!active() || failed || (!animate && !audible)){video.pause();return;}
    if(!video.src) video.src=new URL("hanuma-dhyanam.mp4",base).href;
    video.muted=!audible;
    video.play().then(()=>{if(!active() || (!animate&&!audible))video.pause();}).catch(()=>{
      if(audible){audible=false;video.muted=true;render();status.textContent="Tap Enable chant to retry sound.";}
    });
  }
  sound.addEventListener("click",()=>{audible=!audible;if(audible)animate=true;status.textContent="";render();sync();});
  motion.addEventListener("click",()=>{animate=!animate;if(!animate){audible=false;video.muted=true;}render();sync();});
  volume.addEventListener("input",()=>{video.volume=Number(volume.value);});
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
