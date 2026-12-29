'use strict';
const $=s=>document.querySelector(s);
const main=$('#main'), modal=$('#modal'), toast=$('#toast');
const icons={
 lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 15v2"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 moon:'<path d="M20.7 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.7 14Z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 play:'<path fill="currentColor" stroke="none" d="M5 4a1.5 1.5 0 0 1 2.4-1.3l13 8a1.5 1.5 0 0 1 0 2.6l-13 8A1.5 1.5 0 0 1 5 20z"/>',
 info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.4"/>',
 edit:'<path d="m4 15-1 6 6-1L21 8l-5-5L4 15Zm9-9 5 5"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/>',
 sets:'<rect x="3" y="6" width="18" height="15" rx="3"/><path d="M7 3h10"/><path d="m10 11 5 2.5-5 2.5z" fill="currentColor"/>',
 tune:'<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
 sort:'<path d="M6 4v16m-3-3 3 3 3-3M12 5h9m-9 6h7m-7 6h4"/>',
 prev:'<path d="M15 5l-7 7 7 7"/>',
 home:'<path d="M3 10 12 2l9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
 layers:'<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
 heart:'<path d="M20.5 4.9a5.6 5.6 0 0 0-8 .1L12 5.6l-.6-.6a5.6 5.6 0 1 0-8 7.9L12 21l8.5-8.1a5.7 5.7 0 0 0 0-8Z"/>',
 search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5.2 5.2"/>',
 snow:[0,60,120,180,240,300].map(a=>'<path transform="rotate('+a+' 12 12)" d="M12 12V1m-3 2 3 3 3-3" stroke-width="1.55"/>').join(''),
 star:'<path stroke="none" fill="currentColor" d="M12 0C14.3 9 15 9.7 24 12c-9 2.3-9.7 3-12 12C9.7 15 9 14.3 0 12 9 9.7 9.7 9 12 0"/>',
 glint:'<g fill="currentColor" stroke="none"><path d="m8 4 .65 8 5-3.8-4 5L17 14l-7.35.8 4 5-5-3.8L8 24l-.7-8-5 3.8 4-5L0 14l6.3-.8-4-5 5 3.8Z"/><path d="M20 0c.6 3.2 1 3.6 4 4.4-3 .5-3.4 1-4 4.4-.7-3.4-1-3.9-4-4.4 3-.8 3.3-1.2 4-4.4"/></g>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 share:'<circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><circle cx="5" cy="12" r="3"/><path d="M8 11 15 6M8 13l7 5"/>'
};
function icon(key){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9">'+icons[key]+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const params=new URLSearchParams(location.search);
const appId=params.get('vk_app_id');
const vk=appId==='54996619'&&window.vkBridge?.isEmbedded?.()?window.vkBridge:null;
const init=vk?window.wikiVKReady||bridgeRequest('VKWebAppInit').then(()=>true).catch(()=>false):Promise.resolve(false);
const key='wiki_dorama_likes_v1';
const guestKey=key+(vk?'_vk_guest':'_browser');
let localKey=guestKey;
let page='home', answers=[], picks=[], resultIndex=0, timer;
function message(s){
 clearTimeout(timer);
 (modal.open?modal:document.body).append(toast);
 toast.textContent=s;
 timer=setTimeout(()=>toast.textContent='',2600);
}
function decode(s){
 try{return new Set(JSON.parse(s).filter(id=>dramas.some(d=>d.id===id)))}catch{return new Set()}
}
let saved=new Set(), dirty=false, writes=Promise.resolve();
try{saved=decode(localStorage.getItem(localKey))}catch{}
window.addEventListener('storage',e=>{
 if(account||e.key!==localKey)return;
 saved=decode(e.newValue||'[]');dirty=true;
 if(page==='profile'||page==='favorites'||page==='home')drawList();
 refreshHearts();
});
function cache(){
 if(unlockFrames())saveMe();
 if(account){queueProfile();return true}
 try{localStorage.setItem(localKey,JSON.stringify([...saved]));return true}catch{return false}
}
async function loadSaved(){
 if(!vkViewer||!await init)return;
 const scope=localKey;
 try{
 const r=await vk.send('VKWebAppStorageGet',{keys:[key]});
 const raw=r.keys.find(k=>k.key===key)?.value;
 if(vkViewer&&scope===localKey&&!dirty && !account && raw){
 saved=decode(raw);cache();drawList();refreshHearts();
 }
 }catch{}
}
function toggle(id){
 dirty=true;
 if(saved.has(id))saved.delete(id);else saved.add(id);
 if(saved.has(id)){earn("like");emotion("♥")}
 const cached=cache();
 if(page==='profile'||page==='favorites'||(page==='catalog'||activeSet)&&searchState().liked)drawList();
 refreshHearts();
 message(!cached&&!vk?'Избранное доступно до закрытия страницы':saved.has(id)?'Добавлено в избранное':'Удалено из избранного');
 if(vk&&vkViewer&&!account)writeVKLiked(cached);
}
function writeVKLiked(cached){
 const value=JSON.stringify([...saved]),scope=localKey;
 writes=writes.then(async()=>{
  if(!await init||!vkViewer||scope!==localKey||account)return;
  await vk.send('VKWebAppStorageSet',{key,value});
 }).catch(()=>message(cached?'Сохранено только на этом устройстве':'Избранное доступно до закрытия страницы'));
}
function refreshHearts(){
 bindRails();
 $('#favCount').textContent=saved.size||'';
 document.querySelectorAll('[data-like]').forEach(b=>{
 const id=Number(b.dataset.like), liked=saved.has(id);
 b.setAttribute('aria-pressed',String(liked));
 b.setAttribute('aria-label',(liked?'Убрать из избранного. ':'В избранное. ')+dramas[id-1].title);
 if(b.classList.contains('secondary'))b.innerHTML=icon('heart')+(liked?'В избранном':'В избранное');
 });
}
function show(content){stopVideo();clearPreview();
 delete modal.dataset.titleId;
 toast.textContent='';document.body.append(toast);
 modal.innerHTML='<button class="circle close" data-close aria-label="Закрыть">'+icon('close')+'</button>'+content;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;$('#modal-title').focus({preventScroll:true});
}
function question(){
 const n=answers.length;
 if(n===quiz.length){earn("quiz");picks=rankDramas(answers).filter(available).slice(0,3);resultIndex=0;details(picks[0],true);return}
 const [title,...options]=festival()?quiz[n]:[
 ['Чего хочется сегодня?','Романтики','Смеха','Волшебства','Интриги'],
 ['Куда отправимся?','На прогулку','В гости','В другой мир','В большой город'],
 ['Что выберешь?','Любовное письмо','Билет на вечеринку','Ключ от тайной двери','Старую фотографию'],quiz[3]][n];
 show(`<div class="step">${icon('snow')}Вопрос ${n+1} из ${quiz.length}</div>
 <div class="progress">${quiz.map((_,i)=>'<i class="'+(i<=n?'done':'')+'"></i>').join('')}</div>
 <h2 tabindex="-1" id="modal-title">${title}</h2>
 <div>${options.map((o,i)=>'<button class="answer" data-answer="'+i+'">'+o+'</button>').join('')}</div>
 ${n?'<button class="link back" data-back>Назад</button>':''}`);
}
function details(d,result=false){if(available(d))openMovie(d,result);else message("Дорама недоступна")}
async function share(d){
 const text='Моя дорама на вечер — «'+d.title+'» ('+d.year+'). Подборка Wiki Dorama';
 const link='https://vk.ru/app54996619#dorama-'+d.id;
 if(vk){
 try{await vk.send('VKWebAppShare',{link});return}catch(e){if(e?.error_data?.error_code===4)return}
 }else if(navigator.share){
 try{await navigator.share({text,url:link});return}catch(e){if(e.name==='AbortError')return}
 }
 try{await navigator.clipboard.writeText(text+' '+link);message('Рекомендация скопирована')}
 catch{show('<h2 id="modal-title" tabindex="-1" style="margin-right:30px">Поделиться</h2><p class="story" style="margin-top:20px;user-select:all">'+escapeText(text)+' '+link+'</p>')}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 const a=b.dataset;
 if(a.nav)navigate(a.nav);
 else if(a.like)toggle(+a.like);
 else if(a.open){
  details(dramas[a.open-1]);
  if('fromChat' in a)modal.insertAdjacentHTML('beforeend','<button class="link chatBack" data-viki>'+icon('prev')+'Вернуться к Вики</button>');
 }
 else if('quiz' in a){answers=[];question()}
 else if('answer' in a){answers.push(+a.answer);question()}
 else if('back' in a){answers.pop();question()}
 else if('next' in a){resultIndex=(resultIndex+1)%picks.length;details(picks[resultIndex],true)}
 else if('close' in a)modal.close();
 else if(a.share)share(dramas[a.share-1]);
});
modal.onclick=e=>{
 if(modal.querySelector(".passport[inert]"))return;
 if(e.target!==modal)return;
 const r=modal.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
};
modal.onclose=()=>{stopVideo();if(account?.pending&&!account.conflict)flushProfile().catch(()=>{});if(modal.querySelector(".passport"))modal.replaceChildren();if(page==="profile"||page==="home"||page==='collections'||page==='catalog'&&searchState().air)drawList();modal.querySelector("iframe")?.remove();toast.textContent='';document.body.append(toast)};
if('scrollRestoration' in history)history.scrollRestoration='manual';
function deepLink(){
 if(clubLink(location.hash))return;
 const match=location.hash.match(/^#dorama-(\d+)$/);
 if(match&&dramas[+match[1]-1])details(dramas[+match[1]-1]);
 else navigate(location.hash==='#profile'?'profile-overview':location.hash.slice(1)||'home',true);
}
window.addEventListener('hashchange',()=>{if(modal.open)modal.close();deepLink()});
if(vk&&!Number(params.get('vk_group_id'))){
 const add=$('#install');add.hidden=false;
 add.onclick=async()=>{try{await vk.send('VKWebAppAddToCommunity',{});message('Приложение добавлено')}catch{message('Сообщество не выбрано или добавление недоступно')}};
}
if(typeof modal.showModal!=='function'){
 modal.showModal=()=>{modal.open=true;modal.setAttribute('open','');modal.style.position='fixed';modal.style.zIndex='200';modal.style.inset='0';modal.style.margin='auto'};
 modal.close=()=>{if(!modal.open)return;modal.open=false;modal.removeAttribute('open');modal.onclose?.()};
}
if(typeof expansionTitleCount==='undefined'||dramas.length<1894+expansionTitleCount||typeof actorIndex==='undefined'||actorIndex.size<4298+expansionActorCount){
 window.wikiLoadIssue?.();
}else{
 document.querySelectorAll('link[rel="stylesheet"]').forEach(link=>link.media='all');
 boot();
 if(main.children.length){
  if(window.wikiOpened)window.wikiOpened();
  else{document.getElementById('opening')?.remove();document.documentElement.classList.remove('opening')}
 }
}
const goUp=$('#up');
window.addEventListener('scroll',()=>goUp.hidden=window.scrollY<650,{passive:true});
goUp.onclick=()=>window.scrollTo(0,0);

if(staticCatalog&&!localEdition&&'serviceWorker'in navigator&&(location.hostname==='regos24.github.io'||location.origin===service)){
 navigator.serviceWorker.register(new URL('../poster-worker.js',document.baseURI),{updateViaCache:'none'}).catch(error=>{
  offlineRegistrationError=error.name;
  console.warn('Wiki Dorama: offline registration failed',error.name);
 });
}
