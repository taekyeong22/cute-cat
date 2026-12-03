import {chromium} from '/opt/npm-tools/node_modules/playwright/index.mjs';
import {readFile} from 'node:fs/promises';import path from 'node:path';import {types} from './probe.mjs';
const root=process.argv[2];const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
async function run(serverBuild,label){
 const page=await browser.newPage();const navs=[];let checks=0;
 page.on('framenavigated',f=>{if(f===page.mainFrame())navs.push(new URL(f.url()).search||'(none)');});
 await page.route('**/*',async r=>{const u=new URL(r.request().url());if(u.host!=='game.local')return r.abort();let p=path.join(root,decodeURIComponent(u.pathname));if(u.pathname==='/')p=path.join(root,'index.html');try{let body=await readFile(p);
  if(p.endsWith('index.html')){let html=body.toString();const isCheck=u.searchParams.has('build-check'),fresh=u.searchParams.get('v');if(isCheck)checks++;
   // phone has the cached old page (100); the server (check requests and ?v= reloads) has serverBuild
   const cur=Number(html.match(/name="nyang-build" content="(\d+)"/)[1]);const build=(isCheck||fresh)?serverBuild(cur):cur;html=html.replace('content="'+cur+'"','content="'+build+'"');body=Buffer.from(html);}
  r.fulfill({body,contentType:types[path.extname(p)]||'text/html'});}catch{r.fulfill({status:404,body:''});}});
 await page.goto('http://game.local/');await page.waitForTimeout(4000);
 const saveKept=await page.evaluate(()=>!!document.getElementById('bootScreen'));
 console.log(label,JSON.stringify({navs,checks,final:page.url()}));await page.close();
}
await run(c=>c,'same-build');
await run(c=>c+1,'newer-build');
await browser.close();
