(() => {
 "use strict";
 const root=document.getElementById("galleryGrid"),cfg=window.SRMDC_SUPABASE_CONFIG;
 if(!root||!cfg||!window.supabase)return;
 const client=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 let generation=0;
 async function load(){
  const token=++generation;root.replaceChildren(el("p","గ్యాలరీ లోడ్ అవుతోంది…"));
  const {data,error}=await client.rpc("phase27f3_public_gallery",{p_slug:"bodabanda"});
  if(token!==generation)return;
  if(error){root.replaceChildren(el("p","గ్యాలరీ ప్రస్తుతం అందుబాటులో లేదు."));return;}
  root.replaceChildren();
  if(!data?.length){root.append(el("p","ప్రచురించిన ఫోటోలు ఇంకా లేవు."));return;}
  const groups=new Map();
  for(const row of data){
   if(!groups.has(row.event_id)){const section=el("section"),grid=el("div");section.className="public-gallery-album";grid.className="public-gallery-photos";section.append(el("h3",row.event_title_telugu||row.event_title),el("p",row.event_date||""),grid);root.append(section);groups.set(row.event_id,grid);}
   const card=el("article"),btn=el("button","చూడండి"),status=el("p");btn.type="button";card.append(el("strong",row.media_title||"ఫోటో"),status,btn);groups.get(row.event_id).append(card);
   const signed=async()=>{const {data,error}=await client.storage.from(row.bucket_id).createSignedUrl(row.object_path,120);if(error)throw error;return data.signedUrl;};
   const show=async()=>{try{const url=await signed();if(token!==generation)return;const node=el(row.media_type==="video"?"video":"img");node.src=url;node.alt=row.media_title||"Gallery photo";if(row.media_type==="video")node.controls=true;node.onerror=()=>{status.textContent="ఫైల్ అందుబాటులో లేదు";};card.insertBefore(node,status);btn.hidden=true;}catch{status.textContent="ఫైల్ అందుబాటులో లేదు";}};
   btn.onclick=show;if(row.media_type==="photo")show();
   if(row.caption)card.append(el("p",row.caption));
  }
 }
 document.querySelectorAll('[data-section="gallery"],[data-open="gallery"]').forEach(b=>b.addEventListener("click",load));
})();
