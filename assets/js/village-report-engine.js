(() => {
  "use strict";
  const el = (tag, text) => { const n=document.createElement(tag); if(text!==undefined)n.textContent=text; return n; };
  const money = n => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(n);
  const date = s => s ? String(s).replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1") : "—";
  const today = () => new Date().toLocaleDateString("en-IN",{timeZone:"Asia/Kolkata"});
  const xml = v => String(v??"").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
  // Minimal standards-based, uncompressed ZIP writer for native Excel workbooks.
  function zip(files) {
    const enc=new TextEncoder(), parts=[], central=[]; let offset=0, size=0;
    const bytes=n=>new Uint8Array(n), view=b=>new DataView(b.buffer);
    const crc=b=>{let n=0xffffffff;for(const x of b){n^=x;for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);}return (n^0xffffffff)>>>0;};
    for(const [path,value] of Object.entries(files)){
      const name=enc.encode(path), data=enc.encode(value), c=crc(data), h=bytes(30), d=view(h);
      d.setUint32(0,0x04034b50,true);d.setUint16(4,20,true);d.setUint16(12,33,true);d.setUint32(14,c,true);d.setUint32(18,data.length,true);d.setUint32(22,data.length,true);d.setUint16(26,name.length,true);
      const k=bytes(46), v=view(k);v.setUint32(0,0x02014b50,true);v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(14,33,true);v.setUint32(16,c,true);v.setUint32(20,data.length,true);v.setUint32(24,data.length,true);v.setUint16(28,name.length,true);v.setUint32(42,offset,true);
      parts.push(h,name,data);central.push(k,name);offset+=h.length+name.length+data.length;size+=k.length+name.length;
    }
    const end=bytes(22),d=view(end),count=Object.keys(files).length;d.setUint32(0,0x06054b50,true);d.setUint16(8,count,true);d.setUint16(10,count,true);d.setUint32(12,size,true);d.setUint32(16,offset,true);
    return new Blob([...parts,...central,end],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
  }
  function workbook(matrix) {
    const ns="http://schemas.openxmlformats.org/spreadsheetml/2006/main", rel="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    const rows=matrix.map((row,i)=>'<row r="'+(i+1)+'">'+row.map(v=>typeof v==="number"&&Number.isFinite(v)?'<c><v>'+v+'</v></c>':'<c t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>').join("")+'</row>').join("");
    return zip({
      "[Content_Types].xml":'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      "_rels/.rels":'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      "xl/workbook.xml":'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Report" sheetId="1" r:id="rId1"/></sheets></workbook>',
      "xl/_rels/workbook.xml.rels":'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
      "xl/worksheets/sheet1.xml":'<worksheet xmlns="'+ns+'"><sheetData>'+rows+'</sheetData></worksheet>'
    });
  }
  const display=(v,c)=>v===null||v===undefined||v===""?"—":c.type==="money"?money(v):c.type==="date"?date(v):c.type==="percent"?v+"%":String(v);
  const total=(rows,cols)=>cols.map((c,i)=>c.sum?rows.reduce((s,r)=>s+Math.round((Number(r[c.key])||0)*100),0)/100:i===0?"TOTAL":"");
  function download(blob,name){const a=el("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);}
  let library;
  function loadPDF(){return library ||= new Promise((resolve,reject)=>{if(window.html2pdf)return resolve();const s=el("script");s.src="../assets/js/vendor/html2pdf.bundle.min.js";s.onload=()=>window.html2pdf?resolve():reject(Error("PDF library unavailable"));s.onerror=()=>reject(Error("PDF library unavailable"));document.head.append(s);}).catch(e=>{library=null;throw e;});}
  function table(rows,cols,withTotals=true){
    const t=el("table");t.style.cssText="width:100%;border-collapse:collapse;table-layout:fixed;font-size:12px;color:#173d30";
    const add=(parent,values,heading)=>{const tr=parent.insertRow();values.forEach(v=>{const c=el(heading?"th":"td",v);c.style.cssText="border:1px solid #d8d0b7;padding:6px;overflow-wrap:anywhere;vertical-align:top;"+(heading?"background:#f3ecd8;font-weight:bold;":"");tr.append(c);});};
    add(t.createTHead(),cols.map(c=>c.label),true);const b=t.createTBody();rows.forEach(r=>add(b,cols.map(c=>display(r[c.key],c)),false));
    if(withTotals&&cols.some(c=>c.sum))add(t.createTFoot(),total(rows,cols).map((v,i)=>v===""?"":display(v,cols[i])),true);return t;
  }
  async function renderFiles(data,kind){
    await loadPDF();await document.fonts?.ready;
    const landscape=data.layout==="landscape", width=landscape?1020:720, limit=landscape?9:14, chunks=[];
    for(let i=0;i<data.rows.length;i+=limit)chunks.push(data.rows.slice(i,i+limit));
    const files=[];let pdf;
    for(let i=0;i<chunks.length;i++){
      const page=el("div");page.style.cssText="box-sizing:border-box;width:"+width+"px;padding:18px;background:white;color:#173d30;font:14px " + '"Noto Sans Telugu",Arial,sans-serif' + "";
      const header=el("div");header.style.cssText="text-align:center;border-bottom:1px solid #bca36b;padding-bottom:10px;margin-bottom:10px";
      const logo=el("img");logo.src="../assets/images/village/sita_rama_family.png";logo.style.cssText="float:right;width:64px;height:64px;object-fit:contain";try{await logo.decode();header.append(logo);}catch{}
      header.append(el("div","॥ శ్రీ రామ జయం ॥"),el("h2","శ్రీ రామ మందిర దేవస్థాన చారిటబుల్ ట్రస్ట్"),el("h3",data.title),el("div",data.village+" · "+data.date+" · "+data.rows.length+" records"));page.append(header);
      page.append(table(chunks[i],data.cols,false));
      if(i===chunks.length-1){const summary=el("p",data.cols.filter(c=>c.sum).map(c=>c.label+": "+money(total(data.rows,data.cols)[data.cols.indexOf(c)])).join(" · "));page.append(summary);}
      page.append(el("p","Page "+(i+1)+" / "+chunks.length+" · మన గ్రామం • మన సమాచారం • మన బాధ్యత"));
      const worker=window.html2pdf().set({margin:8,jsPDF:{unit:"mm",format:"a4",orientation:data.layout},html2canvas:{scale:2,backgroundColor:"#fff",scrollX:0,scrollY:0}}).from(page).toContainer();
      const container=await worker.get("container");
      Object.assign(container.style,{left:"0px",right:"auto",top:"0px",margin:"0",transform:"none",width:width+"px"});
      Object.assign(container.parentElement.style,{left:"0px",top:"0px",margin:"0",transform:"none"});
      try{
        const canvas=await worker.toCanvas().get("canvas");if(canvas.width<width*2-3||!canvas.height)throw Error("Incomplete capture");
        if(kind==="png"){const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("PNG failed")),"image/png"));files.push({blob,name:data.name+"-"+(i+1)+".png"});}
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
    const from=config.dateFilter?field("Start date from",Object.assign(el("input"),{type:"date"})):null;
    const to=config.dateFilter?field("Start date to",Object.assign(el("input"),{type:"date"})):null;
    const sort=field("Sort by",select([["","Default order"],...config.cols.map(c=>[c.key,c.label])]));
    const direction=field("Direction",select([["asc","Ascending"],["desc","Descending"]]));
    const layout=field("PDF / image layout",select([["landscape","Landscape"],["portrait","Portrait"]]));
    const status=el("p");status.setAttribute("role","status");const buttons=el("div");buttons.className="vr-buttons";const preview=el("div");preview.className="vr-preview";preview.hidden=true;
    node.append(el("h4","Reports & filters"),controls,buttons,status,preview);
    let snapshot=null,cache=null,busy=false,shown=false;
    const currentId=()=>window.SRMDCVillageAdmin?.getCurrentVillage()?.id;
    const valid=()=>snapshot&&!!snapshot.villageId&&snapshot.villageId===currentId()&&!node.closest("[data-village-panel]")?.classList.contains("hidden")&&!document.getElementById("villageAdminView")?.classList.contains("hidden");
    function update(records,ready,trash,village){
      snapshot=ready&&!trash?{rows:records,villageId:currentId(),cols:config.cols,title:config.title,village,date:today(),layout:layout.value,name:"SRMDC-"+config.id+"-"+today().replace(/\//g,"-")}:null;
      cache=null;status.textContent=trash?"Restore records before exporting.":!ready?"Records not loaded.":records.length+" matching records.";
      buttons.querySelectorAll("button").forEach(b=>b.disabled=busy||!snapshot?.rows.length);
      preview.replaceChildren();preview.hidden=!shown||!snapshot?.rows.length;if(!preview.hidden)preview.append(table(records,config.cols));
    }
    function filter(records,project){
      const a=records.filter(r=>(!category?.value||project(r).category===config.categories[category.value])&&(!from?.value||project(r).start&&project(r).start>=from.value)&&(!to?.value||project(r).start&&project(r).start<=to.value));
      const key=sort.value;if(key)a.sort((x,y)=>{const p=project(x)[key],q=project(y)[key];if(p==null||p==="")return q==null||q===""?0:1;if(q==null||q==="")return -1;return (typeof p==="number"&&typeof q==="number"?p-q:String(p).localeCompare(String(q),"en",{numeric:true}))*(direction.value==="desc"?-1:1);});return a;
    }
    for(const input of [category,from,to,sort,direction,layout].filter(Boolean))input.addEventListener("change",()=>{if(from?.value&&to?.value&&from.value>to.value){from.setCustomValidity("From date must not be after To date");from.reportValidity();}else from?.setCustomValidity("");rerender();});
    const button=(label,fn)=>{const b=el("button",label);b.type="button";b.disabled=true;b.addEventListener("click",fn);buttons.append(b);};
    button("Preview",()=>{shown=!shown;preview.hidden=!shown;if(shown&&snapshot)preview.replaceChildren(table(snapshot.rows,snapshot.cols));});
    button("Excel (.xlsx)",()=>{if(!valid())return;const d=snapshot;download(workbook([[d.title],[d.village,d.date],[d.rows.length+" matching records"],d.cols.map(c=>c.label),...d.rows.map(r=>d.cols.map(c=>c.type==="date"?date(r[c.key]):r[c.key]??"")),total(d.rows,d.cols)]),d.name+".xlsx");});
    async function action(kind,share){
      if(!valid()||busy)return;const d=snapshot;
      if(share&&cache?.kind===kind){const files=cache.files.map(f=>new File([f.blob],f.name,{type:f.blob.type}));try{if(navigator.share&&navigator.canShare?.({files})){await navigator.share({files,title:d.title});return;}}catch(e){if(e.name==="AbortError")return;}for(const f of cache.files)download(f.blob,f.name);status.textContent="Downloaded; attach the files manually in WhatsApp.";return;}
      busy=true;buttons.querySelectorAll("button").forEach(b=>b.disabled=true);status.textContent="Preparing report…";
      try{const files=await renderFiles(d,kind);if(snapshot!==d||!valid())return;if(share){cache={kind,files};status.textContent="Ready. Tap Share again to select WhatsApp, or download if sharing is unavailable.";}else{files.forEach(f=>download(f.blob,f.name));status.textContent="Report downloaded.";}}
      catch(e){status.textContent="Export failed. Please try again.";console.error(e);}finally{busy=false;buttons.querySelectorAll("button").forEach(b=>b.disabled=!snapshot?.rows.length);}
    }
    button("PDF",()=>action("pdf",false));button("PNG",()=>action("png",false));button("Share PDF / WhatsApp",()=>action("pdf",true));button("Share PNG / WhatsApp",()=>action("png",true));
    return {filter,update};
  }
  window.SRMDCReportEngine={mount,workbook};
})();
