(() => {
  "use strict";
  const engine=window.SRMDCReportEngine,el=id=>document.getElementById(id),client=()=>window.srmdcSupabase,current=()=>window.SRMDCVillageAdmin?.getCurrentVillage();
  if(!engine||!el("vmDocuments"))return;
  const bucket="village-records-private",mimeExt={"application/pdf":"pdf","image/jpeg":"jpg","image/png":"png","image/webp":"webp","video/mp4":"mp4","video/webm":"webm"};
  const create=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
  const field=(form,key)=>form.elements.namedItem(key);
  let village=null,seq=0,ready=false,busy=false,activities=[],data={documents:[],events:[],media:[]};
  const configs={
    documents:{root:"vmDocuments",table:"village_documents",title:"Document register",date:"document_date",file:true,fields:[["title","Title"],["category","Category"],["document_date","Document date","date"],["activity_id","Activity","activity"],["description","Description","textarea"]]},
    events:{root:"vmEvents",table:"village_gallery_events",title:"Gallery events",date:"event_date",fields:[["title","Event title"],["title_telugu","Telugu title"],["event_date","Event date","date"],["activity_id","Activity","activity"],["description","Description","textarea"]]},
    media:{root:"vmMedia",table:"village_gallery_media",title:"Gallery media",file:true,fields:[["event_id","Gallery event","event"],["title","Title"],["caption","Caption","textarea"],["is_cover","Cover media","checkbox"]]}
  };
  const modules={};
  const previews=new Map();
  function legacyPath(row){
    const path=String(row.media_url||"");
    if(!row.event_id||!path.startsWith(row.village_id+"/"+row.event_id+"/"))return null;
    return /^[a-f0-9-]+\/[a-f0-9-]+\/[a-f0-9-]+\.(png|jpe?g|webp|mp4|webm)$/i.test(path)?path:null;
  }
  function legacyUrl(row){try{const u=new URL(row.media_url||row.file_url,location.origin);return u.protocol==="https:"&&u.origin===new URL(client().supabaseUrl).origin&&u.pathname.startsWith("/storage/v1/object/public/")?u.href:null;}catch{return null;}}
  async function fileUrl(row,download=false){
    if(!ready||current()?.id!==village||row.village_id!==village)throw Error("Village changed");
    const path=row.storage_path||legacyPath(row);
    if(!path){const url=legacyUrl(row);if(!url)throw Error("Legacy file requires administrator review");return url;}
    if(!path.startsWith(village+"/"))throw Error("Invalid file path");
    const {data,error}=await client().storage.from(row.storage_path?bucket:"village-gallery").createSignedUrl(path,60,download?{download:true}:undefined);
    if(error)throw error; if(current()?.id!==row.village_id)throw Error("Village changed");return data.signedUrl;
  }
  const viewer=create("dialog");viewer.className="vm-viewer";const viewerBody=create("div");viewer.append(button("Close",()=>viewer.close()),viewerBody);viewer.addEventListener("close",()=>viewerBody.replaceChildren());document.body.append(viewer);
  let viewSeq=0;
  async function preview(row){if(/\.pdf(?:$|[?])/i.test(row.storage_path||row.file_url||"")){await openFile(row,false);return;}const token=++viewSeq;viewerBody.replaceChildren(create("p","Loading file…"));if(!viewer.open)viewer.showModal();try{const url=await fileUrl(row);if(!viewer.open||token!==viewSeq)return;const pdf=/\.pdf(?:$|[?])/i.test(row.storage_path||row.file_url||"");const node=create(pdf?"iframe":row.media_type==="video"?"video":"img");node.onerror=()=>{if(viewer.open&&token===viewSeq)viewerBody.replaceChildren(create("p","Unable to display file. Try Download file."));};node.src=url;node.title=row.title||"File preview";if(pdf)node.setAttribute("sandbox","");if(node.tagName==="VIDEO")node.controls=true;if(node.tagName==="IMG")node.alt=row.title||"Gallery photo";viewerBody.replaceChildren(node);}catch(err){if(viewer.open&&token===viewSeq)viewerBody.replaceChildren(create("p",err.message));}}
  const observer=new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)continue;const img=entry.target;observer.unobserve(img);const row=previews.get(img);previews.delete(img);if(row)fileUrl(row).then(url=>{if(img.isConnected&&current()?.id===row.village_id)img.src=url;}).catch(()=>{img.alt="Preview unavailable";});}});

  function button(label,fn){const b=create("button",label);b.type="button";b.onclick=fn;return b;}
  function label(text,input){const l=create("label",text);l.append(input);return l;}
  const activityName=id=>activities.find(a=>a.id===id)?.name||"";
  const eventFor=id=>data.events.find(e=>e.id===id);
  const archived=(kind,r)=>!!r.deleted_at||(kind==="media"&&!!eventFor(r.event_id)?.deleted_at);
  function project(kind,r){
    const event=eventFor(r.event_id);
    return {name:r.title_telugu?r.title_telugu+" / "+r.title:r.title||"",category:kind==="media"?r.media_type:kind==="documents"?r.category||"Other":"Event",
      start:kind==="media"?event?.event_date||String(r.created_at||"").slice(0,10):r[configs[kind].date],activity:activityName(kind==="media"?event?.activity_id:r.activity_id),event:event?.title||"",description:kind==="media"?r.caption:r.description,visibility:kind==="documents"&&r.member_published&&r.is_published&&!r.deleted_at?"Visible to village members":r.public_approved&&r.is_published&&event?.is_published&&!r.deleted_at&&!event?.deleted_at?"Published":r.is_published?"Marked for publication":"Private",cover:r.is_cover?"Yes":"No"};
  }
  function mount(kind,c){
    const root=el(c.root),heading=create("h4",c.title),toolbar=create("div"),form=create("form"),fields=create("div"),status=create("p"),filters=create("div"),wrap=create("div"),table=create("table"),body=table.createTBody(),reportNode=create("div");
    form.hidden=true;form.className="va-activity-form";fields.className="va-activity-fields";toolbar.className="vr-buttons";filters.className="vr-controls";wrap.className="village-donor-table-wrap";table.className="village-donor-table";reportNode.className="vr-report";reportNode.id=c.root+"Report";status.setAttribute("role","status");
    const add=button("+ New "+(kind==="events"?"event":kind==="media"?"media":"document"),()=>open());const active=button("Active",()=>{m.trash=false;close();render(kind);}),trash=button("Recycle Bin",()=>{m.trash=true;close();render(kind);});toolbar.append(add,active,trash,button("Refresh",()=>load(current()?.id)));
    for(const [key,text,type] of c.fields){const n=create(type==="activity"||type==="event"?"select":type==="textarea"?"textarea":"input");n.name=key;if(n.tagName==="INPUT")n.type=type||"text";if((key==="title"&&kind!=="media")||key==="event_id")n.required=true;if(n.type==="text"||n.tagName==="TEXTAREA")n.maxLength=key==="description"||key==="caption"?2000:200;fields.append(label(text,n));}
    const pub=create("select");pub.name="is_published";pub.append(new Option("Private — admin only","false"),new Option(kind==="documents"?"Mark for future publication":"Ready for publication — approval required","true"));if(kind==="documents")pub.add(new Option("Visible to signed-in village members","members"));fields.append(label("Visibility",pub));
    if(c.file){const f=create("input");f.type="file";f.name="upload";f.multiple=kind==="media";f.accept=kind==="documents"?".pdf,.jpg,.jpeg,.png,.webp":".jpg,.jpeg,.png,.webp,.mp4,.webm";fields.append(label(kind==="media"?"Upload up to 10 files (6 MB each; blank title uses filename)":"Upload file (max 6 MB)",f));}
    const save=create("button","Save");save.type="submit";form.append(fields,save,button("Cancel",close));
    const q=create("input");q.type="search";const cat=create("select");cat.append(new Option("All categories",""));filters.append(label("Search",q),label("Category",cat));q.oninput=()=>render(kind);cat.onchange=()=>render(kind);
    const cols=[{key:"name",label:"Title",width:2.5},{key:"category",label:"Category"},{key:"start",label:"Record date",type:"date"},{key:"activity",label:"Activity",width:2},{key:"description",label:"Description",width:3},{key:"visibility",label:"Visibility"}];
    if(kind==="media")cols.splice(1,0,{key:"event",label:"Event"},{key:"cover",label:"Cover"});
    const tr=table.createTHead().insertRow();for(const col of [...cols,{label:"Actions"}])tr.append(create("th",col.label));wrap.append(table);root.append(heading,toolbar,form,filters,status,reportNode,wrap);
    const m=modules[kind]={root,form,body,status,add,active,trashButton:trash,q,cat,cols,trash:false,editing:null,report:engine.mount(reportNode.id,{id:kind,title:c.title,cols,dateFilter:true,dateLabel:"Record date",filters:[{label:"Visibility",key:"visibility",options:[["Private","Private"],["Marked for publication","Marked for publication"],["Published","Published"],...(kind==="documents"?[["Visible to village members","Visible to village members"]]:[])]}]},()=>render(kind))};
    // Shared date filtering expects the start key. Report's sort/filter also controls the list.
    function close(){form.hidden=true;form.reset();m.editing=null;}
    function options(key,list,selected,empty){const n=field(form,key);if(!n)return;n.replaceChildren(new Option(empty,""));for(const [id,text] of list)n.add(new Option(text,id));n.value=selected||"";}
    function open(row){if(!ready||busy||current()?.id!==village)return;close();m.editing=row||null;options("activity_id",activities.filter(a=>!a.deleted_at||a.id===row?.activity_id).map(a=>[a.id,a.name_telugu||a.name]),row?.activity_id,"No activity");options("event_id",data.events.filter(e=>!e.deleted_at).map(e=>[e.id,e.title_telugu||e.title]),row?.event_id,"Select event");
      for(const [key,,type] of c.fields){const n=field(form,key);if(type==="checkbox")n.checked=!!row?.[key];else n.value=row?.[key]??"";}pub.value=kind==="documents"&&row?.is_published&&row.member_published?"members":String(!!row?.is_published);if(c.file){field(form,"upload").required=!row;field(form,"upload").disabled=!!row;}form.hidden=false;field(form,"title")?.focus();}
    m.close=close;m.open=open;
    form.onsubmit=async e=>{e.preventDefault();if(!ready||busy||current()?.id!==village)return;const row=m.editing,payload={village_id:village,is_published:pub.value!=="false"};
      if(kind==="documents"){
        if(pub.value==="members"&&row&&!row.storage_path){status.textContent="Upload this document to the private village register before sharing it.";return;}
        if(pub.value==="members"&&!row?.member_published&&!confirm("Share the document and its details with signed-in village members? Review the file for personal information before sharing."))return;
        payload.member_published=pub.value==="members";
      }for(const [key,,type] of c.fields){const n=field(form,key);payload[key]=type==="checkbox"?n.checked:n.value.trim()||null;}
      if((kind!=="media"&&!payload.title)||kind==="media"&&!payload.event_id)return;
      const id=village;let saved=0,uploaded=false;
      const files=c.file&&!row?[...field(form,"upload").files]:[null];
      if(!files.length||files.length>10||files.some(f=>f&&(!mimeExt[f.type]||f.size>6*1024*1024||!f.size||kind==="documents"&&f.type.startsWith("video/")||kind==="media"&&f.type==="application/pdf"))){status.textContent="Select allowed files, maximum 10 files of 6 MB each.";return;}
      busy=true;renderAll();save.disabled=true;
      try{for(const f of files){if(current()?.id!==id)throw Error("Village changed");const item={...payload};if(kind==="media"&&row&&(row.event_id!==item.event_id||!item.is_published))item.public_approved=false;uploaded=false;
        if(f){const path=id+"/"+crypto.randomUUID()+"."+mimeExt[f.type];const result=await client().storage.from(bucket).upload(path,f,{contentType:f.type,upsert:false});if(result.error)throw Error("Upload: "+result.error.message);uploaded=true;item.storage_path=path;item[kind==="documents"?"file_url":"media_url"]=path;if(kind==="media"){item.media_type=f.type.startsWith("video/")?"video":"photo";item.title=(files.length>1||!item.title)?f.name.slice(0,200):item.title;item.is_cover=files.length===1&&item.is_cover;}}
        const t=client().from(c.table);const result=await (row?t.update(item).eq("id",row.id).eq("village_id",id).eq("updated_at",row.updated_at):t.insert(item)).select("id").single();if(result.error)throw Error("Register: "+result.error.message);saved++;uploaded=false;
      }close();busy=false;await load(current()?.id);status.textContent=saved+" record(s) saved.";
      }catch(err){if(saved){close();busy=false;await load(current()?.id);}status.textContent=saved+" saved. "+err.message+(uploaded?" Uploaded file may need administrator cleanup.":"")+(saved?" Select only remaining files to retry.":"");}finally{busy=false;save.disabled=false;renderAll();}};

  }
  function render(kind){
    const m=modules[kind],c=configs[kind];if(!m)return;
    m.add.disabled=!ready||busy||current()?.id!==village||m.trash||kind==="media"&&!data.events.some(e=>!e.deleted_at);
    m.active.setAttribute("aria-pressed",String(!m.trash));m.trashButton.setAttribute("aria-pressed",String(m.trash));
    const old=m.cat.value,all=data[kind].filter(r=>archived(kind,r)===m.trash),categories=[...new Set(all.map(r=>project(kind,r).category))].sort();m.cat.replaceChildren(new Option("All categories",""),...categories.map(x=>new Option(x,x)));m.cat.value=categories.includes(old)?old:"";
    const q=m.q.value.trim().toLowerCase(),filtered=all.filter(r=>{const p=project(kind,r);return (!m.cat.value||p.category===m.cat.value)&&Object.values(p).some(v=>String(v??"").toLowerCase().includes(q));});
    const rows=m.report?m.report.filter(filtered,r=>project(kind,r)):filtered;
    m.report?.update(rows.map(r=>project(kind,r)),ready&&!busy&&current()?.id===village,m.trash,current()?.name_telugu||current()?.name||"");
    for(const img of m.body.querySelectorAll("img")){observer.unobserve(img);previews.delete(img);}m.body.replaceChildren();for(const row of rows){const tr=m.body.insertRow(),p=project(kind,row);for(const col of m.cols)tr.insertCell().textContent=col.type==="date"&&p[col.key]?String(p[col.key]).split("-").reverse().join("/"):(p[col.key]??"—");if(kind==="media"&&!m.trash&&row.media_type==="photo"&&(row.storage_path||legacyPath(row)||legacyUrl(row))){const img=create("img");img.alt="Photo";img.onerror=()=>{img.alt="Preview unavailable";};img.className="vm-thumb";tr.cells[0].prepend(img);previews.set(img,row);observer.observe(img);}const td=tr.insertCell();const addAction=(text,fn)=>{const b=button(text,fn);b.disabled=busy||!ready||current()?.id!==village;td.append(b);};
      if(m.trash){if(row.deleted_at)addAction("Restore",()=>change(kind,row,false));else td.textContent="Restore parent event first";}
      else{addAction("Edit",()=>m.open(row));addAction("Delete",()=>change(kind,row,true));if(kind==="media"&&row.public_approved!==undefined){if(row.public_approved)addAction("Unpublish",()=>approve(row,false));else {const reason=!row.is_published?"Set media visibility to Ready for publication.":!eventFor(row.event_id)?.is_published?"Set parent event visibility to Ready for publication.":!(row.storage_path||legacyPath(row))?"File path needs review.":"";addAction("Publish to village",()=>reason?alert(reason):approve(row,true));if(reason)td.append(create("p",reason));}}if(c.file&&(row.storage_path||legacyPath(row)||legacyUrl(row))){addAction("View file",()=>preview(row));addAction("Download file",()=>openFile(row));}}
    }
  }
  function renderAll(){Object.keys(configs).forEach(render);}
  async function getAll(table,columns,id){const all=[];for(let offset=0;;offset+=500){const {data,error}=await client().from(table).select(columns).eq("village_id",id).order("id").range(offset,offset+499);if(error)throw error;all.push(...(data||[]));if(!data||data.length<500)return all;}}
  async function load(id){if(busy)return;const token=++seq;if(village!==id){if(viewer.open)viewer.close();Object.values(modules).forEach(m=>{m.close();m.trash=false;});}village=id;ready=false;data={documents:[],events:[],media:[]};activities=[];renderAll();if(!id||!client())return;
    Object.values(modules).forEach(m=>m.status.textContent="Loading…");try{const [a,d,e,m]=await Promise.all([getAll("village_activities","id,name,name_telugu,deleted_at",id),getAll(configs.documents.table,"*",id),getAll(configs.events.table,"*",id),getAll(configs.media.table,"*",id)]);if(token!==seq||current()?.id!==id)return;activities=a;data={documents:d,events:e,media:m};ready=true;Object.values(modules).forEach(m=>m.status.textContent="Loaded.");}catch(err){if(token===seq)Object.values(modules).forEach(m=>m.status.textContent="Unable to load: "+err.message);}if(token===seq)renderAll();}
  async function change(kind,row,remove){if(!ready||busy||current()?.id!==village||!confirm(remove?"Move this record to the Recycle Bin? Files are retained.":"Restore this record?"))return;busy=true;renderAll();const id=village;try{const {error}=await client().from(configs[kind].table).update({deleted_at:remove?new Date().toISOString():null}).eq("id",row.id).eq("village_id",id).eq("updated_at",row.updated_at).select("id").single();if(error)throw error;busy=false;await load(id);}catch(err){modules[kind].status.textContent="Unable to change record: "+err.message;}finally{busy=false;renderAll();}}
  async function approve(row,value){
    if(!ready||busy||current()?.id!==village||row.village_id!==village)return;
    if(!confirm(value?"Publish this photo/video and its title/caption on the public internet? Review personal information first.":"Remove this photo/video from public gallery? Existing temporary links may work until expiry."))return;
    busy=true;renderAll();try{const {error}=await client().from(configs.media.table).update({public_approved:value}).eq("id",row.id).eq("village_id",village).eq("updated_at",row.updated_at).select("id").single();if(error)throw error;busy=false;await load(current()?.id);}catch(err){modules.media.status.textContent=err.message;}finally{busy=false;renderAll();}
  }
  async function openFile(row,download=true){const tab=window.open("about:blank","_blank");if(!tab)return;tab.opener=null;try{tab.location.replace(await fileUrl(row,download));}catch(err){tab.close();alert(err.message);}}
  Object.entries(configs).forEach(([k,c])=>mount(k,c));window.SRMDCMediaAdmin={load,openRecord(kind,id){const r=data[kind]?.find(x=>x.id===id);if(!r||archived(kind,r)||!ready||busy||current()?.id!==village)return false;modules[kind].open(r);return true;}};renderAll();
})();
