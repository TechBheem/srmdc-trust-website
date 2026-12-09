(() => {
  "use strict";
  const el=id=>document.getElementById(id);
  if(!el("vaNotifications"))return;
  const labels={commitment_added:"New donor commitment",commitment_deleted:"Monetary donation moved to Recycle Bin",commitment_restored:"Monetary donation restored",donation_received:"Donation payment received",contribution_added:"Non-monetary contribution recorded",contribution_deleted:"Contribution moved to Recycle Bin",contribution_restored:"Contribution restored",contribution_receipt_changed:"Contribution receipt updated",expense_added:"New expense recorded",expense_deleted:"Expense moved to Recycle Bin",expense_restored:"Expense restored",expense_payment_changed:"Expense payment updated",activity_added:"New activity created",activity_deleted:"Activity moved to Recycle Bin",activity_restored:"Activity restored",activity_status_changed:"Activity status updated"};
  let key="", village="", items=[], seen=new Set(), observed=null, loading=false;
  const storage=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}};
  const save=(k,value)=>{try{localStorage.setItem(k,JSON.stringify(value));}catch{}};
  const enabled=()=>el("vaNoticeSound").checked;
  const stamp=s=>new Date(s).toLocaleString("en-IN",{timeZone:"Asia/Kolkata",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:true})+" IST";
  const alertAudio=new Audio(new URL("../assets/audio/jai-sri-ram-alert.mp3?v=20261209-phase26c2",location.href).href);
  alertAudio.preload="auto";
  let playing=false;
  function stopSound(){
    alertAudio.pause();alertAudio.currentTime=0;playing=false;
    if("speechSynthesis" in window)speechSynthesis.cancel();
  }
  alertAudio.addEventListener("ended",()=>{playing=false;});
  function speak(){
    if(playing)return;
    const volume=Number(el("vaNoticeVolume").value)/100;
    if(volume<=0)return;
    alertAudio.volume=volume;alertAudio.currentTime=0;playing=true;
    alertAudio.play().catch(error=>{
      playing=false;
      if(error?.name==="AbortError")return;
      if(error?.name==="NotAllowedError"){el("vaNoticeState").textContent="Tap Test sound to enable playback.";return;}
      speakFallback();
    });
  }
  function speakFallback(){
    if(!("speechSynthesis" in window)||!window.SpeechSynthesisUtterance){el("vaNoticeState").textContent="Speech unavailable on this device.";return;}
    const u=new SpeechSynthesisUtterance("Jai Sri Ram");
    const voices=speechSynthesis.getVoices();
    const voice=voices.find(v=>v.lang.toLowerCase()==="te-in")||voices.find(v=>v.lang.toLowerCase()==="hi-in")||voices.find(v=>v.lang.toLowerCase()==="en-in");
    if(voice){u.voice=voice;u.lang=voice.lang; if(voice.lang.toLowerCase()==="te-in")u.text="జై శ్రీరామ్";else if(voice.lang.toLowerCase()==="hi-in")u.text="जय श्री राम";}
    else u.lang="en-IN";
    u.volume=Number(el("vaNoticeVolume").value)/100;u.rate=.9;
    u.onerror=()=>{el("vaNoticeState").textContent="Sound unavailable; visual alerts remain active.";};
    speechSynthesis.speak(u);
  }
  function visible(){return !document.hidden&&!el("villageAdminView").classList.contains("hidden")&&!!window.SRMDCVillageAdmin?.getCurrentVillage()?.id;}
  function clear(){key="";village="";items=[];seen=new Set();observed=null;el("vaNoticeCount").textContent="—";el("vaNoticeList").replaceChildren();}
  function render(){
    const unread=items.filter(r=>!seen.has(String(r.id))).length;
    el("vaNoticeCount").textContent=unread;
    const list=el("vaNoticeList");list.replaceChildren();
    for(const row of items){
      const li=document.createElement("li"), title=document.createElement("strong"), date=document.createElement("small");
      title.textContent=(seen.has(String(row.id))?"":"● ")+(labels[row.event_type]||"Admin task updated");
      date.textContent=stamp(row.created_at);li.append(title,date);
      const share=document.createElement("button");share.type="button";share.textContent="Share via WhatsApp";
      share.onclick=()=>{
        const text="🙏 Jai Sri Ram!\nSRMDC Trust — Admin alert\n"+(labels[row.event_type]||"Admin task updated")+"\n"+stamp(row.created_at)+"\nPlease review: https://srmdctrust.org/admin/";
        window.open("https://wa.me/?text="+encodeURIComponent(text),"_blank","noopener,noreferrer");
      };
      li.append(share);list.append(li);
    }
    if(!items.length){const li=document.createElement("li");li.textContent="No alerts yet.";list.append(li);}
  }
  async function poll(){
    if(loading)return;
    if(!visible()){clear();return;}
    loading=true;
    try{
      const client=window.srmdcSupabase,id=window.SRMDCVillageAdmin.getCurrentVillage().id;
      const {data:auth,error:authError}=await client.auth.getSession();
      if(authError||!auth?.session?.user){clear();return;}
      const nextKey="srmdc-notices-v1:"+auth.session.user.id+":"+id;
      if(nextKey!==key){clear();key=nextKey;village=id;seen=new Set(storage(key+":read",[]));el("vaNoticeSound").checked=storage(key+":sound",false);el("vaNoticeVolume").value=storage(key+":volume",70);}
      const {data,error}=await client.from("village_admin_notifications").select("id,event_type,created_at").eq("village_id",id).order("id",{ascending:false}).limit(50);
      if(!visible()||window.SRMDCVillageAdmin.getCurrentVillage().id!==id||key!==nextKey){clear();return;}
      if(error)throw error;
      items=data||[];
      const newest=items.length?String(items[0].id):null;
      const incoming=observed!==null&&newest!==null&&newest!==observed;
      observed=newest||"empty";
      render();el("vaNoticeState").textContent="Updated "+stamp(new Date());
      if(incoming&&enabled())speak();
    }catch(e){el("vaNoticeState").textContent="Unable to load alerts. Try Refresh.";console.error("Admin notifications",e);}
    finally{loading=false;}
  }
  el("vaNoticeToggle").onclick=()=>{const panel=el("vaNoticePanel");panel.hidden=!panel.hidden;el("vaNoticeToggle").setAttribute("aria-expanded",String(!panel.hidden));if(!panel.hidden)poll();};
  el("vaNoticeRead").onclick=()=>{if(!key)return;for(const row of items)seen.add(String(row.id));save(key+":read",[...seen].slice(-500));render();};
  el("vaNoticeSound").onchange=()=>{if(key)save(key+":sound",enabled());if(enabled())speak();else stopSound();};
  el("vaNoticeVolume").oninput=()=>{if(key)save(key+":volume",Number(el("vaNoticeVolume").value));alertAudio.volume=Number(el("vaNoticeVolume").value)/100;};
  el("vaNoticeTest").onclick=speak;
  el("vaNoticeRefresh").onclick=poll;
  document.addEventListener("visibilitychange",poll);
  setInterval(poll,30000);poll();
})();
