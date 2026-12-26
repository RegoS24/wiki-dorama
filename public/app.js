'use strict';
const $=s=>document.querySelector(s);
const main=$('#main'), modal=$('#modal'), toast=$('#toast');
const icons={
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
let page='home', query='', genre='', answers=[], picks=[], resultIndex=0, timer;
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
 saved=decode(raw);cache();drawList();refreshHearts();
 }
 }catch{}
}
function toggle(id){
 dirty=true;
 if(saved.has(id))saved.delete(id);else saved.add(id);
 const cached=cache();
 if(page==='favorites')drawList();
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
 document.querySelectorAll('[data-like]').forEach(b=>{
 const id=Number(b.dataset.like), liked=saved.has(id);
 b.setAttribute('aria-pressed',String(liked));
 b.setAttribute('aria-label',(liked?'Убрать из избранного. ':'В избранное. ')+dramas[id-1].title);
 if(b.classList.contains('secondary'))b.innerHTML=icon('heart')+(liked?'В избранном':'В избранное');
 });
}
const norm=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[^а-яa-z0-9]/g,'');
function drawList(){
 const q=norm(query);
 let items=page==='home'?dramas.slice(0,5):page==='favorites'?dramas.filter(d=>saved.has(d.id)):dramas;
 items=items.filter(d=>(!genre||d.genre.includes(genre))&&norm([d.title,d.alias,d.country,d.year,d.genre].join(' ')).includes(q));
 const fav=page==='favorites';
 $('#list').innerHTML=items.length?'<div class="grid">'+items.map(d=>`
 <article><button class="poster" data-open="${d.id}"><span><img src="assets/${d.id}.webp" alt="" loading="${d.id<=5?'eager':'lazy'}"></span><b>${escapeText(d.title)}</b><small>${d.year} · ${d.genre}</small></button>
 <button class="like circle" data-like="${d.id}">${icon('heart')}</button></article>`).join('')+'</div>':
 `<div class="empty">${icon(fav?'heart':'search')}<h2>${fav?'Пока нет избранных дорам':'Ничего не нашлось'}</h2><p>${fav?'Нажми на сердечко на обложке, чтобы сохранить дораму.':'Попробуй другое название или выбери другой жанр.'}</p><button class="primary" data-nav="catalog">${fav?'В каталог':'Сбросить фильтры'}</button></div>`;
 refreshHearts();
}
function navigate(where){
 page=where==='search'?'catalog':where;query='';genre='';
 document.querySelectorAll('nav button').forEach(el=>{
 if(el.dataset.nav===page)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
 });
 if(page==='home'){
 main.innerHTML=`<section class="hero"><h1>${icon('glint')}Новогодний <span>дорамометр</span>${icon('glint')}</h1>
 <p>Узнай, какая дорама тебе подходит</p><button class="primary" data-quiz>${icon('star')}Пройти тест</button></section>
 <div class="row"><h2>${icon('snow')}Зимняя подборка</h2><button data-nav="catalog">Все дорамы</button></div>`;
 }else{
 main.innerHTML='<div class="row"><h1>'+(page==='favorites'?'Избранное':'Каталог дорам')+'</h1></div>';
 if(page==='catalog'){
 const options=['Все',...new Set(dramas.flatMap(d=>d.genre.split(', ')))];
 main.insertAdjacentHTML('beforeend',`<label class="field">${icon('search')}<input type="search" aria-label="Поиск по каталогу" placeholder="Название, страна или год" maxlength="100"></label><div class="filters" aria-label="Жанры">${options.map((name,i)=>'<button data-genre="'+(i?name:'')+'" aria-pressed="'+(i===0)+'">'+name+'</button>').join('')}</div>`);
 $('input').oninput=e=>{query=e.target.value;drawList()};
 }
 }
 main.insertAdjacentHTML('beforeend','<section id="list" aria-label="Дорамы"></section>');
 drawList();window.scrollTo(0,0);
 if(where==='search')$('input').focus();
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
 if(n===quiz.length){picks=rankDramas(answers).slice(0,3);resultIndex=0;details(picks[0],true);return}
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
 else if(a.open)details(dramas[a.open-1]);
 else if('genre' in a){
 genre=a.genre;document.querySelectorAll('[data-genre]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));drawList();
 }else if('quiz' in a){answers=[];question()}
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
function deepLink(){
 const match=location.hash.match(/^#dorama-(\d{1,2})$/);
 if(match)details(dramas[+match[1]-1]);
}
window.addEventListener('hashchange',deepLink);
if(vk&&!Number(params.get('vk_group_id'))){
 const add=$('#install');add.hidden=false;
 add.onclick=async()=>{try{await vk.send('VKWebAppAddToCommunity',{});message('Приложение добавлено')}catch{message('Сообщество не выбрано или добавление недоступно')}};
}
navigate('home');loadSaved();loadCatalog().finally(deepLink);
