(() => {
  "use strict";
  const el=id=>document.getElementById(id), form=el("vnForm");
  if(!form)return;
  const types={land:"భూమి / Land",materials:"నిర్మాణ సామగ్రి / Materials",gold_silver:"బంగారం, వెండి / Gold & silver",idols:"విగ్రహాలు / Idols",equipment:"పరికరాలు / Equipment",food:"అన్నదానం / Food",labour:"శ్రమదానం / Labour",services:"సేవలు / Services",other:"ఇతర / Other"};
  const field=k=>form.elements.namedItem(k);
  const client=()=>window.srmdcSupabase;
  const current=()=>window.SRMDCVillageAdmin?.getCurrentVillage()?.id;
  const table="village_non_monetary_donations";
  let village=null, rows=[], editing=null, ready=false,busy=false,trash=false,seq=0;
  const msg=t=>el("vnMessage").textContent=t;
  const fmt=n=>new Intl.NumberFormat("en-IN",{maximumFractionDigits:3}).format(n);
  const status=r=>Number(r.received_quantity)===Number(r.quantity)?"పూర్తిగా అందినవి / Received":Number(r.received_quantity)>0?"పాక్షికంగా / Partial":"హామీ / Pledged";
  for(const [k,v] of Object.entries(types)){field("category").add(new Option(v,k));el("vnCategory").add(new Option(v,k));}
  el("vnCategory").add(new Option("All categories",""),0);el("vnCategory").value="";
  function controls(){el("vnNew").disabled=!ready||busy||trash;for(const f of form.elements)f.disabled=busy;el("vnActive").setAttribute("aria-pressed",String(!trash));el("vnTrash").setAttribute("aria-pressed",String(trash));}
  function category(){for(const x of form.querySelectorAll("[data-vn-land]"))x.hidden=field("category").value!=="land";}
  function close(){form.hidden=true;form.reset();editing=null;}
  function open(row){
    if(!ready||busy||current()!==village)return;
    close();editing=row||null;
    const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
    const part=k=>today.find(p=>p.type===k).value;
    field("donation_date").value=part("year")+"-"+part("month")+"-"+part("day");
    if(row)for(const key of ["donor_name","category","description","quantity","received_quantity","unit","donation_date","received_date","estimated_value","survey_number","registration_reference","notes"])field(key).value=row[key]??"";
    field("is_published").checked=!!row?.is_published;
    el("vnTitle").textContent=row?"Edit Donation":"New Donation";
    category();form.hidden=false;field("donor_name").focus();
  }
  function render(){
    controls();
    window.SRMDCDonorReports?.refresh();
    const live=rows.filter(r=>!r.deleted_at);
    for(const [id,value] of [["vnCount",live.length],["vnLandCount",live.filter(r=>r.category==="land").length],["vnReceivedCount",live.filter(r=>Number(r.received_quantity)===Number(r.quantity)).length]])el(id).textContent=ready?value:"—";
    const body=el("vnRows");body.replaceChildren();
    const q=el("vnSearch").value.trim().toLowerCase(),cat=el("vnCategory").value;
    for(const r of rows.filter(r=>!!r.deleted_at===trash&&(!cat||r.category===cat)&&[r.donor_name,r.description].some(v=>String(v).toLowerCase().includes(q)))){
      const tr=body.insertRow();
      for(const v of [r.donor_name,types[r.category]+" — "+r.description,fmt(r.quantity)+" "+r.unit,fmt(r.received_quantity)+" "+r.unit,r.deleted_at?"Deleted":status(r)])tr.insertCell().textContent=v;
      const td=tr.insertCell();
      const action=(label,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.disabled=busy||!ready;b.onclick=fn;td.append(b);};
      if(trash)action("Restore",()=>change(r,false));else{action("Edit",()=>open(r));action("Delete",()=>change(r,true));}
    }
    if(!body.rows.length){const td=body.insertRow().insertCell();td.colSpan=6;td.textContent=ready?"No matching contributions.":"Register not loaded.";}
  }
  async function load(id){
    if(busy&&id===village)return;
    const token=++seq;if(id!==village){close();trash=false;}
    village=id||null;ready=false;rows=[];render();
    if(!id||!client()){msg("Select a village.");return;}
    msg("Loading contributions…");
    try{
      const all=[];
      for(let offset=0;;offset+=500){
        const {data,error}=await client().from(table).select("*").eq("village_id",id).order("id").range(offset,offset+499);
        if(token!==seq)return;if(error)throw error;all.push(...(data||[]));if(!data||data.length<500)break;
      }
      rows=all.sort((a,b)=>b.donation_date.localeCompare(a.donation_date)||a.donor_name.localeCompare(b.donor_name));ready=true;msg("Non-monetary contributions are not included in cash totals.");
    }catch(e){if(token===seq)msg("Unable to load register: "+e.message);}
    if(token===seq)render();
  }
  async function write(payload,row){
    if(busy||!ready||current()!==village)return;
    const id=village;busy=true;render();
    try{
      const t=client().from(table);
      const query=row?t.update(payload).eq("village_id",id).eq("id",row.id).eq("updated_at",row.updated_at):t.insert({...payload,village_id:id});
      const {error}=await query.select("id").single();if(error)throw error;
      if(village===id&&current()===id){close();busy=false;await load(id);if(ready)msg("Saved successfully.");}
    }catch(e){if(village===id)msg("Unable to save: "+e.message);}
    finally{busy=false;render();}
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const v=k=>field(k).value.trim();
    const q=Number(v("quantity")),r=Number(v("received_quantity"));
    if(!v("donor_name")||!v("description")||!v("unit")||!v("donation_date")||!Number.isFinite(q)||!Number.isFinite(r)||q<=0||r<0||r>q){msg("Enter valid quantities. Received must not exceed pledged.");return;}
    write({donor_name:v("donor_name"),category:v("category"),description:v("description"),quantity:q,received_quantity:r,unit:v("unit"),donation_date:v("donation_date"),received_date:r>0?v("received_date")||null:null,estimated_value:v("estimated_value")===""?null:Number(v("estimated_value")),survey_number:v("category")==="land"?v("survey_number")||null:null,registration_reference:v("category")==="land"?v("registration_reference")||null:null,notes:v("notes")||null,is_published:field("is_published").checked},editing);
  };
  function change(row,remove){if(confirm(remove?"Move contribution to Recycle Bin?":"Restore contribution?"))write({deleted_at:remove?new Date().toISOString():null},row);}
  el("vnNew").onclick=()=>open(null);el("vnCancel").onclick=close;field("category").onchange=category;
  el("vnActive").onclick=()=>{trash=false;close();render();};el("vnTrash").onclick=()=>{trash=true;close();render();};
  el("vnSearch").oninput=render;el("vnCategory").onchange=render;
  window.SRMDCNonMonetary={load,openRecord(id){const r=rows.find(x=>x.id===id);if(!r||r.deleted_at||!ready||busy||current()!==village)return false;open(r);return true;},reportRows(id){
    if(!ready||busy||id!==village||current()!==id)throw Error("Wait for the non-monetary register to finish loading before exporting.");
    return rows.filter(r=>!r.deleted_at).map(r=>({donor_name:r.donor_name,category:r.category,description:r.description,quantity:r.quantity,received_quantity:r.received_quantity,unit:r.unit,donation_date:r.donation_date,received_date:r.received_date}));
  }};
})();
