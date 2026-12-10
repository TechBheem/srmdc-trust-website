(() => {
  "use strict";
  const engine=window.SRMDCReportEngine;if(!engine)return;
  const el=id=>document.getElementById(id),selector=el("vrTempleAccountSelect");
  const num=v=>Number.isFinite(Number(v))?Number(v):0;
  const money=(key,label)=>({key,label,type:"money",sum:true,compact:true,width:1.55});
  const cols=[{key:"name",label:"Account holder",width:2.7},{key:"residence",label:"Residence"},{key:"start",label:"Taken date",type:"date"},money("principal","Principal (₹)"),{key:"rate",label:"Monthly rate (%)",type:"percent"},money("interest","Interest due (₹)"),money("repaid","Principal repaid (₹)"),money("interestReceived","Interest received (₹)"),money("paid","Total paid (₹)"),money("due","Total due today (₹)"),{key:"status",label:"Status"}];
  const types={principal_given:"Principal Given",principal_repayment:"Principal Repayment",interest_received:"Interest Received",final_settlement:"Final Settlement",opening_balance:"Opening Balance",deposit:"Deposit",expense:"Expense",adjustment:"Adjustment"};
  const inTypes=new Set(["opening_balance","deposit","principal_repayment","interest_received","final_settlement"]),outTypes=new Set(["principal_given","expense"]);
  const search={label:"Search name / residence",mode:"search",keys:["name","residence"]};
  const status={key:"status",label:"Account status",options:["Pending","Partially Paid","Final Settled"].map(x=>[x,x])};
  const amounts=["principal","due"].flatMap(key=>["min","max"].map(mode=>({key,mode,type:"number",label:(mode==="min"?"Min ":"Max ")+(key==="principal"?"principal":"total due")+" (₹)"})));
  let accounts,ledger,lastVillage;
  function refresh(){
    const admin=window.SRMDCVillageAdmin,v=admin?.getCurrentVillage(),source=admin?.templeReportSource?.(),vname=v?.name_telugu||v?.name||"";
    const rows=source?.rows||[],tx=source?.transactions||[];
    if(selector&&(!source&&lastVillage===v?.id)){selector.disabled=true;}else if(selector){const previous=lastVillage===v?.id?selector.value:"";selector.replaceChildren(new Option("All accounts / fund entries",""));selector.add(new Option("Fund entries without account","__fund__"));for(const r of rows)selector.add(new Option([r.person_name,r.residence,r.taken_date].filter(Boolean).join(" · "),r.id));selector.value=[...selector.options].some(o=>o.value===previous)?previous:"";selector.disabled=!source;lastVillage=v?.id;}
    const map=new Map(rows.map(r=>[r.id,r]));
    const accountRows=rows.map(r=>({name:r.person_name,residence:r.residence,start:r.taken_date,principal:num(r.principal),rate:num(r.monthly_interest_rate),interest:r.isFinalSettled?null:num(r.calculatedInterest),repaid:num(r.principalRepaid),interestReceived:num(r.interestReceived),paid:num(r.totalPaid),due:num(r.liveTotalDue),status:r.statusLabel}));
    accounts?.update(accounts.filter(accountRows,x=>x),!!source,false,vname);
    const selected=selector?.value||"";
    const ledgerRows=tx.filter(t=>!selected||(selected==="__fund__"?!t.account_id:String(t.account_id)===selected)).map(t=>({name:map.get(t.account_id)?.person_name||(t.account_id?"Unknown account":"Fund entry"),residence:map.get(t.account_id)?.residence,start:t.transaction_date,category:types[t.transaction_type]||t.transaction_type,amount:num(t.amount),cashIn:inTypes.has(t.transaction_type)?num(t.amount):0,cashOut:outTypes.has(t.transaction_type)?num(t.amount):0,mode:t.payment_mode||""}));
    ledger?.update(ledger.filter(ledgerRows,x=>x),!!source,false,vname);
    const info=el("vrTempleReportInfo");if(info)info.textContent=source?"Reports use the existing live account calculations. Available ledger cash (all transactions): "+new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(source.available)+". Date filters on accounts use taken date, not an historical interest cutoff.":"Wait for Temple Fund records to load.";
  }
  accounts=engine.mount("vrTempleAccounts",{id:"temple-accounts",title:"Temple Fund Account Report",cols,dateFilter:true,dateLabel:"Taken date",filters:[search,status,...amounts]},refresh);
  ledger=engine.mount("vrTempleTransactions",{id:"temple-transactions",title:"Temple Fund Transaction Statement",cols:[{key:"name",label:"Account holder"},{key:"start",label:"Transaction date",type:"date"},{key:"category",label:"Transaction type",width:2},{key:"mode",label:"Payment mode"},money("amount","Amount (₹)"),money("cashIn","Cash in (₹)"),money("cashOut","Cash out (₹)")],categories:types,dateFilter:true,dateLabel:"Transaction date",filters:[search],resetIds:["vrTempleAccountSelect"]},refresh);
  const info=document.createElement("p");info.id="vrTempleReportInfo";el("vrTempleAccounts")?.prepend(info);
  const note=document.createElement("p");note.textContent="Transaction amounts are gross; cash in/out follow the existing ledger rules. Adjustments are excluded from cash movements. Filtered cash movement is not the available balance. Private notes, references and document links are excluded.";el("vrTempleTransactions")?.prepend(note);
  selector?.addEventListener("change",refresh);window.SRMDCTempleReports={refresh,openLedger(){if(selector)selector.value="";ledger?.openSource();}};refresh();
})();
