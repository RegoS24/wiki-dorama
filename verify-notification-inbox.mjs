import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const origin='https://wiki-dorama-snow.buddingpanel17.chatgpt.site',base=path.resolve('public');
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.woff2':'font/woff2'};
const context=await browser.newContext({viewport:{width:360,height:800},serviceWorkers:'block',isMobile:true,hasTouch:true,deviceScaleFactor:1});
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));
await page.route('**/*',async route=>{
 const u=new URL(route.request().url()),method=route.request().method();
 if(u.pathname==='/api'&&method==='POST'){
  const body=JSON.parse(route.request().postData()||'{}');
  return route.fulfill({contentType:'application/json',headers:{'Access-Control-Allow-Origin':origin},body:JSON.stringify(body.op==='load'?{person:'fixture',owner:false,editor:false,kodik:false,items:{},actors:{},prefs:null,hits:[],votes:[]}:body.op==='track.status'?{following:[],notifications:[],unread:0}: {ok:true})});
 }
 if(u.origin===origin&&u.pathname==='/api/permit')return route.fulfill({contentType:'application/json',body:JSON.stringify({exp:Date.now()+600000,pass:'a'.repeat(64)})});
 if(u.origin===origin&&method==='GET'){
  const file=path.resolve(base,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));
  if(file.startsWith(base+'/'))try{return route.fulfill({contentType:mime[path.extname(file)]||'application/octet-stream',body:await fs.readFile(file)})}catch{}
 }
 return route.abort();
});
async function open(){await page.goto(origin+'/#profile');await page.locator('#opening').waitFor({state:'detached',timeout:17000});await page.evaluate(()=>document.documentElement.dataset.vkShell='1');}
try{
 await open();
 await page.evaluate(()=>{quest('open');quest('open');me.guessed=true;saveMe()});
 const entries=await page.evaluate(()=>rewardNotificationRows());
 assert.equal(entries.filter(x=>x.id.endsWith(':open')).length,1);
 assert.equal(entries.filter(x=>x.id==='achievement:expert').length,1);
 const bell=page.locator('.trackBell');assert.equal(await bell.isVisible(),true);
 const rect=await bell.boundingBox();assert(rect&&rect.width>=38&&rect.height>=38&&Math.abs(rect.width-rect.height)<=1,JSON.stringify(rect));
 assert.equal(await page.locator('[data-track-badge]').innerText(),String(entries.filter(e=>!e.seen).length));
 await bell.click();const inbox=page.locator('#notificationInboxBody');await inbox.getByText('Достижение получено',{exact:false}).first().waitFor();
 assert(await inbox.innerText().then(s=>s.includes('Задание выполнено')));
 assert(!/Подключить профиль|Твои уведомления|Способы доставки|Gmail|ВКонтакте/.test(await inbox.innerText()));
 assert(await inbox.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'mobile overflow');
 assert.equal(await inbox.locator('.noticeRow').count(),entries.length);
 await inbox.locator('[data-notice-read="achievement:expert"]').click();
 assert.equal(await inbox.locator('[data-notice-read="achievement:expert"]').isDisabled(),true);
 await inbox.locator('[data-notice-delete="achievement:expert"]').click();
 assert.equal(await inbox.locator('[data-notice-read="achievement:expert"]').count(),0);
 await open();const reload=await page.evaluate(()=>visibleRewardNotifications());
 assert(!reload.some(e=>e.id==='achievement:expert'));
 await page.locator('.trackBell').click();
 assert.equal(await inbox.locator('.noticeRow').count(),entries.length-1);
 assert.equal(await page.evaluate(()=>rewardNotificationRows().some(e=>e.id==='achievement:expert')),true);
 assert(!errors.length,errors.join('\n'));
 console.log('OK: 360px mobile layout with VK safe-area CSS, round visible bell, duplicate-safe quest/achievement entries, unread badge, mark read, guest reload, independent profile histories; live VK Bridge and server profile sync not exercised.');
}finally{await browser.close()}
