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
