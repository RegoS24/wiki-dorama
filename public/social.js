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
  if(vk)applyVKInsets(data?.insets);
  if(me)paintTheme();
 };
 if(vk){
  apply({scheme:params.get('vk_scheme')});
  vk.subscribe(({detail})=>{
   if(detail?.type==='VKWebAppUpdateConfig'){
    apply(detail.data);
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
  if(!festival()&&modal.querySelector('.games,.surprise'))modal.close();
 };
 setInterval(refresh,15000);document.addEventListener('visibilitychange',refresh);
}
function applyVKInsets(insets){
 if(!insets||typeof insets!=='object')return;
 for(const side of ['top','right','bottom','left']){
  const value=insets[side];
  if(typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=160)document.documentElement.style.setProperty('--vk'+side[0].toUpperCase()+side.slice(1),value+'px');
 }
}
const discussionSVG=path=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
const discussionIcons={
 chat:()=>discussionSVG('<path d="M20 11.5a8 8 0 0 1-8 8H5l1.5-3.5A8 8 0 1 1 20 11.5Z"/><path d="M9 10h6M9 14h4"/>'),
 reply:()=>discussionSVG('<path d="m9 8-5 5 5 5M4 13h10a5 5 0 0 0 5-5"/>'),
 send:()=>discussionSVG('<path d="M12 19V5m-6 6 6-6 6 6"/>'),
 shield:()=>discussionSVG('<path d="M12 3 4 6v5c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6l-8-3Z"/><path d="m9 12 2 2 4-4"/>'),
 more:()=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>'
};
function discussionPostDate(stamp){
 const value=new Date(stamp);
 return Number.isNaN(value.getTime())?'':value.toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
}
function discussionPostText(row){
 const text='<p class="discussionText">'+esc(row.comment||'')+'</p>';
 return row.spoiler?'<details class="discussionSpoiler"><summary>'+discussionIcons.shield()+'<span>Спойлер · показать текст</span></summary>'+text+'</details>':text;
}
// Frames are painted outside the circular photo; reserve their complete visual
// footprint in both the editor and every published comment.
function discussionAvatar(content,frame){
 return '<span class="discussionAvatarSlot">'+framedAvatar(content,frame)+'</span>';
}
const discussionReportReasons={spoiler:'Спойлер без предупреждения',abuse:'Оскорбления или травля',spam:'Спам или реклама',other:'Другое нарушение'};
function discussionReportMarkup(){
 return '<form class="discussionReportForm"><div class="discussionReportHeading">'+discussionIcons.shield()+'<div><b>Пожаловаться на комментарий</b><small>Причину увидит только создатель сайта.</small></div></div><fieldset><legend>Причина жалобы</legend>'+Object.entries(discussionReportReasons).map(([key,label],i)=>'<label><input type="radio" name="reason" value="'+key+'" '+(!i?'checked':'')+' required><span>'+esc(label)+'</span></label>').join('')+'</fieldset><div class="discussionReportActions"><button type="button" class="secondary" data-post-action="cancel-report">Отмена</button><button type="submit" class="discussionSend">Отправить жалобу</button></div></form>';
}
function publication(row,mine=false){
 const author=esc(row.author||'Зритель'),day=discussionPostDate(row.stamp),owner=typeof auth!=='undefined'&&auth.owner;
 const canReport=!mine&&row.visible&&!row.mine&&!!account;
 const actions=(!mine&&row.mine&&account?'<button type="button" data-post-action="edit">'+icon('edit')+' Изменить</button>':'')+((row.mine&&account||owner)?'<button type="button" class="discussionDanger" data-post-action="remove">Удалить</button>':'')+(canReport?'<button type="button" class="discussionDanger" data-post-action="report" '+(row.reported?'disabled':'')+'>'+discussionIcons.shield()+(row.reported?' Жалоба отправлена':' Пожаловаться')+'</button>':'');
 const canReply=!mine&&row.visible&&!!account;
 return `<article class="post discussionPost${row.parent?' discussionReply':''}" data-post="${Number(row.id)}">
 ${mine?(row.actorKey?`<button class="discussionMovie" data-cast="${esc(actorNameForKey(row.actorKey))}">${esc(typeof actorDisplayName==='function'?actorDisplayName(actorNameForKey(row.actorKey)):actorNameForKey(row.actorKey))} ${icon('prev')}</button>`:`<button class="discussionMovie" data-open="${Number(row.title)}">${esc(movie(row.title)?.title||'К дораме')} ${icon('prev')}</button>`):''}
 <div class="discussionPostHead"><div class="byline discussionByline">${discussionAvatar('<img src="'+esc(portraits[row.portrait]||portraits[0])+'" alt="" loading="lazy">',Number(row.frame)||0)}<div class="discussionAuthor"><div class="discussionAuthorLine">${cardSlug(row.slug)?`<button class="discussionAuthorLink" data-viewer="${esc(row.slug)}">${author}</button>`:`<b>${author}</b>`}${row.mine?'<span class="discussionOwn">Вы</span>':''}</div><div class="discussionMeta"><span>${esc(day)}</span>${row.edited?'<span>Изменено</span>':''}${row.episode?'<span class="discussionEpisode">'+esc(epText(row.episode))+'</span>':''}</div></div></div>
 <div class="discussionHeadActions">${row.stars?'<span class="discussionRating" aria-label="Оценка '+Number(row.stars)+' из 5">★ '+Number(row.stars)+'/5</span>':''}${row.visible?'':'<span class="discussionPending">На проверке</span>'}${actions?'<details class="discussionMenu"><summary aria-label="Действия с публикацией" title="Действия с публикацией">'+discussionIcons.more()+'</summary><div class="discussionMenuPanel">'+actions+'</div></details>':''}</div></div>
 ${row.parent?'<div class="discussionQuote">'+discussionIcons.reply()+'<span>В ответ на <b>'+esc(row.replied||'запись недоступна')+'</b></span></div>':''}
 <div class="discussionContent">${discussionPostText(row)}</div>
 ${row.visible&&!mine?`<div class="discussionPostFoot">${reactionBar(row)}${canReply?'<button type="button" class="discussionReplyButton" data-post-action="reply">'+discussionIcons.reply()+' Ответить</button>':''}</div>`:''}${canReport?'<div class="discussionReportSlot" hidden></div>':''}</article>`;
}
function actorNameForKey(key){return [...actorIndex.keys()].find(n=>personKey(n)===key)||key}
function discussionComposerMarkup({kind,editing,reply,row,author,portrait,frame=0,draft,accountName}){
 const action=editing?'Сохранить':reply?'Ответить':'Опубликовать',purpose=editing?'Редактирование':reply?'Ответ зрителю':'Твой комментарий';
 const current=draft?.body??(editing?row.comment:''),name=author,forceSpoiler=!!(reply&&row?.spoiler),spoiler=forceSpoiler||(draft?.spoiler??(editing&&row.spoiler));
 return `<form class="form discussionComposer" id="feedback">
 ${editing||reply?`<div class="discussionComposeMode"><span>${editing?icon('edit'):discussionIcons.reply()}${editing?'Редактирование':'Ответ · '+esc(row.author||'Зритель')}</span><button type="button" class="discussionIconBtn" data-cancel-post aria-label="Отменить действие" title="Отмена">${icon('close')}</button></div>`:''}
 <div class="discussionComposeHead">${discussionAvatar('<img class="discussionOwnAvatar" src="'+esc(portraits[portrait]||portraits[0])+'" alt="">',frame)}<div><b>${esc(name||'Зритель')}</b><small>${purpose} · из профиля</small></div></div>
 <div class="discussionInput"><textarea name="body" required maxlength="1000" rows="2" aria-label="Текст" placeholder="${reply?'Напиши ответ…':'Напиши комментарий…'}">${esc(current||'')}</textarea>
 <div class="discussionInputMeta"><span class="discussionCount" aria-label="Количество символов">${String(current||'').length}/1000</span></div></div>
 <div class="discussionComposeFoot"><label class="spoilerCheck"><input name="spoiler" type="checkbox" ${spoiler?'checked':''} ${forceSpoiler?'disabled aria-label="Ответ на спойлер скрывается"':''}><span>${forceSpoiler?'Ответ на спойлер':'Спойлер'}</span></label><button class="discussionSend" type="submit">${discussionIcons.send()}<span>${action}</span></button></div>
 <div class="discussionComposeNote">${discussionIcons.shield()}<small>Комментарии видны всем после проверки.</small></div></form>`;
}
function discussionState(kind,state,own=false){
 const title=state==='loading'?'Загружаю комментарии…':state==='error'?'Не удалось загрузить комментарии':own?'Пока нет публикаций':'Пока нет комментариев';
 const detail=state==='loading'?'':state==='error'?'Проверь подключение и повтори загрузку.':own?'Здесь будут твои отзывы и комментарии.':'Будь первым, кто поделится своим мнением.';
 return `<div class="discussionState${state==='loading'?' is-loading':''}" role="status"><div class="discussionStateIcon">${discussionIcons.chat()}</div><b>${title}</b>${detail?'<p>'+detail+'</p>':''}${state==='error'?'<button data-post-retry class="discussionRetry" type="button">Повторить</button>':''}</div>`;
}
function showPrivateNotes(box,d){
 if(account){box.innerHTML='<p>Комментарии временно недоступны. Попробуй позже.</p>';return}
 const notes=local('_notes',{})||{};
 if(!d){
  const entries=Object.entries(notes).map(([id,line])=>[movie(+id),line]).filter(([film,line])=>available(film)&&typeof line==='string');
  box.innerHTML=entries.length?entries.map(([film,line])=>`<article class="box"><button class="link" data-open="${film.id}">${esc(film.title)}</button><p>${esc(line)}</p></article>`).join(''):'<p>Открой дораму, чтобы оставить первую заметку.</p>';
  return;
 }
 box.innerHTML=`<form class="form discussionPrivateNote"><label>Моя заметка<textarea name="note" maxlength="1500" placeholder="Что запомнилось после просмотра?">${esc(notes[d.id]||'')}</textarea></label>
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
function reviews(d,kind='comment',actorName=null){
 kind='comment';const actorKey=actorName?personKey(actorName):'',subject=!!d||!!actorKey;
 const box=d?$('#reviews'):actorKey?$('#actorComments'):$('#myPosts');
 if(!box)return;
 box.classList.add('discussion');
 if(personalMode()){
  if(actorKey){box.innerHTML=discussionState('comment','error');return}
  if(d)box.previousElementSibling.textContent='Личные заметки';
  showPrivateNotes(box,d);return;
 }
 if(subject&&box.previousElementSibling?.tagName==='H3')box.previousElementSibling.textContent='Комментарии';
 let seq=0,rows=[],loadedCount=0,mode='',target,activeKey='',saving=false;
 const drafts=new Map();
 if(subject)box.innerHTML=`<div class="discussionToolbar"><span class="discussionFilterTitle">${discussionIcons.chat()}<b>Все комментарии</b></span><div id="threadFilters" class="discussionFilters"><select aria-label="Комментарии к серии" ${actorKey?'hidden':''}></select><select aria-label="Порядок комментариев"><option value="">Сначала новые</option><option value="best">Сначала полезные</option></select></div></div><div class="write"></div>`;
 box.insertAdjacentHTML('beforeend','<section class="feed discussionFeed" aria-live="polite"></section>');
 const feed=box.querySelector('.feed'),write=box.querySelector('.write');
 const [topic,order]=box.querySelectorAll('#threadFilters select');
 function saveDraft(){
  const f=write?.querySelector('#feedback');if(!f||!activeKey)return;
  drafts.set(activeKey,{body:f.elements.body.value,spoiler:f.elements.spoiler.checked});
 }
 if(subject){topic.onchange=()=>{composePost();load()};order.onchange=()=>load()}
 function composePost(action='',row,skipSave=false){
  if(!write)return;
  if(!account){const connected=typeof cloudGateLabel==='function'&&cloudGateLabel()!=='Войти';write.innerHTML='<div class="discussionLogin">'+discussionIcons.shield()+'<div><b>'+(connected?'Подключи общий профиль, чтобы написать комментарий':'Войди, чтобы написать комментарий')+'</b><p>Читать комментарии можно без аккаунта.</p></div><button type="button" class="discussionSend" data-member="cloud-gate">'+(connected?'Подключить профиль':'Войти')+'</button></div>';return}
  if(!skipSave)saveDraft();
  mode=action;target=row;
  topic.hidden=!!actorKey;
  for(const button of box.querySelectorAll('[data-feed]'))button.setAttribute('aria-pressed',String(button.dataset.feed===kind));
  const editing=mode==='edit',reply=mode==='reply';
  activeKey=[kind,kind==='comment'?topic.value:'',mode,row?.id||''].join('|');
  const currentKey=activeKey;
  write.innerHTML=discussionComposerMarkup({kind,editing,reply,row,author:account.name||'Зритель',portrait:Math.max(0,account.portrait||0),frame:wornFrame(),draft:drafts.get(currentKey),accountName:account?.name});
  const form=write.querySelector('form'),area=form.elements.body,sendButton=form.querySelector('button[type="submit"]'),count=form.querySelector('.discussionCount');
  function resize(){area.style.height='auto';area.style.height=Math.min(230,Math.max(94,area.scrollHeight))+'px';count.textContent=area.value.length+'/1000';sendButton.disabled=saving||!area.value.trim()||!account}
  area.addEventListener('input',resize);resize();
  if(mode)area.focus({preventScroll:false});
  area.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.isComposing&&!sendButton.disabled){e.preventDefault();form.requestSubmit()}};
  form.onsubmit=async e=>{
   e.preventDefault();if(saving||sendButton.disabled)return;const data=new FormData(form);
   saving=true;sendButton.disabled=true;topic.disabled=true;order.disabled=true;const label=sendButton.querySelector('span'),previous=label.textContent;label.textContent='Отправляю…';form.setAttribute('aria-busy','true');
   // Use the values of this composer, not a tab or episode selected while the request is in flight.
   const submitKind='comment',episode=actorKey?'':topic.value;
   try{
    await rpc(editing?'revise':'feedback',{id:d?.id||0,actorKey:actorKey||undefined,entry:editing?row.id:undefined,parent:reply?row.id:undefined,kind:submitKind,episode,author:account.name,text:data.get('body').trim(),portrait:Math.max(0,account.portrait||0),frame:wornFrame(),spoiler:form.elements.spoiler.checked});
    drafts.delete(currentKey);
    if(form.isConnected){if(reply)kind='comment';composePost('',undefined,true);load();message('Запись отправлена на проверку')}
   }catch(err){message(err.message)}finally{saving=false;topic.disabled=false;order.disabled=false;if(form.isConnected){form.setAttribute('aria-busy','false');label.textContent=previous;resize()}else write.querySelector('textarea')?.dispatchEvent(new Event('input'))}
  };
 }
 async function load(append=false){
  const n=++seq;
  if(!append){rows=[];loadedCount=0;feed.innerHTML=discussionState(kind,'loading',!subject)}
  const more=feed.querySelector('button[data-post-more]');if(more)more.disabled=true;
  try{
   const result=await rpc(subject?'reviews':'myPosts',{id:d?.id||0,actorKey:actorKey||undefined,kind:'',episode:actorKey?'':topic?.value||'',best:order?.value==="best",offset:loadedCount});
   if(n!==seq||!feed.isConnected)return;
   if(!Array.isArray(result))throw Error('Не удалось прочитать публикации');
   loadedCount+=result.length;const seen=new Set(rows.map(r=>r.id));rows.push(...result.filter(r=>!seen.has(r.id)));
   feed.innerHTML=rows.length?rows.map(r=>publication(r,!subject)).join(''):discussionState(kind,'empty',!subject);
   if(result.length===50)feed.insertAdjacentHTML('beforeend','<button data-post-more class="discussionRetry">Показать ещё</button>');
  }catch{if(n===seq&&feed.isConnected){if(append&&more){more.disabled=false;more.textContent='Не удалось загрузить. Повторить'}else feed.innerHTML=discussionState(kind,'error',!subject)}}
 }
 box.onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  const a=b.dataset;
  if(a.feed){if(kind!==a.feed&&!saving){kind=a.feed;composePost();load()}return}
  if('postMore'in a)return load(true);
  if('postRetry'in a)return load();
  if('cancelPost'in a){if(!saving){drafts.delete(activeKey);composePost('',undefined,true)}return}
  if('react'in a){
   if(!account)return;
   const el=b.closest('[data-post]'),id=+el.dataset.post,record=rows.find(x=>x.id===id);
   if(!record||record.busy)return;
   record.busy=true;const prev=record.reaction,next=prev===a.react?'':a.react;
   el.querySelectorAll('[data-react]').forEach(x=>x.disabled=true);
   try{await rpc('react',{id,reaction:next});
    const cols={useful:'helpful',heart:'hearts',wow:'wow'};
    if(cols[prev])record[cols[prev]]=Math.max(0,(Number(record[cols[prev]])||0)-1);if(cols[next])record[cols[next]]=(Number(record[cols[next]])||0)+1;
    record.reaction=next;if(el.isConnected)el.querySelector('.reactions').outerHTML=reactionBar(record);
   }catch(err){message(err.message)}finally{record.busy=false;if(el.isConnected)el.querySelectorAll('[data-react]').forEach(x=>x.disabled=!!record.mine)}
   return
  }
  if(!a.postAction||saving)return;
  if(a.postAction!=='remove'&&!account)return;
  const record=b.closest('[data-post]'),row=rows.find(x=>x.id===+record?.dataset.post);if(!row)return;
  record.querySelector('.discussionMenu')?.removeAttribute('open');
  if(a.postAction==='cancel-report'){const slot=record.querySelector('.discussionReportSlot');if(slot){slot.hidden=true;slot.innerHTML=''}return}
  if(a.postAction==='report'){
   if(!account||!row.visible||row.mine||row.reported||row.reportBusy)return;
   const slot=record.querySelector('.discussionReportSlot');if(!slot)return;
   slot.hidden=false;slot.innerHTML=discussionReportMarkup();const form=slot.querySelector('form');
   form.onsubmit=async ev=>{
    ev.preventDefault();if(!account||row.reportBusy||row.reported)return;
    const reason=new FormData(form).get('reason');if(!Object.hasOwn(discussionReportReasons,reason))return;
    row.reportBusy=true;const submit=form.querySelector('[type=submit]');submit.disabled=true;
    try{await rpc('comment.report',{id:row.id,edited:row.edited||0,reason});row.reported=true;
     if(record.isConnected){const action=record.querySelector('[data-post-action=report]');if(action){action.disabled=true;action.innerHTML=discussionIcons.shield()+' Жалоба отправлена'}slot.hidden=true;slot.innerHTML='';message('Жалоба отправлена создателю')}
    }catch(err){message(err.message)}finally{row.reportBusy=false;if(form.isConnected)submit.disabled=false}
   };
   form.querySelector('input')?.focus();return;
  }
  if(a.postAction!=='remove')return composePost(a.postAction,row);
  if(!await askFirst('Удалить эту запись?'))return;
  try{await rpc('remove',{id:row.id,edited:row.edited||0});if(target===row)composePost();load()}catch(err){message(err.message||'Не удалось удалить запись')}
 };
 composePost();load();
}

document.addEventListener('click',e=>{
 if(e.target.closest('[data-posts]')){show(titleBar(personalMode()?'Мои заметки':'Мои публикации')+'<section id="myPosts"></section>');reviews(null)}
 if(e.target.closest('[data-auto-theme]')){me.theme='auto';paintTheme();saveMe();drawList();message('Тема следует за ВК или устройством')}
});

// A community feed only uses approved public posts and explicitly listed cards.
const communityTabs={feed:'Лента клуба',directory:'Зрители',collections:'Подборки',following:'Мои подписки'};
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
 return `<article class="communityPost discussionPost clubDiscussionPost"><div class="communityPostTitle"><button class="communityDrama" data-open="${d.id}"><img src="${esc(art(d))}" alt="" data-poster-id="${d.id}" loading="lazy" decoding="async" referrerpolicy="no-referrer"><span><b>${esc(d.title)}</b><small>${isComment?'Комментарий':'Отзыв'} · ${d.year}</small></span></button><span class="communityTime">${esc(new Date(row.stamp).toLocaleDateString('ru-RU',{day:'numeric',month:'short'}))}</span></div><div class="communityAuthor">${typeof framedAvatar==='function'?framedAvatar('<img src="'+esc(portraits[row.portrait]||portraits[0])+'" alt="" loading="lazy">',Number(row.frame)||0):'<img src="'+esc(portraits[row.portrait]||portraits[0])+'" alt="" loading="lazy">'}${cardSlug(row.slug)?`<button class="link" data-viewer="${row.slug}">${esc(row.author||'Зритель')}</button>`:`<b>${esc(row.author||'Зритель')}</b>`}${/^[1-9]\d{0,3}:[1-9]\d{0,3}$/.test(episode)?`<small>${esc(epText(episode))}</small>`:''}</div>${row.spoiler?`<details class="communitySpoiler"><summary>Показать спойлер</summary>${text}</details>`:text}<button class="discussionReplyButton communityDiscussion" data-community-thread="${d.id}" data-community-kind="${isComment?'comment':'review'}" data-community-episode="${esc(episode)}">К обсуждению ›</button></article>`;
}
// A full, shareable route; all public activity still comes from the existing
// community read APIs, and profile publication continues to require consent.
let communityActiveTab='feed',communityFollowingTab='profiles';
function communityHub(initial=null){
 if(initial&&Object.hasOwn(communityTabs,initial))communityActiveTab=initial;
 if(modal.open)modal.close();
 navigate('community');
}
function communityPublishedSets(rows){
 return rows.flatMap(c=>cardSlug(c.slug)&&Array.isArray(c.sets)?c.sets.flatMap((set,index)=>{
  if(!set||!Array.isArray(set.ids)||typeof set.title!=='string')return [];
  const items=[...new Set(set.ids)].map(movie).filter(available);
  return items.length?[{c,set,index,items}]:[];
 }):[]);
}
function communityCollectionCard({c,set,index,items}){
 const covers=items.slice(0,3).map(d=>`<img alt="" src="${esc(art(d))}" data-poster-id="${d.id}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`).join('');
 return `<article class="clubSetCard"><div class="clubSetArt" aria-hidden="true">${covers}</div><div class="clubSetCopy"><small class="communityEyebrow">ПОДБОРКА · ${labelCount(items.length)}</small><h3>${esc(set.title)}</h3><button class="link clubSetAuthor" data-viewer="${c.slug}">${esc(c.name)}</button><button class="secondary" data-community-set="${c.slug}" data-set-index="${index}">Открыть подборку ›</button></div></article>`;
}
function clubWeeklyPick(pool,now=new Date()){
 const byId=new Map(pool.filter(available).map(d=>[d.id,d]));
 const seasonSet=typeof collectionSeeds==='undefined'?null:collectionSeeds.find(c=>c.key==='winter');
 const curated=(seasonSet?.ids||[]).map(id=>byId.get(id)).filter(available);
 const source=curated.length?curated:[...byId.values()];
 if(!source.length)return [];
 const day=Math.floor(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())/86400000),week=Math.floor((day+3)/7),start=((week%source.length)+source.length)%source.length;
 return Array.from({length:Math.min(3,source.length)},(_,i)=>source[(start+i)%source.length]);
}
function communityPageMarkup(tab,weekly,canPublish){
 const cover=weekly.map(d=>`<img alt="" src="${esc(art(d))}" data-poster-id="${d.id}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`).join('');
 const pick=weekly[0];
 return `<div class="communityHub communityPage"><button class="link clubBreadcrumb" data-nav="home">‹ Главная</button><section class="communityHero clubHero${cover?'':' clubHeroNoArt'}"><div class="clubHeroCopy"><small class="communityEyebrow">WIKI DORAMA · СООБЩЕСТВО</small><h1>Клуб зрителей</h1><p>Истории сближают. Обсуждай любимые дорамы, открывай новые подборки и находи зрителей с похожими вкусами.</p><div class="clubHeroActions"><button class="primary" data-club-catalog>${icon('search')} Выбрать дораму</button>${canPublish?`<button class="secondary" data-privacy>${icon('share')} Мой публичный профиль</button>`:''}</div></div>${cover?`<div class="clubHeroArt" aria-hidden="true">${cover}</div>`:''}</section><div class="communityTabs clubPageTabs" role="group" aria-label="Раздел клуба">${Object.entries(communityTabs).map(([v,n])=>`<button type="button" data-community-tab="${v}" aria-pressed="${v===tab}">${n}</button>`).join('')}</div><div class="clubPageLayout"><div class="clubMainColumn"><div class="clubSectionHeading"><div><small class="communityEyebrow">В КЛУБЕ</small><h2 id="communityHeading">${communityTabs[tab]}</h2></div><button class="link" data-community-refresh>Обновить</button></div><div id="communitySubtabs"></div><section id="communityResults" aria-live="polite"></section></div><aside class="clubSidebar">${pick?`<section class="clubSideCard clubWeekly"><small class="communityEyebrow">ВЫБОР WIKI DORAMA · ТЕМА НЕДЕЛИ</small><button class="clubWeeklyFilm" data-open="${pick.id}"><img alt="" src="${esc(art(pick))}" data-poster-id="${pick.id}" loading="lazy" decoding="async"><span><b>${esc(pick.title)}</b><small>${pick.year} · ${esc(pick.genre||'')}</small></span></button><p>Что тебя больше всего зацепило в этой истории?</p><button class="secondary" data-community-thread="${pick.id}" data-community-kind="comment">Обсудить дораму ›</button></section>`:''}<section class="clubSideCard"><small class="communityEyebrow">ПРИСОЕДИНЯЙСЯ</small><h3>Твоя история в клубе</h3><p>Публикуй подборки только по своему желанию. Личная библиотека и история просмотра останутся закрытыми.</p>${canPublish?'<button class="secondary" data-privacy>Настроить публичный профиль</button>':'<button class="secondary" data-club-login>Перейти к профилю</button>'}</section><section class="clubSideCard"><small class="communityEyebrow">ВМЕСТЕ СМОТРИМ</small><h3>Календарь дорам</h3><p>Узнай, когда выходят следующие серии любимых историй.</p><button class="secondary" data-calendar>Открыть календарь ›</button></section><section class="clubSideCard" id="clubActiveAuthors" hidden><small class="communityEyebrow">ЗРИТЕЛИ</small><h3>Авторы этой ленты</h3><div id="clubAuthorList"></div></section></aside></div></div>`;
}
function mountCommunityPage(area){
 const owner=account,scope=localKey;
 let tab=Object.hasOwn(communityTabs,communityActiveTab)?communityActiveTab:'feed',followTab=communityFollowingTab,revision=0,offset=0,rows=[],busy=false;
 area.innerHTML=communityPageMarkup(tab,clubWeeklyPick(visible()),!personalMode());
 const root=area.querySelector('.communityPage'),out=root.querySelector('#communityResults'),sub=root.querySelector('#communitySubtabs');
 const authorBox=root.querySelector('#clubActiveAuthors'),authorList=root.querySelector('#clubAuthorList');
 function authors(){
  const seen=new Set(),people=[];
  if(!cards())for(const row of rows){const key=cardSlug(row.slug)?row.slug:null;if(!key||seen.has(key))continue;seen.add(key);people.push(row);if(people.length===5)break;}
  authorBox.hidden=!people.length;
  authorList.innerHTML=people.map(row=>`<button class="clubAuthor" data-viewer="${row.slug}">${framedAvatar('<img src="'+esc(portraits[Number(row.portrait)]||portraits[0])+'" alt="" loading="lazy">',Number(row.frame)||0)}<span>${esc(row.author||'Зритель')}</span></button>`).join('');
 }
 const active=()=>root.isConnected&&page==='community'&&account===owner&&localKey===scope;
 const following=()=>tab==='following';
 const cards=()=>tab==='directory'||tab==='collections'||following()&&followTab==='profiles';
 function tabs(){
  root.querySelectorAll('[data-community-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.communityTab===tab)));
  root.querySelector('#communityHeading').textContent=communityTabs[tab];
  sub.innerHTML=following()&&owner?`<div class="communitySubtabs" role="group" aria-label="Подписки"><button data-follow-tab="profiles" aria-pressed="${followTab==='profiles'}">Профили</button><button data-follow-tab="posts" aria-pressed="${followTab==='posts'}">Публикации</button></div>`:'';
 }
 function empty(){
  if(tab==='feed')return '<div class="communityEmpty"><b>Первый комментарий ждёт тебя</b><p>Оставь комментарий в карточке любимой дорамы. После проверки он появится в клубе.</p><button class="secondary" data-club-catalog>Выбрать дораму</button></div>';
  if(tab==='collections')return '<div class="communityEmpty"><b>Пока нет опубликованных подборок</b><p>Поделись собственной коллекцией, включив её в публичном профиле.</p><button class="secondary" data-privacy>Опубликовать подборку</button></div>';
  if(tab==='directory')return '<div class="communityEmpty"><b>Пока нет открытых профилей</b><p>В этом разделе появляются только зрители, которые сами включили размещение в клубе.</p><button class="secondary" data-privacy>Опубликовать мой профиль</button></div>';
  return `<div class="communityEmpty"><b>${cards()?'Пока нет подписок':'Пока нет публикаций'}</b><p>${cards()?'Подпишись на зрителя из клуба или открой публичный профиль по ссылке. Подписки видны только тебе.':'Здесь появятся проверенные отзывы и комментарии авторов твоих подписок.'}</p><button class="secondary" data-community-tab="directory">Найти зрителей</button></div>`;
 }
 async function load(append=false){
  if(!active()||append&&busy)return;
  const gen=++revision;
  if(!append){rows=[];offset=0;authors();out.innerHTML='<p class="communityNotice">Загрузка…</p>'}
  if(following()&&!owner){out.innerHTML='<div class="communityEmpty"><b>Подписки доступны после входа</b><p>Они сохраняются в облачном профиле и не видны другим пользователям.</p><button class="primary" data-club-login>Перейти к профилю</button></div>';return}
  if(personalMode()){out.innerHTML='<div class="communityEmpty"><b>Общий сервис временно недоступен</b><p>Личная библиотека продолжает работать. Для подписок и публикаций нужен доступ к общему сервису.</p><button class="secondary" data-community-retry>Повторить подключение</button></div>';return}
  busy=true;
  const next=out.querySelector('[data-community-more]');if(next)next.disabled=true;
  try{
   const result=await rpc(cards()?'community.list':'community.feed',{mode:following()?'following':'all',offset});
   if(gen!==revision||!active())return;
   if(!Array.isArray(result.items))throw Error('Некорректный ответ сервиса');
   const seen=new Set(rows.map(r=>cards()?r.slug:r.id));for(const row of result.items){const key=cards()?row.slug:row.id;if(key===undefined||seen.has(key))continue;seen.add(key);rows.push(row)}
   const content=(tab==='collections'?communityPublishedSets(rows).map(communityCollectionCard):rows.map(cards()?communityProfileCard:communityThread)).join('');
   out.innerHTML=content?`<div class="${tab==='collections'?'clubSetGrid':cards()?'communityCardGrid':'communityFeed'}">${content}</div>`:empty();
   authors();
   offset=result.next;
   if(Number.isInteger(offset))out.insertAdjacentHTML('beforeend','<button class="secondary communityMore" data-community-more>Показать ещё</button>');
  }catch{if(gen===revision&&active())out.innerHTML='<div class="communityEmpty"><b>Не удалось загрузить клуб</b><p>Проверь подключение к интернету и попробуй снова.</p><button class="secondary" data-community-retry>Повторить</button></div>'}
  finally{if(gen===revision)busy=false}
 }
 root.onclick=async e=>{
  const b=e.target.closest('button');if(!b||!active())return;
  const a=b.dataset;
  if(a.communityTab&&Object.hasOwn(communityTabs,a.communityTab)){if(tab!==a.communityTab){tab=communityActiveTab=a.communityTab;tabs();load()}return}
  if(a.followTab){if(followTab!==a.followTab){followTab=communityFollowingTab=a.followTab;tabs();load()}return}
  if('communityMore'in a)return load(true);
  if('communityRefresh'in a)return load();
  if(a.communitySet){const c=rows.find(x=>x.slug===a.communitySet),set=c?.sets?.[Number(a.setIndex)];if(!set||!cardSlug(c.slug))return;try{const key=await collectionFingerprint(set);if(active())publicView(c.slug,key)}catch{message('Не удалось открыть подборку')}return}
  if('communityRetry'in a){b.disabled=true;await loadCatalog(true);if(active())load();return}
  if('clubLogin'in a){if(modal.open)modal.close();navigate('profile-settings');return}
  if('clubCatalog'in a){if(modal.open)modal.close();navigate('catalog');return}
  if(a.communityThread){
   const d=movie(+a.communityThread);if(!available(d))return;details(d);
   if(personalMode())return;
   if(a.communityKind==='comment'){
    
    if(a.communityEpisode){updateTopics(d);const topic=modal.querySelector('#threadFilters select');if(topic){topic.value=a.communityEpisode;topic.dispatchEvent(new Event('change',{bubbles:true}))}}
   }
   modal.querySelector('#reviews')?.scrollIntoView({block:'start'});
  }
 };
 tabs();load();
}
