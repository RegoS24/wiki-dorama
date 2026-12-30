import fs from 'node:fs';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
const primary='https://regos24.github.io/wiki-dorama/';
const service='https://wiki-dorama-cinema.buddingpanel17.chatgpt.site';
const mirror=service+'/app/';
const html=fs.readFileSync('index.html','utf8');
for(const base of [primary,mirror]){
 const other=base===primary?mirror:primary;
 const cachesByName=new Map(),events={},urlOf=k=>typeof k==='string'?k:k.url;
 const caches={
  async open(id){
   if(!cachesByName.has(id))cachesByName.set(id,new Map());
   const bucket=cachesByName.get(id);
   return {
    put:async(k,v)=>bucket.set(urlOf(k),v.clone()),
    match:async k=>bucket.get(urlOf(k))?.clone(),
    keys:async()=>Array.from(bucket.keys(),url=>({url})),
    delete:async k=>bucket.delete(k)
   };
  },
  keys:async()=>[...cachesByName.keys()],delete:async id=>cachesByName.delete(id)
 };
 let mode='corrupt',fallbacks=0;
 const remote=async (input,params)=>{
  const url=urlOf(input),backup=url.startsWith(other);
  if(mode==='offline')throw Error('offline');
  if(mode==='failed')return new Response('unavailable',{status:503});
  if(url==='https://i.mydramalist.com/O8VAYg_5s.jpg'){return new Response(new Uint8Array([255,216,255,1,2]),{headers:{'Content-Type':'image/jpeg'}})}
  assert(url.startsWith(base)||backup);
  assert.equal(params.credentials,'omit');
  assert.equal(params.referrerPolicy,'no-referrer');
  const path=url.slice((backup?other:base).length).split('?')[0];
  assert(path,'the offline page must come from the release, never from a navigation request');
  if(backup)fallbacks++;
  if(/\.(?:js|css)$/.test(path))assert.equal(params.cache,'reload');
  if(path==='public/catalog.js'&&(mode==='corrupt'||!backup))return new Response('invalid content');
  return new Response(fs.readFileSync(path||'index.html'),{headers:{'Content-Type':path?'text/javascript':'text/html'}});
 };
 const self={registration:{scope:base},addEventListener:(k,fn)=>events[k]=fn,clients:{claim(){}}};
 runInNewContext(fs.readFileSync('poster-worker.js','utf8'),{self,URL,Request,Response,caches,AbortSignal,TextEncoder,crypto,fetch:remote});
 function lifecycle(event){let ready;events[event]({waitUntil:p=>ready=p});return ready}
 await assert.rejects(lifecycle('install'),/Unavailable/);
 assert.equal(cachesByName.size,0);
 mode='online';fallbacks=0;
 await lifecycle('install');await lifecycle('activate');
 assert.equal(fallbacks,1);
 const assets=[...cachesByName.values()][0];
 assert(assets.size>35);
 assert([...assets.keys()].every(url=>url.startsWith(base)&&!url.includes('sign=')&&!url.includes('vk_user_id')));
 const call=(extra={})=>{
  let result;
  events.fetch({request:{url:base+'?vk_user_id=123&sign=test',headers:new Headers(),mode:'navigate',method:'GET',...extra},respondWith:p=>result=p});return result;
 };
 async function offlineStatus(){
  let task,status;
  events.message({data:'wiki-dorama:offline-status',ports:[{postMessage:value=>status=value}],waitUntil:p=>task=p});
  await task;return status;
 }
 assert.equal(await offlineStatus(),true);
 mode='failed';assert.equal(await (await call()).text(),html);
 mode='offline';assert.equal(await (await call()).text(),html);
 for(const [,path]of html.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css)\?v=[a-f0-9]{12})"/g)){
  const r=await call({url:base+'public/'+path,mode:'no-cors'});
  assert.equal(await r.text(),fs.readFileSync('public/'+path.split('?')[0],'utf8'));
 }
 mode='online';
 const portrait={url:'https://i.mydramalist.com/O8VAYg_5s.jpg',destination:'image',mode:'no-cors'};
 assert.equal((await call(portrait)).status,200);
 mode='offline';
 assert.deepEqual(new Uint8Array(await (await call(portrait)).arrayBuffer()),new Uint8Array([255,216,255,1,2]));
 assert.equal(call({...portrait,url:'https://i.mydramalist.com/O8VAYg_5s.jpg?private=1'}),undefined);
 assets.delete([...assets.keys()].find(p=>p.includes('catalog.js')));
 assert.equal(await offlineStatus(),false);
 for(const opts of [{method:'POST'},{headers:new Headers({Authorization:'Bearer example'})},{url:base+'public/app.js?v=abcd&sign=test'},{url:service+'/api'},{url:service+'/cast/440?key=test',destination:'image'},{url:'https://vk.ru/video_ext.php'},{url:'https://other.invalid/app/'}])assert.equal(call(opts),undefined);
}
console.log('OK: both origins, integrity, unavailable asset, failed navigation, offline catalogue, scope and VK privacy');
const code=fs.readFileSync('public/recovery.js','utf8');
let attempts=0,mode='network';const timeouts=[];
const ctx={service,AbortSignal:{timeout:ms=>{timeouts.push(ms);return AbortSignal.timeout(ms)}},setTimeout:fn=>fn(),navigator:{onLine:true},fetch:async(url,params)=>{
 assert.equal(url,service+'/api');assert.equal(params.credentials,'omit');assert.equal(params.priority,'high');assert.equal(params.cache,'no-store');
 attempts++;
 if(attempts===1&&mode==='network')throw Error('disconnected');
 return new Response('{}',{status:attempts===1?mode:200});
}};
const request=runInNewContext(code+'\n;serviceRequest',ctx);
for(mode of ['network',502,503,504,400,403,429]){
 attempts=0;timeouts.length=0;
 const retried=['network',502,503,504].includes(mode);
 assert.equal((await request('load','{}')).status,retried?200:mode);
 assert.equal(attempts,retried?2:1);assert.deepEqual(timeouts,retried?[25000,30000]:[25000]);
}
for(const op of ['rate','feedback','profile.write','profile.register','revise','remove','react','upload','unknown']){
 attempts=0;mode='network';await assert.rejects(request(op,'{}'),/disconnected/);assert.equal(attempts,1);
}
attempts=0;ctx.navigator.onLine=false;await assert.rejects(request('load','{}'));assert.equal(attempts,1);
let release;const busyCtx={...ctx,navigator:{onLine:true},fetch:async()=>new Promise(r=>release=r)};const busy=runInNewContext(code+'\n;({catalogNetworkBusy,sharedArtworkPending,serviceRequest})',busyCtx);assert.equal(busy.catalogNetworkBusy(),false);
const pending=busy.serviceRequest('load','{}');assert.equal(busy.catalogNetworkBusy(),true);assert.equal(busy.sharedArtworkPending({src:service+'/media/poster/1'}),true);assert.equal(busy.sharedArtworkPending({src:'https://example.test/cover.webp'}),false);release(Response.json({}));await pending;assert.equal(busy.catalogNetworkBusy(),false);
console.log('OK: retry reads once, no retry for writes, rejection, rate limiting or offline');
