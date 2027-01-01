'use strict';
const $=s=>document.querySelector(s);
const main=$('#main'), modal=$('#modal'), toast=$('#toast');
const icons={
 bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/>',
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
// Only the embedded VK client owns native chrome over our viewport. Ordinary
// site visitors (including narrow browsers) retain the existing header/nav.
if(vk)document.documentElement.dataset.vkShell='1';
const init=vk?window.wikiVKReady||bridgeRequest('VKWebAppInit').then(()=>true).catch(()=>false):Promise.resolve(false);
const key=newVKProfileScope?'wiki_dorama_online_likes_v1':'wiki_dorama_likes_v1';
const guestKey=key+(vk?'_vk_guest':'_browser');
let localKey=guestKey;
let page='home', answers=[], picks=[], resultIndex=0, timer;
let dmQuestions=[],dmLast=[],dmRows=[];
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
 const frames=unlockFrames(),avatars=unlockAvatars();if(frames||avatars)saveMe();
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
 saved=decode(raw);cache();if(!(typeof deferStartupRender==='function'&&deferStartupRender()))drawList();refreshHearts();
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
 document.querySelectorAll('[data-like]').forEach(b=>{
 const id=Number(b.dataset.like), liked=saved.has(id);
 b.setAttribute('aria-pressed',String(liked));
 b.setAttribute('aria-label',(liked?'Убрать из избранного. ':'В избранное. ')+dramas[id-1].title);
 if(b.classList.contains('secondary'))b.innerHTML=icon('heart')+(liked?'В избранном':'В избранное');
 });
}
function show(content){stopVideo();clearPreview();
 delete modal.dataset.titleId;delete modal.dataset.actorName;
 toast.textContent='';document.body.append(toast);
 modal.innerHTML='<button class="circle close" data-close aria-label="Закрыть">'+icon('close')+'</button>'+content;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;$('#modal-title').focus({preventScroll:true});
}
function startDorometer(){
 let previous=dmLast;
 try{previous=JSON.parse(localStorage.getItem('wiki_dorama_dm_last_v2')||'[]')}catch{}
 if(!Array.isArray(previous))previous=[];
 dmQuestions=makeDorometerSession(previous);
 dmLast=dmQuestions.map(q=>q.id);
 try{localStorage.setItem('wiki_dorama_dm_last_v2',JSON.stringify(dmLast))}catch{}
 answers=[];dmRows=[];picks=[];resultIndex=0;question();
}
function showDorometerResults(){show(dorometerResultsMarkup(dmRows,answers.filter(a=>a>=0).length,dmQuestions.length))}
function dorometerReason(id){
 const row=dmRows.find(r=>r.d.id===id);
 return row?.matches.length?'Совпадения с твоими ответами: '+row.matches.slice(0,4).map(x=>x.label).join(' · '):'Рекомендация из каталога.';
}
function question(){
 if(!dmQuestions.length)return startDorometer();
 const n=answers.length;
 if(n===dmQuestions.length){
  earn('quiz');dmRows=rankDorometer(dramas,dmQuestions,answers,{history:me.history,saved});
  picks=dmRows.map(row=>row.d);resultIndex=0;showDorometerResults();return;
 }
 preloadDorometerScenes(dmQuestions,n);
 show(dorometerQuestionMarkup(dmQuestions,n,answers));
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
 else if('quiz' in a){startDorometer()}
 else if('dmAnswer' in a&&dmQuestions[answers.length]?.options[+a.dmAnswer]){answers.push(+a.dmAnswer);question()}
 else if('dmSkip' in a&&answers.length<dmQuestions.length){answers.push(-1);question()}
 else if('dmBack' in a&&answers.length){answers.pop();question()}
 else if('dmOpen' in a&&picks[+a.dmOpen]){resultIndex=+a.dmOpen;details(picks[resultIndex],true)}
 else if('dmResults' in a){showDorometerResults()}
 else if('next' in a&&picks.length){resultIndex=(resultIndex+1)%picks.length;details(picks[resultIndex],true)}
 else if('close' in a)modal.close();
 else if(a.share)share(dramas[a.share-1]);
});
modal.onclick=e=>{
 if(modal.querySelector(".passport[inert]"))return;
 if(e.target!==modal)return;
 const r=modal.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
};
modal.onclose=()=>{stopVideo();if(account?.pending&&!account.conflict)flushProfile().catch(()=>{});if(modal.querySelector(".passport"))modal.replaceChildren();if(page==="profile"||page==="home"||page==='collections'||page==='community'||page==='catalog'&&searchState().air)drawList();modal.querySelector("iframe")?.remove();toast.textContent='';document.body.append(toast)};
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
}
const goUp=$('#up');
window.addEventListener('scroll',()=>goUp.hidden=window.scrollY<650,{passive:true});
goUp.onclick=()=>window.scrollTo(0,0);

