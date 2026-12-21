(() => {
  "use strict";
  const engine=window.SRMDCReportEngine;if(!engine)return;
  const cols=[
    {key:"name",label:"Donor",width:2.9},{key:"residence",label:"Residence",width:1.35},{key:"category",label:"Category"},{key:"purpose",label:"Donation details",width:3.4},
    {key:"start",label:"Pledged date",type:"date"},{key:"receivedDate",label:"Received date",type:"date"},
    {key:"pledged",label:"Pledged cash (₹)",type:"money",sum:true,compact:true,width:1.6},{key:"received",label:"Received cash (₹)",type:"money",sum:true,compact:true,width:1.6},{key:"due",label:"Due (₹)",type:"money",sum:true,compact:true,width:1.6},
    {key:"quantity",label:"Pledged quantity"},{key:"receivedQuantity",label:"Received quantity"},{key:"status",label:"Status"}
  ];
  const cats={land:"Land",cash:"Cash",materials:"Materials",gold_silver:"Gold & silver",idols:"Idols",equipment:"Equipment",food:"Food",labour:"Labour",services:"Services",other:"Other"};
  const search={label:"Donor / residence / details",mode:"search",keys:["name","residence","purpose"]};
  const dateFilters=[{key:"receivedDate",label:"Received date from (last receipt)",type:"date",mode:"from"},{key:"receivedDate",label:"Received date to (last receipt)",type:"date",mode:"to"}];
  const status={key:"status",label:"Receipt status",options:[["Pending","Pending"],["Part Payment","Partially received"],["Received","Fully received"]]};
  const amt=["pledged","received","due"].flatMap((key,i)=>["min","max"].map(mode=>({key,label:(mode==="min"?"Min ":"Max ")+["pledged","received","outstanding"][i]+" cash (₹)",type:"number",mode})));
  let combined,payments;
  function refresh(){
    const admin=window.SRMDCVillageAdmin,v=admin?.getCurrentVillage(),cash=admin?.donorReportSource?.(),name=v?.name_telugu||v?.name||"";
    let non=null;try{if(v)non=window.SRMDCNonMonetary?.reportRows(v.id)||null;}catch{}
    const live=(cash?.rows||[]).filter(r=>!r.is_cancelled);
    const cashRows=live.map(r=>({name:r.donor_name,residence:r.residence,category:"Cash",start:r.commitment_date,receivedDate:r.last_payment_date,pledged:r.committed,received:r.received,due:r.pending,status:r.calculated_status,purpose:""}));
    const other=(non||[]).map(r=>({name:r.donor_name,category:cats[r.category]||"Other",purpose:r.description,start:r.donation_date,receivedDate:r.received_date,quantity:r.quantity+" "+r.unit,receivedQuantity:r.received_quantity+" "+r.unit,status:Number(r.received_quantity)===Number(r.quantity)?"Received":Number(r.received_quantity)>0?"Part Payment":"Pending"}));
    const all=[...other.filter(r=>r.category==="Land"),...cashRows,...other.filter(r=>r.category!=="Land")];
    combined?.update(combined.filter(all,x=>x),!!cash&&!!non,false,name);
    const byId=new Map(live.map(r=>[r.id,r]));
    const paymentRows=(cash?.payments||[]).filter(p=>byId.has(p.commitment_id)).map(p=>({name:byId.get(p.commitment_id).donor_name,residence:byId.get(p.commitment_id).residence,start:p.payment_date,amount:Number(p.amount),receiptSource:p.receipt_source,receiptNumber:p.paper_receipt_number||p.receipt_number}));
    payments?.update(payments.filter(paymentRows,x=>x),!!cash,false,name);
  }
  combined=engine.mount("vrDonorCombined",{id:"donations",title:"Donation Register Report",cols,categories:{...cats,allOther:"All other donations"},categoryMatch:(r,k)=>k==="allOther"?r.category!=="Land"&&r.category!=="Cash":r.category===cats[k],sections:[
    {title:{en:"Land donations",te:"భూమి విరాళాలు"},match:g=>g===0,keys:["name","purpose","start","receivedDate","quantity","receivedQuantity","status"],totals:false},
    {title:{en:"Cash donations",te:"నగదు విరాళాలు"},match:g=>g===1,keys:["name","residence","start","receivedDate","pledged","received","due","status"],totals:true},
    {title:{en:"Other donations",te:"ఇతర విరాళాలు"},match:g=>g===2,keys:["name","category","purpose","start","receivedDate","quantity","receivedQuantity","status"],totals:false}
  ],dateFilter:true,dateLabel:"Pledged date",filters:[search,status,...dateFilters,...amt],groupOrder:r=>r.category==="Land"?0:r.category==="Cash"?1:2},refresh);
  payments=engine.mount("vrDonorPayments",{id:"donation-payments",title:"Donation Payment History",cols:[{key:"name",label:"Donor",width:2.9},{key:"residence",label:"Residence",width:1.35},{key:"start",label:"Payment date",type:"date"},{key:"amount",label:"Payment (₹)",type:"money",sum:true,compact:true,width:1.6},{key:"receiptSource",label:"Receipt source"},{key:"receiptNumber",label:"Receipt number"}],dateFilter:true,dateLabel:"Payment date",filters:[search]},refresh);
  const note=document.createElement("p");note.textContent="Independent report filters. Land → Cash → Other; cash totals exclude non-monetary quantities. Received date means last recorded receipt. Use Payment history for actual date-wise collections. Recycle Bin records are excluded.";
  document.getElementById("vrDonorCombined")?.prepend(note);
  window.SRMDCDonorReports={refresh,openPayments:scope=>payments?.openSource(scope)};refresh();
})();
