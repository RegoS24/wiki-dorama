'use strict';
let vkTheme='';
function paintTheme(){
 const mode=['light','dark','auto'].includes(me.theme)?me.theme:'dark';
 const theme=mode!=='auto'?mode:vkTheme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
 document.documentElement.dataset.theme=theme;
 document.documentElement.style.colorScheme=theme;
 window.wikiInitialAppearance={mode,theme};
 try{localStorage.setItem('wiki_dorama_appearance_v1',mode)}catch{}
 $('meta[name=theme-color]').content=theme==='dark'?'#051F1C':'#FFFAF1';
 $('.themeBtn').innerHTML=icon(theme==='dark'?'sun':'moon');
 $('.themeBtn').title=theme==='dark'?'Светлая тема':'Тёмная тема';
}
function watchAppearance(){
 const apply=data=>{
  const mode=data?.appearance||data?.scheme;
  if(mode)vkTheme=/dark|space_gray/i.test(mode)?'dark':'light';
  if(me)paintTheme();
 };
 if(vk){
  apply({scheme:params.get('vk_scheme')});
  vk.subscribe(({detail})=>{
   if(detail?.type==='VKWebAppUpdateConfig'){
    apply(detail.data);
    const top=Number(detail.data?.insets?.top);
    if(top>=0&&top<=160)document.documentElement.style.setProperty('--vkTop',top+'px');
   }
  });
  init.then(ready=>ready&&bridgeRequest('VKWebAppGetConfig').then(apply).catch(()=>{}));
 }
 matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',()=>paintTheme());
 let holiday=isHoliday();
 const refresh=()=>{
  if(holiday===isHoliday())return;
  holiday=isHoliday();applyLook();document.body.classList.toggle('no-event',!festival());
  cards.at(-1)[0]=festival()?'assets/winter.webp':'assets/feature-1.webp';
  if(page==='home')navigate('home',true);
  if(!festival())stopMusic();
  if(!festival()&&modal.querySelector('.games,.surprise'))modal.close();
 };
 setInterval(refresh,15000);document.addEventListener('visibilitychange',refresh);
}
function publication(row,mine=false){
 const author=esc(row.author||'Зритель'),day=new Date(row.stamp).toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'});
 const text=`<p>${esc(row.comment)}</p>`;
 return `<article class="post" data-post="${row.id}">
 ${mine?`<button class="link" data-open="${row.title}">${esc(movie(row.title)?.title||'К дораме')} ›</button>`:''}
 <div class="byline"><img src="${portraits[row.portrait]||portraits[0]}" alt=""><div>${row.slug?`<button class="link" data-viewer="${row.slug}">${author} ›</button>`:`<b>${author}</b>`} ${row.stars?'<span class="stars">'+row.stars+' ★</span>':''}<br><small>${day} · ${row.kind==='review'?'Отзыв':'Комментарий'}${row.edited?' · изменено':''}${row.visible?'':' · На проверке'}</small></div></div>
 ${row.episode?'<small>'+epText(row.episode)+'</small>':''}
 ${row.visible&&!mine?reactionBar(row):''}
 ${row.parent?'<small>В ответ · '+esc(row.replied||'Запись недоступна')+'</small>':''}
 ${row.spoiler?'<details><summary>Показать спойлер</summary>'+text+'</details>':text}
 <div class="bar">${!mine&&row.visible?'<button class="link" data-post-action="reply">Ответить</button>':''}
 ${row.mine&&!mine?'<button class="link" data-post-action="edit">Изменить</button>':''}
 ${row.mine||editor?'<button class="link" data-post-action="remove">Удалить</button>':''}</div></article>`;
}
function showPrivateNotes(box,d){
 if(account){box.innerHTML='<p>Обсуждения временно недоступны. Попробуй позже.</p>';return}
 const notes=local('_notes',{})||{};
 if(!d){
  const entries=Object.entries(notes).map(([id,line])=>[movie(+id),line]).filter(([film,line])=>available(film)&&typeof line==='string');
  box.innerHTML=entries.length?entries.map(([film,line])=>`<article class="box"><button class="link" data-open="${film.id}">${esc(film.title)}</button><p>${esc(line)}</p></article>`).join(''):'<p>Открой дораму, чтобы оставить первую заметку.</p>';
  return;
 }
 box.innerHTML=`<form class="form"><label>Моя заметка<textarea name="note" maxlength="1500" placeholder="Что запомнилось после просмотра?">${esc(notes[d.id]||'')}</textarea></label>
 <small>Заметка хранится в этом браузере. Никто из зрителей её не увидит.</small>
 <div class="bar"><button class="primary">Сохранить заметку</button><button type="button" class="link" data-clear-note>Удалить</button></div><small role="status"></small></form>`;
 const form=box.querySelector('form'),area=form.elements.note,status=form.querySelector('[role="status"]');
 function save(value){
  const entries=local('_notes',{})||{};
  if(value)entries[d.id]=value;else delete entries[d.id];
  if(!persist('_notes',entries)){status.textContent='Не удалось сохранить заметку.';return}
  area.value=value;status.textContent=value?'Заметка сохранена на устройстве':'Заметка удалена';
 }
 form.onsubmit=e=>{e.preventDefault();save(area.value.trim())};
 form.querySelector('[data-clear-note]').onclick=async()=>{if(area.value&&await askFirst('Удалить заметку с этого устройства?'))save('')};
}
function reviews(d,kind='review'){
 const box=d?$('#reviews'):$('#myPosts');
 if(personalMode()){
  if(d)box.previousElementSibling.textContent='Личные заметки';
  showPrivateNotes(box,d);return;
 }
 let seq=0,rows=[],mode='',target;
 if(d)box.innerHTML=`<div class="filters tracks feedTabs"><button data-feed="review">Отзывы</button><button data-feed="comment">Комментарии</button></div><div id="threadFilters" class="bar"><select aria-label="Обсуждение серии" hidden></select><select aria-label="Порядок обсуждения"><option value="">Сначала новые</option><option value="best">Сначала полезные</option></select></div><div class="write"></div>`;
 box.insertAdjacentHTML('beforeend','<section class="feed" aria-live="polite"></section>');
 const feed=box.querySelector('.feed'),write=box.querySelector('.write');
 const [topic,order]=box.querySelectorAll('#threadFilters select');
 if(d){topic.onchange=()=>{composePost();load()};order.onchange=()=>load()}
 function composePost(action='',row){
  if(!write)return;
  mode=action;target=row;
  topic.hidden=kind!=='comment';
  for(const button of box.querySelectorAll('[data-feed]'))button.setAttribute('aria-pressed',String(button.dataset.feed===kind));
  const editing=mode==='edit',reply=mode==='reply';
  write.innerHTML=`<form class="form" id="feedback">
  ${mode?'<b>'+(editing?'Редактирование':'Ответ · '+esc(row.author||'Зритель'))+'</b>':''}
  <label>Имя для публикации<input name="author" required maxlength="32" autocomplete="off" value="${esc((editing&&row.author)||account?.name||devicePerson?.name||'Зритель')}"></label>
  <textarea name="body" required maxlength="1000" aria-label="Текст" placeholder="${reply?'Твой ответ':kind==='review'?'Что запомнилось после просмотра?':'Начни обсуждение'}">${editing?esc(row.comment):''}</textarea>
  <div class="postControls"><label class="spoilerCheck"><input name="spoiler" type="checkbox" ${editing&&row.spoiler?'checked':''}><span>Есть спойлер</span></label>
  <button class="primary" type="submit">${editing?'Сохранить':reply?'Ответить':kind==='review'?'Отправить отзыв':'Отправить комментарий'}</button>${mode?'<button type="button" class="link" data-cancel-post>Отмена</button>':''}</div>
  <small>После проверки появятся имя, текст и оценка.${account?'':' Без облачного профиля запись можно изменить в этом браузере.'}</small></form>`;
  const form=write.querySelector('form');
  if(mode)form.elements.body.focus();
  form.onsubmit=async e=>{
   e.preventDefault();const button=form.querySelector('button'),data=new FormData(form);
   button.disabled=true;
   try{
    await rpc(editing?'revise':'feedback',{id:d.id,entry:editing?row.id:undefined,parent:reply?row.id:undefined,kind,episode:topic.value,author:data.get('author').trim(),text:data.get('body').trim(),portrait:Math.max(0,(account||devicePerson)?.portrait||0),spoiler:data.has('spoiler')});
    if(form.isConnected){if(reply)kind='comment';composePost();load();message('Запись отправлена на проверку')}
   }catch(err){message(err.message)}finally{button.disabled=false}
  };
 }
 async function load(append=false){
  const n=++seq;
  if(!append){rows=[];feed.textContent='Загрузка…'}
  const more=feed.querySelector('button[data-post-more]');if(more)more.disabled=true;
  try{
   const result=await rpc(d?'reviews':'myPosts',{id:d?.id,kind,episode:kind==="comment"?topic?.value:"",best:order?.value==="best",offset:rows.length});
   if(n!==seq||!feed.isConnected)return;
   rows=rows.concat(result);
   feed.innerHTML=rows.length?rows.map(r=>publication(r,!d)).join(''):'<p class="hint">'+(d?'Здесь пока нет публикаций.':'Твои отзывы и комментарии появятся здесь.')+'</p>';
   if(result.length===50)feed.insertAdjacentHTML('beforeend','<button data-post-more class="secondary">Показать ещё</button>');
  }catch{if(n===seq)feed.innerHTML='<button data-post-retry class="link">Обсуждения недоступны. Повторить</button>'}
 }
 box.onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  const a=b.dataset;
  if(a.feed){if(kind!==a.feed){kind=a.feed;composePost();load()}return}
  if('postMore'in a)return load(true);
  if('postRetry'in a)return load();
  if('cancelPost'in a)return composePost();
  if('react'in a){
   const el=b.closest('[data-post]'),id=+el.dataset.post,record=rows.find(x=>x.id===id);
   if(!record||record.busy)return;
   record.busy=true;
   const prev=record.reaction,next=prev===a.react?'':a.react;
   try{await rpc('react',{id,reaction:next});
    const cols={useful:'helpful',heart:'hearts',wow:'wow'};
    if(prev)record[cols[prev]]--;if(next)record[cols[next]]++;
    record.reaction=next;el.querySelector('.reactions').outerHTML=reactionBar(record);
   }catch(err){message(err.message)}finally{record.busy=false}
   return
  }
  if(!a.postAction)return;
  const row=rows.find(x=>x.id===+b.closest('[data-post]').dataset.post);if(!row)return;
  if(a.postAction!=='remove')return composePost(a.postAction,row);
  if(!await askFirst('Удалить эту запись?'))return;
  try{await rpc('remove',{id:row.id});if(target===row)composePost();load()}catch{message('Не удалось удалить запись')}
 };
 composePost();load();
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-posts]')){show(titleBar(personalMode()?'Мои заметки':'Мои публикации')+'<section id="myPosts"></section>');reviews(null)}
 if(e.target.closest('[data-auto-theme]')){me.theme='auto';paintTheme();saveMe();drawList();message('Тема следует за ВК или устройством')}
});

