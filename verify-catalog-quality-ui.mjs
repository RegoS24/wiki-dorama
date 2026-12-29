import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const origin='https://wiki-dorama-snow.buddingpanel17.chatgpt.site',service='https://wiki-dorama-cinema.buddingpanel17.chatgpt.site';
const base=path.resolve('public'),browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.woff2':'font/woff2'};
const created=new Date('2026-12-30T00:00:00Z').toISOString();
let queries=[],partial=false;
const fakeQuality={checkedAt:created,media:{posters:{complete:true,items:[{id:'1',state:'approved'},{id:'3',state:'legacy'},{id:'4',state:'uncertain'}]},actors:{complete:true,items:[]}},history:[{id:1,title:'Fixture revision',rev:3,stamp:Date.parse(created),hidden:0}],actorEdits:[]};
async function setup(owner,editor,viewport){
 const context=await browser.newContext({viewport,serviceWorkers:'block'}),page=await context.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url()),method=route.request().method();
  if(u.origin===service&&u.pathname==='/api'){
   const body=JSON.parse(route.request().postData()||'{}');queries.push(body.op);
   let response={ok:true};let status=200;
   if(body.op==='load')response={person:'fixture',owner,editor,kodik:false,items:{1:{imdb:'ttfixture'},2:{imdb:'ttfixture'}},actors:{},prefs:null,hits:[],votes:[]};
   else if(body.op==='panel')response={roles:[],problems:[],comments:[],stats:[]};
   else if(body.op==='catalog.backup.status')response={lastDaily:null};
   else if(body.op==='catalog.quality'){
    if(!owner){status=403;response={error:'Denied'}}
    else if(partial){status=503;response={error:'Unavailable'}}
    else response=fakeQuality;
   }
   else if(body.op==='catalog.history')response={id:1,current:3,canRestore:owner,revisions:[{rev:3,title:'Fixture revision',stamp:Date.parse(created)}]};
   else if(body.op.startsWith('auth.'))response={ok:false};
   return route.fulfill({status,contentType:'application/json',headers:{'Access-Control-Allow-Origin':origin},body:JSON.stringify(response)});
  }
  if(u.origin===origin&&u.pathname==='/api/permit')return route.fulfill({contentType:'application/json',body:JSON.stringify({exp:Date.now()+600000,pass:'a'.repeat(64)})});
  if(u.origin===origin&&method==='GET'){
   const f=path.resolve(base,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));
   if(f.startsWith(base+'/'))try{return route.fulfill({contentType:mime[path.extname(f)]||'application/octet-stream',body:await fs.readFile(f)})}catch{}
  }
  return route.abort();
 });
 await page.goto(origin+'/#profile-settings');
 await page.locator('#opening').waitFor({state:'detached',timeout:16000});
 return {context,page,errors};
}
try{
 let {context,page,errors}=await setup(true,true,{width:390,height:844});
 await page.locator('[data-studio]').first().click({timeout:15000});
 await page.locator('[data-quality]').click();
 await page.waitForFunction(()=>document.querySelector('#qualityStatus')?.textContent.includes('инвентаризация завершена'),{},{timeout:15000});
 assert.match(await page.locator('#qualityMetrics').innerText(),/объекты R2/);
 await page.locator('#qualitySearch').fill('1');
 assert.match(await page.locator('#qualityRows').innerText(),/ID 1/);
 await page.locator('[data-quality-tab="duplicates"]').click();
 const duplicateRows=await page.locator('#qualityRows').innerText();assert.match(duplicateRows,/Возможные совпадения/);
 assert.equal(await page.locator('#qualityRows button').filter({hasText:/Объединить|Удалить/}).count(),0);
 await page.locator('[data-quality-tab="actors"]').click();
 assert.match(await page.locator('#qualityRows').innerText(),/Найдено/);
 await page.locator('[data-quality-tab="history"]').click();
 assert.match(await page.locator('#qualityRows').innerText(),/Fixture revision/);
 assert.match(await page.locator('#qualityRows').innerText(),/не хронологический журнал/);
 const overflow=await page.locator('.quality-dashboard').evaluate(e=>e.scrollWidth>e.clientWidth+2);
 assert.equal(overflow,false,'mobile dashboard must not overflow');
 if(process.env.QUALITY_SCREENSHOT)await page.screenshot({path:process.env.QUALITY_SCREENSHOT});
 await page.locator('[data-title-history="1"]').click();
 await page.locator('#titleHistory').getByText(/Версия 3/).waitFor({timeout:10000});
 assert(!errors.some(x=>/quality|qualityCatalog|Cannot read|undefined is not/.test(x)),errors.join('\n'));
 await context.close();
 partial=true;
 ({context,page}=await setup(true,true,{width:1024,height:768}));
 await page.locator('[data-studio]').first().click();await page.locator('[data-quality]').click();
 await page.waitForFunction(()=>document.querySelector('#qualityStatus')?.textContent.includes('R2 и журнал недоступны'),{},{timeout:15000});
 assert.match(await page.locator('#qualityMetrics').innerText(),/Полнота проверки неизвестна/);await context.close();
 const before=queries.filter(x=>x==='catalog.quality').length;
 ({context,page}=await setup(false,true,{width:1024,height:768}));
 await page.locator('[data-studio]').first().click();assert.equal(await page.locator('[data-quality]').count(),0);
 await page.evaluate(()=>catalogQualityDashboard());assert.equal(await page.locator('.quality-dashboard').count(),0);
 assert.equal(queries.filter(x=>x==='catalog.quality').length,before);await context.close();
 console.log('OK: real app profile settings → creator studio → quality panel, mobile layout, search, duplicates, actor tab, journal → history, partial failure and editor denial (mock transport; no live auth)');
}finally{await browser.close()}
