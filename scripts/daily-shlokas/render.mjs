import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const [date,output]=process.argv.slice(2);
if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')||!output)throw Error('Usage: render.mjs YYYY-MM-DD output.png');
const logo=await fs.readFile('assets/images/village/ramayana-daily-logo.webp');
if(createHash('sha256').update(logo).digest('hex')!=='66ad47dfdc7b210c1a30911149ee8bde1b6883a4517d83652e7c59e201e3ecad')throw Error('Original logo hash mismatch');
let script=await fs.readFile('assets/js/village-ramayana-daily.js','utf8');
const marker='window.SRMDCDailyRamayana={build,selection};';
if(script.split(marker).length!==2||!script.includes('async function makePoster('))throw Error('Phase 3A.2 renderer required');
script=script.replace(marker,'window.SRMDCDailyRamayana={build,selection,makePoster};');
const require=createRequire(path.join(process.env.PLAYWRIGHT_ROOT||process.cwd(),'package.json'));
const {chromium}=require('playwright');
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1080,height:1920}});
 // Prevent external requests; approved local code and embedded logo only.
 await page.route('**/*',route=>route.abort());
 await page.setContent('<!doctype html><html lang="te"><meta charset="utf-8"><body></body></html>');
 await page.addScriptTag({content:script});
 const bytes=await page.evaluate(async ({date,logo})=>{
  const [y,m,d]=date.split('-').map(Number);
  const selected=window.SRMDCDailyRamayana.selection(Date.UTC(y,m-1,d,1));
  if(selected.date!==date)throw Error('Date mismatch');
  const img=new Image();img.src='data:image/webp;base64,'+logo;
  const file=await window.SRMDCDailyRamayana.makePoster(selected.item,date,img);
  return Array.from(new Uint8Array(await file.arrayBuffer()));
 },{date,logo:logo.toString('base64')});
 const png=Buffer.from(bytes);
 if(png.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||png.readUInt32BE(16)!==1080||png.readUInt32BE(20)<900||png.length>6*1024*1024)throw Error('Unexpected poster image');
 await fs.writeFile(output,png);
 console.log('PASS: rendered PNG for '+date);
}finally{await browser.close();}
