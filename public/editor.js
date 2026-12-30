'use strict';
const staticCatalog=!!document.querySelector('meta[name="catalog-mode"]')||location.hostname.endsWith('.github.io');
const localEdition=!!document.querySelector('meta[name="local-edition"]');
const fileEdition=!!document.querySelector('meta[name="file-edition"]');
const personalMode=()=>localEdition||(!ownerSite&&!online&&catalogChecked);
const copyData=value=>typeof structuredClone==='function'?structuredClone(value):JSON.parse(JSON.stringify(value));
let editor=false, draft=false;
function escapeText(v){return String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))}

const esc=escapeText,service=(location.hostname==='wikidorama.online'||/^(?:prod|stage)-app54996619(?:-[a-z0-9-]+)?[.]pages(?:-ac)?[.]vk-apps[.](?:com|ru)$/.test(location.hostname))?'https://wikidorama.online':'https://wiki-dorama-cinema.buddingpanel17.chatgpt.site';
const ownerSite=location.hostname==='wiki-dorama-snow.buddingpanel17.chatgpt.site';
const mediaURL=name=>service+'/media/'+name;
// Real, source-checked thumbnails served from this application's own origin.
const localPosterIds=new Set([164,167,170,176,181,183,194,203,224,226,227,239,240,256,262,263,274,318,338,364,369,375,377,427,436,439,458,461,463,483,484,522,543,549,573,646,649,655,660,704,705,711,730,731,747,753,760,770,782,783,788,807,811,813,828,836,853,858,863,864,899,900,934,939,941,972,976,997,1020,1043,1044,1065,1078,1103,1104,1120,1138,1151,1167,1200,1203,1204,1214,1255,1259,1265,1274,1342,1363,1379,1538]);
const pinnedPoster=id=>Boolean(movie(id)?.sourceKey)||id>=1&&id<=160||localPosterIds.has(id)||id===191||id===636||id>=1885&&id<=1894?'assets/posters/'+id+'.webp':'';
const storedArt=id=>{const path=pinnedPoster(id),rev=id===7?'e707a7d4a381':privatePosterCredits[id]?.localized?privatePosterCredits[id].rev:'';return path&&/^[a-f0-9]{12}$/.test(rev||'')?path+'?v='+rev:path};
const art=d=>fileEdition?fileCover(d):!localEdition&&d.cover?mediaURL(d.cover):preferredPoster(d,storedArt(d.id)||privateMediaImage('poster',d.id)||publisherPosters[d.id]||d.poster||'icon.svg');
const available=d=>!!d&&!d.hidden,visible=()=>dramas.filter(available);
const movie=id=>dramas[id-1];
let identity,ticket,viewer={},prefs={},report={},auth={},ratings=[],popular=[],online=false,oldDrafts={};
function local(name,def){
 try{return JSON.parse(localStorage.getItem(localKey+name))??def}catch{return def}
}
function persist(name,value){
 try{localStorage.setItem(localKey+name,JSON.stringify(value));if(account&&['_notes','_privateRatings'].includes(name))queueProfile();return true}catch{message('Память недоступна. Прогресс сохранится до закрытия страницы.');return false}
}
async function rpc(op,fields={}){
 if(localEdition||personalMode()&&op!=='load')throw Error('Общий сервис недоступен. Изменения не опубликованы.');
 if(ownerSite&&(!ticket||ticket.exp<Date.now()+30000)){
  const r=await fetch('/api/permit',{method:'POST',headers:{'Content-Type':'application/json','X-Wiki-Editor':'1'},referrerPolicy:'strict-origin',body:JSON.stringify({key:identity})});
  if(!r.ok)throw Error('Открой панель под аккаунтом владельца');
  ticket=await r.json();
 }
 const r=await serviceRequest(op,JSON.stringify({op,key:identity,ticket,...fields,profileKey:['load','rate','actor.rating','actor.rate','reviews','feedback','revise','remove','comment.report','myPosts','myCard','react','publishCard','problem','community.list','community.feed','community.state','community.follow'].includes(op)?account?.key:undefined}));
 let result;
 try{result=await r.json()}catch{const e=Error('Некорректный ответ сервиса');e.status=r.status;throw e}
 if(!r.ok||result.error){const e=Error(result.error||'Нет подключения к каталогу');e.status=r.status;throw e}
 return result;
}
const defaultBanners=[130,74,111],coverHero=d=>art(d);
let basicSets,stock;
function applyData(data){
 if(!stock){stock=copyData(dramas);basicSets=copyData(collections)}
 dramas.splice(0,dramas.length,...copyData(stock));
 for(const [k,d] of Object.entries(data.items)){
  const previous=movie(+k);
  dramas[k-1]={profile:'0121',alias:'',...previous,...d,id:+k};
  if(d.plot&&d.plot!==previous?.plot){dramas[k-1].plotAvailable=true;dramas[k-1].plotSource=null;}
 }
 setActorRecords(data.actors||{});rebuildManualActorPhotos();
 basicSets=buildCollectionIndex(dramas);refreshRecentCollection(dramas);
 prefs=data.prefs||{heroes:[],sets:[],hiddenSets:[],event:true,name:'',greeting:''};
 popular=data.hits;ratings=data.votes;
 const setDefs=prefs.sets.map((c,i)=>({...c,key:'custom'+i,color:['#6B484A','#80534B','#236770'][i%3]}));
 collections.splice(0,collections.length,...[...setDefs,...basicSets.filter(c=>!prefs.hiddenSets.includes(c.key))].map(c=>({...c,ids:c.ids.filter(id=>available(movie(id)))})).filter(c=>c.ids.length));
 countries.splice(0,countries.length,...new Set(visible().map(d=>d.country)));
 genres.splice(0,genres.length,...[...new Set(visible().flatMap(d=>d.genre.split(', ')))].sort());
 const list=(prefs.heroes.length?prefs.heroes:defaultBanners.map(id=>({id}))).filter(h=>available(movie(h.id)));
 cards.splice(0,cards.length,...list.map(({id,image})=>{
   const d=movie(id);
   return [image?mediaURL(image):coverHero(d),esc(d.title),'',esc([d.year,d.country,d.genre].join(' · ')),d.videos?.length?'Смотреть':'О дораме','data-open="'+id+'"',id];
 }),[typeof dorometerArtUrl==='function'?dorometerArtUrl():'assets/feature-1.webp','Дорамометр 2.0','','15 вопросов · каждый раз новый подбор','Начать подбор','data-quiz']);
 current%=cards.length;
 document.body.classList.toggle('no-event',!festival());
}
// Boot restores the correct account and its catalogue before showing cards.
 // Background refreshes are reconciled only when their visible data changes.
