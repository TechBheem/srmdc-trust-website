(() => {
 "use strict";
 const root=document.getElementById("galleryGrid"),cfg=window.SRMDC_SUPABASE_CONFIG;
 if(!root||!cfg||!window.supabase)return;
 const client=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{storageKey:"srmdc-public-gallery",persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
 const btn=(text,fn)=>{const b=el("button",text);b.type="button";b.onclick=fn;return b;};
 const date=s=>s?String(s).slice(0,10).split("-").reverse().join("/"):"";
 const title=r=>r.event_title_telugu||r.event_title;
 let generation=0,viewToken=0,albums=[],active=null,index=0,touchX=null;
 const dialog=el("dialog",null,"pg-viewer"),stage=el("div",null,"pg-stage"),info=el("p"),notice=el("p");
 const previous=btn("‹ Previous",()=>move(-1)),next=btn("Next ›",()=>move(1));
 const close=btn("Close",()=>dialog.close());
 const download=btn("Download",()=>transfer(false)),share=btn("Share / WhatsApp",()=>transfer(true));
 const actions=el("div",null,"pg-actions");actions.append(previous,next,download,share,close);
 dialog.append(actions,info,stage,notice);document.body.append(dialog);
 dialog.addEventListener("close",()=>{viewToken++;prepared=null;stage.replaceChildren();});
 dialog.addEventListener("keydown",e=>{if(e.key==="ArrowLeft")move(-1);if(e.key==="ArrowRight")move(1);});
 stage.addEventListener("touchstart",e=>{touchX=e.changedTouches[0].clientX;},{passive:true});
 stage.addEventListener("touchend",e=>{if(touchX!==null){const delta=e.changedTouches[0].clientX-touchX;if(Math.abs(delta)>55)move(delta<0?1:-1);touchX=null;}},{passive:true});
 async function signed(r,download=false){const {data,error}=await client.storage.from(r.bucket_id).createSignedUrl(r.object_path,120,download?{download:true}:undefined);if(error)throw error;return data.signedUrl;}
 function thumbnail(r,target){if(!r||r.media_type!=="photo"){target.textContent="▶ Video";return;}const img=el("img");img.alt=r.media_title||"Gallery photo";img.loading="lazy";target.append(img);signed(r).then(url=>{if(img.isConnected)img.src=url;}).catch(()=>{target.textContent="Photo unavailable";});img.onerror=()=>{target.textContent="Photo unavailable";};}
 function showAlbums(){active=null;root.replaceChildren();const grid=el("div",null,"pg-albums");root.append(grid);for(const a of albums){const first=a.rows[0],cover=a.rows.find(r=>r.is_cover&&r.media_type==="photo")||a.rows.find(r=>r.media_type==="photo")||first;const card=btn("",()=>showAlbum(a)),image=el("div",null,"pg-cover");thumbnail(cover,image);const photos=a.rows.filter(r=>r.media_type==="photo").length;card.className="pg-album-card";card.append(image,el("h3",title(first)),el("p",date(first.event_date)),el("p",photos+" photos · "+(a.rows.length-photos)+" videos"),el("strong","ఆల్బమ్ చూడండి →"));grid.append(card);}}
 function showAlbum(a){active=a;root.replaceChildren(btn("← అన్ని ఆల్బమ్‌లు",showAlbums),el("h3",title(a.rows[0])),el("p",date(a.rows[0].event_date)));const grid=el("div",null,"pg-items");root.append(grid);a.rows.forEach((r,i)=>{const card=btn("",()=>open(i)),image=el("div",null,"pg-cover");thumbnail(r,image);card.className="pg-album-card";card.append(image,el("strong",r.media_title||"Media"));if(r.caption)card.append(el("p",r.caption));grid.append(card);});}
 function open(i){index=i;if(!dialog.open)dialog.showModal();renderView();}
 function move(delta){if(!active||!dialog.open)return;index=Math.min(active.rows.length-1,Math.max(0,index+delta));renderView();}
 async function renderView(){const r=active.rows[index],token=++viewToken;stage.replaceChildren(el("p","Loading…"));notice.textContent="";info.textContent=(index+1)+" / "+active.rows.length+" · "+(r.media_title||"Media")+(r.caption?" · "+r.caption:"");previous.disabled=index===0;next.disabled=index===active.rows.length-1;try{const url=await signed(r);if(token!==viewToken||!dialog.open)return;const media=el(r.media_type==="video"?"video":"img");media.alt=r.media_title||"Photo";if(r.media_type==="video")media.controls=true;media.src=url;media.onerror=()=>{if(token===viewToken)stage.replaceChildren(el("p","File unavailable. Reopen to retry."));};stage.replaceChildren(media);}catch{if(token===viewToken)stage.replaceChildren(el("p","File unavailable."));}}
 let prepared=null;
 async function transfer(sharing){if(!active)return;const r=active.rows[index],token=viewToken;try{
 if(sharing&&prepared?.id===r.media_id&&navigator.canShare?.({files:[prepared.file]})){await navigator.share({files:[prepared.file],title:r.media_title||"Gallery"});return;}
 const url=await signed(r);const res=await fetch(url);if(!res.ok)throw Error("Download failed");const blob=await res.blob();if(token!==viewToken)return;const filename=r.object_path.split("/").pop();const file=new File([blob],filename,{type:blob.type});
 if(sharing&&navigator.canShare?.({files:[file]})){prepared={id:r.media_id,file};notice.textContent="Ready. Tap Share / WhatsApp again and choose WhatsApp.";return;}
 const local=URL.createObjectURL(blob),a=el("a");a.href=local;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(local),1000);notice.textContent=sharing?"File downloaded. Attach it manually in WhatsApp.":"File downloaded.";
 }catch(e){if(e.name!=="AbortError")notice.textContent="Unable to share/download. Please retry.";}}
 async function load(options={}){const token=++generation;if(dialog.open)dialog.close();root.replaceChildren(el("p","గ్యాలరీ లోడ్ అవుతోంది…"));try{const {data,error}=await client.rpc("phase27f4_public_gallery",{p_slug:"bodabanda"});if(token!==generation)return;if(error)throw error;const groups=new Map();for(const row of data||[]){if(!groups.has(row.event_id))groups.set(row.event_id,{rows:[]});groups.get(row.event_id).rows.push(row);}albums=[...groups.values()];if(!albums.length){root.replaceChildren(el("p","ప్రచురించిన ఫోటోలు ఇంకా లేవు."));return;}showAlbums();if(options.scroll!==false)window.scrollTo({top:0,behavior:"instant"});}catch{if(token===generation)root.replaceChildren(el("p","గ్యాలరీ ప్రస్తుతం అందుబాటులో లేదు."));}}
 // Refresh bridge for the existing village module; keep the production gallery.
 window.SRMDCVillageGallery={refresh:()=>load({scroll:false})};
 document.querySelectorAll('[data-section="gallery"],[data-open="gallery"]').forEach(b=>b.addEventListener("click",load));
})();
