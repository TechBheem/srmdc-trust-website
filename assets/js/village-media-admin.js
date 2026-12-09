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
  function button(label,fn){const b=create("button",label);b.type="button";b.onclick=fn;return b;}
  function label(text,input){const l=create("label",text);l.append(input);return l;}
  const activityName=id=>activities.find(a=>a.id===id)?.name||"";
  const eventFor=id=>data.events.find(e=>e.id===id);
  const archived=(kind,r)=>!!r.deleted_at||(kind==="media"&&!!eventFor(r.event_id)?.deleted_at);
  function project(kind,r){
    const event=eventFor(r.event_id);
    return {name:r.title_telugu?r.title_telugu+" / "+r.title:r.title||"",category:kind==="media"?r.media_type:kind==="documents"?r.category||"Other":"Event",
      start:kind==="media"?event?.event_date||String(r.created_at||"").slice(0,10):r[configs[kind].date],activity:activityName(kind==="media"?event?.activity_id:r.activity_id),event:event?.title||"",description:kind==="media"?r.caption:r.description,visibility:r.is_published?"Marked for publication":"Private",cover:r.is_cover?"Yes":"No"};
  }
  function mount(kind,c){
    const root=el(c.root),heading=create("h4",c.title),toolbar=create("div"),form=create("form"),fields=create("div"),status=create("p"),filters=create("div"),wrap=create("div"),table=create("table"),body=table.createTBody(),reportNode=create("div");
    form.hidden=true;form.className="va-activity-form";fields.className="va-activity-fields";toolbar.className="vr-buttons";filters.className="vr-controls";wrap.className="village-donor-table-wrap";table.className="village-donor-table";reportNode.className="vr-report";reportNode.id=c.root+"Report";status.setAttribute("role","status");
    const add=button("+ New "+(kind==="events"?"event":kind==="media"?"media":"document"),()=>open());const active=button("Active",()=>{m.trash=false;close();render(kind);}),trash=button("Recycle Bin",()=>{m.trash=true;close();render(kind);});toolbar.append(add,active,trash,button("Refresh",()=>load(current()?.id)));
    for(const [key,text,type] of c.fields){const n=create(type==="activity"||type==="event"?"select":type==="textarea"?"textarea":"input");n.name=key;if(n.tagName==="INPUT")n.type=type||"text";if(key==="title"||key==="event_id")n.required=true;if(n.type==="text"||n.tagName==="TEXTAREA")n.maxLength=key==="description"||key==="caption"?2000:200;fields.append(label(text,n));}
    const pub=create("input");pub.type="checkbox";pub.name="is_published";fields.append(label("Mark for future publication (files remain private in this phase)",pub));
    if(c.file){const f=create("input");f.type="file";f.name="upload";f.accept=kind==="documents"?".pdf,.jpg,.jpeg,.png,.webp":".jpg,.jpeg,.png,.webp,.mp4,.webm";fields.append(label("Upload file (max 6 MB)",f));}
    const save=create("button","Save");save.type="submit";form.append(fields,save,button("Cancel",close));
    const q=create("input");q.type="search";const cat=create("select");cat.append(new Option("All categories",""));filters.append(label("Search",q),label("Category",cat));q.oninput=()=>render(kind);cat.onchange=()=>render(kind);
    const cols=[{key:"name",label:"Title",width:2.5},{key:"category",label:"Category"},{key:"start",label:"Record date",type:"date"},{key:"activity",label:"Activity",width:2},{key:"description",label:"Description",width:3},{key:"visibility",label:"Visibility"}];
    if(kind==="media")cols.splice(1,0,{key:"event",label:"Event"},{key:"cover",label:"Cover"});
    const tr=table.createTHead().insertRow();for(const col of [...cols,{label:"Actions"}])tr.append(create("th",col.label));wrap.append(table);root.append(heading,toolbar,form,filters,status,reportNode,wrap);
    const m=modules[kind]={root,form,body,status,add,active,trashButton:trash,q,cat,cols,trash:false,editing:null,report:engine.mount(reportNode.id,{id:kind,title:c.title,cols,dateFilter:true,dateLabel:"Record date",filters:[{label:"Visibility",key:"visibility",options:[["Private","Private"],["Marked for publication","Marked for publication"]]}]},()=>render(kind))};
    // Shared date filtering expects the start key. Report's sort/filter also controls the list.
    function close(){form.hidden=true;form.reset();m.editing=null;}
    function options(key,list,selected,empty){const n=field(form,key);if(!n)return;n.replaceChildren(new Option(empty,""));for(const [id,text] of list)n.add(new Option(text,id));n.value=selected||"";}
    function open(row){if(!ready||busy||current()?.id!==village)return;close();m.editing=row||null;options("activity_id",activities.filter(a=>!a.deleted_at||a.id===row?.activity_id).map(a=>[a.id,a.name_telugu||a.name]),row?.activity_id,"No activity");options("event_id",data.events.filter(e=>!e.deleted_at).map(e=>[e.id,e.title_telugu||e.title]),row?.event_id,"Select event");
      for(const [key,,type] of c.fields){const n=field(form,key);if(type==="checkbox")n.checked=!!row?.[key];else n.value=row?.[key]??"";}pub.checked=!!row?.is_published;if(c.file){field(form,"upload").required=!row;field(form,"upload").disabled=!!row;}form.hidden=false;field(form,"title")?.focus();}
    m.close=close;m.open=open;
    form.onsubmit=async e=>{e.preventDefault();if(!ready||busy||current()?.id!==village)return;const row=m.editing,payload={village_id:village,is_published:pub.checked};for(const [key,,type] of c.fields){const n=field(form,key);payload[key]=type==="checkbox"?n.checked:n.value.trim()||null;}
      if(!payload.title||kind==="media"&&!payload.event_id)return;
      busy=true;renderAll();let uploaded=false;
      try{if(c.file&&!row){const f=field(form,"upload").files[0],ext=mimeExt[f?.type];if(!f||!ext||f.size>6*1024*1024||f.size===0||kind==="documents"&&f.type.startsWith("video/")||kind==="media"&&f.type==="application/pdf")throw Error("Select an allowed file up to 6 MB.");
        const path=village+"/"+crypto.randomUUID()+"."+ext;const result=await client().storage.from(bucket).upload(path,f,{contentType:f.type,upsert:false});if(result.error)throw result.error;uploaded=true;payload.storage_path=path;payload[kind==="documents"?"file_url":"media_url"]=path;if(kind==="media")payload.media_type=f.type.startsWith("video/")?"video":"photo";}
        const t=client().from(c.table),id=village;const result=await (row?t.update(payload).eq("id",row.id).eq("village_id",id).eq("updated_at",row.updated_at):t.insert(payload)).select("id").single();if(result.error)throw result.error;close();busy=false;await load(id);
      }catch(err){status.textContent="Save failed: "+err.message+(uploaded?" Uploaded file may need administrator cleanup.":"");}finally{busy=false;renderAll();}};
  }
  function render(kind){
    const m=modules[kind],c=configs[kind];if(!m)return;
    m.add.disabled=!ready||busy||current()?.id!==village||m.trash||kind==="media"&&!data.events.some(e=>!e.deleted_at);
    m.active.setAttribute("aria-pressed",String(!m.trash));m.trashButton.setAttribute("aria-pressed",String(m.trash));
    const old=m.cat.value,all=data[kind].filter(r=>archived(kind,r)===m.trash),categories=[...new Set(all.map(r=>project(kind,r).category))].sort();m.cat.replaceChildren(new Option("All categories",""),...categories.map(x=>new Option(x,x)));m.cat.value=categories.includes(old)?old:"";
    const q=m.q.value.trim().toLowerCase(),filtered=all.filter(r=>{const p=project(kind,r);return (!m.cat.value||p.category===m.cat.value)&&Object.values(p).some(v=>String(v??"").toLowerCase().includes(q));});
    const rows=m.report?m.report.filter(filtered,r=>project(kind,r)):filtered;
    m.report?.update(rows.map(r=>project(kind,r)),ready&&!busy&&current()?.id===village,m.trash,current()?.name_telugu||current()?.name||"");
    m.body.replaceChildren();for(const row of rows){const tr=m.body.insertRow(),p=project(kind,row);for(const col of m.cols)tr.insertCell().textContent=col.type==="date"&&p[col.key]?String(p[col.key]).split("-").reverse().join("/"):(p[col.key]??"—");const td=tr.insertCell();const addAction=(text,fn)=>{const b=button(text,fn);b.disabled=busy||!ready||current()?.id!==village;td.append(b);};
      if(m.trash){if(row.deleted_at)addAction("Restore",()=>change(kind,row,false));else td.textContent="Restore parent event first";}
      else{addAction("Edit",()=>m.open(row));addAction("Delete",()=>change(kind,row,true));if(c.file&&row.storage_path)addAction("Download file",()=>openFile(row));}
    }
  }
  function renderAll(){Object.keys(configs).forEach(render);}
  async function getAll(table,columns,id){const all=[];for(let offset=0;;offset+=500){const {data,error}=await client().from(table).select(columns).eq("village_id",id).order("id").range(offset,offset+499);if(error)throw error;all.push(...(data||[]));if(!data||data.length<500)return all;}}
  async function load(id){if(busy)return;const token=++seq;if(village!==id){Object.values(modules).forEach(m=>{m.close();m.trash=false;});}village=id;ready=false;data={documents:[],events:[],media:[]};activities=[];renderAll();if(!id||!client())return;
    Object.values(modules).forEach(m=>m.status.textContent="Loading…");try{const [a,d,e,m]=await Promise.all([getAll("village_activities","id,name,name_telugu,deleted_at",id),getAll(configs.documents.table,"*",id),getAll(configs.events.table,"*",id),getAll(configs.media.table,"*",id)]);if(token!==seq||current()?.id!==id)return;activities=a;data={documents:d,events:e,media:m};ready=true;Object.values(modules).forEach(m=>m.status.textContent="Loaded. Files remain private.");}catch(err){if(token===seq)Object.values(modules).forEach(m=>m.status.textContent="Unable to load: "+err.message);}if(token===seq)renderAll();}
  async function change(kind,row,remove){if(!ready||busy||current()?.id!==village||!confirm(remove?"Move this record to the Recycle Bin? Files are retained.":"Restore this record?"))return;busy=true;renderAll();const id=village;try{const {error}=await client().from(configs[kind].table).update({deleted_at:remove?new Date().toISOString():null}).eq("id",row.id).eq("village_id",id).eq("updated_at",row.updated_at).select("id").single();if(error)throw error;busy=false;await load(id);}catch(err){modules[kind].status.textContent="Unable to change record: "+err.message;}finally{busy=false;renderAll();}}
  async function openFile(row){if(!ready||current()?.id!==village||!row.storage_path?.startsWith(village+"/"))return;const tab=window.open("about:blank","_blank");if(!tab)return;tab.opener=null;try{const {data,error}=await client().storage.from(bucket).createSignedUrl(row.storage_path,60,{download:true});if(error||current()?.id!==village)throw error||Error("Village changed");tab.location.replace(data.signedUrl);}catch{tab.close();alert("Unable to open file.");}}
  Object.entries(configs).forEach(([k,c])=>mount(k,c));window.SRMDCMediaAdmin={load};renderAll();
})();
