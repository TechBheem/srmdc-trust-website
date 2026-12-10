(() => {
  "use strict";
  const el = id => document.getElementById(id);
  const form = el("veForm");
  if (!form) return;
  const field = name => form.elements.namedItem(name);
  const client = () => window.srmdcSupabase;
  const current = () => window.SRMDCVillageAdmin?.getCurrentVillage()?.id;
  const money = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n/100);
  const cents = n => Math.round(Number(n)*100);
  const msg = s => { el("veMessage").textContent = s; };
  const statuses = {pending:"Pending",part_paid:"Partially paid",paid:"Paid",cancelled:"Deleted"};
  let village, activities=[], rows=[], selected="", editing=null, busy=false, ready=false, trash=false, generation=0;
  const name = id => {const a=activities.find(x=>x.id===id);return a ? (a.name_telugu||a.name)+(a.deleted_at?" (archived)":"") : "Unassigned";};
  const eligible = a => !a.deleted_at && a.status!=="cancelled";
  function close(){form.hidden=true;form.reset();editing=null;window.SRMDCExpenseBill?.reset();}
  function controls(){
    el("veNew").disabled=busy||!ready||!activities.some(eligible);
    for(const n of form.elements)n.disabled=busy;
  }
  function option(node,value,label){const o=document.createElement("option");o.value=value;o.textContent=label;node.append(o);}
  function selectors(){
    const node=el("veActivity");node.replaceChildren();option(node,"","All activities");
    for(const a of activities)option(node,a.id,name(a.id));
    if(!activities.some(a=>a.id===selected))selected="";
    node.value=selected;
  }
  const reportColumns=[
    {key:"activity",label:"Activity"},{key:"date",label:"Expense date",type:"date"},{key:"purpose",label:"Purpose"},{key:"category",label:"Category"},
    {key:"vendor",label:"Vendor"},{key:"expense",label:"Expense (₹)",type:"money",sum:true},{key:"paid",label:"Paid (₹)",type:"money",sum:true},{key:"due",label:"Due (₹)",type:"money",sum:true},{key:"status",label:"Status"}
  ];
  const project=r=>({activity:name(r.activity_id),date:r.expense_date,purpose:r.purpose,category:r.category||"Other",vendor:r.paid_to,expense:cents(r.expense_amount)/100,paid:cents(r.amount_paid)/100,due:(cents(r.expense_amount)-cents(r.amount_paid))/100,status:statuses[r.status]||r.status});
  const report=window.SRMDCReportEngine?.mount("vrExpenses",{id:"expenses",title:"Expense Register Report",resetIds:["veSearch","veCategory","veFrom","veTo","veStatus","veActivity"],cols:reportColumns},render);
  function render(){
    const scoped=rows.filter(r=>!selected||r.activity_id===selected);
    const active=scoped.filter(r=>r.status!=="cancelled");
    const total=active.reduce((s,r)=>s+cents(r.expense_amount),0),paid=active.reduce((s,r)=>s+cents(r.amount_paid),0);
    for(const [id,v] of [["veTotal",total],["vePaid",paid],["veDue",total-paid]])el(id).textContent=ready?money(v):"—";
    const activity=activities.find(a=>a.id===selected);
    const budget=activity?.estimated_budget==null?null:cents(activity.estimated_budget);
    el("veBudget").textContent=ready&&budget!==null?money(budget):"—";
    el("veRemaining").textContent=ready&&budget!==null?money(budget-total):"—";
    el("veUtilization").textContent=ready&&budget>0?(total/budget*100).toFixed(1)+"%":"—";
    const breakdown=el("veBreakdown");breakdown.replaceChildren();
    const groups=new Map();
    for(const r of active){const key=r.category||"Other",t=groups.get(key)||{total:0,paid:0};t.total+=cents(r.expense_amount);t.paid+=cents(r.amount_paid);groups.set(key,t);}
    for(const [key,t] of [...groups].sort((a,b)=>b[1].total-a[1].total)){
      const tr=breakdown.insertRow();for(const value of [key,money(t.total),money(t.paid),money(t.total-t.paid)])tr.insertCell().textContent=value;
    }
    if(!groups.size){const td=breakdown.insertRow().insertCell();td.colSpan=4;td.textContent=ready?"No active expenses.":"Loading…";}
    const q=el("veSearch").value.trim().toLowerCase(), cat=el("veCategory").value, from=el("veFrom").value,to=el("veTo").value, status=el("veStatus").value;
    let filtered=scoped.filter(r=>(r.status==="cancelled")===trash && (!cat||r.category===cat) && (!from||r.expense_date&&r.expense_date>=from) && (!to||r.expense_date&&r.expense_date<=to) && (trash||!status||(status==="unpaid"?cents(r.expense_amount)>cents(r.amount_paid):status==="has_payment"?cents(r.amount_paid)>0:r.status===status)) && [r.purpose,r.paid_to,name(r.activity_id)].some(v=>String(v||"").toLowerCase().includes(q)));
    if(report)filtered=report.filter(filtered,project);
    report?.update(filtered.map(project),ready&&!busy&&current()===village,trash,window.SRMDCVillageAdmin?.getCurrentVillage()?.name_telugu||window.SRMDCVillageAdmin?.getCurrentVillage()?.name||"");
    const body=el("veRows");body.replaceChildren();
    for(const r of filtered){
      const tr=body.insertRow();
      for(const v of [name(r.activity_id),r.expense_date?r.expense_date.split("-").reverse().join("/"):"—",r.purpose,r.category||"Other",r.paid_to||"—",money(cents(r.expense_amount)),money(cents(r.amount_paid)),money(cents(r.expense_amount)-cents(r.amount_paid)),statuses[r.status]||r.status])tr.insertCell().textContent=v;
      const td=tr.insertCell();
      const action=(label,fn,disabled=false)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.disabled=busy||!ready||disabled;b.addEventListener("click",fn);td.append(b);};
      if(r.status==="cancelled")action("Restore",()=>cancel(r,false));
      else {action("Edit",()=>open(r));action("Delete",()=>cancel(r,true));td.lastChild.className="va-activity-delete";}
    }
    if(!filtered.length){const td=body.insertRow().insertCell();td.colSpan=10;td.textContent=ready?"No matching expenses.":"Expenses not loaded.";}
    el("veCount").textContent=ready?filtered.length+" records · Summary shows all non-cancelled expenses for the selected activity.":"";
  }
  async function fetchAll(table,columns,id){
    const result=[];
    for(let offset=0;;offset+=500){
      const {data,error}=await client().from(table).select(columns).eq("village_id",id).order("id").range(offset,offset+499);
      if(error)throw error;result.push(...data);if(data.length<500)return result;
    }
  }
  async function load(id, requestedActivity){
    if(busy&&id===village)return;
    const token=++generation;
    if(village!==id){close();selected="";} if(requestedActivity!==undefined){selectActivity(requestedActivity);selected=requestedActivity||"";for(const key of ["veSearch","veCategory","veFrom","veTo","veStatus"])el(key).value="";} village=id;ready=false;rows=[];activities=[];controls();render();
    if(!id||!client()){msg("Select a village first.");return;}
    msg("Loading expenses...");
    try{
      const [a,r]=await Promise.all([fetchAll("village_activities","id,name,name_telugu,status,deleted_at,estimated_budget",id),fetchAll("village_expenses","id,activity_id,expense_date,purpose,category,paid_to,payment_mode,expense_amount,amount_paid,status,notes,updated_at",id)]);
      if(token!==generation)return;
      activities=a;rows=r.sort((a,b)=>(b.expense_date||"").localeCompare(a.expense_date||""));ready=true;selectors();msg("Expenses loaded.");
    }catch(e){if(token!==generation)return;msg("Unable to load expenses: "+e.message);}
    controls();render();
  }
  function open(r){
    if(busy||!ready||current()!==village)return;
    close();editing=r||null;
    const node=field("activity_id");node.replaceChildren();option(node,"","Select activity");
    for(const a of activities.filter(a=>eligible(a)||a.id===r?.activity_id))option(node,a.id,name(a.id));
    node.value=r?.activity_id||selected; node.disabled=false;
    for(const k of ["expense_date","purpose","category","paid_to","payment_mode","expense_amount","amount_paid","notes"])field(k).value=r?.[k]??(k==="amount_paid"?"0":k==="category"?"Other":"");
    el("veTitle").textContent=r?"Edit Expense":"New Expense";form.hidden=false;
  }
  async function write(payload,r,success){
    const id=village;busy=true;controls();render();
    try{
      const table=client().from("village_expenses");
      const query=r?table.update(payload).eq("id",r.id).eq("village_id",id).eq("updated_at",r.updated_at):table.insert({...payload,village_id:id});
      const {data,error}=await query.select("id").single();
      if(error||!data)throw error||new Error("Record changed; refresh and retry.");
      if(current()===id&&village===id){close();busy=false;await load(id);if(ready&&village===id)msg(success);window.SRMDCVillageAdmin?.refreshOverview();}
    }catch(e){if(village===id)msg("Unable to save: "+e.message);}
    finally{busy=false;controls();render();}
  }
  form.addEventListener("submit",e=>{
    e.preventDefault();if(busy||!ready||current()!==village)return;
    const val=k=>field(k).value.trim();
    const amount=cents(val("expense_amount")),paid=cents(val("amount_paid"));
    if(!val("purpose")||!val("expense_date")||!activities.some(a=>a.id===val("activity_id")&&(eligible(a)||a.id===editing?.activity_id))||!Number.isSafeInteger(amount)||!Number.isSafeInteger(paid)||amount<=0||paid<0||paid>amount){msg("Enter valid details. Paid amount must be between zero and the expense amount.");return;}
    if(paid>0&&!val("payment_mode")){msg("Select payment mode.");return;}
    if(editing && (paid!==cents(editing.amount_paid)||amount!==cents(editing.expense_amount)||val("activity_id")!==editing.activity_id) && !window.confirm("Update financial details? Totals will change; previous values remain in audit history."))return;
    write({activity_id:val("activity_id"),expense_date:val("expense_date"),purpose:val("purpose"),category:val("category"),paid_to:val("paid_to")||null,payment_mode:val("payment_mode")||null,expense_amount:amount/100,amount_paid:paid/100,status:paid===0?"pending":paid===amount?"paid":"part_paid",notes:val("notes")||null},editing,"Expense saved.");
  });
  function cancel(r,remove){
    if(busy||!ready||current()!==village)return;
    if(window.confirm(remove?"Move this expense to the Recycle Bin? It will be excluded from active totals; payment details will be retained. This does not refund money.":"Restore this expense and include it in active totals?"))write({status:remove?"cancelled":"pending"},r,remove?"Expense moved to Recycle Bin.":"Expense restored.");
  }
  function selectActivity(id){selected=id||"";close();trash=false;el("veLive").setAttribute("aria-pressed","true");el("veTrash").setAttribute("aria-pressed","false");if(ready)selectors();render();}
  el("veActivity").addEventListener("change",()=>{selected=el("veActivity").value;close();render();});
  el("veNew").addEventListener("click",()=>open(null));el("veCancel").addEventListener("click",close);
  for(const id of ["veSearch","veCategory","veFrom","veTo","veStatus"])el(id).addEventListener("input",render);
  for(const [id,value] of [["veLive",false],["veTrash",true]])el(id).addEventListener("click",()=>{trash=value;el("veLive").setAttribute("aria-pressed",String(!value));el("veTrash").setAttribute("aria-pressed",String(value));render();});
  window.SRMDCExpensesAdmin={load,selectActivity,openSource(scope={}){report?.openSource();for(const [id,v] of [["veFrom",scope.from],["veTo",scope.to],["veStatus",scope.status]])el(id).value=v||"";render();},openRecord(id){const r=rows.find(x=>x.id===id);if(!r||r.status==="cancelled"||!ready||busy||current()!==village)return false;open(r);return true;}};controls();render();
})();
