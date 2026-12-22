import fs from 'node:fs/promises';
const [mode,file]=process.argv.slice(2);
const url=new URL(process.env.SRMDC_SUPABASE_URL||'');
if(url.protocol!=='https:'||!url.hostname.endsWith('.supabase.co')||url.username||url.password||url.pathname!=='/'||url.search||url.hash)throw Error('Use the Supabase project HTTPS URL');
const key=process.env.SRMDC_SUPABASE_PUBLISHABLE_KEY||'';
let anon=false;
try{anon=JSON.parse(Buffer.from(key.split('.')[1],'base64url')).role==='anon';}catch{}
if(!key.startsWith('sb_publishable_')&&!anon)throw Error('Use publishable/anon key only; never service-role or secret key');
const email=process.env.SRMDC_DAILY_PUBLISHER_EMAIL,password=process.env.SRMDC_DAILY_PUBLISHER_PASSWORD;
if(!email||!password)throw Error('Publisher credentials missing');
const base=url.origin;
async function req(endpoint,opts={},token){
 const response=await fetch(base+endpoint,{...opts,headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),...opts.headers},signal:AbortSignal.timeout(30000)});
 return response;
}
const auth=await req('/auth/v1/token?grant_type=password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
if(!auth.ok)throw Error('Publisher sign-in failed: HTTP '+auth.status);
const {access_token:token}=await auth.json();
if(!token)throw Error('Auth response missing token');
async function rpc(name,body={}){
 const response=await req('/rest/v1/rpc/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)},token);
 if(!response.ok){
  const error=await response.json().catch(()=>({}));
  // Report only a short database error code/message; never print headers or tokens.
  const code=String(error.code||'').replace(/[^A-Za-z0-9_]/g,'').slice(0,32);
  const message=String(error.message||'Database error').replace(/[\r\n]/g,' ').slice(0,240);
  throw Error(name+' failed: HTTP '+response.status+' '+code+' '+message);
 }
 return response.json();
}
const plan=await rpc('srmdc_daily_shloka_plan');
if(!/^\d{4}-\d{2}-\d{2}$/.test(plan.date)||plan.path!=='6f463106-2602-4f7f-b0da-2989afa68c2d/50ec7f2c-4d85-45a0-a361-c70eb55d6a6a/SRMDC-Ramayana-'+plan.date+'.png'||typeof plan.done!=='boolean')throw Error('Unexpected publisher plan');
if(mode==='plan'){
 if(process.env.GITHUB_OUTPUT)await fs.appendFile(process.env.GITHUB_OUTPUT,'date='+plan.date+'\nneeded='+(!plan.done)+'\n');
 console.log(plan.done?'PASS: daily image already published':'PASS: daily image needed: '+plan.date);
}else if(mode==='publish'){
 if(plan.done){console.log('PASS: already published');process.exit(0);}
 if(process.argv[4]!==plan.date)throw Error('Date rolled over, refusing mismatched image');
 const png=await fs.readFile(file);
 if(png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||png.readUInt32BE(16)!==1080||png.length>6*1024*1024)throw Error('Invalid PNG');
 const res=await req('/storage/v1/object/village-gallery/'+plan.path.split('/').map(encodeURIComponent).join('/'),{
  method:'POST',headers:{'Content-Type':'image/png','x-upsert':'false'},body:png
 },token);
 if(!res.ok){
  // Recover a previous upload after metadata failure. Never overwrite existing object.
  const error=await res.json().catch(()=>({}));
  if(!(res.status===409||String(error.statusCode)==='409'||String(error.error||'').toLowerCase()==='duplicate'))throw Error('PNG upload failed: HTTP '+res.status);
 }
 const published=await rpc('srmdc_daily_shloka_publish',{p_date:plan.date});
 if(!published.done||published.path!==plan.path)throw Error('Publish result not verified');
 console.log('PASS: published daily PNG: '+plan.date);
}else throw Error('Use plan or publish mode');