// A community feed only uses approved public posts and explicitly listed cards.
const communityTabs={feed:'Обсуждения',directory:'Подборки зрителей',following:'Мои подписки'};
function communityProfileCard(c){
 if(!cardSlug(c.slug))return '';
 const sets=Array.isArray(c.sets)?c.sets:[];
 const avatar=framedAvatar(`<img class="avatar" src="${portraits[c.portrait]||portraits[0]}" alt="" loading="lazy">`,c.frame??0);
 return `<article class="communityPerson">${coverView(c)}<div class="communityPersonInside">${avatar}<div class="communityPersonName"><h3>${esc(c.name)}</h3><span>${sets.length} · подборки${c.following?' · <span class="communityBadge">✓ Подписка</span>':''}</span></div></div>${sets.length?`<ul class="communityListNames">${sets.slice(0,3).map(s=>`<li>${esc(s.title)} <small>${s.ids?.length||0}</small></li>`).join('')}</ul>`:'<p class="hint">Пока без опубликованных подборок.</p>'}<button class="secondary" data-viewer="${c.slug}">Открыть профиль ›</button></article>`;
}
function communityThread(row){
 const d=movie(row.title);if(!available(d))return '';
 const isComment=row.kind==='comment',episode=String(row.episode||'');
 const text=`<p class="communityComment">${esc(row.comment||'')}</p>`;
 return `<article class="communityPost"><div class="communityPostTitle"><button class="communityDrama" data-open="${d.id}"><img src="${esc(art(d))}" alt="" data-poster-id="${d.id}" loading="lazy" decoding="async" referrerpolicy="no-referrer"><span><b>${esc(d.title)}</b><small>${isComment?'Комментарий':'Отзыв'} · ${d.year}</small></span></button><span class="communityTime">${esc(new Date(row.stamp).toLocaleDateString('ru-RU',{day:'numeric',month:'short'}))}</span></div><div class="communityAuthor"><img src="${portraits[row.portrait]||portraits[0]}" alt="" loading="lazy">${cardSlug(row.slug)?`<button class="link" data-viewer="${row.slug}">${esc(row.author||'Зритель')}</button>`:`<b>${esc(row.author||'Зритель')}</b>`}${/^[1-9]\d{0,3}:[1-9]\d{0,3}$/.test(episode)?`<small>${esc(epText(episode))}</small>`:''}</div>${row.spoiler?`<details class="communitySpoiler"><summary>Показать спойлер</summary>${text}</details>`:text}<button class="link communityDiscussion" data-community-thread="${d.id}" data-community-kind="${isComment?'comment':'review'}" data-community-episode="${esc(episode)}">Перейти к обсуждению ›</button></article>`;
}
function communityHub(initial='feed'){
 const owner=account,scope=localKey;
 let tab=Object.hasOwn(communityTabs,initial)?initial:'feed',followTab='profiles',revision=0,offset=0,rows=[],busy=false;
 show(titleBar('Клуб зрителей')+`<div class="communityHub"><section class="communityHero"><small class="communityEyebrow">WIKI DORAMA · КЛУБ</small><p>Обсуждай любимые истории, находи зрителей с похожими вкусами и делись подборками.</p>${personalMode()?'':`<button class="secondary" data-privacy>${icon('share')} Опубликовать мои подборки</button>`}</section><div class="communityTabs" role="group" aria-label="Раздел клуба">${Object.entries(communityTabs).map(([v,n])=>`<button type="button" data-community-tab="${v}" aria-pressed="${v===tab}">${n}</button>`).join('')}</div><div id="communitySubtabs"></div><section id="communityResults" aria-live="polite"></section></div>`);
 const root=modal.querySelector('.communityHub'),out=root.querySelector('#communityResults'),sub=root.querySelector('#communitySubtabs');
 const active=()=>root.isConnected&&account===owner&&localKey===scope;
 const following=()=>tab==='following';
 const cards=()=>tab==='directory'||following()&&followTab==='profiles';
 function tabs(){
  root.querySelectorAll('[data-community-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.communityTab===tab)));
  sub.innerHTML=following()&&owner?`<div class="communitySubtabs" role="group" aria-label="Подписки"><button data-follow-tab="profiles" aria-pressed="${followTab==='profiles'}">Профили</button><button data-follow-tab="posts" aria-pressed="${followTab==='posts'}">Публикации</button></div>`:'';
 }
 function empty(){
  if(tab==='feed')return '<div class="communityEmpty"><b>Первое обсуждение ждёт тебя</b><p>Оставь отзыв или комментарий в карточке любимой дорамы. После проверки он появится в клубе.</p><button class="secondary" data-club-catalog>Выбрать дораму</button></div>';
  if(tab==='directory')return '<div class="communityEmpty"><b>Пока нет открытых профилей</b><p>В этом разделе появляются только зрители, которые сами включили размещение в клубе.</p><button class="secondary" data-privacy>Опубликовать мой профиль</button></div>';
  return `<div class="communityEmpty"><b>${cards()?'Пока нет подписок':'Пока нет публикаций'}</b><p>${cards()?'Подпишись на зрителя из клуба или открой публичный профиль по ссылке. Подписки видны только тебе.':'Здесь появятся проверенные отзывы и комментарии авторов твоих подписок.'}</p><button class="secondary" data-community-tab="directory">Найти зрителей</button></div>`;
 }
 async function load(append=false){
  if(!active()||append&&busy)return;
  const gen=++revision;
  if(!append){rows=[];offset=0;out.innerHTML='<p class="communityNotice">Загрузка…</p>'}
  if(following()&&!owner){out.innerHTML='<div class="communityEmpty"><b>Подписки доступны после входа</b><p>Они сохраняются в облачном профиле и не видны другим пользователям.</p><button class="primary" data-club-login>Перейти к профилю</button></div>';return}
  if(personalMode()){out.innerHTML='<div class="communityEmpty"><b>Общий сервис временно недоступен</b><p>Личная библиотека продолжает работать. Для подписок и публикаций нужен доступ к общему сервису.</p><button class="secondary" data-community-retry>Повторить подключение</button></div>';return}
  busy=true;
  const next=out.querySelector('[data-community-more]');if(next)next.disabled=true;
  try{
   const result=await rpc(cards()?'community.list':'community.feed',{mode:following()?'following':'all',offset});
   if(gen!==revision||!active())return;
   if(!Array.isArray(result.items))throw Error('Некорректный ответ сервиса');
   const seen=new Set(rows.map(r=>cards()?r.slug:r.id));rows.push(...result.items.filter(r=>!seen.has(cards()?r.slug:r.id)));
   const content=rows.map(cards()?communityProfileCard:communityThread).join('');
   out.innerHTML=content?`<div class="${cards()?'communityCardGrid':'communityFeed'}">${content}</div>`:empty();
   offset=result.next;
   if(Number.isInteger(offset))out.insertAdjacentHTML('beforeend','<button class="secondary communityMore" data-community-more>Показать ещё</button>');
  }catch{if(gen===revision&&active())out.innerHTML='<div class="communityEmpty"><b>Не удалось загрузить клуб</b><p>Проверь подключение к интернету и попробуй снова.</p><button class="secondary" data-community-retry>Повторить</button></div>'}
  finally{if(gen===revision)busy=false}
 }
 root.onclick=async e=>{
  const b=e.target.closest('button');if(!b||!active())return;
  const a=b.dataset;
  if(a.communityTab&&Object.hasOwn(communityTabs,a.communityTab)){if(tab!==a.communityTab){tab=a.communityTab;tabs();load()}return}
  if(a.followTab){if(followTab!==a.followTab){followTab=a.followTab;tabs();load()}return}
  if('communityMore'in a)return load(true);
  if('communityRetry'in a){b.disabled=true;await loadCatalog(true);if(active())load();return}
  if('clubLogin'in a){modal.close();navigate('profile-settings');return}
  if('clubCatalog'in a){modal.close();navigate('catalog');return}
  if(a.communityThread){
   const d=movie(+a.communityThread);if(!available(d))return;details(d);
   if(personalMode())return;
   if(a.communityKind==='comment'){
    modal.querySelector('[data-feed="comment"]')?.click();
    if(a.communityEpisode){updateTopics(d);const topic=modal.querySelector('#threadFilters select');if(topic){topic.value=a.communityEpisode;topic.onchange?.()}}
   }
   modal.querySelector('#reviews')?.scrollIntoView({block:'start'});
  }
 };
 tabs();load();
}
