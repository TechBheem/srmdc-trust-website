(() => {
  "use strict";
  const el=id=>document.getElementById(id), form=el("veForm");
  if(!form)return;
  const get=k=>form.elements.namedItem(k);
  const value=k=>get(k).value.trim();
  const msg=s=>el("veAssistMessage").textContent=s;
  const money=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n);
  let url=null;
  function clearPhoto(){
    if(url)URL.revokeObjectURL(url);
    url=null;el("veBillFile").value="";el("veBillImage").removeAttribute("src");el("veBillPdf").removeAttribute("href");el("veBillPreview").hidden=true;el("veBillImage").hidden=true;el("veBillPdf").hidden=true;
  }
  el("veBillFile").addEventListener("change",()=>{
    const f=el("veBillFile").files[0];
    if(url)URL.revokeObjectURL(url);url=null;
    el("veBillPreview").hidden=true;el("veBillImage").hidden=true;el("veBillPdf").hidden=true;
    if(!f)return;
    if(!["image/jpeg","image/png","image/webp","application/pdf"].includes(f.type)||f.size>10*1024*1024){clearPhoto();msg("Choose a JPG, PNG, WEBP or PDF up to 10 MB.");return;}
    url=URL.createObjectURL(f);el("veBillPreview").hidden=false;
    if(f.type==="application/pdf"){el("veBillPdf").href=url;el("veBillPdf").hidden=false;}
    else{el("veBillImage").src=url;el("veBillImage").hidden=false;}
    msg("Bill preview ready. File remains on this device; it is not uploaded or saved.");
  });
  el("veClearBill").addEventListener("click",()=>{clearPhoto();msg("Preview removed.");});
  function items(){
    return [...el("veBillItems").children].map(row=>{
      const [name,qty,rate]=row.querySelectorAll("input");
      const q=Number(qty.value),r=Number(rate.value),description=name.value.trim();
      return {description,q,r,valid:!!description&&qty.value!==""&&rate.value!==""&&Number.isFinite(q)&&Number.isFinite(r)&&q>0&&r>=0&&Number.isSafeInteger(Math.round(q*r*100))&&Math.round(q*r*100)<=99999999999999,total:Math.round(q*r*100)/100};
    });
  }
  function total(){const a=items();return a.reduce((s,i)=>s+(i.valid?Math.round(i.total*100):0),0)/100;}
  function update(){el("veBillTotal").textContent=money(total());}
  function add(){
    if(el("veBillItems").children.length>=40){msg("Maximum 40 items per draft.");return;}
    const row=document.createElement("div");row.className="ve-bill-item";
    for(const [label,type,preset] of [["Item / వస్తువు","text",""],["Quantity","number","1"],["Unit price (₹)","number",""]]){
      const l=document.createElement("label"),i=document.createElement("input");l.textContent=label;i.type=type;i.value=preset;
      if(type==="number"){i.min=label==="Quantity"?"0.001":"0";i.step="any";}else{i.maxLength=200;}
      i.addEventListener("input",update);l.append(i);row.append(l);
    }
    const b=document.createElement("button");b.type="button";b.textContent="Remove";b.addEventListener("click",()=>{row.remove();update();});row.append(b);el("veBillItems").append(row);update();
  }
  el("veAddBillItem").addEventListener("click",add);
  el("veUseBillTotal").addEventListener("click",()=>{
    const a=items(),sum=total();
    if(!a.length||a.some(i=>!i.valid)||sum<=0||sum>999999999999.99){msg("Complete valid bill items before applying the total.");return;}
    if(value("expense_amount")&&Number(value("expense_amount"))!==sum&&!confirm("Replace existing expense amount with the item total?"))return;
    get("expense_amount").value=sum.toFixed(2);msg("Item total applied. Prepare notes to include item details before saving.");
  });
  function notes(te){
    const a=items(),amount=Number(value("expense_amount")),paidText=value("amount_paid"),paid=Number(paidText);
    if(!value("purpose")||!value("expense_amount")||!Number.isFinite(amount)||amount<=0||a.some(i=>!i.valid)){msg("Enter purpose, valid amount and complete any bill items first.");return;}
    if(a.length&&Math.round(total()*100)!==Math.round(amount*100)){msg("Item total differs from expense amount. Reconcile before preparing notes.");return;}
    if(paidText!==""&&(!Number.isFinite(paid)||paid<0||paid>amount)){msg("Check paid amount first.");return;}
    const lines=[te?"ఖర్చు వివరాలు: "+value("purpose"):"Expense purpose: "+value("purpose")];
    if(value("expense_date"))lines.push((te?"తేదీ: ":"Date: ")+value("expense_date"));
    if(value("paid_to"))lines.push((te?"సరఫరాదారు / స్వీకర్త: ":"Vendor / recipient: ")+value("paid_to"));
    for(const i of a)lines.push(i.description+" — "+i.q+" × "+money(i.r)+" = "+money(i.total));
    lines.push((te?"మొత్తం ఖర్చు: ":"Total expense: ")+money(amount));
    if(paidText!=="")lines.push((te?"నమోదు చేసిన చెల్లింపు: ":"Recorded payment: ")+money(paid),(te?"చెల్లించవలసిన మొత్తం: ":"Outstanding: ")+money(amount-paid));
    if(value("payment_mode"))lines.push((te?"చెల్లింపు విధానం: ":"Payment mode: ")+value("payment_mode"));
    const result=lines.join("\n");
    if(result.length>4000){msg("Notes exceed 4000 characters. Shorten item descriptions.");return;}
    if(value("notes")&&!confirm("Replace existing notes with this draft?"))return;
    get("notes").value=result;msg("Draft notes prepared. Check details before saving.");
  }
  el("veNotesTe").addEventListener("click",()=>notes(true));el("veNotesEn").addEventListener("click",()=>notes(false));
  el("veVoucher").addEventListener("click",()=>{
    const amount=Number(value("expense_amount")),paid=Number(value("amount_paid")),a=items();
    if(!value("purpose")||!value("expense_date")||!value("expense_amount")||!Number.isFinite(amount)||amount<=0||value("amount_paid")===""||!Number.isFinite(paid)||paid<0||paid>amount||a.some(i=>!i.valid)||a.length&&Math.round(total()*100)!==Math.round(amount*100)){msg("Enter and reconcile all voucher details before printing.");return;}
    const w=window.open("","_blank");if(!w){msg("Allow pop-ups to print the voucher.");return;}
    const d=w.document;d.title="SRMDC Draft Expense Voucher";const body=d.body;body.style.cssText="font:16px Noto Sans Telugu, Nirmala UI, Arial,sans-serif;max-width:720px;margin:30px auto;padding:20px;color:#173f31";
    const line=(tag,t)=>{const e=d.createElement(tag);e.textContent=t;body.append(e);};
    line("h2","శ్రీ రామ మందిర దేవస్థాన చారిటబుల్ ట్రస్ట్");line("h3","అంతర్గత ఖర్చు వోచర్ — DRAFT / ధృవీకరించని ముసాయిదా");
    line("p","Internal draft only — not a supplier invoice or proof of payment.");
    for(const [label,v] of [["కార్యక్రమం",get("activity_id").selectedOptions[0]?.textContent],["తేదీ",value("expense_date")],["వివరాలు",value("purpose")],["స్వీకర్త",value("paid_to")],["చెల్లింపు విధానం",value("payment_mode")]])if(v)line("p",label+": "+v);
    for(const i of a)line("p",i.description+" — "+i.q+" × "+money(i.r)+" = "+money(i.total));
    line("h3","మొత్తం ఖర్చు: "+money(amount));line("p","నమోదు చేసిన చెల్లింపు: "+money(paid));line("p","బాకీ: "+money(amount-paid));line("p",value("notes"));line("p","స్వీకర్త సంతకం: __________________     నిర్వాహకుని సంతకం: __________________");
    const b=d.createElement("button");b.textContent="Print / Save PDF";b.addEventListener("click",()=>w.print());body.append(b);const style=d.createElement("style");style.textContent="@media print{button{display:none}body{margin:0!important;padding:0!important}}";d.head.append(style);
  });
  window.SRMDCExpenseBill={reset(){clearPhoto();el("veBillItems").replaceChildren();el("veManualBill").open=false;update();msg("");}};
})();
