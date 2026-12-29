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
'use strict';
// Keep the native select as the form's source of truth. Render an accessible,
// theme-aware menu instead of delegating the picker to Android/other OS UI.
const wikiSelects=new WeakMap();
let wikiOpenSelect=null,wikiSelectSerial=0;
const wikiControlIcon='<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="m3.5 6 4.5 4 4.5-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function wikiSelectOptions(select){
 return Array.from(select.options).map((o,index)=>({index,text:o.label||o.textContent.trim(),disabled:o.disabled||!!o.closest('optgroup')?.disabled,hidden:o.hidden||!!o.closest('optgroup')?.hidden,group:o.closest('optgroup')?.label||''})).filter(o=>!o.hidden);
}
function wikiSelectLabel(select){
 const explicit=select.getAttribute('aria-label');if(explicit)return explicit;
 const labelled=select.getAttribute('aria-labelledby');if(labelled){const t=labelled.split(/\s+/).map(id=>document.getElementById(id)?.textContent.trim()).filter(Boolean).join(' ');if(t)return t}
 const label=select.labels?.[0];return label?Array.from(label.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).filter(Boolean).join(' ')||'Выбор':select.title||'Выбор';
}
function syncThemedSelect(select){
 const state=wikiSelects.get(select);if(!state)return;
 const {wrap,trigger,caption}=state,hidden=select.hidden||select.style.display==='none',disabled=select.disabled||select.options.length===0;
 if(wrap.hidden!==hidden)wrap.hidden=hidden;if(trigger.disabled!==disabled)trigger.disabled=disabled;
 const option=select.options[select.selectedIndex],text=option?.label||'Выбрать';if(caption.textContent!==text)caption.textContent=text;
 const label=wikiSelectLabel(select)+': '+text;if(trigger.getAttribute('aria-label')!==label)trigger.setAttribute('aria-label',label);
 if(wikiOpenSelect?.select===select&&(wrap.hidden||trigger.disabled))closeWikiSelect(false);
}
function enhanceWikiSelect(select){
 if(wikiSelects.has(select))return syncThemedSelect(select);
 if(select.multiple||select.size>1||select.hasAttribute('data-native-select'))return;
 const wrap=document.createElement('span');wrap.className='wikiSelect';
 const trigger=document.createElement('button');trigger.type='button';trigger.className='wikiSelectTrigger';trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
 const caption=document.createElement('span');caption.className='wikiSelectCaption';trigger.append(caption);trigger.insertAdjacentHTML('beforeend',wikiControlIcon);
 select.before(wrap);wrap.append(select,trigger);
 select.classList.add('wikiNativeSelect');select.setAttribute('aria-hidden','true');select.tabIndex=-1;
 const state={select,wrap,trigger,caption};wikiSelects.set(select,state);
 syncThemedSelect(select);
 trigger.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(wikiOpenSelect?.select===select)closeWikiSelect(true);else openWikiSelect(state)});
 trigger.addEventListener('keydown',e=>{if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();openWikiSelect(state,e.key==='End'?'last':e.key==='Home'?'first':'selected')}});
 select.addEventListener('change',()=>syncThemedSelect(select));
 select.addEventListener('input',()=>syncThemedSelect(select));
}
function closeWikiSelect(restore=false){
 const state=wikiOpenSelect;if(!state)return;wikiOpenSelect=null;
 state.trigger.setAttribute('aria-expanded','false');state.trigger.removeAttribute('aria-controls');
 if(state.popover)try{state.menu.hidePopover()}catch{};
 state.menu.remove();
 if(restore&&state.trigger.isConnected&&!state.trigger.disabled)state.trigger.focus({preventScroll:true});
}
function placeWikiSelect(state){
 if(!state.trigger.isConnected||!state.trigger.getClientRects().length){closeWikiSelect(false);return}
 const r=state.trigger.getBoundingClientRect(),v=window.visualViewport;
 const vx=v?.offsetLeft||0,vy=v?.offsetTop||0,vw=v?.width||window.innerWidth,vh=v?.height||window.innerHeight;
 const gap=7,edge=10,maxW=Math.max(100,vw-edge*2),width=Math.min(maxW,Math.max(r.width,Math.min(260,maxW)));
 const left=Math.max(vx+edge,Math.min(r.left,vx+vw-edge-width));
 const below=vy+vh-edge-r.bottom-gap,above=r.top-vy-edge-gap,maxH=Math.min(340,Math.max(below,above));
 const useAbove=below<Math.min(180,maxH)&&above>below;
 state.menu.style.width=width+'px';state.menu.style.left=left+'px';
 state.menu.style.maxHeight=Math.max(70,maxH)+'px';
 state.list.style.maxHeight=Math.max(40,Math.max(70,maxH)-(state.search?54:12))+'px';
 state.menu.style.top=(useAbove?Math.max(vy+edge,r.top-gap-Math.min(state.menu.scrollHeight,maxH)):r.bottom+gap)+'px';
}
function openWikiSelect(state,start='selected'){
 syncThemedSelect(state.select);if(state.trigger.disabled||state.wrap.hidden)return;
 closeWikiSelect(false);
 const {select,trigger}=state,items=wikiSelectOptions(select);
 if(!items.length)return;
 const menu=document.createElement('div');menu.className='wikiSelectMenu';menu.id='wiki-select-menu-'+(++wikiSelectSerial);
 const list=document.createElement('div');list.className='wikiSelectList';list.id=menu.id+'-list';list.setAttribute('role','listbox');list.setAttribute('aria-label',wikiSelectLabel(select));list.tabIndex=-1;
 let search=null;
 if(items.length>24){search=document.createElement('input');search.type='search';search.className='wikiSelectSearch';search.placeholder='Найти вариант…';search.setAttribute('aria-label','Найти вариант');menu.append(search)}
 menu.append(list);
 const host=trigger.closest('dialog[open]')||document.body;host.append(menu);
 let popover=false;if(typeof menu.showPopover==='function'){menu.setAttribute('popover','manual');try{menu.showPopover();popover=true}catch{menu.removeAttribute('popover')}}
 const current={...state,menu,list,search,items,popover};wikiOpenSelect=current;
 trigger.setAttribute('aria-expanded','true');trigger.setAttribute('aria-controls',list.id);
 function render(){
  const q=(search?.value||'').trim().toLocaleLowerCase('ru');list.replaceChildren();let group=null;
  for(const item of items){if(q&&!item.text.toLocaleLowerCase('ru').includes(q))continue;
   if(item.group&&item.group!==group){group=item.group;const section=document.createElement('div');section.className='wikiSelectGroup';section.textContent=group;list.append(section)}
   const b=document.createElement('button');b.type='button';b.className='wikiSelectOption';b.setAttribute('role','option');b.tabIndex=-1;
   b.dataset.optionIndex=String(item.index);b.disabled=item.disabled;b.setAttribute('aria-selected',String(item.index===select.selectedIndex));b.textContent=item.text;list.append(b);
  }
  if(!list.querySelector('[role=option]')){const empty=document.createElement('div');empty.className='wikiSelectEmpty';empty.textContent='Ничего не найдено';list.append(empty)}
  placeWikiSelect(current);
 }
 const choices=()=>Array.from(list.querySelectorAll('button:not(:disabled)'));
 function scrollChoice(b){const rr=b.getBoundingClientRect(),lr=list.getBoundingClientRect();if(rr.top<lr.top)list.scrollTop-=lr.top-rr.top;else if(rr.bottom>lr.bottom)list.scrollTop+=rr.bottom-lr.bottom}
 function focusChoice(which){const all=choices();if(!all.length)return;const b=which==='last'?all.at(-1):which==='first'?all[0]:all.find(x=>x.getAttribute('aria-selected')==='true')||all[0];b.focus({preventScroll:true});scrollChoice(b)}
 function pick(b){if(!b||b.disabled)return;const index=Number(b.dataset.optionIndex);if(!Number.isInteger(index)||!select.options[index])return;const changed=select.selectedIndex!==index;select.selectedIndex=index;syncThemedSelect(select);closeWikiSelect(true);if(changed){select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}))}}
 list.addEventListener('click',e=>{const b=e.target.closest('.wikiSelectOption');if(b){e.preventDefault();e.stopPropagation();pick(b)}});
 search?.addEventListener('input',render);
 menu.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeWikiSelect(true);return}
  if(e.key==='Tab'){closeWikiSelect(true);return}
  const all=choices(),i=all.indexOf(document.activeElement);
  if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
   if(!all.length)return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?all.length-1:e.key==='ArrowDown'?Math.min(all.length-1,i+1):i<0?all.length-1:Math.max(0,i-1);all[next].focus({preventScroll:true});scrollChoice(all[next]);
  }else if(e.key==='Enter'&&i>=0){e.preventDefault();pick(all[i])}
  else if(!search&&e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const ch=e.key.toLocaleLowerCase('ru');const ordered=all.slice(i+1).concat(all.slice(0,i+1));const match=ordered.find(b=>b.textContent.trim().toLocaleLowerCase('ru').startsWith(ch));if(match){e.preventDefault();match.focus({preventScroll:true});scrollChoice(match)}}
 });
 render();
 // Do not open the virtual keyboard automatically on touch; scroll is enough.
 focusChoice(start);
}
function initWikiControls(){
 const doc=document.documentElement;
 const pointer=()=>{doc.dataset.inputMode='pointer'};
 document.addEventListener('pointerdown',pointer,true);
 document.addEventListener('keydown',e=>{if(e.key==='Tab'||(!e.target.matches?.('input,textarea,[contenteditable=true]')&&['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End','Enter',' '].includes(e.key)))doc.dataset.inputMode='keyboard'},true);
 document.addEventListener('pointerdown',e=>{const s=wikiOpenSelect;if(s&&!s.menu.contains(e.target)&&!s.trigger.contains(e.target))closeWikiSelect(false)},true);
 document.addEventListener('focusin',e=>{const s=wikiOpenSelect;if(s&&!s.menu.contains(e.target)&&!s.trigger.contains(e.target))closeWikiSelect(false)},true);
 document.addEventListener('close',()=>closeWikiSelect(false),true);
 document.addEventListener('reset',e=>setTimeout(()=>e.target.querySelectorAll('select').forEach(syncThemedSelect),0),true);
 window.addEventListener('resize',()=>{if(wikiOpenSelect)placeWikiSelect(wikiOpenSelect)});
 window.visualViewport?.addEventListener('resize',()=>{if(wikiOpenSelect)placeWikiSelect(wikiOpenSelect)});
 document.addEventListener('scroll',e=>{if(wikiOpenSelect&&!wikiOpenSelect.menu.contains(e.target))placeWikiSelect(wikiOpenSelect)},true);
 document.querySelectorAll('select').forEach(enhanceWikiSelect);
 new MutationObserver(records=>{
  const touched=new Set();
  for(const record of records){
   if(record.type==='attributes'){const s=record.target.closest('select');if(s)touched.add(s);continue}
   const owner=record.target.nodeType===1?record.target.closest('select'):record.target.parentElement?.closest('select');if(owner)touched.add(owner);
   for(const node of record.addedNodes){if(node.nodeType!==1)continue;if(node.matches('select'))touched.add(node);node.querySelectorAll('select').forEach(s=>touched.add(s))}
  }
  for(const s of touched)if(s.isConnected)enhanceWikiSelect(s);
  // Some existing player and deep-link actions set .value directly, then redraw their content.
  // Refresh only actual selects; identical values do not produce any further mutations.
  if(records.some(r=>r.type==='childList'&&!r.target.closest?.('.wikiSelect,.wikiSelectMenu')))document.querySelectorAll('select.wikiNativeSelect').forEach(syncThemedSelect);
  if(wikiOpenSelect&&!wikiOpenSelect.trigger.isConnected)closeWikiSelect(false);
 }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled','hidden','selected','style','label','aria-label','aria-labelledby']});
}
if(typeof MutationObserver!=='undefined'&&typeof window!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initWikiControls,{once:true});else initWikiControls();
}
