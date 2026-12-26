'use strict';
const $=s=>document.querySelector(s);
const main=$('#main'), modal=$('#modal'), toast=$('#toast');
const icons={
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
const vk=window.vkBridge && /^[1-9]\d*$/.test(appId) ? window.vkBridge : null;
const init=vk? vk.send('VKWebAppInit').then(()=>true).catch(()=>false):Promise.resolve(false);
const key='wiki_dorama_likes_v1';
const localKey=key+'_'+(vk?params.get('vk_user_id')||'vk':'browser');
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
function cache(){
 try{localStorage.setItem(localKey,JSON.stringify([...saved]));return true}catch{return false}
}
async function loadSaved(){
 if(!await init)return;
 try{
 const r=await vk.send('VKWebAppStorageGet',{keys:[key]});
 const raw=r.keys.find(k=>k.key===key)?.value;
 if(!dirty && raw){
 saved=decode(raw);if(saved.size)earn('like');cache();drawList();refreshHearts();
 }
 }catch{}
}
function toggle(id){
 dirty=true;
 if(saved.has(id))saved.delete(id);else saved.add(id);
 if(saved.has(id))earn("like");
 const cached=cache();
 if(page==='favorites'||(page==='catalog'||activeSet)&&searchState().liked)drawList();
 refreshHearts();
 message(!cached&&!vk?'Избранное доступно до закрытия страницы':saved.has(id)?'Добавлено в избранное':'Удалено из избранного');
 if(vk){
 const value=JSON.stringify([...saved]);
 writes=writes.then(async()=>{
 if(!await init)throw Error();
 await vk.send('VKWebAppStorageSet',{key,value});
 }).catch(()=>message(cached?'Сохранено только на этом устройстве':'Избранное доступно до закрытия страницы'));
 }
}
function refreshHearts(){
 $('#favCount').textContent=saved.size||'';
 document.querySelectorAll('[data-like]').forEach(b=>{
 const id=Number(b.dataset.like), liked=saved.has(id);
 b.setAttribute('aria-pressed',String(liked));
 b.setAttribute('aria-label',(liked?'Убрать из избранного. ':'В избранное. ')+dramas[id-1].title);
 if(b.classList.contains('secondary'))b.innerHTML=icon('heart')+(liked?'В избранном':'В избранное');
 });
}
function show(content){
 delete modal.dataset.titleId;
 toast.textContent='';document.body.append(toast);
 modal.innerHTML='<button class="circle close" data-close aria-label="Закрыть">'+icon('close')+'</button>'+content;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;$('#modal-title').focus({preventScroll:true});
}
function question(){
 const n=answers.length;
 if(n===quiz.length){earn("quiz");picks=rankDramas(answers).slice(0,3);resultIndex=0;details(picks[0],true);return}
 const [title,...options]=quiz[n];
 show(`<div class="step">${icon('snow')}Вопрос ${n+1} из ${quiz.length}</div>
 <div class="progress">${quiz.map((_,i)=>'<i class="'+(i<=n?'done':'')+'"></i>').join('')}</div>
 <h2 tabindex="-1" id="modal-title">${title}</h2>
 <div>${options.map((o,i)=>'<button class="answer" data-answer="'+i+'">'+o+'</button>').join('')}</div>
 ${n?'<button class="link back" data-back>Назад</button>':''}`);
}
function details(d,result=false){
 if(!d)return;
 show(`<div class="step">${icon(result?'star':'snow')}${result?'Твоя дорама на вечер':'Wiki Dorama'}</div>
 <div class="info"><img src="assets/${d.id}.webp" alt=""><div><h2 id="modal-title" tabindex="-1">${escapeText(d.title)}</h2><p>${d.original?escapeText(d.original)+"<br>":""}${d.country} · ${d.year}<br>${d.genre}</p></div></div>
 <div class="cast">${d.cast.split(', ').map(n=>'<button class="link" data-cast="'+escapeText(n)+'">'+escapeText(n)+'</button>').join('')}</div>
 <p class="story">${escapeText(result?d.why:d.plot)}</p>
 ${result?'<details><summary class="link" style="cursor:pointer;padding-top:12px">О сюжете</summary><p class="story">'+escapeText(d.plot)+'</p></details>':''}
 ${videoBlock(d)}
 <div class="actions"><button class="secondary" data-like="${d.id}"></button><button class="primary" data-share="${d.id}">${icon('share')}Поделиться</button></div>
 ${result?'<div class="links"><button class="link" data-quiz>Пройти заново</button><button class="link" data-next>Ещё вариант</button></div>':''}`);
 modal.dataset.titleId=d.id;modal.dataset.result=String(result);refreshHearts();
}
async function share(d){
 const text='Моя дорама на вечер — «'+d.title+'» ('+d.year+'). Подборка Wiki Dorama';
 const link=vk?'https://vk.ru/app'+appId+'#dorama-'+d.id:
  staticCatalog?location.origin+location.pathname+'#dorama-'+d.id:'https://vk.ru/wiki_dorama';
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
 if(e.target!==modal)return;
 const r=modal.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
};
modal.onclose=()=>{modal.querySelector("iframe")?.remove();toast.textContent='';document.body.append(toast)};
if('scrollRestoration' in history)history.scrollRestoration='manual';
function deepLink(){
 const match=location.hash.match(/^#dorama-(\d{1,2})$/);
 if(match&&dramas[+match[1]-1])details(dramas[+match[1]-1]);
 else navigate(location.hash.slice(1)||'home',true);
}
window.addEventListener('hashchange',()=>{if(modal.open)modal.close();deepLink()});
if(vk&&!Number(params.get('vk_group_id'))){
 const add=$('#install');add.hidden=false;
 add.onclick=async()=>{try{await vk.send('VKWebAppAddToCommunity',{});message('Приложение добавлено')}catch{message('Сообщество не выбрано или добавление недоступно')}};
}
navigate(location.hash.slice(1)||'home',true);loadSaved();loadCatalog().finally(()=>{if(location.hash.startsWith('#dorama-'))deepLink()});
const goUp=$('#up');
window.addEventListener('scroll',()=>goUp.hidden=window.scrollY<650,{passive:true});
goUp.onclick=()=>window.scrollTo(0,0);
