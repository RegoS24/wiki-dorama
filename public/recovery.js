'use strict';
// A single retry for read operations only. Never replay a mutation or send user credentials elsewhere.
function requestTimeout(ms){
 if(AbortSignal.timeout)return AbortSignal.timeout(ms);
 const controller=new AbortController();
 setTimeout(()=>controller.abort(),ms);return controller.signal;
}
const retryReads=new Set(['load','reviews','actor.rating','myPosts','myCard','showcase','community.list','community.feed','community.state','panel','catalog.history','catalog.backup.status','profile.read','auth.resume','auth.status','kodik','viki.status']);
// Keep interactive API requests ahead of the image warmup on slow connections.
// The splash deadline is independent: users can browse the local catalogue
// while a longer network request is still in flight.
let catalogNetworkPending=0;
function catalogNetworkBusy(){
 return catalogNetworkPending>0||typeof startupHydrating!=='undefined'&&startupHydrating;
}
function sharedArtworkPending(img){
 return catalogNetworkBusy()&&typeof img.src==='string'&&img.src.startsWith(service+'/');
}
async function serviceRequest(op,body){
 const read=retryReads.has(op),startup=op==='load'||op.startsWith('profile.')||op.startsWith('auth.');
 const budget=op==='load'?25000:op==='kodik'?14000:15000;
 const send=ms=>fetch(service+'/api',{method:'POST',credentials:'omit',referrerPolicy:'strict-origin',body,redirect:'error',cache:'no-store',priority:'high',signal:requestTimeout(ms)});
 if(startup)catalogNetworkPending++;
 try{
  if(!read)return await send(op==='upload'?45000:op==='viki.ask'?20000:25000);
  try{
   const result=await send(budget);
   if(![502,503,504].includes(result.status)||navigator.onLine===false)return result;
  }catch(error){if(navigator.onLine===false)throw error}
  await new Promise(resolve=>setTimeout(resolve,450+Math.random()*450));
  return await send(op==='load'?30000:18000);
 }finally{if(startup)catalogNetworkPending--}
}
let reconnectTimer,reconnectFailures=0;
function watchCatalog(ok,status){
 clearTimeout(reconnectTimer);
 if(ok){reconnectFailures=0;return}
 if(status===403||status===429||document.hidden||navigator.onLine===false)return;
 const ms=Math.min(120000,5000*2**Math.min(reconnectFailures++,5));
 reconnectTimer=setTimeout(()=>{
  if(document.hidden||navigator.onLine===false||online)return;
  loadCatalog(true);
 },ms+Math.random()*1000);
}
function monitorArt(){
 if(!('IntersectionObserver'in window)||!('MutationObserver'in window))return;
 const waits=new WeakMap();
 window.addEventListener('pagehide',()=>{if(posterHistoryTimer)flushPosterHistory()});
 function cancel(el){clearTimeout(waits.get(el));waits.delete(el)}
 function arm(el){
  cancel(el);
  const src=el.src;
  if(!el.isConnected||el.complete||!src||src.startsWith('data:'))return;
  const ms=el.dataset.actor?6500:src.startsWith(service+'/')?12000:8500;
  waits.set(el,setTimeout(()=>{
   if(!el.isConnected||el.complete||el.src!==src)return;
   imageFallback({target:el});if(el.src!==src)arm(el);
  },ms));
 }
 const observer=new IntersectionObserver(items=>{
  for(const entry of items)if(entry.isIntersecting){if(sharedArtworkPending(entry.target)){entry.target.fetchPriority='low';arm(entry.target);continue}if(entry.target.dataset.posterFailed)retryPoster(entry.target);if(entry.target.loading==='lazy'&&!entry.target.closest('.slide[hidden]'))entry.target.loading='eager';arm(entry.target)}else cancel(entry.target);
 },{rootMargin:'320px'});
 const selector='.poster img,.rail img,.still img,.suggestion img,img[data-actor],.activity [data-open] img,.fan img,img[data-poster-id]';
 function inspect(node,added){
  if(node.nodeType!==1)return;
  const apply=el=>{if(added){if(sharedArtworkPending(el))el.fetchPriority='low';observer.observe(el);if(el.complete&&el.naturalWidth){if(el.dataset.actor)actorPhotoLoaded(el);else posterPhotoLoaded(el);}}else{observer.unobserve(el);cancel(el)}};
  if(node.matches(selector))apply(node);
  node.querySelectorAll(selector).forEach(apply);
 }
 new MutationObserver(records=>{for(const r of records){
  r.addedNodes.forEach(n=>inspect(n,true));r.removedNodes.forEach(n=>inspect(n,false));
 }}).observe(document.body,{childList:true,subtree:true});
 document.addEventListener('load',e=>{if(e.target.tagName==='IMG'){cancel(e.target);if(e.target.dataset.actor)actorPhotoLoaded(e.target);else posterPhotoLoaded(e.target)}},true);
 document.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&e.target.matches(selector))arm(e.target)},true);
 inspect(document.body,true);
 // A failed visible card can recover without scrolling it out and back in.
 setInterval(()=>{if(!catalogNetworkBusy()&&!document.hidden&&navigator.onLine!==false)retryPosters()},5000);
}
async function guideBackup(path,source){
 if(fileEdition)throw Error('Для обновления расписания нужна сеть.');
 if(personalMode())return source();
 try{
  const r=await fetch(service+'/guide/'+path,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:requestTimeout(5200)});
  if(r.ok)return await r.json();
 }catch{}
 return source();
}