let loadGeneration=0,initialLink=true,catalogChecked=false;
let startupHydrating=false,startupPainted=false,startupDirty=false,startupHomeDirty=false,lastCatalogSnapshot=null;
const emptyCatalogue=()=>({items:{},actors:{},prefs:null,hits:[],votes:[]});
function catalogueFingerprint(data){
 return JSON.stringify([data.items||{},data.actors||{},data.prefs||null,data.hits||[],data.votes||[]]);
}
function applyCatalogSnapshot(data){
 const next=catalogueFingerprint(data);
 if(next===lastCatalogSnapshot)return false;
 applyData(data);lastCatalogSnapshot=next;return true;
}
function deferStartupRender(home=false){
 if(!startupHydrating)return false;
 startupDirty=true;startupHomeDirty||=home;return true;
}
function loadScopedCatalogCache(){
 if(localEdition)return;
 try{const cached=local('_catalog',null);if(cached&&cached.items&&Array.isArray(cached.hits)&&Array.isArray(cached.votes))applyCatalogSnapshot(cached)}catch{}
}
function refreshCatalogView(rebuildHome=false){
 const top=scrollY;
 if(page==='home'&&rebuildHome||activeSet||location.hash.startsWith('#custom')){
  navigate(location.hash.startsWith('#custom')?location.hash.slice(1):routeKey(),true);
 }else drawList();
 scrollTo(0,top);
}
function catalogDeepLink(final=false){
 if(!initialLink)return;
 const hash=location.hash,match=hash.match(/^#dorama-(\d+)$/);
 if(!modal.open&&(hash==='#calendar'||/^#(viewer-|year-)/.test(hash)||match&&available(movie(+match[1])))){
  deepLink();initialLink=false;
 }else if(final||modal.open||!match)initialLink=false;
}
async function loadCatalog(quiet=false,bootRequest=false){
 if(localEdition){catalogChecked=true;return}
 // Auth/profile callbacks during startup all converge on the final scoped read.
 if(startupHydrating&&!bootRequest)return;
 const caller=account,scope=localKey,device=identity,version=++loadGeneration,recovered=!online&&!initialLink;
 const wasOnline=online,wasEditor=editor,wasChecked=catalogChecked;
 const currentRequest=()=>caller===account&&scope===localKey&&device===identity&&loadGeneration===version;
 let changed=false,heroChanged=false;
 try{
  const data=await rpc('load');
  if(!currentRequest())return;
  if(!data.person)throw Error();
  auth=data;editor=data.editor;online=true;catalogChecked=true;
  const {items,actors,prefs,hits,votes}=data;
  persist('_catalog',{items,actors,prefs,hits,votes:votes.map(v=>({...v,mine:0}))});
  const oldHero=typeof cards==='undefined'?'':JSON.stringify(cards);
  changed=applyCatalogSnapshot(data);
  heroChanged=changed&&oldHero!==(typeof cards==='undefined'?'':JSON.stringify(cards));
  watchCatalog(true);
  if(recovered&&!startupHydrating){
   retryPosters();
   const retry=modal.open&&modal.querySelector('[data-post-retry]');
   if(retry)retry.click();
  }
  if(ownerSite)fetch('/api/catalog').then(r=>r.json()).then(r=>oldDrafts=r.items||{}).catch(()=>{});
 }catch(error){
  if(!currentRequest())return;
  online=false;catalogChecked=true;watchCatalog(false,error?.status);
  if(!quiet){
   const code=Number.isInteger(error?.status)?' (HTTP '+error.status+')':error?.name==='TimeoutError'||error?.name==='AbortError'?' (время ожидания истекло)':' (нет ответа сервера)';
   message('Не удалось синхронизировать каталог'+code+'. Комментарии временно недоступны. Пробуем подключиться снова.');
  }
  if(!startupHydrating&&!account&&modal.open&&modal.querySelector('#reviews')&&!modal.querySelector('#feedback textarea')?.value){
   const currentFilm=movie(+modal.dataset.titleId);
   if(currentFilm){reviews(currentFilm);voteView(currentFilm)}
  }
  if(quiet&&recovered)return;
 }
 const modeChanged=wasOnline!==online||wasEditor!==editor||wasChecked!==catalogChecked;
 if(changed||modeChanged){
  if(!deferStartupRender(heroChanged))refreshCatalogView(heroChanged);
 }
 if(!startupHydrating)catalogDeepLink(true);
}
function setIdentity(){
 identity=local('_identity',null)||Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
 persist('_identity',identity);
 ticket=null;auth={};editor=false;
}
function boot(){
 startupHydrating=true;startupPainted=false;startupDirty=false;startupHomeDirty=false;
 document.addEventListener('error',imageFallback,true);monitorArt();
 window.addEventListener('online',()=>{retryPosters();loadCatalog(true);if(account?.pending&&!account.conflict)flushProfile().catch(()=>{})});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)retryPosters()});
 watchAppearance();setIdentity();
 const initial=emptyCatalogue();
 catalogChecked=localEdition;
 try{applyCatalogSnapshot(localEdition?initial:local('_catalog',initial))}catch{applyCatalogSnapshot(initial)}
 saved=decode(JSON.stringify([...saved]));try{saved=decode(localStorage.getItem(localKey))}catch{}
 const winter=local('_winter_'+season(new Date()),{});for(const k of winter.earned||[])earned.add(k);
 loadDevicePerson();startProfile();updateViewer();
 const showInitial=()=>{
  if(startupPainted)return;
  startupPainted=true;
  navigate(typeof pairingCode!=='undefined'&&pairingCode?'profile':location.hash.slice(1)||'home',true);
  catalogDeepLink(false);
  if(window.wikiOpened)window.wikiOpened();
  else{document.getElementById('opening')?.remove();document.documentElement.classList.remove('opening')}
  // If a slow server finishes later, only changes after this paint require reconciliation.
  startupDirty=false;startupHomeDirty=false;
 };
 if(!vk) $('footer').insertAdjacentHTML('beforeend','<a href="https://vk.ru/app54996619">Открыть в ВК</a>');
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(!modal.open||!online))loadCatalog(true)});
 // Bound the splash: an offline or slow network must never stop the site opening.
 let remembered=false;try{remembered=!!localStorage.getItem(rememberKey())}catch{}
 const hasSession=!!(vk||typeof socialSession==='function'&&socialSession()||remembered);
 const deadline=setTimeout(showInitial,hasSession?2800:1800);
 if(fileEdition||localEdition&&!hasSession)showInitial();
 (async()=>{
  try{
   if(!fileEdition&&(!localEdition||vk||location.hostname==='regos24.github.io'))await connectProfile();
   await loadCatalog(false,true);
  }catch(error){console.warn('Wiki Dorama: startup sync',error?.name||'Error')}
  finally{
   clearTimeout(deadline);
   startupHydrating=false;
   if(!startupPainted)showInitial();
   else if(startupDirty)refreshCatalogView(startupHomeDirty);
   catalogDeepLink(true);
   if(typeof handlePairAfterBoot==='function')handlePairAfterBoot();
  }
 })();
}
