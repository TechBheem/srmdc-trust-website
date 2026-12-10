(() => {
  "use strict";
  const el = (tag, text) => { const n=document.createElement(tag); if(text!==undefined)n.textContent=text; return n; };
  const money = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n);
  const date = s => s ? String(s).replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1") : "—";
  const today = () => new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",day:"2-digit",month:"2-digit",year:"numeric"}).format(new Date());
  const timestamp = () => today()+" "+new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",hour12:true}).format(new Date())+" IST";
  const te={Activity:"కార్యక్రమం",Category:"వర్గం","Start date":"ప్రారంభ తేదీ","End date":"ముగింపు తేదీ","Expense date":"ఖర్చు తేదీ","Progress (%)":"పురోగతి (%)","Budget (₹)":"బడ్జెట్ (₹)","Expenses (₹)":"ఖర్చులు (₹)","Expense (₹)":"ఖర్చు (₹)","Paid (₹)":"చెల్లించినది (₹)","Due (₹)":"బాకీ (₹)",Status:"స్థితి",Visibility:"ప్రచురణ",Purpose:"వివరం",Vendor:"విక్రేత",TOTAL:"మొత్తం",Planned:"ప్రణాళిక","In progress":"కొనసాగుతోంది",Completed:"పూర్తయింది","On hold":"నిలిపివేయబడింది",Cancelled:"రద్దు",Draft:"ముసాయిదా",Published:"ప్రచురితం",Pending:"చెల్లించాలి","Partially paid":"పాక్షిక చెల్లింపు",Paid:"చెల్లించబడింది",Construction:"నిర్మాణం",Festival:"ఉత్సవం",Other:"ఇతర",Materials:"సామగ్రి",Labour:"కూలీలు",Transport:"రవాణా",Pooja:"పూజ",Food:"ఆహారం",Electrical:"విద్యుత్",Water:"నీరు","Village development":"గ్రామ అభివృద్ధి",Charity:"దాతృత్వం",Education:"విద్య",Health:"ఆరోగ్యం","Activity Management Report":"కార్యక్రమ నిర్వహణ నివేదిక","Expense Register Report":"ఖర్చుల నమోదు నివేదిక"};
  Object.assign(te,{"Donor":"దాత పేరు","Residence":"నివాసం","Pledged date":"హామీ తేదీ","Received date":"అందిన తేదీ","Pledged cash (₹)":"హామీ మొత్తం (₹)","Received cash (₹)":"అందిన మొత్తం (₹)","Outstanding (₹)":"అందవలసిన మొత్తం (₹)","Pledged quantity":"హామీ పరిమాణం","Received quantity":"అందిన పరిమాణం","Donation details":"విరాళం వివరాలు","Donation Register Report":"విరాళాల నమోదు నివేదిక","Donation Payment History":"విరాళాల చెల్లింపు చరిత్ర","Payment date":"చెల్లింపు తేదీ","Payment (₹)":"చెల్లింపు (₹)","Cash":"నగదు","Land":"భూమి","Gold & silver":"బంగారం, వెండి","Idols":"విగ్రహాలు","Equipment":"పరికరాలు","Services":"సేవలు","Received":"పూర్తిగా అందినవి","Part Payment":"పాక్షికంగా అందినవి"});
  Object.assign(te,{"Temple Fund Account Report":"ఆలయ నిధి ఖాతాల నివేదిక","Temple Fund Transaction Statement":"ఆలయ నిధి లావాదేవీల నివేదిక","Account holder":"ఖాతాదారుని పేరు","Taken date":"తీసుకున్న తేదీ","Principal (₹)":"అసలు (₹)","Monthly rate (%)":"నెల వడ్డీ (%)","Interest due (₹)":"వడ్డీ బాకీ (₹)","Principal repaid (₹)":"తిరిగి చెల్లించిన అసలు (₹)","Interest received (₹)":"అందిన వడ్డీ (₹)","Total paid (₹)":"మొత్తం చెల్లింపు (₹)","Total due today (₹)":"నేటి మొత్తం బాకీ (₹)","Transaction date":"లావాదేవీ తేదీ","Transaction type":"లావాదేవీ రకం","Amount (₹)":"మొత్తం (₹)","Cash in (₹)":"జమ (₹)","Cash out (₹)":"ఖర్చు (₹)","Payment mode":"చెల్లింపు విధానం","Final Settled":"పూర్తి పరిష్కారం","Partially Paid":"పాక్షిక చెల్లింపు","Principal Given":"ఇచ్చిన అసలు","Principal Repayment":"అసలు తిరిగి చెల్లింపు","Interest Received":"అందిన వడ్డీ","Final Settlement":"తుది పరిష్కారం","Opening Balance":"ప్రారంభ నిల్వ","Deposit":"జమ","Expense":"ఖర్చు","Adjustment":"సర్దుబాటు"});
  Object.assign(te,{"Document register":"పత్రాల నివేదిక","Gallery events":"గ్యాలరీ కార్యక్రమాలు","Gallery media":"గ్యాలరీ మీడియా",Title:"శీర్షిక","Record date":"నమోదు తేదీ",Description:"వివరణ",Event:"కార్యక్రమం",Cover:"ముఖచిత్రం",Private:"ప్రైవేట్","Marked for publication":"ప్రచురణ కోసం గుర్తించబడింది",photo:"ఫోటో",video:"వీడియో"});
  const translate=(v,lang)=>lang==="te"&&Object.hasOwn(te,v)?te[v]:v;
  const weight=c=>c.width||({name:3,activity:2.6,purpose:2.5,vendor:1.5,category:1.2,visibility:.9,progress:.8,status:1.1}[c.key]||1.3);
  const localRows=(rows,cols,lang)=>rows.map(r=>Object.fromEntries(cols.map(c=>[c.key,["category","status","visibility"].includes(c.key)?translate(r[c.key],lang):r[c.key]])));

  const xml = v => String(v??"").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
  // Minimal standards-based, uncompressed ZIP writer for native Excel workbooks.
  function zip(files,mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") {
    const enc=new TextEncoder(), parts=[], central=[]; let offset=0, size=0;
    const bytes=n=>new Uint8Array(n), view=b=>new DataView(b.buffer);
    const crc=b=>{let n=0xffffffff;for(const x of b){n^=x;for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);}return (n^0xffffffff)>>>0;};
    for(const [path,value] of Object.entries(files)){
      const name=enc.encode(path), data=value instanceof Uint8Array?value:enc.encode(value), c=crc(data), h=bytes(30), d=view(h);
      d.setUint32(0,0x04034b50,true);d.setUint16(4,20,true);d.setUint16(12,33,true);d.setUint32(14,c,true);d.setUint32(18,data.length,true);d.setUint32(22,data.length,true);d.setUint16(26,name.length,true);
      const k=bytes(46), v=view(k);v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(14,33,true);v.setUint32(16,c,true);v.setUint32(20,data.length,true);v.setUint32(24,data.length,true);v.setUint16(28,name.length,true);v.setUint32(42,offset,true);
      parts.push(h,name,data);central.push(k,name);offset+=h.length+name.length+data.length;size+=k.length+name.length;
    }
    const end=bytes(22),d=view(end),count=Object.keys(files).length;d.setUint32(0,0x06054b50,true);d.setUint16(8,count,true);d.setUint16(10,count,true);d.setUint32(12,size,true);d.setUint32(16,offset,true);
    return new Blob([...parts,...central,end],{type:mime});
  }
  function workbook(matrix,cols=[],headerIndex=3) {
    const ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main", rel="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    const rows=matrix.map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>{const style=i===headerIndex||i===matrix.length-1?1:typeof v==="number"&&cols[j]?.type==="money"?2:0;return typeof v==="number"&&Number.isFinite(v)?'<c s="'+(i===matrix.length-1&&cols[j]?.type==="money"?3:style)+'"><v>'+v+'</v></c>':'<c s="'+style+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>';}).join("")+'</row>').join("");
    const widths=cols.length?'<cols>'+cols.map((c,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+Math.max(14,Math.min(48,Math.round(weight(c)*14)))+'" customWidth="1"/>').join("")+'</cols>':"";
    const styles='<styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF205840"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"><alignment wrapText="1" vertical="top"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1"><alignment wrapText="1"/></xf><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="1" fillId="2" borderId="0" xfId="0" applyNumberFormat="1" applyFill="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

    return zip({
      "[Content_Types].xml":'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
      "_rels/.rels":'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      "xl/workbook.xml":'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Report" sheetId="1" r:id="rId1"/></sheets></workbook>',
      "xl/_rels/workbook.xml.rels":'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+rel+'/styles" Target="styles.xml"/></Relationships>',
      "xl/styles.xml":styles,
      "xl/worksheets/sheet1.xml":'<worksheet xmlns="'+ns+'">'+widths+'<sheetData>'+rows+'</sheetData></worksheet>'
    });
  }
  const display=(v,c)=>v===null||v===undefined||v===""?"—":c.type==="money"?(c.compact?new Intl.NumberFormat("en-IN",{minimumFractionDigits:Number.isInteger(v)?0:2,maximumFractionDigits:2}).format(v):money(v)):c.type==="date"?date(v):c.type==="percent"?v+"%":String(v);
  const total=(rows,cols)=>cols.map((c,i)=>c.sum?rows.reduce((s,r)=>s+Math.round((Number(r[c.key])||0)*100),0)/100:i===0?"TOTAL":"");
  function download(blob,name){const a=el("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);}
  function offerDownloads(files,status){
    if(files.length===1){download(files[0].blob,files[0].name);status.textContent="Report downloaded.";return;}
    status.textContent="Download each numbered page: ";
    files.forEach((f,i)=>{const a=el("a","Page "+(i+1));a.href=URL.createObjectURL(f.blob);a.download=f.name;a.style.margin="0 8px";status.append(a);setTimeout(()=>URL.revokeObjectURL(a.href),600000);});
  }
  let library;
  function loadPDF(){return library ||= new Promise((resolve,reject)=>{if(window.html2pdf)return resolve();const s=el("script");s.src="../assets/js/vendor/html2pdf.bundle.min.js";s.onload=()=>window.html2pdf?resolve():reject(Error("PDF library unavailable"));s.onerror=()=>reject(Error("PDF library unavailable"));document.head.append(s);}).catch(e=>{library=null;throw e;});}
  function table(rows,cols,withTotals=true,grandRows=rows,lang="en"){
    const t=el("table");t.style.cssText="width:100%;border-collapse:collapse;table-layout:fixed;font:12px/1.35 'Nirmala UI','Noto Sans Telugu','Segoe UI',sans-serif;color:#173d30;letter-spacing:0";
    const cg=el("colgroup"),sumWeight=cols.reduce((n,c)=>n+weight(c),0);cols.forEach(c=>{const col=el("col");col.style.width=(100*weight(c)/sumWeight)+"%";cg.append(col);});t.append(cg);
    const add=(parent,values,heading)=>{const tr=parent.insertRow();values.forEach((v,i)=>{const c=el(heading?"th":"td",v);c.style.cssText="border:1px solid #d8d0b7;padding:4px;white-space:normal;word-break:normal;overflow-wrap:anywhere;letter-spacing:0;vertical-align:middle;line-height:1.35;"+(heading?"background:#f3ecd8;font-weight:bold;":"");if((!heading||parent.tagName==="TFOOT")&&["money","percent"].includes(cols[i].type)){c.style.textAlign="right";c.style.fontVariantNumeric="tabular-nums";}if(heading)c.style.fontSize="11px";tr.append(c);});};
    add(t.createTHead(),cols.map(c=>c.label),true);const b=t.createTBody();rows.forEach(r=>add(b,cols.map(c=>display(r[c.key],c)),false));
    if(withTotals&&cols.some(c=>c.sum))add(t.createTFoot(),total(grandRows,cols).map((v,i)=>v===""?"":i===0?translate(v,lang):display(v,cols[i])),true);return t;
  }
  function reportSections(data){
    if(!data.sections)return [{title:"",rows:data.rows,cols:data.cols,totals:true}];
    return data.sections.map(section=>({title:section.title[data.lang]||section.title.en,rows:data.rows.filter(r=>section.match(r._group)),cols:section.keys.map(k=>data.cols.find(c=>c.key===k)).filter(Boolean),totals:section.totals})).filter(s=>s.rows.length);
  }
  function reportPages(data){
    const sections=reportSections(data),limit=data.layout==="landscape"?14:20,pages=[];
    if(!data.sections){for(let i=0;i<data.rows.length;i+=data.layout==="landscape"?9:14)pages.push([{...sections[0],rows:data.rows.slice(i,i+(data.layout==="landscape"?9:14)),grandRows:data.rows,totals:i+(data.layout==="landscape"?9:14)>=data.rows.length}]);return pages;}
    let page=[],used=0;
    for(const s of sections){
      for(let i=0;i<s.rows.length;){
        const capacity=limit-used-2;
        if(capacity<1){pages.push(page);page=[];used=0;continue;}
        const chunk=s.rows.slice(i,i+capacity);i+=chunk.length;
        page.push({...s,rows:chunk,grandRows:s.rows,totals:s.totals&&i===s.rows.length});used+=chunk.length+2;
        if(i<s.rows.length){pages.push(page);page=[];used=0;}
      }
    }
    if(page.length)pages.push(page);return pages;
  }
  function appendSections(node,sections,lang){
    for(const section of sections){
      if(section.title){const h=el("h4",section.title);h.style.cssText="margin:8px 0 4px;padding:5px;background:#f3ecd8;color:#205840;font-size:14px";node.append(h);}
      node.append(table(section.rows,section.cols,section.totals,section.grandRows||section.rows,lang));
    }
  }
  function previewReport(node,data){node.replaceChildren();appendSections(node,reportSections(data),data.lang);}
  function packPages(sections,fits){
    const result=[];let page=[];
    for(const section of sections){
      let offset=0;
      while(offset<section.rows.length){
        const piece=n=>({...section,rows:section.rows.slice(offset,offset+n),grandRows:section.rows,totals:section.totals&&offset+n===section.rows.length});
        let low=1,high=section.rows.length-offset,best=0;
        while(low<=high){const n=Math.floor((low+high)/2);if(fits([...page,piece(n)])){best=n;low=n+1;}else high=n-1;}
        if(!best&&page.length){result.push(page);page=[];continue;}
        if(!best)best=1;
        page.push(piece(best));offset+=best;
        if(offset<section.rows.length){result.push(page);page=[];}
      }
    }
    if(page.length)result.push(page);return result;
  }
  function fitPages(data,width,maxHeight){
    const host=el("div");host.style.cssText="position:absolute;left:-100000px;top:0;visibility:hidden;width:"+width+"px;padding:18px;box-sizing:border-box;font:14px/1.35 'Nirmala UI','Noto Sans Telugu','Segoe UI',sans-serif";
    document.body.append(host);
    try{return packPages(reportSections(data),sections=>{host.replaceChildren();appendSections(host,sections,data.lang);return host.getBoundingClientRect().height<=maxHeight;});}
    finally{host.remove();}
  }
  async function renderFiles(data,kind){
    await loadPDF();await document.fonts?.ready;
    const landscape=data.layout==="landscape", width=landscape?1020:720, chunks=fitPages(data,width,landscape?545:865);
    const files=[];let pdf;
    for(let i=0;i<chunks.length;i++){
      const page=el("div");page.style.cssText="box-sizing:border-box;width:"+width+"px;padding:18px;background:white;color:#173d30;font:14px/1.35 'Nirmala UI','Noto Sans Telugu','Segoe UI',sans-serif;";
      const header=el("div");header.style.cssText="text-align:center;border-bottom:1px solid #bca36b;padding-bottom:10px;margin-bottom:10px";
      const logo=el("img");logo.src="../assets/images/village/sita_rama_family.png";logo.style.cssText="float:right;width:64px;height:64px;object-fit:contain";try{await logo.decode();header.append(logo);}catch{}
      header.append(el("div","॥ శ్రీ రామ జయం ॥"),el("h2","శ్రీ రామ మందిర దేవస్థాన చారిటబుల్ ట్రస్ట్"),el("h3",data.title),el("div",data.village+" · "+data.date+" · "+data.rows.length+(data.lang==="te"?" నమోదులు":" records")));header.querySelectorAll("h2,h3").forEach(h=>h.style.margin="4px 0");page.append(header);
      appendSections(page,chunks[i],data.lang);

      page.append(el("p",(data.lang==="te"?"పేజీ ":"Page ")+(i+1)+" / "+chunks.length+" · మన గ్రామం • మన సమాచారం • మన బాధ్యత"));
      const worker=window.html2pdf().set({margin:8,jsPDF:{unit:"mm",format:"a4",orientation:data.layout},html2canvas:{scale:2,backgroundColor:"#fff",scrollX:0,scrollY:0,onclone:doc=>{const c=doc.querySelector(".html2pdf__container");if(c)Object.assign(c.style,{left:"0px",right:"auto",top:"0px",margin:"0",transform:"none",width:width+"px"});}}}).from(page).toContainer();
      const container=await worker.get("container");
      Object.assign(container.style,{left:"0px",right:"auto",top:"0px",margin:"0",transform:"none",width:width+"px"});
      Object.assign(container.parentElement.style,{left:"0px",top:"0px",margin:"0",transform:"none"});
      try{
        const canvas=await worker.toCanvas().get("canvas");if(canvas.width<width*2-3||!canvas.height)throw Error("Incomplete capture");
        if(kind==="png"){const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("PNG failed")),"image/png"));files.push({blob,name:data.name+"-page-"+String(i+1).padStart(2,"0")+".png"});}
        else {if(!pdf){pdf=await worker.toPdf().get("pdf");while(pdf.internal.getNumberOfPages())pdf.deletePage(1);}pdf.addPage("a4",data.layout);const w=pdf.internal.pageSize.getWidth(),h=pdf.internal.pageSize.getHeight(),ratio=Math.min((w-16)/canvas.width,(h-16)/canvas.height);pdf.addImage(canvas.toDataURL("image/jpeg",.96),"JPEG",(w-canvas.width*ratio)/2,8,canvas.width*ratio,canvas.height*ratio);}
      }finally{if(container.parentElement?.classList.contains("html2pdf__overlay"))container.parentElement.remove();}
    }
    return kind==="png"?files:[{blob:pdf.output("blob"),name:data.name+".pdf"}];
  }
  function mount(id,config,rerender){
    const node=document.getElementById(id);if(!node)return null;
    const controls=el("div");controls.className="vr-controls"; const field=(label,input)=>{const l=el("label",label);l.append(input);controls.append(l);return input;};
    const select=(options)=>{const s=el("select");options.forEach(([v,t])=>{const o=el("option",t);o.value=v;s.append(o);});return s;};
    const category=config.categories?field("Report category",select([["","All"],...Object.entries(config.categories)])):null;
    const from=config.dateFilter?field(config.dateLabel?config.dateLabel+" from":"Start date from",Object.assign(el("input"),{type:"date"})):null;
    const to=config.dateFilter?field(config.dateLabel?config.dateLabel+" to":"Start date to",Object.assign(el("input"),{type:"date"})):null;
    const extras=(config.filters||[]).map(f=>({f,input:field(f.label,f.options?select([["","All"],...f.options]):Object.assign(el("input"),{type:f.type||"search",...(f.type==="number"?{min:"0",step:"any"}:{})}))}));
    const sort=field("Sort by",select([["","Default order"],...config.cols.map(c=>[c.key,c.label])]));
    const direction=field("Direction",select([["asc","Ascending"],["desc","Descending"]]));
    const layout=field("PDF / image layout",select([["landscape","Landscape"],["portrait","Portrait"]]));
    const language=field("Report language",select([["en","English"],["te","తెలుగు"]]));
    const reset=el("button","Reset filters");reset.type="button";controls.append(reset);reset.addEventListener("click",()=>{for(const x of [category,from,to,sort,...extras.map(x=>x.input)].filter(Boolean))x.value="";direction.value="asc";from?.setCustomValidity("");for(const key of config.resetIds||[]){const x=document.getElementById(key);if(x){x.value="";x.dispatchEvent(new Event("input",{bubbles:true}));x.dispatchEvent(new Event("change",{bubbles:true}));}}rerender();});
    const status=el("p");status.setAttribute("role","status");const buttons=el("div");buttons.className="vr-buttons";const preview=el("div");preview.className="vr-preview";preview.hidden=true;
    node.append(el("h4","Reports & filters"),controls,buttons,status,preview);
    let snapshot=null,cache=null,busy=false,shown=false;
    const currentId=()=>window.SRMDCVillageAdmin?.getCurrentVillage()?.id;
    const valid=()=>snapshot&&!!snapshot.villageId&&snapshot.villageId===currentId()&&!node.closest("[data-village-panel]")?.classList.contains("hidden")&&!document.getElementById("villageAdminView")?.classList.contains("hidden");
    function update(records,ready,trash,village){
      snapshot=ready&&!trash?{rows:localRows(records,config.cols,language.value).map((r,i)=>({...r,_group:config.groupOrder?.(records[i])})),sections:config.sections,lang:language.value,villageId:currentId(),cols:config.cols.map(c=>({...c,label:translate(c.label,language.value)})),title:translate(config.title,language.value),village,date:timestamp(),layout:layout.value,name:"SRMDC-"+config.id+"-"+today().replace(/\//g,"-")+"-"+new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(new Date()).replace(/:/g,"")+"-"+language.value+"-"+layout.value}:null;
      cache=null;status.textContent=trash?"Restore records before exporting.":!ready?"Records not loaded.":records.length+" matching records.";
      buttons.querySelectorAll("button").forEach(b=>b.disabled=busy||!snapshot?.rows.length);
      preview.replaceChildren();preview.hidden=!shown||!snapshot?.rows.length;if(!preview.hidden)previewReport(preview,snapshot);
    }
    function filter(records,project){
      const a=records.filter(r=>(!category?.value||(config.categoryMatch?config.categoryMatch(project(r),category.value):project(r)[config.categoryKey||"category"]===config.categories[category.value]))&&(!from?.value||project(r).start&&project(r).start>=from.value)&&(!to?.value||project(r).start&&project(r).start<=to.value));
      const matches=a.filter(r=>extras.every(({f,input})=>{const v=input.value;if(!v)return true;const row=project(r),x=row[f.key];if(f.mode==="search")return f.keys.some(k=>String(row[k]??"").toLowerCase().includes(v.trim().toLowerCase()));if(f.mode==="min"||f.mode==="max")return x!==null&&x!==undefined&&x!==""&&(f.mode==="min"?Number(x)>=Number(v):Number(x)<=Number(v));if(f.mode==="from"||f.mode==="to")return !!x&&(f.mode==="from"?x>=v:x<=v);return x===v;}));
      const key=sort.value;if(key)matches.sort((x,y)=>{const p=project(x)[key],q=project(y)[key];if(p==null||p==="")return q==null||q===""?0:1;if(q==null||q==="")return -1;return (typeof p==="number"&&typeof q==="number"?p-q:String(p).localeCompare(String(q),"en",{numeric:true}))*(direction.value==="desc"?-1:1);});if(config.groupOrder)matches.sort((x,y)=>config.groupOrder(project(x))-config.groupOrder(project(y)));return matches;
    }
    for(const input of [category,from,to,sort,direction,layout,language,...extras.map(x=>x.input)].filter(Boolean))input.addEventListener("change",()=>{if(from?.value&&to?.value&&from.value>to.value){from.setCustomValidity("From date must not be after To date");from.reportValidity();}else from?.setCustomValidity("");rerender();});
    const button=(label,fn)=>{const b=el("button",label);b.type="button";b.disabled=true;b.addEventListener("click",fn);buttons.append(b);};
    button("Preview",()=>{shown=!shown;preview.hidden=!shown;if(shown&&snapshot)previewReport(preview,snapshot);});
    button("Excel (.xlsx)",()=>{if(!valid())return;const d=snapshot;download(workbook([[d.title],[d.village,d.date],[d.rows.length+(d.lang==="te"?" నమోదులు":" matching records")],d.cols.map(c=>c.label),...d.rows.map(r=>d.cols.map(c=>c.type==="date"?date(r[c.key]):r[c.key]??"")),total(d.rows,d.cols).map((v,i)=>i===0?translate(v,d.lang):v)],d.cols),d.name+".xlsx");});
    function pickPNG(files,d){
      status.replaceChildren();status.append(el("p",files.length+" PNG page(s) ready. Select pages for download or WhatsApp."));
      const checks=files.map((f,i)=>{const label=el("label");label.style.cssText="display:inline-flex;align-items:center;gap:5px;margin:5px 14px 5px 0";const c=el("input");c.type="checkbox";c.checked=true;label.append(c,document.createTextNode("Page "+(i+1)));status.append(label);return c;});
      const selected=()=>files.filter((_,i)=>checks[i].checked);
      const actions=el("div");actions.className="vr-buttons";status.append(actions);
      const add=(title,fn)=>{const b=el("button",title);b.type="button";b.onclick=fn;actions.append(b);};
      add("Select all",()=>checks.forEach(c=>c.checked=true));add("Clear selection",()=>checks.forEach(c=>c.checked=false));
      const message=el("p");status.append(message);
      async function saveSelected(list){if(!list.length){message.textContent="Select at least one page.";return;}if(list.length===1){download(list[0].blob,list[0].name);return;}const pairs=await Promise.all(list.map(async f=>[f.name,new Uint8Array(await f.blob.arrayBuffer())]));if(snapshot!==d||!valid())return;download(zip(Object.fromEntries(pairs),"application/zip"),d.name+"-selected-pages.zip");}
      add("Download selected",async()=>{try{if(snapshot===d&&valid())await saveSelected(selected());}catch(e){message.textContent="Download failed. Try individual pages.";console.error(e);}});
      add("Share selected / WhatsApp",async()=>{if(snapshot!==d||!valid())return;const list=selected();if(!list.length){message.textContent="Select at least one page.";return;}const payload={files:list.map(f=>new File([f.blob],f.name,{type:"image/png"})),title:d.title};try{if(navigator.share&&navigator.canShare?.(payload)){await navigator.share(payload);return;}}catch(e){if(e.name==="AbortError")return;}try{await saveSelected(list);message.textContent="File download prepared; extract the ZIP if needed and attach selected PNGs in WhatsApp.";}catch(e){message.textContent="Sharing unavailable. Download individual pages.";console.error(e);}});
      files.forEach((f,i)=>{const a=el("a","Page "+(i+1));a.href=URL.createObjectURL(f.blob);a.download=f.name;a.style.margin="0 8px";status.append(a);setTimeout(()=>URL.revokeObjectURL(a.href),600000);});
    }
    async function action(kind,share){
      if(!valid()||busy)return;const d=snapshot;
      if(kind==="png"&&cache?.kind==="png"){pickPNG(cache.files,d);return;}
      if(share&&cache?.kind===kind){const files=cache.files.map(f=>new File([f.blob],f.name,{type:f.blob.type}));try{if(navigator.share&&navigator.canShare?.({files})){await navigator.share({files,title:d.title});return;}}catch(e){if(e.name==="AbortError")return;}offerDownloads(cache.files,status);status.append(document.createTextNode(" Attach the downloaded files manually in WhatsApp."));return;}
      busy=true;buttons.querySelectorAll("button").forEach(b=>b.disabled=true);status.textContent="Preparing report…";
      try{const files=await renderFiles(d,kind);if(snapshot!==d||!valid())return;if(kind==="png"){cache={kind,files};pickPNG(files,d);}else if(share){cache={kind,files};status.textContent="Ready. Tap Share again to select WhatsApp, or download if sharing is unavailable.";}else{offerDownloads(files,status);}}
      catch(e){status.textContent="Export failed. Please try again.";console.error(e);}finally{busy=false;buttons.querySelectorAll("button").forEach(b=>b.disabled=!snapshot?.rows.length);}
    }
    button("PDF",()=>action("pdf",false));button("PNG",()=>action("png",false));button("Share PDF / WhatsApp",()=>action("pdf",true));button("Share PNG / WhatsApp",()=>action("png",true));
    return {filter,update,openSource(scope={}){
      for(const input of [category,from,to,sort,...extras.map(x=>x.input)].filter(Boolean))input.value="";
      direction.value="asc";
      if(from)from.value=scope.from||"";
      if(to)to.value=scope.to||"";
      from?.setCustomValidity("");
      shown=true;rerender();
    }};
  }
  window.SRMDCReportEngine={mount,workbook,reportPages,packPages,zip};
})();