// The single-HTML production bundle uses the release marker added by
// vk-static.mjs (also on the public VPS). It intentionally ships no Pages
// worker or its versioned script/style manifest. Do not fetch a missing
// worker or claim an offline navigation cache on this edition.
function packagedProductionShell(){return !!document.querySelector('meta[name="wiki-dorama-release"]')}
let offlineRegistrationError='';
function registerCatalogueWorker(){
 if(!staticCatalog||localEdition||packagedProductionShell()||!('serviceWorker'in navigator)||!(location.hostname==='regos24.github.io'||location.origin===service))return;
 return navigator.serviceWorker.register(new URL('../poster-worker.js',document.baseURI),{updateViaCache:'none'}).catch(error=>{
  offlineRegistrationError=error.name;
  console.warn('Wiki Dorama: offline registration failed',error.name);
 });
}
// Check the active worker, not a leftover cache from an earlier version.
async function offlineStatus(){
 if(packagedProductionShell())return 'автономное открытие не предусмотрено в этой версии';
 if(!('serviceWorker'in navigator))return 'не поддерживается в этом браузере';
 try{
  const registration=await navigator.serviceWorker.getRegistration(new URL('../',document.baseURI).href);
  if(registration?.waiting)return 'обновится после закрытия вкладок приложения';
  const worker=registration?.active;
  if(!worker||worker.scriptURL!==new URL('../poster-worker.js',document.baseURI).href){
   if(offlineRegistrationError)return 'браузер не смог включить автономный режим';
   return registration?.installing?'идёт загрузка':'копия пока не сохранена';
  }
  return await new Promise(resolve=>{
   const channel=new MessageChannel();
   const finish=text=>{clearTimeout(timer);channel.port1.close();resolve(text)};
   const timer=setTimeout(()=>finish('не удалось проверить'),4000);
   channel.port1.onmessage=e=>finish(e.data===true?'копия готова':'копия пока не сохранена');
   worker.postMessage('wiki-dorama:offline-status',[channel.port2]);
  });
 }catch{return 'не удалось проверить'}
}
async function checkSecondAddress(){
 const target=location.origin===service?'https://regos24.github.io/wiki-dorama/':service+'/app/';
 const res=await fetch(target+'index.html',{method:'HEAD',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:requestTimeout(6500)});
 return res.ok&&res.headers.get('Content-Type')?.includes('text/html');
}