registerCatalogueWorker();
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

// Episode reminders: shared cloud profile, no dependency on local storage.
var trackingCache=null,trackingOwner=null,trackingFlight=null,trackingLast=0,trackingSerial=0;
function trackingCard(d){
 if(airState(d)!=='live')return '';
 const next=datesOf(d).filter(r=>r.date>=today()).sort((a,b)=>a.date.localeCompare(b.date))[0];
 return `<section class="trackCard" aria-label="Отслеживание серий"><span class="trackEmblem">${icon('bell')}</span><div class="trackCopy"><small>ОНГОИНГ · НОВЫЕ СЕРИИ</small><h3>Не пропусти продолжение</h3><p>${next?'По расписанию: '+esc(epText(next.key||'1:'+next.number))+' · '+esc(displayDate(next.date)):'Следующая дата уточняется.'}</p><small>Напомним об эфире и о появлении серии в каталоге.</small></div><button class="secondary trackToggle" data-track-toggle="${d.id}" aria-pressed="false">${icon('bell')}<span>Отслеживать</span></button></section>`;
}
function trackingChannels(state){
 const channels=state?.channels||(trackingOwner===account?.key?trackingCache?.channels:null)||{};
 const row=(id,mark,name,detail,missing)=>{
  const c=channels[id],ready=c?.ready,enabled=c?.enabled;
  return `<div><span class="trackEmblem">${mark}</span><span><b>${name}</b><small>${detail}${enabled&&!ready?' · '+missing:''}</small></span>${enabled?'<button class="secondary" data-track-channel-off="'+id+'">Отключить</button>':ready&&account?'<button class="secondary" data-track-channel-on="'+id+'">Подключить</button>':'<i class="trackState">'+(ready?'Войди в профиль':missing)+'</i>'}</div>`;
 };
 return `<div class="trackChannels" aria-label="Каналы уведомлений"><div><span class="trackEmblem">${icon('bell')}</span><span><b>На сайте</b><small>В разделе уведомлений, синхронизация с профилем</small></span><i class="trackState active">Включено</i></div>${row('gmail','G','Gmail','Письма на подтверждённую почту Google','Не подключён сервис отправки')}${row('vk','ВК','ВКонтакте','Личные сообщения от сообщества Wiki Dorama','Не подключена отправка сообщений')}</div><p class="hint">Письма и личные сообщения приходят только с разрешения пользователя. Вход сам по себе рассылку не включает. Отключить можно здесь в любой момент.</p>`;
}
async function connectTrackingGmail(){
 if(!googleOrigin()){message('Для подключения Gmail открой Wiki Dorama через обычный браузер.');return}
 if(!await askFirst('Получать письма о сериях отслеживаемых дорам на Gmail привязанного аккаунта?'))return;
 show(titleBar('Подключение Gmail')+'<div class="trackInboxSection"><p>Выбери привязанный Google-аккаунт. Мы используем только подтверждённый адрес для уведомлений о сериях.</p><div id="trackGoogleButton" class="authProviderFrame">Загружаем Google…</div><button class="link" data-track-inbox>Назад</button></div>');
 const box=$('#trackGoogleButton'),acc=account,active=()=>box.isConnected&&account===acc;
 try{
  const google=await googleLibrary(),{nonce}=await trackCall('track.channel.gmail.begin');if(!active())return;
  let used=false;google.initialize({client_id:googleWebClientId,nonce,auto_select:false,ux_mode:'popup',callback:async result=>{
   if(used||!active())return;used=true;box.textContent='Подтверждаю адрес…';
   try{await trackCall('track.channel.gmail.confirm',{nonce,credential:result.credential,consent:true});await openTrackingInbox();message('Уведомления Gmail подключены')}catch(e){if(active())box.textContent=e.message}
  }});box.replaceChildren();google.renderButton(box,{type:'standard',size:'large',theme:document.documentElement.dataset.theme==='dark'?'filled_black':'outline',shape:'pill',text:'continue_with',locale:'ru'});
 }catch(e){if(active())box.textContent=e.message}
}
async function connectTrackingVK(){
 if(!vk||!vkViewer||!trustedVKFrame()){message('Открой привязанный профиль в мини-приложении ВК.');return}
 const groupId=trackingCache?.channels?.vk?.groupId;if(!groupId)throw Error('Сообщество не подключено.');
 if(!await askFirst('Разрешить личные сообщения от Wiki Dorama о новых сериях выбранных дорам?'))return;
 const acc=account,launch=location.search,{nonce}=await trackCall('track.channel.vk.begin',{launch,consent:true});
 if(acc!==account)throw Error('Профиль изменился.');
 const result=await vk.send('VKWebAppAllowMessagesFromGroup',{group_id:groupId});if(!result?.result)throw Error('ВКонтакте не подтвердил разрешение.');
 if(acc!==account)throw Error('Профиль изменился.');
 await trackCall('track.channel.vk.confirm',{launch,nonce,consent:true});await refreshTracking(true);message('Уведомления ВКонтакте подключены');
}
async function trackCall(op,fields={}){
 const acc=account;if(!acc||fileEdition)throw Error('Для подписки войди в облачный профиль.');
 const r=await serviceRequest(op,JSON.stringify({op,key:acc.key,...fields}));
 const result=await r.json();if(!r.ok||result.error)throw Error(result.error||'Не удалось получить уведомления.');
 if(acc!==account)throw Error('Профиль изменился.');
 return result;
}
function resetTracking(){
 trackingSerial++;trackingCache=null;trackingOwner=null;trackingFlight=null;trackingLast=0;updateTrackingUI();
}
function episodeReadReceipt(e){return 'episode:'+e.id+':'+e.episode+':'+e.kind+':'+e.date}
function trackingVisibleState(state){
 if(!state||!Array.isArray(state.notifications)||typeof rewardReadReceipts!=='function')return state;
 const receipts=rewardReadReceipts();let removed=0;
 const notifications=state.notifications.map(e=>{if(!e.seen&&receipts.has(episodeReadReceipt(e))){removed++;return {...e,seen:true}}return e});
 return {...state,notifications,unread:Math.max(0,(state.unread||0)-removed)};
}
function rememberEpisodeReads(state){
 if(typeof rememberRewardReads!=='function'||!Array.isArray(state?.notifications))return;
 rememberRewardReads(state.notifications.map(e=>({id:episodeReadReceipt(e),stamp:Date.now(),seen:true})));
}
function updateTrackingUI(){
 const active=trackingOwner===account?.key&&trackingCache;
 const enabled=new Set(active?.following?.map(x=>x.id)||[]);
 for(const b of document.querySelectorAll('[data-track-toggle]')){
  const on=enabled.has(+b.dataset.trackToggle);
  b.setAttribute('aria-pressed',String(on));b.innerHTML=icon(on?'check':'bell')+'<span>'+(on?'Отслеживаю':'Отслеживать')+'</span>';
 }
 const recent=typeof rewardNotificationRows==='function'?rewardNotificationRows():[];
 const n=(trackingVisibleState(active)?.unread||0)+recent.filter(e=>!e.seen).length;
 for(const badge of document.querySelectorAll('[data-track-badge]')){badge.hidden=!n;badge.textContent=n>99?'99+':n||''}
 for(const bell of document.querySelectorAll('[data-track-inbox].trackBell'))bell.setAttribute('aria-label',n?'Уведомления · '+n+' новых':'Уведомления');
 const rewardsBox=modal.querySelector('#rewardInboxBody');if(rewardsBox)renderRewardInbox(rewardsBox);
 const settings=document.querySelector('[data-tracking-settings]');if(settings&&active)settings.innerHTML=trackingChannels(active);
 const box=modal.querySelector('#trackInboxBody');
 if(box&&active)renderTrackingInbox(box,active);
}
async function refreshTracking(force=false){
 if(!account||fileEdition){resetTracking();return null}
 const acc=account;
 if(trackingOwner!==acc.key){resetTracking();trackingOwner=acc.key}
 if(!force&&trackingCache&&Date.now()-trackingLast<60000){updateTrackingUI();return trackingCache}
 if(trackingFlight){
  const pending=trackingFlight;
  if(!force)return pending;
  // A mutation may have completed while a status request was in flight.
  // Wait for that response, then request the definitive state.
  await pending.catch(()=>{});if(acc!==account)return null;
  return refreshTracking(true);
 }
 const serial=++trackingSerial;
 trackingFlight=(async()=>{const result=await trackCall('track.status');if(serial===trackingSerial&&account===acc){trackingCache=result;trackingLast=Date.now();updateTrackingUI()}return result})().finally(()=>{if(serial===trackingSerial)trackingFlight=null});
 return trackingFlight;
}
function renderTrackingInbox(box,state){
 if(!box.isConnected)return;
 state=trackingVisibleState(state);
 const rows=state.following,events=state.notifications;
 box.innerHTML=`<section class="trackInboxSection"><div class="trackSectionHead"><h3>Новые серии <span>${state.unread||0}</span></h3>${state.unread?'<button class="link" data-track-read>Прочитать все</button>':''}</div>
 ${events.length?'<div class="trackList">'+events.map(e=>{const d=movie(e.id);return `<button class="trackEvent ${e.seen?'':'trackUnread'}" data-open="${e.id}">${d?'<img alt="" src="'+esc(art(d))+'">':'<span class="trackEmblem">'+icon('bell')+'</span>'}<span><b>${esc(d?.title||'Дорама')}</b><small>${e.kind==='available'?'Серия добавлена в каталог':'Эфир по расписанию'} · ${esc(epText(e.episode))}</small><small>${esc(displayDate(e.date))}</small></span>${e.seen?'':'<i aria-label="Новое"></i>'}</button>`}).join('')+'</div>':'<div class="trackEmpty"><span class="trackEmblem">'+icon('bell')+'</span><b>Пока нет новых уведомлений</b><p>Здесь появятся напоминания о сериях выбранных дорам.</p></div>'}</section>
 <section class="trackInboxSection"><div class="trackSectionHead"><h3>Отслеживаемые <span>${rows.length}</span></h3><button class="link" data-nav="catalog" data-track-catalog>Найти онгоинги ›</button></div>
 ${rows.length?'<div class="trackList">'+rows.map(s=>{const d=movie(s.id);return `<div class="trackFollow"><button class="trackEvent" data-open="${s.id}">${d?'<img alt="" src="'+esc(art(d))+'">':''}<span><b>${esc(s.title)}</b><small>${s.ended?'Показ завершён':s.next?esc(epText(s.next.key))+' · '+esc(displayDate(s.next.date)):'Дата следующей серии уточняется'}</small></span></button><button class="secondary" data-track-remove="${s.id}" aria-label="Отключить уведомления: ${esc(s.title)}">Отключить</button></div>`}).join('')+'</div>':'<p class="hint">Открой онгоинг в каталоге и нажми «Отслеживать».</p>'}</section><section class="trackInboxSection"><h3>Способы доставки</h3>${trackingChannels(state)}</section>`;
}
function rewardNoticeVisual(e){
 const [kind,id,task]=e.id.split(':');
 if(e.kind==='achievement'&&kind==='achievement'&&typeof milestones!=='undefined'){
  const item=milestones.find(x=>x[0]===id);if(item)return {name:item[1],detail:item[2],art:rewardArtwork({kind:'achievement',art:'badge-'+id+'.webp'})};
 }
 if(e.kind==='quest'&&kind==='quest'&&typeof rewardTaskMeta!=='undefined'&&Object.hasOwn(rewardTaskMeta,task)){
  return {name:tasks[task],detail:e.detail,art:'<span class="rewardTaskIcon">'+icon(rewardTaskMeta[task][0])+'</span>'};
 }
 if(e.kind==='frame'&&kind==='frame'&&/^\d+$/.test(id)&&typeof avatarFrames!=='undefined'&&avatarFrames[+id])return {name:avatarFrames[+id].name,detail:avatarFrames[+id].task||e.detail,art:framePreview(+id)};
 if(e.kind==='avatar'&&kind==='avatar'&&/^\d+$/.test(id)&&typeof avatarDefinition==='function'&&avatarDefinition(+id))return {name:avatarDefinition(+id).name,detail:avatarDefinition(+id).task||e.detail,art:avatarPreview(+id)};
 if(e.kind==='card'&&typeof albumKeys==='function'){
  const keys=albumKeys(),matches=keys.filter(k=>albumName(k)===e.detail),key=e.cardKey&&keys.includes(e.cardKey)?e.cardKey:matches.length===1?matches[0]:null;
  if(key){const c=albumCard(key);if(c.image)return {name:c.name,detail:albumRanks[c.rank].name,art:'<img class="rewardNoticePoster" src="'+esc(c.image)+'" alt="" referrerpolicy="no-referrer" loading="lazy">'}}
 }
 return {name:e.detail,detail:'',art:'<span class="trackEmblem">'+icon(({quest:'check',achievement:'star',frame:'glint',avatar:'user',card:'sets'})[e.kind]||'bell')+'</span>'};
}
function renderRewardInbox(box){
 if(!box?.isConnected)return;
 const recent=typeof rewardNotificationRows==='function'?rewardNotificationRows():[],unread=recent.filter(e=>!e.seen).length;
 box.innerHTML='<section class="trackInboxSection"><div class="trackSectionHead"><h3>Достижения и задания <span>'+unread+'</span></h3>'+(unread?'<button class="link" data-reward-read>Прочитать все</button>':'')+'</div>'+
 (recent.length?'<div class="trackList">'+recent.map(e=>{const v=rewardNoticeVisual(e);return '<div class="trackEvent rewardNotice '+(e.seen?'':'trackUnread')+'"><div class="rewardNoticeArt" data-kind="'+e.kind+'">'+v.art+'</div><span class="rewardNoticeCopy"><small class="rewardNoticeLabel">'+esc(e.title)+'</small><b>'+esc(v.name)+'</b>'+(v.detail&&v.detail!==v.name?'<small>'+esc(v.detail)+'</small>':'')+'<small>'+esc(new Date(e.stamp).toLocaleString('ru-RU',{dateStyle:'medium',timeStyle:'short'}))+'</small></span>'+(e.seen?'':'<i aria-label="Новое"></i>')+'</div>'}).join('')+'</div>':'<div class="trackEmpty"><span class="trackEmblem">'+icon('star')+'</span><b>Пока нет уведомлений о наградах</b><p>Новые достижения и выполненные задания появятся здесь.</p></div>')+'</section>';
}
async function openTrackingInbox(){
 show(titleBar('Уведомления')+'<div class="trackInbox"><section class="trackIntro"><span class="trackEmblem">'+icon('bell')+'</span><div><h3>Твои уведомления</h3><p>Достижения, задания, награды и новые серии любимых дорам.</p></div></section><div id="rewardInboxBody" aria-live="polite"></div><div id="trackInboxBody" aria-live="polite"></div></div>');
 renderRewardInbox($('#rewardInboxBody'));
 if(typeof rewardNotificationRows==='function'&&typeof readRewardNotifications==='function'&&rewardNotificationRows().some(e=>!e.seen)){readRewardNotifications();updateTrackingUI()}
 const box=$('#trackInboxBody');if(!account){box.innerHTML='<section class="trackInboxSection"><h3>Новые серии</h3><p class="hint">Для синхронизации подписок нужен общий облачный профиль. Награды на этом устройстве доступны выше.</p><button class="secondary" data-member="cloud-gate">Подключить профиль</button></section>'+trackingChannels();return}
 box.textContent='Загружаю уведомления…';
 try{const acc=account;if(trackingCache&&trackingOwner===acc.key)renderTrackingInbox(box,trackingCache);const state=await refreshTracking(true);if(box.isConnected&&account===acc&&state?.unread&&Number.isFinite(state.through)){rememberEpisodeReads(state);updateTrackingUI();try{await trackCall('track.read',{through:state.through});await refreshTracking(true)}catch{/* Read receipts remain visible on this device and will be synced when the inbox is opened again. */}}}catch(e){if(box.isConnected)box.innerHTML='<p class="hint">'+esc(e.message)+'</p><button class="secondary" data-track-inbox>Повторить</button>'}
}
function initTracking(){
 document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-track-inbox],[data-track-toggle],[data-track-remove],[data-track-read],[data-reward-read],[data-track-channel-on],[data-track-channel-off]');
  if(!b)return;
  if('trackInbox'in b.dataset){openTrackingInbox();return}
  if('rewardRead'in b.dataset){if(typeof readRewardNotifications==='function')readRewardNotifications();updateTrackingUI();return}
  if(!account){if(typeof openCloudGate==='function')openCloudGate();else message('Подключи общий профиль, чтобы получать уведомления.');return}
  if(b.disabled)return;b.disabled=true;
  try{
   if(b.dataset.trackChannelOn){if(b.dataset.trackChannelOn==='gmail')await connectTrackingGmail();else await connectTrackingVK();return}
   if(b.dataset.trackChannelOff){await trackCall('track.channel.disable',{channel:b.dataset.trackChannelOff});await refreshTracking(true);message('Канал отключён');return}
   if('trackRead'in b.dataset){rememberEpisodeReads(trackingCache);updateTrackingUI();await trackCall('track.read',{through:trackingCache?.through});await refreshTracking(true);return}
   const id=+(b.dataset.trackToggle||b.dataset.trackRemove),enabled='trackToggle'in b.dataset&&b.getAttribute('aria-pressed')!=='true';
   await trackCall('track.set',{id,enabled});trackingLast=0;
   // Fetch the definitive state rather than relying on an optimistic local toggle.
   if(trackingFlight)await trackingFlight.catch(()=>{});
   await refreshTracking(true);message(enabled?'Будем напоминать о новых сериях':'Отслеживание отключено');
  }catch(err){message(err.message)}finally{b.disabled=false}
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&account)refreshTracking(true).catch(()=>{})});
 window.addEventListener('online',()=>{if(account)refreshTracking(true).catch(()=>{})});
 setInterval(()=>{if(!document.hidden&&account)refreshTracking(true).catch(()=>{})},300000);
 if(account)refreshTracking().catch(()=>{});
}
if(typeof window!=='undefined'&&typeof document!=='undefined'&&typeof setInterval==='function'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initTracking,{once:true});else initTracking()}
