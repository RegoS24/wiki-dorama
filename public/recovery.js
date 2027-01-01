'use strict';
// A single retry for read operations only. Never replay a mutation or send user credentials elsewhere.
function requestTimeout(ms){
 if(AbortSignal.timeout)return AbortSignal.timeout(ms);
 const controller=new AbortController();
 setTimeout(()=>controller.abort(),ms);return controller.signal;
}
const retryReads=new Set(['load','reviews','actor.rating','myPosts','myCard','showcase','community.list','community.feed','community.state','club.feed','club.post','club.comments','club.image','club.leaders','panel','catalog.history','catalog.backup.status','profile.read','auth.resume','auth.status','kodik','viki.status']);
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


// Refresh published content-addressed artwork in place, including the open detail.
// Do not clear the account, search, scroll position, playback or comment drafts.
function refreshSharedImages(root=document){
 if(typeof root?.querySelectorAll!=='function')return;
 const update=(img,url)=>{
  if(!url||!img||new URL(url,document.baseURI).href===img.src&&!img.dataset.posterFailed)return;
  const wasThumb=img.dataset.cardThumb==='1'||img.matches('.poster img,.rail img,.actorFilmGrid img');
  img.removeAttribute('srcset');delete img.dataset.cardThumb;delete img.dataset.posterFailed;delete img.dataset.posterRetried;
  if(typeof posterAttempts!=='undefined')posterAttempts.delete(img);
  if(typeof actorAttempts!=='undefined')actorAttempts.delete(img);
  if(wasThumb&&typeof cardThumbUrl==='function'){const thumb=cardThumbUrl(url);if(thumb){img.srcset=thumb;img.dataset.cardThumb='1'}}
  img.src=url;
 };
 for(const img of root.querySelectorAll('img[data-poster-id]')){const d=movie(+img.dataset.posterId);if(d?.cover)update(img,mediaURL(d.cover))}
 for(const img of root.querySelectorAll('img[data-actor]')){const url=editedActorPhoto(img.dataset.actor);if(url)update(img,url)}
 if(modal?.open&&modal.dataset?.titleId&&typeof modal.querySelector==='function'){const d=movie(+modal.dataset.titleId),hero=modal.querySelector('.premiumFilmHero');if(d&&hero){const backdrop=filmBackdrop(d);hero.style.setProperty('--still','url('+JSON.stringify(backdrop.source)+')');hero.classList.toggle('hasWideArt',backdrop.wide);hero.classList.toggle('hasPosterAtmosphere',!backdrop.wide)}}
}
const pullRefreshThreshold=72;
function pullRefreshStep(dx,dy,top){
 if(!top||dy<-10||Math.abs(dx)>Math.max(14,dy*.8))return {cancel:true,distance:0,ready:false};
 return {cancel:false,distance:Math.min(104,Math.max(0,dy*.6)),ready:dy*.6>=pullRefreshThreshold};
}
function installPullRefresh(){
 if(localEdition||fileEdition||document.documentElement.dataset.pullRefresh==='1')return;
 document.documentElement.dataset.pullRefresh='1';
 let drag=null,busy=false,pill=null,hideTimer=null;
 const root=document.scrollingElement||document.documentElement;
 const topOf=scope=>(scope===root?Math.max(0,window.scrollY||0):scope.scrollTop)<=1;
 const pickScope=target=>{
  // Home's hero has a direction-sensitive horizontal carousel. Let the pull
  // gesture's own direction check reject its horizontal swipes, not all hero touches.
  if(!target||target.closest('input,textarea,select,[contenteditable=true],video,iframe,.wikiSelectMenu,.vikiLog,.rail,.shelfRail'))return null;
  const scope=modal.open?(modal.contains(target)?modal:null):root;
  if(!scope||!topOf(scope))return null;
  for(let n=target;n&&n!==scope&&n!==document.body;n=n.parentElement){const css=getComputedStyle(n);if(/auto|scroll/.test(css.overflowY)&&n.scrollHeight>n.clientHeight+2)return null}
  return scope;
 };
 const clear=()=>{clearTimeout(hideTimer);if(pill){pill.remove();pill=null}};
 const paint=(scope,text,state,distance)=>{
  if(!pill){pill=document.createElement('div');pill.className='pullRefreshIndicator';pill.setAttribute('role','status');pill.setAttribute('aria-live','polite');pill.innerHTML='<i aria-hidden="true"></i><span></span>';(scope===root?document.body:scope).append(pill)}
  pill.dataset.state=state;
  pill.style.setProperty('--pull-offset',distance+'px');pill.querySelector('span').textContent=text;
 };
 const finish=async scope=>{
  busy=true;drag=null;paint(scope,'Обновляем…','loading',pullRefreshThreshold);
  let ok=false;
  try{if(typeof refreshProfile==='function')await refreshProfile().catch(()=>{});ok=await loadCatalog(true)===true;if(ok){refreshSharedImages();retryPosters()}}catch{}
  paint(scope,ok?'Обновлено':'Не удалось обновить','result',pullRefreshThreshold);
  busy=false;hideTimer=setTimeout(clear,750);
 };
 document.addEventListener('touchstart',ev=>{
  if(busy||startupHydrating||ev.touches.length!==1||typeof playing!=='undefined'&&playing)return;
  const scope=pickScope(ev.target);if(!scope)return;
  clear();const t=ev.touches[0];drag={scope,x:t.clientX,y:t.clientY,ready:false,active:false};
 },{passive:true});
 document.addEventListener('touchmove',ev=>{
  if(!drag)return;
  if(ev.touches.length!==1){drag=null;clear();return}
  const t=ev.touches[0],step=pullRefreshStep(t.clientX-drag.x,t.clientY-drag.y,topOf(drag.scope));
  if(step.cancel){drag=null;clear();return}
  if(step.distance<5&&!drag.active)return;
  drag.active=true;drag.ready=step.ready;if(ev.cancelable)ev.preventDefault();
  paint(drag.scope,step.ready?'Отпустите для обновления':'Потяните вниз','pull',step.distance);
 },{passive:false});
 document.addEventListener('touchend',()=>{if(!drag)return;const {scope,ready,active}=drag;drag=null;if(!ready||!active){clear();return}finish(scope)},{passive:true});
 document.addEventListener('touchcancel',()=>{if(!busy){drag=null;clear()}},{passive:true});
}
