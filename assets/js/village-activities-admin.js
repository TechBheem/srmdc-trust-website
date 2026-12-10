(() => {
  "use strict";
  const el = id => document.getElementById(id);
  const form = el("vaActivityForm");
  if (!form) return;
  const rowsNode = el("vaActivityRows");
  const message = text => { el("vaActivityMessage").textContent = text; };
  const statuses = {planned:"Planned",active:"In progress",completed:"Completed",on_hold:"On hold",cancelled:"Cancelled"};
  const categories = {construction:"Construction",festival:"Festival",development:"Village development",charity:"Charity",education:"Education",health:"Health",other:"Other"};
  const money = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n/100);
  const cents = n => Math.round(Number(n || 0)*100);
  let expenseTotals = new Map();
  let trash = false;
  let villageId = null, rows = [], editing = null, generation = 0, busy = false, ready = false;
  const client = () => window.srmdcSupabase;
  const current = () => window.SRMDCVillageAdmin?.getCurrentVillage()?.id;
  function controls() {
    el("vaActivityNew").disabled = busy || !ready || !villageId;
    for (const node of form.elements) node.disabled = busy;
  }
  function close() {
    form.hidden = true;
    form.reset();
    editing = null;
  }
  function open(row) {
    if (busy || !ready || current() !== villageId || row?.deleted_at) return;
    form.reset();
    editing = row?.id || null;
    el("vaActivityFormTitle").textContent = editing ? "Edit Activity" : "New Activity";
    for (const key of ["name","name_telugu","activity_date","end_date","estimated_budget","progress_percent","category","description","status"]) {
      form.elements.namedItem(key).value = row?.[key] ?? ({status:"planned",category:"other",progress_percent:0}[key] ?? "");
    }
    form.elements.namedItem("is_published").checked = row?.is_published === true;
    form.hidden = false;
    form.elements.namedItem("name").focus();
  }
  const reportColumns = [
    {key:"name",label:"Activity"},{key:"category",label:"Category"},{key:"start",label:"Start date",type:"date"},{key:"end",label:"End date",type:"date"},
    {key:"progress",label:"Progress (%)",type:"percent"},{key:"budget",label:"Budget (₹)",type:"money",sum:true},{key:"expense",label:"Expenses (₹)",type:"money",sum:true},
    {key:"paid",label:"Paid (₹)",type:"money",sum:true},{key:"due",label:"Due (₹)",type:"money",sum:true},{key:"status",label:"Status"},{key:"visibility",label:"Visibility"}
  ];
  function project(r) {
    const t=expenseTotals.get(r.id)||{total:0,paid:0};
    return {name:r.name_telugu?r.name_telugu+" / "+r.name:r.name,category:categories[r.category]||"Other",start:r.activity_date,end:r.end_date,progress:Number(r.progress_percent),budget:r.estimated_budget==null?null:cents(r.estimated_budget)/100,expense:t.total/100,paid:t.paid/100,due:(t.total-t.paid)/100,status:statuses[r.status]||r.status,visibility:r.deleted_at?"Deleted":r.is_published?"Published":"Draft"};
  }
  const report=window.SRMDCReportEngine?.mount("vrActivities",{id:"activities",title:"Activity Management Report",resetIds:["vaActivitySearch","vaActivityFilter"],cols:reportColumns,categories,dateFilter:true},render);
  function render() {
    rowsNode.replaceChildren();
    const summary = el("vaPlanningSummary");
    summary.replaceChildren();
    const live = rows.filter(r=>!r.deleted_at && r.status!=="cancelled");
    const actual = live.reduce((sum,r)=>sum+(expenseTotals.get(r.id)?.total||0),0);
    for (const [label,value] of [["Activities",live.length],["In progress",live.filter(r=>r.status==="active").length],["Planned budgets",money(live.reduce((sum,r)=>sum+cents(r.estimated_budget),0))],["Recorded expenses",money(actual)]]) {
      const card=document.createElement("div"), title=document.createElement("small"), number=document.createElement("strong");
      title.textContent=label;number.textContent=ready?value:"—";card.append(title,number);summary.append(card);
    }
    const search = el("vaActivitySearch").value.trim().toLowerCase();
    const filter = el("vaActivityFilter").value;
    let visible = rows.filter(r => Boolean(r.deleted_at) === trash && (!filter || filter === r.status) &&
      [r.name,r.name_telugu].some(n => String(n || "").toLowerCase().includes(search)));
    if(report)visible=report.filter(visible,project);
    report?.update(visible.map(project),ready&&!busy&&current()===villageId,trash,window.SRMDCVillageAdmin?.getCurrentVillage()?.name_telugu||window.SRMDCVillageAdmin?.getCurrentVillage()?.name||"");
    for (const row of visible) {
      const tr = document.createElement("tr");
      for (const value of [row.name_telugu ? row.name_telugu + " / " + row.name : row.name,
        [row.activity_date,row.end_date].filter(Boolean).map(v=>v.split("-").reverse().join("/")).join(" → ") || "—",
        (categories[row.category]||"Other")+" · "+row.progress_percent+"% · Budget: "+(row.estimated_budget==null?"Not set":money(cents(row.estimated_budget))),
        "Total: "+money(expenseTotals.get(row.id)?.total||0)+" · Paid: "+money(expenseTotals.get(row.id)?.paid||0)+" · Due: "+money((expenseTotals.get(row.id)?.total||0)-(expenseTotals.get(row.id)?.paid||0)), statuses[row.status] || row.status, row.deleted_at ? "Deleted" : row.is_published ? "Published" : "Draft"]) {
        const td = document.createElement("td");
        td.textContent = value;
        tr.append(td);
      }
      const td = document.createElement("td");
      const action = (label, handler, className) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.disabled = busy || !ready;
        button.className = className || "";
        button.addEventListener("click", handler);
        td.append(button);
      };
      if (row.deleted_at) {
        action("Restore", () => changeDeletion(row, false));
      } else {
        action("View Expenses", () => window.SRMDCVillageAdmin?.openExpenseActivity(row.id));
        action("Edit", () => open(row));
        action("Delete", () => changeDeletion(row, true), "va-activity-delete");
      }
      tr.append(td);
      rowsNode.append(tr);
    }
    if (!visible.length) {
      const tr = rowsNode.insertRow();
      const td = tr.insertCell();
      td.colSpan = 7;
      td.textContent = ready ? (trash ? "Recycle Bin is empty or no matching records." : "No matching activities.") : "Activities not loaded.";
    }
  }
  async function load(id) {
    if (id === villageId && busy) return;
    const token = ++generation;
    if (villageId !== id) close();
    villageId = id || null;
    ready = false;
    rows = []; expenseTotals = new Map();
    controls();
    render();
    if (!villageId || !client()) { message("Select a village first."); return; }
    message("Loading activities...");
    try {
      const all = [];
      for (let offset = 0;; offset += 500) {
        const {data,error} = await client().from("village_activities")
          .select("id,village_id,name,name_telugu,activity_date,description,status,is_published,deleted_at,category,end_date,estimated_budget,progress_percent")
          .eq("village_id",id).order("id").range(offset,offset+499);
        if (token !== generation) return;
        if (error) throw error;
        all.push(...(data || []));
        if (!data || data.length < 500) break;
      }
      const totals = new Map();
      for(let offset=0;;offset+=500) {
        const {data,error}=await client().from("village_expenses").select("id,activity_id,expense_amount,amount_paid,status").eq("village_id",id).order("id").range(offset,offset+499);
        if(token!==generation)return;
        if(error)throw error;
        for(const e of data||[]) if(e.status!=="cancelled") {
          const t=totals.get(e.activity_id)||{total:0,paid:0};
          t.total+=cents(e.expense_amount);t.paid+=cents(e.amount_paid);totals.set(e.activity_id,t);
        }
        if(!data||data.length<500)break;
      }
      expenseTotals=totals;
      rows = all.sort((a,b) => (b.activity_date || "").localeCompare(a.activity_date || "") || a.name.localeCompare(b.name));
      ready = true;
      message(rows.filter(r => !r.deleted_at).length + " activities · " + rows.filter(r => r.deleted_at).length + " deleted.");
    } catch (e) {
      if (token !== generation) return;
      message("Unable to load activities: " + e.message);
    }
    controls();
    render();
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (busy || !ready || !villageId || current() !== villageId) return;
    const id = villageId, recordId = editing;
    const value = key => form.elements.namedItem(key).value.trim();
    const payload = {village_id:id,name:value("name"),name_telugu:value("name_telugu") || null,
      activity_date:value("activity_date") || null,description:value("description") || null,
      category:value("category"),end_date:value("end_date")||null,
      estimated_budget:value("estimated_budget")===""?null:Number(value("estimated_budget")),
      progress_percent:Number(value("progress_percent")),
      status:value("status"),is_published:form.elements.namedItem("is_published").checked,
      updated_at:new Date().toISOString()};
    if (!payload.name || !Object.hasOwn(statuses,payload.status)) { message("Enter a valid activity name and status."); return; }
    if (!Object.hasOwn(categories,payload.category) || !Number.isInteger(payload.progress_percent) || payload.progress_percent<0 || payload.progress_percent>100 || (payload.estimated_budget!==null && (!Number.isFinite(payload.estimated_budget)||payload.estimated_budget<0)) || (payload.end_date && (!payload.activity_date || payload.end_date<payload.activity_date))) {message("Check category, dates, budget and progress.");return;}
    busy = true; controls(); render();
    try {
      const table = client().from("village_activities");
      const query = recordId ? table.update(payload).eq("id",recordId).eq("village_id",id).is("deleted_at",null) : table.insert(payload);
      const {data,error} = await query.select("id").single();
      if (error || !data) throw error || new Error("No saved record returned.");
      if (current() === id && villageId === id) {
        close();
        busy = false;
        await load(id);
        if (current() === id && villageId === id && ready) message("Activity saved successfully.");
      }
    } catch (e) {
      if (villageId === id) message("Unable to save activity: " + e.message);
    } finally {
      busy = false; controls(); render();
    }
  });
  async function changeDeletion(row, remove) {
    if (busy || !ready || current() !== villageId || !!row.deleted_at === remove) return;
    if (!window.confirm(remove ? "Move this activity to the Recycle Bin? Linked records will be retained." : "Restore this activity with its previous status and visibility?")) return;
    const id = villageId;
    busy = true; controls(); render();
    try {
      let query = client().from("village_activities")
        .update({deleted_at:remove ? new Date().toISOString() : null})
        .eq("id",row.id).eq("village_id",id);
      query = remove ? query.is("deleted_at",null) : query.eq("deleted_at",row.deleted_at);
      const {data,error} = await query.select("id").single();
      if (error || !data) throw error || new Error("Record changed. Reload and try again.");
      if (villageId === id && current() === id) {
        if (editing === row.id) close();
        busy = false;
        await load(id);
        if (villageId === id && ready) message(remove ? "Activity moved to Recycle Bin." : "Activity restored.");
      }
    } catch (e) {
      if (villageId === id) message("Unable to update activity: " + e.message);
    } finally { busy = false; controls(); render(); }
  }
  function setTrash(value) {
    trash = value;
    el("vaActivityLive").setAttribute("aria-pressed", String(!value));
    el("vaActivityTrash").setAttribute("aria-pressed", String(value));
    el("vaActivityFilter").value = "";
    el("vaActivitySearch").value = "";
    render();
  }
  el("vaActivityLive").addEventListener("click", () => setTrash(false));
  el("vaActivityTrash").addEventListener("click", () => setTrash(true));
  el("vaActivityNew").addEventListener("click", () => open(null));
  el("vaActivityCancel").addEventListener("click", close);
  el("vaActivitySearch").addEventListener("input", render);
  el("vaActivityFilter").addEventListener("change", render);
  window.SRMDCActivitiesAdmin = {load,openRecord(id){const r=rows.find(x=>x.id===id);if(!r||r.deleted_at||!ready||busy||current()!==villageId)return false;open(r);return true;}};
  controls();
  render();
})();
