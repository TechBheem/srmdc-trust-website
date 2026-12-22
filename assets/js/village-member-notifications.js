(() => {
  "use strict";
  window.SRMDCMemberNotices = (client, openSection) => {
    if (!client) return null;
    const daily=window.SRMDCDailyRamayana?.build();
    const audio = new Audio("../assets/audio/jai-sri-ram-alert.mp3");
    const bar = document.createElement("section");
    bar.className = "village-member-notices";
    bar.hidden = true;
    bar.innerHTML = '<button type="button" aria-expanded="false">🔔 గ్రామ సమాచారం <span>0</span></button><div hidden><label><input type="checkbox"> Jai Sri Ram sound</label><label>Volume <input type="range" min="0" max="100" value="60"></label><button type="button">Test sound</button><p role="status"></p><ul></ul></div>';
    document.querySelector(".village-nav").after(bar);
    const [toggle,test] = bar.querySelectorAll("button");
    const panel=bar.querySelector("div"), sound=bar.querySelector("[type=checkbox]"), volume=bar.querySelector("[type=range]"), status=bar.querySelector("p"), list=bar.querySelector("ul"), count=toggle.querySelector("span");
    let generation=0,timer=null,key="",seen=new Set(),baseline=null,busy=false;
    const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f;}catch{return f;}};
    const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
    const play=()=>{if(!sound.checked||!Number(volume.value)||!audio.paused)return;audio.volume=Number(volume.value)/100;audio.currentTime=0;audio.play().catch(()=>{status.textContent="Tap Test sound to enable playback."});};
    toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute("aria-expanded",String(!panel.hidden));};
    sound.onchange=()=>{if(key)save(key+":sound",sound.checked);if(sound.checked)play();else audio.pause();};
    volume.oninput=()=>{audio.volume=Number(volume.value)/100;if(key)save(key+":volume",Number(volume.value));};
    test.onclick=()=>{sound.checked=true;sound.onchange();};
    function stop(){daily?.stop();generation++;clearInterval(timer);timer=null;busy=false;audio.pause();bar.hidden=true;panel.hidden=true;toggle.setAttribute("aria-expanded","false");list.replaceChildren();count.textContent="0";key="";baseline=null;seen.clear();}
    async function start(village){
      stop();const token=generation;bar.hidden=false;
      const {data}=await client.auth.getSession();if(token!==generation||!data?.session?.user)return;
      daily?.render();
      key="srmdc-member-notices:"+data.session.user.id+":"+village;
      sound.checked=read(key+":sound",false);volume.value=read(key+":volume",60);seen=new Set(read(key+":seen",[]));if(sound.checked)play();
      async function poll(){
        if(document.hidden||busy||token!==generation)return;busy=true;
        try{
          const dailyRow=daily?.render();
          const {data,error}=await client.rpc("phase28_member_notices");
          if(token!==generation)return;if(error)throw error;
          const rows=Array.isArray(data)?[...data]:[];
          if(dailyRow)rows.unshift(dailyRow);
          const ids=new Set(rows.map(r=>String(r.id)));
          if(baseline&&rows.some(r=>!baseline.has(String(r.id))))play();
          baseline=ids;list.replaceChildren();
          const update=()=>{count.textContent=String(rows.filter(r=>!seen.has(String(r.id))).length);};
          for(const row of rows){const li=document.createElement("li"),b=document.createElement("button");b.type="button";b.textContent=row.title; b.onclick=()=>{seen.add(String(row.id));save(key+":seen",[...seen].slice(-500));update();panel.hidden=true;toggle.setAttribute("aria-expanded","false");openSection(row.section);if(dailyRow&&row.id===dailyRow.id)requestAnimationFrame(()=>daily?.open());};li.append(b);list.append(li);}
          update();status.textContent=rows.length?"Published village updates":"No new village updates";
        }catch{if(token===generation)status.textContent="Village alerts unavailable. Other portal features remain active.";}
        finally{if(token===generation)busy=false;}
      }
      await poll();if(token===generation)timer=setInterval(poll,30000);
    }
    return {start,stop};
  };
})();
