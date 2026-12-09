(() => {
  "use strict";
  const report = document.querySelector("main.report");
  const toolbar = document.querySelector(".preview-actions");
  if (!report || !toolbar || toolbar.dataset.compactReady) return;
  toolbar.dataset.compactReady = "1";
  toolbar.style.flexWrap = "wrap";
  // Keep the detailed print/download workflow intact.
  const button = label => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label;
    toolbar.appendChild(b); return b;
  };
  const download = button("WhatsApp Compact PDF");
  const share = button("Share PDF");
  const downloadImage = button("Download Image (PNG)");
  const shareImage = button("Share Image");
  const controls = [download,share,downloadImage,shareImage];
  const status = document.createElement("div");
  status.setAttribute("role", "status");
  status.style.cssText = "width:100%;font-size:13px;text-align:center";
  toolbar.appendChild(status);
  // Place controls before the long report, rather than below all donor rows.
  report.before(toolbar);
  const date = new Date();
  const parts = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(date);
  const part = k => parts.find(p=>p.type===k).value;
  const filename = "Bodabanda-donations-compact-"+part("year")+"-"+part("month")+"-"+part("day")+".pdf";
  const rows = Array.from(report.querySelectorAll("#publicCashReport tbody tr")).map(r=>Array.from(r.cells,c=>c.textContent.trim()));
  const totals = Array.from(report.querySelectorAll(".summary-card strong"),e=>e.textContent.trim());
  const meta = report.querySelector(".report-meta")?.textContent.trim().replace(/^Generated:\s*/,"") || "";
  const columns = [0,1,3,4,5,6,8];
  const headings = ["క్ర.సం.","దాత పేరు","హామీ (₹)","అందినవి (₹)","బాకీ (₹)","స్థితి","అందిన తేదీ"];
  const widths = [5,30,12,12,12,15,14];
  const contributions=Array.from(report.querySelectorAll(".vn-public-group"),group=>({
    title:group.querySelector("h3").textContent,
    rows:Array.from(group.querySelectorAll("tbody tr"),r=>Array.from(r.cells,c=>c.textContent.trim()))
  }));
  const land=contributions.filter(g=>g.title==="భూమి విరాళాలు");
  const other=contributions.filter(g=>g.title!=="భూమి విరాళాలు");
  const pages=[];
  const contributionCount=contributions.reduce((sum,g)=>sum+g.rows.length,0);
  const contributionChars=contributions.reduce((sum,g)=>sum+g.rows.reduce((n,r)=>n+r.join(" ").length,0),0);
  // Keep small current registers together; large registers retain numbered pages.
  if(rows.length<=26 && contributionCount<=3 && contributionChars<=900){
    pages.push({sections:[...land,{rows,lastCash:true},...other]});
  }else{
    const appendGroups=groups=>{for(const group of groups)for(let i=0;i<group.rows.length;i+=6)pages.push({sections:[{title:group.title,rows:group.rows.slice(i,i+6)}]});};
    appendGroups(land);
    for(let i=0;i<rows.length;i+=26)pages.push({sections:[{rows:rows.slice(i,i+26),lastCash:i+26>=rows.length}]});
    appendGroups(other);
  }
  function makePage(sections,index,count,logo) {
    const page = document.createElement("div");
    page.style.cssText="box-sizing:border-box;width:725px;padding:8px;background:white;color:#183c32;font:12px/1.35 'Nirmala UI','Noto Sans Telugu','Segoe UI',sans-serif;text-align:left;margin:0;";
    const brand=document.createElement("div");
    brand.style.cssText="display:flex;align-items:center;gap:10px;border-bottom:1px solid #c4a46a;padding:4px 0 8px;";
    const image=logo.cloneNode();
    image.style.cssText="width:86px;height:86px;object-fit:contain;flex:none;";
    const copy=document.createElement("div");
    copy.style.cssText="flex:1;min-width:0;";
    brand.append(copy,image);page.appendChild(brand);
    let target=copy;
    const line=(value,size,color="#183c32")=>{
      const e=document.createElement("div");e.textContent=value;
      e.style.cssText="text-align:center;font-weight:700;font-size:"+size+"px;color:"+color+";margin:2px 0;";
      target.appendChild(e);
    };
    line("॥ శ్రీ రామ జయం ॥",12);
    line("శ్రీ రామ మందిర దేవస్థాన చారిటబుల్ ట్రస్ట్",20,"#8d2419");
    line("మన బోడబండ • గ్రామ విరాళాల నివేదిక",17);
    target=page;
    line(meta+" | నమోదులు: "+rows.length,11);
    line("మొత్తం హామీ: "+totals[0]+"   అందినవి: "+totals[1],13);
    line("అందవలసిన మొత్తం: "+totals[2],16,"#8d2419");
    for(const {title,rows:chunk,lastCash} of sections){
    if(title)line(title,16);
    else if(contributions.length)line("నగదు విరాళాలు",16);
    const table=document.createElement("table");
    table.style.cssText="width:100%;min-width:0;table-layout:fixed;border-collapse:collapse;margin-top:10px;font-size:12px;";
    const cg=table.createColGroup?table.createColGroup():document.createElement("colgroup");
    (title?[22,30,11,11,14,12]:widths).forEach(w=>{const c=document.createElement("col");c.style.width=w+"%";cg.appendChild(c);});
    table.appendChild(cg);
    const cell=(row,value,i,head=false)=>{
      const c=document.createElement(head?"th":"td");c.textContent=value;
      c.style.cssText="border:1px solid #bfc1b7;padding:3px 4px;line-height:1.28;overflow-wrap:anywhere;vertical-align:middle;text-align:"+(head?"center":title?(i<=1?"left":i>=4?"center":"right"):(i===0||i>=5?"center":i===1?"left":"right"))+";";
      if(head)c.style.background="#f4eedc";
      row.appendChild(c);
    };
    const header=table.createTHead().insertRow();
    (title?["దాత పేరు","విరాళం వివరాలు","హామీ","అందినవి","అందిన తేదీ","స్థితి"]:headings).forEach((h,i)=>cell(header,h,i,true));
    const body=table.createTBody();
    chunk.forEach(r=>{const tr=body.insertRow();(title?[0,1,2,3,4,5]:columns).forEach((c,i)=>cell(tr,r[c]||"—",i));});
    if(!title&&lastCash){
      const tr=body.insertRow();
      ["","మొత్తం",...totals,"",""].forEach((v,i)=>cell(tr,v,i,true));
    }
    page.appendChild(table);
    }
    line("పేజీ "+(index+1)+" / "+count,10);
    return page;
  }
  let blob=null, images=null, pending=null;
  const load=()=>new Promise((resolve,reject)=>{
    if(typeof window.html2pdf==="function")return resolve();
    const s=document.createElement("script");
    s.src=new URL("../assets/js/vendor/html2pdf.bundle.min.js",location.href).href;
    s.onload=()=>typeof window.html2pdf==="function"?resolve():reject(Error("PDF library unavailable"));
    s.onerror=()=>{s.remove();reject(Error("PDF library unavailable"));};
    document.head.appendChild(s);
  });
  function pin(c){
    Object.assign(c.style,{left:"0px",right:"auto",top:"0px",margin:"0",transform:"none",boxSizing:"border-box"});
    Object.assign(c.parentElement.style,{left:"0px",top:"0px",right:"auto",bottom:"auto",width:"100%",height:"100%",margin:"0",transform:"none"});
  }
  async function generate(asImage=false){
    if(asImage ? images : blob)return asImage ? images : blob;
    if(pending)throw Error("Another export is in progress");
    pending=(async()=>{
      if(!rows.length||rows.some(r=>r.length!==9)||totals.length!==3)throw Error("No complete donation report to export");
      controls.forEach(b=>b.disabled=true);status.textContent=asImage?"Preparing report images…":"Preparing compact PDF…";
      await load();
      if(document.fonts?.ready)await document.fonts.ready;
      const logo=new Image();
      logo.alt="శ్రీ సీతారాములు";
      logo.src=new URL("../assets/images/village/sita_rama_family.png",location.href).href;
      await logo.decode();
      const count=pages.length;
      let pdf;
      const pngs=[];
      for(let i=0;i<count;i++){
        const page=makePage(pages[i].sections,i,count,logo);
        const worker=window.html2pdf().set({
          margin:9,jsPDF:{unit:"mm",format:"a4",orientation:"portrait"},
          image:{type:"jpeg",quality:.96},pagebreak:{mode:[]},
          html2canvas:{scale:2,scrollX:0,scrollY:0,backgroundColor:"#ffffff",onclone:doc=>{
            const c=doc.querySelector(".html2pdf__container");if(c)pin(c);
          }}
        }).from(page).toContainer();
        const container=await worker.get("container");pin(container);
        try{
          const bounds=container.getBoundingClientRect();
          const canvas=await worker.toCanvas().get("canvas");
          if(!canvas||canvas.width<bounds.width*2-3||canvas.height<bounds.height*2-3)throw Error("Incomplete PDF capture");
          if(asImage){
            const png=await new Promise((resolve,reject)=>canvas.toBlob(b=>b&&b.size>100?resolve(b):reject(Error("Empty PNG")),"image/png"));
            const suffix=count>1?"-page-"+String(i+1).padStart(2,"0"):"";
            pngs.push({blob:png,name:filename.replace(/\.pdf$/,suffix+".png")});
            continue;
          }
          if(!pdf){
            pdf=await worker.toPdf().get("pdf");
            while(pdf.internal.getNumberOfPages()>0)pdf.deletePage(1);
          }
          pdf.addPage("a4","portrait");
          const w=pdf.internal.pageSize.getWidth(),h=pdf.internal.pageSize.getHeight();
          const ratio=Math.min((w-18)/canvas.width,(h-18)/canvas.height);
          pdf.addImage(canvas.toDataURL("image/jpeg",.96),"JPEG",(w-canvas.width*ratio)/2,9,canvas.width*ratio,canvas.height*ratio);
        }finally{if(container.parentElement?.classList.contains("html2pdf__overlay"))container.parentElement.remove();}
      }
      if(asImage){images=pngs;return images;}
      const result=pdf.output("blob");
      if(result.size<100)throw Error("Empty PDF");
      blob=result;return result;
    })().finally(()=>{pending=null;controls.forEach(b=>b.disabled=false);});
    return pending;
  }
  function save(b,name=filename){
    const url=URL.createObjectURL(b),a=document.createElement("a");
    a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
    status.textContent="PDF ready. Attach the downloaded file in WhatsApp.";
  }
  function showImageDownloads(items){
    if(items.length===1){save(items[0].blob,items[0].name);status.textContent="Image downloaded. Attach it in WhatsApp.";return;}
    status.textContent="Download each report image in order: ";
    items.forEach((item,i)=>{
      const link=document.createElement("a");
      link.href=URL.createObjectURL(item.blob);link.download=item.name;
      link.textContent="Page "+(i+1);link.style.margin="0 8px";
      status.appendChild(link);
      setTimeout(()=>URL.revokeObjectURL(link.href),600000);
    });
  }
  downloadImage.onclick=async()=>{
    try{showImageDownloads(await generate(true));}
    catch(e){status.textContent="Unable to prepare report image. Please try again.";console.error(e);}
  };
  shareImage.onclick=async()=>{
    try{
      if(!images){await generate(true);status.textContent="Images ready. Tap Share Image again to choose an app.";return;}
      const payload=typeof File==="function"?{files:images.map(item=>new File([item.blob],item.name,{type:"image/png"})),title:"మన బోడబండ — విరాళాల నివేదిక"}:null;
      if(payload&&navigator.share&&navigator.canShare?.(payload)){await navigator.share(payload);status.textContent="Image share dialog completed.";}
      else showImageDownloads(images);
    }catch(e){status.textContent=e?.name==="AbortError"?"Sharing cancelled.":"Image sharing unavailable. Use Download Image (PNG).";console.error(e);}
  };
  function fail(e){status.textContent=e?.name==="AbortError"?"Sharing cancelled.":"Unable to prepare compact PDF. Use Print / Save PDF instead.";console.error(e);}
  download.onclick=async()=>{try{save(await generate());}catch(e){fail(e);}};
  share.onclick=async()=>{
    try{
      if(!blob){await generate();status.textContent="PDF ready. Tap Share PDF again to choose an app.";return;}
      const payload=typeof File==="function"?{files:[new File([blob],filename,{type:"application/pdf"})],title:"మన బోడబండ — విరాళాల నివేదిక"}:null;
      if(payload&&navigator.share&&navigator.canShare?.(payload)){await navigator.share(payload);status.textContent="Share dialog completed.";}
      else save(blob);
    }catch(e){fail(e);}
  };
})();
