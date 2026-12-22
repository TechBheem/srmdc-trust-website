/* SRMDC Rama Vaibhavam: daily devotional post, local read-only schedule.
   Ancient Sanskrit text, Telugu-script transliteration and original Telugu explanations.
   Numbering follows the linked IIT Kanpur edition. */
(() => {
  "use strict";
  const verses = [
    {ref:"3.37.13",kanda:"అరణ్యకాండ",topic:"ధర్మమే శ్రీరాముడు",verse:["రామో విగ్రహవాన్ ధర్మస్సాధుస్సత్యపరాక్రమః ।","రాజా సర్వస్య లోకస్య దేవానాం మఘవానివ ॥"],meaning:"శ్రీరాముడు ధర్మానికి సాకార రూపం. ఆయన సద్గుణ సంపన్నుడు; సత్యమే ఆయన పరాక్రమానికి ఆధారం. దేవతలకు ఇంద్రుడిలా లోకానికి రాజు.",practice:"మన గ్రామానికి సంబంధించిన ప్రతి పనిని నిజాయతీతో, ధర్మబద్ధంగా చేద్దాం."},
    {ref:"1.1.2",kanda:"బాలకాండ",topic:"సత్యం, కృతజ్ఞత",verse:["కో న్వస్మిన్ సామ్ప్రతం లోకే గుణవాన్ కశ్చ వీర్యవాన్ ।","ధర్మజ్ఞశ్చ కృతజ్ఞశ్చ సత్యవాక్యో దృఢవ్రతః ॥"],meaning:"సద్గుణాలు, ధైర్యం, ధర్మజ్ఞానం, కృతజ్ఞత, సత్యవాక్కు, దృఢమైన సంకల్పం కలిగిన వ్యక్తి ఎవరు అని వాల్మీకి నారదుని అడుగుతారు.",practice:"మనకు సహాయం చేసినవారిని గుర్తుంచుకుందాం; ఇచ్చిన మాటను నిలబెట్టుకుందాం."},
    {ref:"1.1.3",kanda:"బాలకాండ",topic:"సర్వజీవుల హితం",verse:["చారిత్రేణ చ కో యుక్తస్సర్వభూతేషు కో హితః ।","విద్వాన్ కః కస్సమర్థశ్చ కశ్చైకప్రియదర్శనః ॥"],meaning:"మంచి నడవడిక, సర్వజీవుల పట్ల హితం, జ్ఞానం, సామర్థ్యం, అందరికీ ఇష్టమైన వ్యక్తిత్వం కలిగినవారు ఎవరు అని వాల్మీకి అడుగుతారు.",practice:"మన చుట్టూ ఉన్నవారికి చేయగల చిన్న సహాయం ఈరోజే చేద్దాం."},
    {ref:"1.1.4",kanda:"బాలకాండ",topic:"ఆత్మనిగ్రహం",verse:["ఆత్మవాన్ కో జితక్రోధో ద్యుతిమాన్ కోఽనసూయకః ।","కస్య బిభ్యతి దేవాశ్చ జాతరోషస్య సంయుగే ॥"],meaning:"ఆత్మనిగ్రహం కలిగి, కోపాన్ని జయించి, తేజస్సుతో, అసూయ లేకుండా ఉండేవారు ఎవరు? అవసరమైనప్పుడు ఆయన రౌద్రానికి దేవతలు కూడా భయపడతారు అని వాల్మీకి ప్రశ్నిస్తారు.",practice:"అభిప్రాయభేదాలు వచ్చినప్పుడు ప్రశాంతంగా, గౌరవంగా మాట్లాడుదాం."},
    {ref:"1.1.16",kanda:"బాలకాండ",topic:"సమానత్వం",verse:["సర్వదాభిగతస్సద్భిస్సముద్ర ఇవ సింధుభిః ।","ఆర్యస్సర్వసమశ్చైవ సదైకప్రియదర్శనః ॥"],meaning:"నదులు సముద్రాన్ని చేరినట్లే సజ్జనులు రాముని ఆశ్రయిస్తారు. ఆయన అందరినీ సమానంగా చూసే సద్గుణవంతుడు.",practice:"మన గ్రామంలో ప్రతి వ్యక్తినీ గౌరవిద్దాం."},
    {ref:"1.1.17",kanda:"బాలకాండ",topic:"ధైర్యం, స్థిరత్వం",verse:["స చ సర్వగుణోపేతః కౌసల్యానందవర్ధనః ।","సముద్ర ఇవ గాంభీర్యే ధైర్యేణ హిమవానివ ॥"],meaning:"సర్వగుణ సంపన్నుడైన రాముడు కౌసల్యకు ఆనందాన్ని పెంచేవాడు; గాంభీర్యంలో సముద్రంలా, ధైర్యంలో హిమాలయంలా ఉంటాడు.",practice:"కష్టాలు వచ్చినా మన మంచి సంకల్పాన్ని వదలకుండా ముందుకు సాగుదాం."},
    {ref:"1.1.18",kanda:"బాలకాండ",topic:"ఓర్పు, క్షమ",verse:["విష్ణునా సదృశో వీర్యే సోమవత్ప్రియదర్శనః ।","కాలాగ్నిసదృశః క్రోధే క్షమయా పృథివీసమః ॥"],meaning:"పరాక్రమంలో విష్ణువుతో సమానం, దర్శనంలో చంద్రునిలా మనోహరుడు; రౌద్రంలో కాలాగ్నిలా, క్షమలో భూమిలా రాముడు ఉంటాడు.",practice:"బలంతో పాటు ఓర్పు, క్షమను కూడా పెంపొందించుకుందాం."},
    {ref:"2.109.13",kanda:"అయోధ్యాకాండ",topic:"సత్యమే మూలం",verse:["సత్యమేవేశ్వరో లోకే సత్యం పద్మాశ్రితా సదా ।","సత్యమూలాని సర్వాణి సత్యాన్నాస్తి పరం పదమ్ ॥"],meaning:"లోకంలో సత్యమే ఈశ్వరుడు. లక్ష్మి సత్యాన్ని ఆశ్రయిస్తుంది. సర్వానికి సత్యమే మూలం; సత్యానికి మించినది లేదు.",practice:"మన మాటల్లో, లావాదేవీల్లో, గ్రామ సేవలో సత్యాన్ని పాటిద్దాం."},
    {ref:"4.1.121",kanda:"కిష్కింధాకాండ",topic:"ఉత్సాహమే బలం",verse:["ఉత్సాహో బలవానార్య నాస్త్యుత్సాహాత్పరం బలమ్ ।","సోత్సాహస్యాస్తి లోకేఽస్మిన్ న కిఞ్చిదపి దుర్లభమ్ ॥"],meaning:"ఉత్సాహానికి మించిన బలం లేదు. పట్టుదలతో ప్రయత్నించే వ్యక్తికి ఈ లోకంలో సాధించలేనిది లేదనే భావాన్ని లక్ష్మణుడు రామునికి తెలియజేస్తాడు.",practice:"మన గ్రామ అభివృద్ధికి చిన్న అడుగుతోనైనా ఈరోజు తోడ్పడదాం."},
    {ref:"5.12.10",kanda:"సుందరకాండ",topic:"నిరాశ వద్దు",verse:["అనిర్వేదః శ్రియో మూలమనిర్వేదః పరం సుఖమ్ ।","అనిర్వేదో హి సతతం సర్వార్థేషు ప్రవర్తకః ॥"],meaning:"నిరాశ చెందకపోవడం అభ్యుదయానికి మూలం, గొప్ప సంతోషానికి ఆధారం. లక్ష్యాలను సాధించే ప్రయత్నాన్ని అది ముందుకు నడిపిస్తుంది అని హనుమంతుడు భావిస్తాడు.",practice:"అపజయం ఎదురైనా ధైర్యంగా మళ్లీ ప్రయత్నిద్దాం."},
    {ref:"6.18.32",kanda:"యుద్ధకాండ",topic:"అభయం, ఆశ్రయం",verse:["సకృదేవ ప్రపన్నాయ తవాస్మీతి చ యాచతే ।","అభయం సర్వభూతేభ్యో దదామ్యేతద్వ్రతం మమ ॥"],meaning:"ఒక్కసారి శరణు కోరి నేను నీ వాడిని అని వేడుకునే వారికి సర్వభూతాల నుండి అభయం ఇస్తాను; ఇదే నా వ్రతం అని రాముడు విభీషణుని ఆశ్రయించే సందర్భంలో చెబుతాడు.",practice:"సహాయం కోరేవారి పట్ల దయతో స్పందిద్దాం."}
  ];
  // Illustrative fictional stories, not reports of actual village events.
  const stories = {
  "3.37.13": [
    "నిజాయతీకి నిలువెత్తు ఉదాహరణ",
    "ఒక గ్రామంలో ఆలయ నిర్మాణానికి సామగ్రి కొనుగోలు చేసిన సేవకుడికి దుకాణదారు పొరపాటున వెయ్యి రూపాయలు ఎక్కువగా తిరిగి ఇచ్చాడు. ఆ సేవకుడు ఎవరూ చూడకపోయినా వెంటనే దుకాణానికి వెళ్లి ఆ డబ్బును తిరిగి ఇచ్చాడు. అతని నిజాయతీని చూసి దుకాణదారు ఆనందించాడు.",
    "ఎవరూ చూడనప్పుడు కూడా సరైన పని చేయడమే ధర్మం."
  ],
  "1.1.2": [
    "ఇచ్చిన మాటకు విలువ",
    "ఒక రైతు అనారోగ్యంతో పొలానికి వెళ్లలేకపోయాడు. గతంలో అతను తనకు సహాయం చేశాడని గుర్తుచేసుకున్న పొరుగువాడు, ఈసారి పంట కోతకు సహాయం చేస్తానని మాట ఇచ్చాడు. తన పనులు ఉన్నప్పటికీ సమయానికి వెళ్లి ఆ మాటను నిలబెట్టుకున్నాడు.",
    "మేలు చేసినవారిని మరచిపోకుండా, ఇచ్చిన మాటను నిలబెట్టుకోవడం గొప్ప గుణం."
  ],
  "1.1.3": [
    "ఒక చిన్న మంచి పని",
    "పాఠశాలకు వెళ్లే దారిలో ఒక బాలిక దాహంతో ఉన్న పక్షులను చూసింది. ఇంటికి వెళ్లాక తల్లితో కలిసి ఇంటి ముందు నీటి పాత్రను పెట్టింది. ప్రతిరోజూ దాన్ని శుభ్రం చేసి నీరు నింపింది. ఆమెను చూసి మరికొన్ని కుటుంబాలు కూడా అలాగే చేశాయి.",
    "చిన్న దయా చర్య కూడా సర్వజీవుల హితానికి దారితీస్తుంది."
  ],
  "1.1.4": [
    "కోపానికి బదులు సంభాషణ",
    "ఇద్దరు పొరుగువారికి నీటి పంపిణీ విషయంలో అభిప్రాయభేదం వచ్చింది. ఒకరు కోపంగా మాట్లాడినా మరొకరు ఆవేశపడకుండా అతని సమస్యను విన్నారు. ఇద్దరూ కూర్చొని సమయాలను పంచుకుని సమస్యను శాంతియుతంగా పరిష్కరించుకున్నారు.",
    "కోపం మీద విజయం సాధించడం గొప్ప ఆత్మనిగ్రహం."
  ],
  "1.1.16": [
    "అందరికీ సమాన గౌరవం",
    "ఒక గ్రామ కార్యక్రమానికి ధనవంతులు, రోజువారీ కూలీలు, వృద్ధులు అందరూ వచ్చారు. నిర్వాహకులు ఎవరి స్థాయినీ బట్టి కాకుండా అందరినీ ఒకే గౌరవంతో స్వాగతించారు. ప్రతి ఒక్కరి అభిప్రాయాన్ని వినడంతో కార్యక్రమం మరింత ఐక్యంగా జరిగింది.",
    "మనుషుల విలువ వారి డబ్బుతో కాదు; అందరినీ సమానంగా గౌరవించాలి."
  ],
  "1.1.17": [
    "కష్టంలో ధైర్యం",
    "ఒక కుటుంబం చిన్న వ్యాపారం మొదలుపెట్టింది. మొదటి నెలలో ఆశించిన ఆదాయం రాకపోయినా తొందరపడి అప్పులు చేయకుండా ఏం తప్పిందో పరిశీలించింది. ఖర్చులను సరిచూసుకుని, అనుభవజ్ఞుల సలహాతో నెమ్మదిగా పనిని మెరుగుపర్చుకుంది.",
    "కష్టాల సమయంలో స్థిరమైన మనసు, ధైర్యం, ఆలోచన అవసరం."
  ],
  "1.1.18": [
    "క్షమతో స్నేహం నిలుస్తుంది",
    "ఇద్దరు స్నేహితుల్లో ఒకరు తెలియక మరొకరి పనిముట్టును పాడుచేశారు. జరిగినది దాచకుండా నిజం చెప్పి క్షమాపణ కోరారు. యజమాని కోపంతో తిట్టకుండా, కలిసి దాన్ని మరమ్మతు చేసుకున్నారు. వారి స్నేహం మరింత బలపడింది.",
    "తప్పును సరిదిద్దే అవకాశం ఇవ్వడం ఓర్పు, క్షమకు చిహ్నం."
  ],
  "2.109.13": [
    "సత్యంతో నమ్మకం",
    "గ్రామ సేవా కార్యక్రమానికి సేకరించిన విరాళాల లెక్కలు చూసే వ్యక్తికి ఒక రసీదులో చిన్న తప్పు కనిపించింది. దాన్ని దాచకుండా కమిటీకి చెప్పి, అసలు ఆధారాలతో లెక్కను సరిచేశాడు. పారదర్శకంగా వ్యవహరించడంతో సభ్యుల నమ్మకం నిలిచింది.",
    "నిజాన్ని చెప్పడం, తప్పును సరిచేయడం విశ్వాసానికి పునాది."
  ],
  "4.1.121": [
    "ఉత్సాహంతో గ్రామ సేవ",
    "ఒక గ్రామ వీధిలో చెత్త పెరిగింది. కొంతమంది యువకులు అందరూ వస్తారని ఎదురుచూడకుండా, అనుమతితో చిన్న శుభ్రత కార్యక్రమం ప్రారంభించారు. వారి ఉత్సాహాన్ని చూసి మరికొందరు చేరారు. కలిసి వీధిని శుభ్రం చేసి నిర్వహణకు ప్రణాళిక రూపొందించారు.",
    "మంచి పనిలో చిన్న ప్రయత్నమే పెద్ద మార్పుకు బీజం."
  ],
  "5.12.10": [
    "మళ్లీ ప్రయత్నిస్తే మార్గం కనిపిస్తుంది",
    "ఒక విద్యార్థి పరీక్షలో ఆశించిన మార్కులు పొందలేక నిరాశపడ్డాడు. ఉపాధ్యాయుడితో మాట్లాడి తనకు కష్టమైన పాఠాలను గుర్తించాడు. ప్రతిరోజూ కొంత సమయం సాధన చేసి తదుపరి పరీక్షలో మెరుగైన ఫలితం సాధించాడు.",
    "అపజయం అంతం కాదు; నేర్చుకుని మళ్లీ ప్రయత్నించడం ముఖ్యం."
  ],
  "6.18.32": [
    "సహాయం కోరినవారికి అండ",
    "ఒక వృద్ధుడు అనారోగ్యంతో ఆసుపత్రికి వెళ్లేందుకు సహాయం కోరాడు. అతని పరిస్థితిని తెలుసుకున్న గ్రామస్తులు కుటుంబ సభ్యులకు సమాచారం ఇచ్చి, సురక్షితంగా ఆసుపత్రికి చేరేందుకు సహకరించారు. అతనికి ఒంటరిగా లేననే ధైర్యం కలిగింది.",
    "ఆశ్రయం కోరేవారికి మనకు సాధ్యమైన సురక్షితమైన సహాయం అందించాలి."
  ]
};
  // At 06:00 IST (00:30 UTC), the next devotional day begins.
  const DAY=86400000, START=Date.UTC(2026,11,22)/DAY, SHIFT=30*60000;
  function selection(now=Date.now()) {
    const day=Math.floor((now-SHIFT)/DAY);
    const index=((day-START)%verses.length+verses.length)%verses.length;
    return {item:verses[index],date:new Date(day*DAY).toISOString().slice(0,10)};
  }
  const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  const source=item=>"https://heritage.iitk.ac.in/VRAM/"+item.ref;
  // Draw a complete Telugu devotional poster at fixed width, irrespective of viewport.
  async function makePoster(item,date,logo){
    const font='"Nirmala UI","Noto Sans Telugu","Gautami",sans-serif';
    const sample=item.verse.join(" ")+item.meaning+stories[item.ref].join(" ")+item.practice;
    if(document.fonts){ await Promise.all([document.fonts.load("400 32px "+font,sample),document.fonts.load("700 36px "+font,sample)]); await document.fonts.ready; }
    if(logo.decode)await logo.decode();
    if(!logo.naturalWidth)throw new Error("Original logo not loaded");
    const W=1080, M=52, inner=W-2*M;
    const canvas=document.createElement("canvas");canvas.width=W;
    let ctx=canvas.getContext("2d");
    const C={maroon:"#77242a",gold:"#bb8736",ink:"#38261e",green:"#25583d",muted:"#796140"};
    const f=(size,bold=false)=> (bold?"700 ":"400 ")+size+"px "+font;
    function wrap(text,width,size,bold=false){
      ctx.font=f(size,bold);
      const result=[];
      for(const para of String(text).split("\n")){
        let line="";
        for(const word of para.split(/\s+/).filter(Boolean)){
          if(ctx.measureText(word).width>width){
            if(line){result.push(line);line="";}
            const clusters=typeof Intl.Segmenter==="function"?Array.from(new Intl.Segmenter("te",{granularity:"grapheme"}).segment(word),s=>s.segment):Array.from(word);
            for(const cluster of clusters){
              if(line&&ctx.measureText(line+cluster).width>width){result.push(line);line="";}
              line+=cluster;
            }
          }else{
            const next=line?line+" "+word:word;
            if(line&&ctx.measureText(next).width>width){result.push(line);line=word;}else line=next;
          }
        }
        if(line)result.push(line);
      }
      return result.length?result:[""];
    }
    const blocks=[];
    let y=272;
    function block(text,{size=34,bold=false,color=C.ink,align="left",x=M+24,width=inner-48,leading=1.5,after=8}={}){
      const lines=wrap(text,width,size,bold);
      const lineHeight=Math.ceil(size*leading);
      const b={lines,size,bold,color,align,x,width,y,lineHeight};blocks.push(b);
      y+=lines.length*lineHeight+after;return b;
    }
    function section(fill,border,fn){
      const top=y;y+=22;fn();y+=8;
      const end=y; blocks.push({box:true,top,end,fill,border});y+=20;
    }
    block(item.topic,{size:44,bold:true,color:C.maroon,align:"center",after:12});
    section("#fbedd1","#d6b06d",()=>{
      for(const line of item.verse)block(line,{size:37,bold:true,color:C.maroon,align:"center",leading:1.55,after:3});
    });
    block("భావం",{size:34,bold:true,color:C.maroon,after:0});
    block(item.meaning,{after:21});
    const [storyTitle,storyText,lesson]=stories[item.ref];
    section("#fff8e7","#d5b06b",()=>{
      block("జీవితంలో రామాయణం",{size:31,bold:true,color:"#95601f",after:0});
      block(storyTitle,{size:39,bold:true,color:C.maroon,after:5});
      block(storyText,{size:34,after:13});
      block("నీతి: "+lesson,{size:34,bold:true,color:C.green,after:5});
      block("రోజువారీ జీవితానికి సంబంధించిన ఊహాత్మక ఉదాహరణ.",{size:24,color:C.muted,after:0});
    });
    section("#eef2df","#b6c298",()=>{
      block("నేటి ఆచరణ",{size:32,bold:true,color:C.green,after:0});
      block(item.practice,{size:33,color:C.green,after:0});
    });
    block("జై శ్రీరామ్",{size:40,bold:true,color:C.maroon,align:"center",after:0});
    block("మూలం: వాల్మీకి రామాయణం • "+item.ref,{size:24,color:C.muted,align:"center",after:0});
    block("Sri Rama Mandira Devasthana Charitable Trust",{size:24,color:C.muted,align:"center",after:12});
    canvas.height=Math.ceil(y+30);
    ctx=canvas.getContext("2d");
    const bg=ctx.createLinearGradient(0,0,W,canvas.height);bg.addColorStop(0,"#fff1ce");bg.addColorStop(.24,"#fffdf4");bg.addColorStop(1,"#fff6df");
    ctx.fillStyle=bg;ctx.fillRect(0,0,W,canvas.height);
    function rect(x,top,w,h,r,fill,stroke,line=2){
      ctx.beginPath();ctx.roundRect(x,top,w,h,r);ctx.fillStyle=fill;ctx.fill();
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke();}
    }
    rect(15,15,W-30,canvas.height-30,26,"rgba(255,255,255,0)",C.gold,4);
    rect(25,25,W-50,canvas.height-50,20,"rgba(255,255,255,0)","#e3c17e",1.5);
    rect(M,48,inner,192,18,"#fae4b1","#c79849");
    // Preserve source artwork without cropping or distorting its circular border.
    const s=160, lx=W-M-20-s;ctx.save();ctx.beginPath();ctx.arc(lx+s/2,64+s/2,s/2,0,Math.PI*2);ctx.clip();ctx.drawImage(logo,lx,64,s,s);ctx.restore();
    function heading(text,x,yy,size,color,bold=true,align="left"){
      ctx.font=f(size,bold);ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline="top";ctx.fillText(text,x,yy);
    }
    heading("మన బోడబండ",M+26,62,48,C.maroon);
    heading("నేటి రామాయణ శ్లోకం",M+26,126,39,C.green);
    heading(date.split("-").reverse().join("/")+" • "+item.kanda+" "+item.ref,M+26,188,27,C.muted,false);
    for(const b of blocks.filter(b=>b.box))rect(M,b.top,inner,b.end-b.top,14,b.fill,b.border);
    for(const b of blocks.filter(b=>!b.box)){
      b.lines.forEach((line,i)=>heading(line,b.align==="center"?b.x+b.width/2:b.x,b.y+i*b.lineHeight,b.size,b.color,b.bold,b.align));
    }
    const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("PNG export failed")),"image/png"));
    return new File([blob],"SRMDC-Ramayana-"+date+".png",{type:"image/png"});
  }
  function addPosterActions(actions,item,date,logo){
    const shareImage=el("button","srmdc-daily-image-share","WhatsApp • చిత్రం పంచుకోండి");
    const download=el("button","srmdc-daily-image-download","PNG డౌన్‌లోడ్");
    const status=el("span","srmdc-daily-image-status","");
    status.setAttribute("role","status");
    shareImage.type=download.type="button";
    shareImage.disabled=download.disabled=true;
    actions.append(shareImage,download,status);
    let file;
    function save(){
      if(!file)return;
      const url=URL.createObjectURL(file),a=document.createElement("a");
      a.href=url;a.download=file.name;document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
    }
    function fallback(){
      save();status.textContent="చిత్రం డౌన్‌లోడ్ అయింది. WhatsApp లో ఫోటోగా జత చేయండి.";
    }
    download.addEventListener("click",()=>{save();status.textContent="చిత్రాన్ని WhatsApp లో ఫోటోగా జత చేయండి.";});
    shareImage.addEventListener("click",()=>{
      if(!file)return;
      if(typeof navigator.share==="function"&&typeof navigator.canShare==="function"&&navigator.canShare({files:[file]})){
        navigator.share({files:[file]}).catch(error=>{if(error.name!=="AbortError")fallback();});
      }else fallback();
    });
    status.textContent="చిత్రం సిద్ధమవుతోంది…";
    makePoster(item,date,logo).then(result=>{
      file=result;shareImage.disabled=download.disabled=false;status.textContent="";
    }).catch(error=>{
      console.warn("Daily Ramayana PNG",error);status.textContent="చిత్రం సిద్ధం కాలేదు. పేజీని మళ్లీ లోడ్ చేయండి.";
    });
  }
  function build(){
    const overview=document.querySelector("#overview");
    if(!overview)return null;
    const card=el("article","srmdc-daily-ramayana");
    card.id="srmdcDailyRamayana";card.hidden=true;card.tabIndex=-1;
    card.setAttribute("aria-labelledby","srmdcDailyRamayanaTitle");
    const welcome=overview.querySelector(".welcome-card");
    if(welcome)welcome.after(card);else overview.prepend(card);
    let current=null;
    function render(now=Date.now()){
      const {item,date}=selection(now);
      if(current?.date===date&&!card.hidden)return {id:"ramayana:"+date,title:"నేటి రామాయణ శ్లోకం • "+item.topic,section:"overview"};
      current={item,date};
      const header=el("div","srmdc-daily-header");
      const img=el("img","srmdc-daily-art");img.src="../assets/themes/rama-vaibhavam-v2/icons/akhanda-jyoti.png";img.alt="";
      const title=el("div","srmdc-daily-heading");
      const h=el("h2","","నేటి రామాయణ శ్లోకం");h.id="srmdcDailyRamayanaTitle";
      title.append(h,el("p","",date.split("-").reverse().join("/")+" • "+item.kanda+" "+item.ref));
      const deity=el("img","srmdc-daily-family");deity.src="../assets/images/village/ramayana-daily-logo.webp";deity.alt="శ్రీ సీతారామ లక్ష్మణ హనుమంతులు";
      header.append(img,title,deity);
      const content=el("div","srmdc-daily-content");
      content.append(el("h3","",item.topic));
      const verse=el("blockquote","srmdc-daily-verse");
      item.verse.forEach(line=>verse.append(el("span","",line)));content.append(verse);
      const meaning=el("section","srmdc-daily-meaning");
      meaning.append(el("h4","","భావం"),el("p","",item.meaning));
      const practice=el("section","srmdc-daily-practice");
      practice.append(el("h4","","నేటి ఆచరణ"),el("p","",item.practice));
      const [storyTitle,storyText,lesson]=stories[item.ref];
      const story=el("section","srmdc-daily-story");
      story.append(el("h4","","జీవితంలో రామాయణం"),el("h5","",storyTitle),el("p","",storyText),
        el("p","srmdc-daily-lesson","నీతి: "+lesson),
        el("small","srmdc-daily-disclaimer","రోజువారీ జీవితానికి సంబంధించిన ఊహాత్మక ఉదాహరణ."));
      content.append(meaning,story,practice);
      const actions=el("div","srmdc-daily-actions");
      const read=el("a","srmdc-daily-source","మూల శ్లోకం");read.href=source(item);read.target="_blank";read.rel="noopener noreferrer";
      const share=el("a","srmdc-daily-share","WhatsApp • టెక్స్ట్");
      share.href="https://wa.me/?text="+encodeURIComponent(["నేటి రామాయణ శ్లోకం",date.split("-").reverse().join("/")+" • "+item.kanda+" "+item.ref,item.topic,"",...item.verse,"","భావం: "+item.meaning,"","జీవితంలో రామాయణం: "+storyTitle,storyText,"నీతి: "+lesson,"(ఊహాత్మక ఉదాహరణ)","","నేటి ఆచరణ: "+item.practice,"","మూలం: "+source(item),"జై శ్రీరామ్!"].join("\n"));
      share.target="_blank";share.rel="noopener noreferrer";
      actions.append(read,share);addPosterActions(actions,item,date,deity);content.append(actions);
      card.replaceChildren(header,content);card.hidden=false;
      return {id:"ramayana:"+date,title:"నేటి రామాయణ శ్లోకం • "+item.topic,section:"overview"};
    }
    return {render,stop(){current=null;card.hidden=true;card.replaceChildren();},open(){if(card.hidden)return;card.focus({preventScroll:true});card.scrollIntoView({behavior:"smooth",block:"start"});}};
  }
  window.SRMDCDailyRamayana={build,selection};
})();
