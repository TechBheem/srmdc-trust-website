/* SRMDC Phase 2E: compact, authorized village report snapshot; no database queries. */
(() => {
  "use strict";
  const byId = id => document.getElementById(id);
  const cleaned = node => (node?.textContent || "").replace(/\s+/g, " ").trim();
  const make = (tag, cls, value) => {
    const n = document.createElement(tag); if (cls) n.className = cls;
    if (value !== undefined) n.textContent = value; return n;
  };
  const isTemple = new URLSearchParams(location.search).get("type") === "temple-fund";
  const type = isTemple ? "temple-fund" : "donations";
  const title = isTemple ? "ఆలయ నిధి నివేదిక" : "గ్రామ విరాళాల నివేదిక";
  const key = "srmdc-village-share-report";
  const pages = [];
  const area = byId("pages");
  const controls = ["print","pdf","sharePdf","page","png","sharePng"].map(byId);
  const status = msg => { byId("status").textContent = msg; };
  const dateParts = Object.fromEntries(new Intl.DateTimeFormat("en-IN", {year:"numeric",month:"2-digit",day:"2-digit",timeZone:"Asia/Kolkata"}).formatToParts(new Date()).map(p=>[p.type,p.value]));
  const date = [dateParts.year,dateParts.month,dateParts.day].join("-");
  const fileBase = "village-" + type + "-" + date;
  let busy = false, pdfFile = null, pngFiles = new Map();
  // Desktop native share targets are inconsistent for generated image files.
  // Use a normal download on desktop; use the device share sheet on mobile/tablets.
  const mobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  function canShareFile(file) {
    if (!mobileDevice || typeof navigator.share !== "function" || typeof navigator.canShare !== "function") return false;
    try { return navigator.canShare({files:[file]}); } catch (_) { return false; }
  }
  function setControls(enabled) {
    controls.forEach(b => {b.disabled = !enabled;});
    if (enabled) {
      byId("pdf").disabled = byId("png").disabled = typeof window.html2pdf !== "function";
      byId("sharePdf").disabled = byId("sharePng").disabled = typeof window.html2pdf !== "function";
    }
  }
  function download(file) {
    const url = URL.createObjectURL(file), a = make("a");
    a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  // Compact share layouts. Full details remain in the existing detailed report.
  // Values are copied from the authorized snapshot, never recalculated.
  const columns = {
    cash: [
      {label:"క్ర.సం.",index:0,width:6,cls:"number"},
      {label:"దాత పేరు",index:1,width:35,cls:"name"},
      {label:"హామీ",index:3,width:15,cls:"money"},
      {label:"అందినవి",index:4,width:15,cls:"money received"},
      {label:"బాకీ",index:5,width:15,cls:"money due"},
      {label:"అందిన తేదీ",index:8,width:14,cls:"date"}
    ],
    temple: [
      {label:"పేరు",indices:[0,1],width:30,cls:"name"},
      {label:"అసలు",index:4,width:13,cls:"money"},
      {label:"వడ్డీ రేటు",index:5,width:7,cls:"number"},
      {label:"వడ్డీ",index:6,width:12,cls:"money"},
      {label:"మొత్తం బాకీ",index:7,width:14,cls:"money due"},
      {label:"చెల్లించినవి",index:8,width:13,cls:"money received"},
      {label:"స్థితి",index:9,width:11,cls:"state"}
    ],
    other: [
      {label:"దాత పేరు",index:0,width:27,cls:"name"},
      {label:"విరాళం వివరాలు",index:1,width:35,cls:"name"},
      {label:"హామీ",index:2,width:12,cls:"number"},
      {label:"అందినవి",index:3,width:12,cls:"received"},
      {label:"అందిన తేదీ",index:4,width:14,cls:"date"}
    ]
  };
  function groupTable(group, continued) {
    const cols=columns[group.kind], table=make("table","wa-table wa-"+group.kind);
    const colgroup=make("colgroup");
    cols.forEach(c=>{const col=make("col");col.style.width=c.width+"%";colgroup.append(col);});
    const head=make("thead"), groupRow=make("tr"), heading=make("th","wa-group",group.label+(continued?" (కొనసాగింపు)":""));
    heading.colSpan=cols.length;groupRow.append(heading);
    const header=make("tr","wa-column-head");
    cols.forEach(c=>{const th=make("th",c.cls,c.label);th.scope="col";header.append(th);});
    head.append(groupRow,header);
    const body=make("tbody");table.append(colgroup,head,body);
    return {table,body};
  }
  function record(kind,cells) {
    const row=make("tr","wa-record");
    columns[kind].forEach(c=>{
      const value=c.indices ? c.indices.map(i=>cells[i]).join(". ") : cells[c.index];
      row.append(make("td",c.cls,value || "—"));
    });
    return row;
  }
  function dataFromSnapshot(raw) {
    // Template contents are inert: no original styles, event handlers or scripts are executed.
    const t = document.createElement("template"); t.innerHTML = raw;
    const report = t.content.querySelector("main.report");
    if (!report) throw Error("Report snapshot missing");
    const cards = [...report.querySelectorAll(".summary-card")];
    if(cards.length !== 3) throw Error("Summary unavailable");
    const summary = cards.map(c => cleaned(c.querySelector("strong")));
    const groups = [];
    for (const table of report.querySelectorAll("table")) {
      let kind, label, expected;
      if (isTemple && table.classList.contains("public-temple-table")) {kind="temple";label="ఆలయ నిధి వివరాలు";expected=11;}
      else if (!isTemple && table.id === "publicCashReport") {kind="cash";label="నగదు విరాళాలు";expected=9;}
      else if (!isTemple && table.classList.contains("vn-public-table")) {kind="other";label=cleaned(table.closest(".vn-public-group")?.querySelector("h3"));expected=6;}
      else continue;
      const rows = [...table.querySelectorAll("tbody tr")].map(row => {
        const vals=[...row.cells].map(cleaned);
        if (vals.length < expected || (kind==="temple" ? vals.length>expected+1 : vals.length!==expected)) throw Error("Unexpected report columns");
        return vals.slice(0,expected);
      });
      if(rows.length) groups.push({kind,label,rows});
    }
    if(!groups.length) throw Error("No records in report");
    let logo = "";
    const image = report.querySelector(".brand-logo img");
    if (image) { const url = new URL(image.getAttribute("src"),location.href); if(url.origin===location.origin) logo=url.href; }
    return {brand:cleaned(report.querySelector(".brand-name")),subtitle:cleaned(report.querySelector(".brand-subtitle")),meta:cleaned(report.querySelector(".report-meta")),footer:[...report.querySelectorAll(".report-footer span")].map(cleaned).join(" • "),logo,summary,groups};
  }
  function addPage(data) {
    const frame=make("div","wa-frame"), p=make("section","wa-page"), header=make("div","wa-header"), copy=make("div");
    copy.append(make("div","wa-brand",data.brand),make("div","wa-sub",data.subtitle));header.append(copy);
    if(data.logo) {const img=make("img");img.src=data.logo;img.alt="Sri Sita Rama";header.append(img);}
    p.append(header, make("div","wa-title",title), make("div","wa-meta",data.meta));
    if(!pages.length) {
      const summary=make("div","wa-summary"), labels=isTemple?["అసలు మొత్తం","లెక్కించిన వడ్డీ","మొత్తం బాకీ"]:["మొత్తం హామీ","అందిన విరాళాలు","మిగిలిన హామీ"];
      data.summary.forEach((v,i)=>{const item=make("div","wa-stat");item.append(make("span","",labels[i]),make("strong","",v));summary.append(item);});p.append(summary);
    }
    const content=make("div","wa-content"), foot=make("footer","wa-footer"), count=make("span","wa-count");
    const footerCopy=make("div","wa-footer-copy");
    footerCopy.append(make("div","wa-note",isTemple?"సంక్షిప్త నివేదిక • తేదీలు, నివాసం, వ్యాఖ్యలు పూర్తి నివేదికలో చూడండి.":"సంక్షిప్త నివేదిక • నివాసం, హామీ తేదీ, స్థితి పూర్తి నివేదికలో చూడండి."));
    footerCopy.append(make("div","",data.footer));
    foot.append(footerCopy,count);p.append(content,foot);frame.append(p);area.append(frame);
    const obj={frame,p,content,count};pages.push(obj);return obj;
  }
  function fits(page) {return page.content.scrollHeight <= page.content.clientHeight + 1;}
  function layout(data) {
    let page=addPage(data);
    data.groups.forEach(group=>{
      let table=groupTable(group,false);page.content.append(table.table);
      group.rows.forEach((cells,i)=>{
        const row=record(group.kind,cells);
        table.body.append(row);
        if(!fits(page)){
          row.remove();
          if(!table.body.rows.length)table.table.remove();
          // A long name or description can wrap, but a record is never cut or omitted.
          if(!page.content.children.length && pages.length>1) throw Error("A long record cannot fit. Use the detailed report.");
          page=addPage(data);table=groupTable(group,i>0);
          page.content.append(table.table);table.body.append(row);
          if(!fits(page)) throw Error("A long record cannot fit. Use the detailed report.");
        }
      });
    });
    pages.forEach((p,i)=>{p.count.textContent="పేజీ "+(i+1)+" / "+pages.length;const option=make("option","", (i+1)+" / "+pages.length);option.value=String(i);byId("page").append(option);});
  }
  function resize() {
    const factor=Math.min(1,(document.documentElement.clientWidth-20)/794);
    pages.forEach(({p,frame})=>{p.style.transform="scale("+factor+")";frame.style.width=794*factor+"px";frame.style.height=1122*factor+"px";});
  }
  const PAGE_WIDTH = 794, PAGE_HEIGHT = 1122;
  const captureOptions={
    margin:0,enableLinks:false,image:{type:"jpeg",quality:0.95},
    jsPDF:{unit:"mm",format:"a4",orientation:"portrait"},pagebreak:{mode:[]}
  };
  // html2pdf normally centers its fixed overlay inside the screen. A different
  // html2canvas clone viewport (especially at browser zoom) moves that container,
  // producing an image cropped at the left with blank space on the right.
  // Pin both elements to CSS origin before cloning, rather than capture the
  // transformed on-screen preview. Keep clone viewport/scroll deterministic.
  async function capturePage(i, scale=2) {
    const clone=pages[i].p.cloneNode(true);
    clone.style.transform="none";
    clone.style.transformOrigin="0 0";
    clone.style.margin="0";
    clone.style.width=PAGE_WIDTH+"px";
    clone.style.height=PAGE_HEIGHT+"px";
    const options={...captureOptions,html2canvas:{
      scale,width:PAGE_WIDTH,height:PAGE_HEIGHT,x:0,y:0,scrollX:0,scrollY:0,
      windowWidth:PAGE_WIDTH,windowHeight:PAGE_HEIGHT,
      backgroundColor:"#fffdf7",useCORS:true,allowTaint:false,logging:false
    }};
    const worker=window.html2pdf().set(options).from(clone).toContainer();
    let overlay;
    try {
      overlay=await worker.get("overlay");
      const container=await worker.get("container");
      Object.assign(overlay.style,{
        position:"fixed",left:"0px",top:"0px",right:"auto",bottom:"auto",
        width:PAGE_WIDTH+"px",height:PAGE_HEIGHT+"px",overflow:"visible",
        margin:"0",padding:"0",transform:"none",pointerEvents:"none"
      });
      Object.assign(container.style,{
        position:"absolute",left:"0px",top:"0px",right:"auto",bottom:"auto",
        width:PAGE_WIDTH+"px",height:PAGE_HEIGHT+"px",margin:"0",padding:"0",
        transform:"none",overflow:"visible"
      });
      // Layout is now independent of window width, document scroll and page zoom.
      const rendered=worker.toCanvas();
      const canvas=await rendered.get("canvas");
      if(!canvas || canvas.width!==Math.floor(PAGE_WIDTH*scale) ||
        canvas.height!==Math.floor(PAGE_HEIGHT*scale)) throw Error("Unexpected capture size");
      return {worker:rendered,canvas};
    } finally {
      // html2pdf normally removes the overlay after rendering; also remove on error.
      if(overlay?.isConnected)overlay.remove();
    }
  }
  async function captureWithRetry(i) {
    try { return await capturePage(i); }
    catch(error) {
      console.warn("High resolution capture failed; retrying at reduced resolution.",error);
      return capturePage(i,1.5);
    }
  }
  async function makePDF() {
    if(pdfFile)return pdfFile;
    let pdf;
    for(let i=0;i<pages.length;i++){
      status("PDF సిద్ధం అవుతోంది… "+(i+1)+" / "+pages.length);
      const {worker,canvas}=await captureWithRetry(i);
      try {
        if(i===0){
          // The exact capture ratio fits one A4 page. Reuse the worker's first
          // PDF page; no delete/re-add or duplicate image on page 1.
          pdf=await worker.toPdf().get("pdf");
          if(pdf.internal.getNumberOfPages()!==1)throw Error("First PDF page size mismatch");
        }else{
          pdf.addPage("a4","portrait");
          pdf.addImage(canvas.toDataURL("image/jpeg",.95),"JPEG",0,0,210,296.75,undefined,"FAST");
        }
      }finally{canvas.width=0;canvas.height=0;}
    }
    if(pdf.internal.getNumberOfPages()!==pages.length)throw Error("PDF page count mismatch");
    pdfFile=new File([pdf.output("blob")],fileBase+".pdf",{type:"application/pdf"});return pdfFile;
  }
  async function makePNG(i) {
    if(pngFiles.has(i))return pngFiles.get(i);
    const {canvas}=await captureWithRetry(i);
    let blob;
    try {
      blob=await new Promise((ok,fail)=>canvas.toBlob(v=>v?ok(v):fail(Error("PNG unavailable")),"image/png"));
    }finally{canvas.width=0;canvas.height=0;}
    const file=new File([blob],fileBase+"-page-"+(i+1)+".png",{type:"image/png"});
    pngFiles.set(i,file);return file;
  }
  async function prepare(kind,share) {
    if(busy)return;
    const i=Number(byId("page").value),cached=kind==="pdf"?pdfFile:pngFiles.get(i);
    // A cached file can be shared directly from the user's second tap, without awaiting rendering.
    if(share && cached){
      busy=true;setControls(false);
      try{
        if(canShareFile(cached)){
          await navigator.share({files:[cached],title:title});status("Share menu closed.");return;
        }
        download(cached);status("File downloaded. Attach it in WhatsApp.");return;
      }catch(e){
        if(e.name==="AbortError"){status("Share cancelled. Tap Share again.");return;}
        download(cached);status("File downloaded. Attach it in WhatsApp.");return;
      }finally{busy=false;setControls(true);}
    }
    busy=true;setControls(false);
    try{
      status("నివేదిక సిద్ధం అవుతోంది…");
      const file=kind==="pdf"?await makePDF():await makePNG(i);
      if(share && canShareFile(file)){
        status("File ready. Tap Share "+kind.toUpperCase()+" again, then choose WhatsApp.");
      }else{download(file);status(share?"File downloaded. Attach it in WhatsApp.":"File downloaded.");}
    }catch(e){console.error(e);status("నివేదిక తయారు కాలేదు. Print / Save PDF ప్రయత్నించండి.");}
    finally{busy=false;setControls(true);}
  }
  byId("close").onclick=()=>{window.close();};
  byId("print").onclick=()=>window.print();
  byId("pdf").onclick=()=>prepare("pdf",false);
  byId("sharePdf").onclick=()=>prepare("pdf",true);
  byId("png").onclick=()=>prepare("png",false);
  byId("sharePng").onclick=()=>prepare("png",true);
  byId("page").onchange=()=>{status("PNG: పేజీ "+(Number(byId("page").value)+1)+" / "+pages.length);};
  window.addEventListener("resize",resize);
  (async()=>{
    try{
      const raw=sessionStorage.getItem(key);sessionStorage.removeItem(key);
      if(!raw)throw Error("Open this report again from the village portal.");
      const data=dataFromSnapshot(raw);
      byId("heading").textContent=title+" • WhatsApp / PDF";
      if(document.fonts?.ready)await document.fonts.ready;
      if(data.logo){const image=new Image();image.src=data.logo;await image.decode();}
      layout(data);resize();
      status(pages.length+" పేజీలు • PDF: పూర్తి నివేదిక | PNG: ఎంచుకున్న పేజీ");
      setControls(true);
      if(typeof window.html2pdf !== "function")status("PDF/PNG generator unavailable. Print / Save PDF remains available.");
    }catch(e){console.error(e);area.replaceChildren();setControls(false);status("నివేదిక తెరవలేకపోయాము. గ్రామ పేజీ నుండి మళ్ళీ తెరవండి / "+e.message);}
  })();
})();
