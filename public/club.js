'use strict';
const covers=['feature-0','feature-1','feature-2','winter'];
const coverView=o=>`<div class="myCover" style="background-image:url(assets/${covers[o.cover]||covers[0]}.webp)"></div>`;
const actorLike=n=>me.stars?.includes(n)?'♥ Любимый актёр':'♡ В любимые актёры';
const tone=d=>/Триллер|Боевик/.test(d.genre)?'#6BB7B5':/Истор/.test(d.genre)?'#D3AB69':/Романтика/.test(d.genre)?'#C67F91':'#A3B9C9';
const preferences=()=>me.genres||[];
const myLists=()=>me.lists||[];
function personalSets(sets=myLists(),edit=true){
 return sets.map((s,i)=>{
  const items=s.ids.map(movie).filter(available);
  return heading(esc(s.title),edit?`<div class="bar collectionActions">${s.shared&&!personalMode()?`<button class="link" data-collection-share="${i}" aria-label="Поделиться подборкой ${esc(s.title)}">${icon('share')} Поделиться</button>`:''}<button class="link" data-custom="${i}">Изменить ›</button></div>`:'')+(items.length?rail(items):'<p>Пока нет доступных дорам</p>');
 }).join('');
}
function clubStrip(){
 return `<div class="clubStrip">
 <button data-community>${icon('user')}Клуб зрителей</button>
 <button data-calendar>${icon('sets')}Календарь</button>
 <button data-match>${icon('heart')}Для двоих</button>
 <button data-fate>${icon('glint')}Колесо судьбы</button>
 <button data-character>${icon('user')}Кто ты в дораме?</button>
 ${festival()?musicButton():''}</div>`;
}
function clubProfile(){
 return `<section class="profileClub">
 <div class="bar"><button class="secondary" data-custom="-1">＋ Подборка</button>
 <button class="secondary" data-personal>Оформление и вкусы</button>
 ${personalMode()?'':'<button class="secondary" data-privacy>Публичный профиль</button>'}</div>
 <div class="bar"><button class="link" data-map>Дорамный паспорт ›</button>
 <button class="link" data-year>Мой год в дорамах ›</button>${fileEdition?'':'<button class="link" data-health>Проверить подключение ›</button>'}</div></section>
 ${me.stars?.length?heading('Любимые актёры')+'<div class="bar people">'+me.stars.map(actorChip).join('')+'</div>':''}
 ${personalSets()}${clubStrip()}`;
}
function personalize(){
 show(titleBar('Оформление и вкусы')+`<div class="options"><h3>Обложка профиля</h3><div class="coverOptions">${covers.map((name,i)=>`<button data-background="${i}" aria-label="Обложка ${i+1}" aria-pressed="${i===(me.cover??(festival()?3:0))}"><img alt="" src="assets/${name}.webp"></button>`).join('')}</div>
 <h3>Рамки аватара</h3><button class="link" data-frame-menu>Примерить и выбрать ›</button>
 <h3>Любимые жанры</h3><p class="hint">Жанры и любимые актёры влияют на раздел «Для тебя». Актёра можно добавить в его карточке.</p><div class="filters">${genres.map(g=>`<button data-prefer="${esc(g)}" aria-pressed="${preferences().includes(g)}">${esc(g)}</button>`).join('')}</div><button class="primary" data-close>Готово</button></div>`);
 $('.options').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const {background,prefer}=b.dataset;
  if(prefer){me.genres=preferences().includes(prefer)?preferences().filter(x=>x!==prefer):[...preferences(),prefer];b.setAttribute('aria-pressed',String(me.genres.includes(prefer)))}
  else if(background){me.customCover='';me.cover=+background;for(const x of b.parentNode.children)x.setAttribute('aria-pressed',String(x===b))}
  else return;
  saveMe();
 };
}
function customList(i=-1,add=0){
 const existing=myLists()[i];
 if(!existing&&myLists().length>=8)return message('Можно создать до 8 подборок');
 const ids=uniq([...(existing?.ids||[]),...(add?[add]:[])]);
 show(titleBar(existing?'Изменить подборку':'Новая подборка')+`<form class="form" id="customList">
 ${field('heading','Название',existing?.title||'','text',true)}
 <div class="bar" id="listChips"></div>
 <label>Найти дораму<input name="query" type="search" placeholder="Название или актёр" autocomplete="off"></label>
 <div class="quickSearch"></div><label class="inlineCheck"><input type="checkbox" name="share" ${existing?.shared?'checked':''}> Включить в публичный профиль</label>
 <small>Только отмеченные подборки попадут в опубликованный профиль. Открыть или обновить публикацию можно в настройках профиля.</small>
 <div class="bar"><button class="primary">Сохранить</button>${existing?'<button type="button" class="link danger" id="dropSet">Удалить подборку</button>':''}</div></form>`);
 const f=$('#customList'),query=f.elements.query;
 f.elements.heading.maxLength=44;
 function render(){
  $('#listChips').innerHTML='<small>'+ids.length+'/60</small>'+ids.map(id=>`<button type="button" class="chip" data-id="${id}">${esc(movie(id)?.title||id)} ×</button>`).join('');
  const list=query.value.trim()?filterTitles({...baseState(),q:query.value},visible(),saved):[...saved].map(movie).filter(available);
  $('.quickSearch').innerHTML=list.filter(d=>!ids.includes(d.id)).slice(0,8).map(d=>`<button type="button" data-id="${d.id}">＋ ${esc(d.title)} · ${d.year}</button>`).join('');
 }
 f.onclick=e=>{
  const id=+e.target.dataset.id;if(!id)return;
  if(ids.includes(id))ids.splice(ids.indexOf(id),1);
  else if(ids.length<60)ids.push(id);else return message('Лимит подборки — 60 дорам');
  render();
 };
 query.oninput=render;render();
 f.onsubmit=e=>{
  e.preventDefault();const title=f.elements.heading.value.trim();
  if(!ids.length||!title||/[<>]/.test(title))return message('Проверь название и добавь хотя бы одну дораму');
  const sets=(me.lists??=[]),record={title,ids,shared:f.elements.share.checked};
  if(existing)sets[i]=record;else sets.push(record);
  saveMe();modal.close();if(page==='collections')drawList();
  setTimeout(()=>message(existing?.shared||record.shared?'Сохранено. Обнови публичную версию в профиле.':'Подборка сохранена'),100);
 };
 if(existing)$('#dropSet').onclick=async()=>{if(await askFirst('Удалить подборку из профиля?')){me.lists.splice(i,1);saveMe();modal.close();if(page==='collections')drawList()}};
}
function addToSet(id){
 if(!myLists().length)return customList(-1,id);
 show(titleBar('В какую подборку?')+myLists().map((s,i)=>`<button class="answer" data-addset="${i}">${esc(s.title)} ${s.ids.includes(id)?'✓':''}</button>`).join('')+'<button class="link" id="newSet">＋ Создать</button>');
 $('#newSet').onclick=()=>customList(-1,id);
 for(const b of modal.querySelectorAll('[data-addset]'))b.onclick=()=>customList(+b.dataset.addset,id);
}
// A shared collection permalink identifies its exact published content, not a
// mutable list position. Updating or removing a list invalidates its old link.
const cardSlug=value=>typeof value==='string'&&/^[a-f0-9]{32}$/.test(value);
async function collectionFingerprint(set){
 const value=JSON.stringify([set.title,set.ids]);
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)));
 return Array.from(bytes.slice(0,12),n=>n.toString(16).padStart(2,'0')).join('');
}
function collectionCopy(set){
 const ids=uniq(set.ids.filter(id=>available(movie(id)))).slice(0,60),title=String(set.title).slice(0,44);
 if(!ids.length)return message('В подборке нет доступных дорам');
 if(myLists().some(s=>s.title===title&&JSON.stringify(s.ids)===JSON.stringify(ids)))return message('Такая подборка уже есть у тебя');
 if(myLists().length>=8)return message('Можно создать до 8 подборок');
 (me.lists??=[]).push({title,ids,shared:false});saveMe();message('Подборка сохранена у тебя как личная');
}
async function sharePublishedCollection(index){
 const owner=account,localSet=myLists()[index];
 if(!owner||!localSet||!localSet.shared)return message('Сначала отметь подборку для публикации');
 try{
  const {slug}=await rpc('myCard');
  if(!cardSlug(slug)){message('Сначала опубликуй профиль');return privacy()}
  const card=await rpc('showcase',{slug});
  if(owner!==account)return;
  const shared=card.sets.find(s=>s.title===localSet.title&&JSON.stringify(s.ids)===JSON.stringify(localSet.ids));
  if(!shared){message('Сначала обнови опубликованный профиль');return privacy()}
  await shareLink('viewer-'+slug+'-set-'+await collectionFingerprint(shared),'Моя подборка «'+shared.title+'» в Wiki Dorama');
 }catch(err){message(err.message)}
}
async function publicView(slug,setKey=''){
 if(!cardSlug(slug))return message('Неверная ссылка на профиль');
 show(titleBar('Профиль зрителя')+'<div id="viewProfile" aria-live="polite">Загрузка…</div>');
 const box=$('#viewProfile'),scope=localKey,owner=account;
 try{
  const c=await rpc('showcase',{slug});if(!box.isConnected)return;
  const allSets=Array.isArray(c.sets)?c.sets:[];
  const keys=setKey?await Promise.all(allSets.map(collectionFingerprint)):[];
  if(!box.isConnected)return;
  const selected=setKey?keys.indexOf(setKey):-1;
  const list=setKey?(selected>=0?[selected]:[]):allSets.map((_,i)=>i);
  box.innerHTML=`${coverView(c)}<div class="personLine">${framedAvatar(`<img class="avatar" alt="" src="${portraits[c.portrait]||portraits[0]}">`,c.frame??0)}<div><small class="communityEyebrow">ПРОФИЛЬ ЗРИТЕЛЯ</small><h2>${esc(c.name)}</h2><p class="hint">${allSets.length} · опубликованные подборки</p></div></div>
  <div class="communityProfileActions"><button class="secondary" data-club-share-card>${icon('share')} Поделиться</button><button class="secondary" id="clubFollow" ${owner?'disabled':''}>${owner?'Проверяю подписку…':'Войти для подписки'}</button><button class="link" data-community>Клуб зрителей ›</button></div>`+
  (setKey&&selected<0?`<p class="communityNotice">Подборка была изменена или удалена.</p><button class="primary" data-viewer="${slug}">Открыть профиль</button>`:
   (list.length?list.map(i=>{const set=allSets[i],items=set.ids.map(movie).filter(available);return `<section class="communityCollection"><div class="communitySectionHead"><div><small class="communityEyebrow">ПОДБОРКА · ${items.length}</small><h3>${esc(set.title)}</h3></div><div class="bar"><button class="secondary" data-copy-collection="${i}">Сохранить себе</button><button class="link" data-share-collection="${i}" aria-label="Поделиться подборкой ${esc(set.title)}">${icon('share')}</button></div></div>${items.length?rail(items):'<p class="hint">Дорамы недоступны</p>'}</section>`}).join(''):'<p class="communityNotice">У зрителя пока нет опубликованных подборок.</p>'))+
  (setKey&&selected>=0?`<button class="link" data-viewer="${slug}">Все подборки зрителя ›</button>`:'');
  refreshHearts();
  box.onclick=async e=>{
   const b=e.target.closest('button');if(!b||owner!==account||scope!==localKey)return;
   if('clubShareCard'in b.dataset)await shareLink('viewer-'+slug,'Подборки зрителя '+c.name+' в Wiki Dorama');
   if('copyCollection'in b.dataset){const set=allSets[+b.dataset.copyCollection];if(set)collectionCopy(set)}
   if('shareCollection'in b.dataset){const set=allSets[+b.dataset.shareCollection];if(set)await shareLink('viewer-'+slug+'-set-'+await collectionFingerprint(set),'Подборка «'+set.title+'» в Wiki Dorama')}
  };
  const follow=box.querySelector('#clubFollow');
  if(!owner){follow.onclick=()=>{modal.close();navigate('profile-settings')};}
  else{
   const setFollow=state=>{follow.disabled=false;follow.setAttribute('aria-pressed',String(state.following));follow.textContent=state.following?'✓ Подписка':'＋ Подписаться';if(state.mine)follow.hidden=true;return state.following};
   try{
    const state=await rpc('community.state',{slug});if(!box.isConnected||owner!==account)return;
    let followed=setFollow(state);
    follow.onclick=async()=>{if(owner!==account||follow.disabled)return;follow.disabled=true;
     try{const result=await rpc('community.follow',{slug,active:!followed});if(!box.isConnected||owner!==account)return;followed=setFollow(result);message(followed?'Подписка оформлена':'Подписка отменена')}
     catch(err){message(err.message);if(box.isConnected&&owner===account)follow.disabled=false}
    };
   }catch{if(box.isConnected){follow.textContent='Подписки недоступны';follow.disabled=true}}
  }

 }catch(err){box.textContent=err.message}
}
async function privacy(){
 if(!account)return show(titleBar('Публичный профиль')+'<p>Для публикации подборок нужен облачный профиль Wiki Dorama.</p><button class="primary" data-account="new">Создать профиль</button><button class="link" data-account="login">Войти по коду</button>');
 const owner=account;
 show(titleBar('Публичный профиль')+'<div id="privacy">Проверяю доступ…</div>');
 const box=$('#privacy');
 try{
  const {slug,discoverable}=await rpc('myCard');if(!box.isConnected||owner!==account)return;
  const sets=myLists().filter(s=>s.shared).map(({title,ids})=>({title,ids}));
  box.innerHTML=`<h3>${slug?'Открыт по ссылке':'Закрыт'}</h3>
  <p>Зрители увидят имя «${esc(owner.name)}», аватар Вики, обложку, рамку и выбранные подборки. Ссылка появится у твоих отзывов и комментариев, в том числе старых. История, описание, личная загруженная обложка и фото из ВК или Google останутся личными. Публично видна только выбранная стандартная обложка.</p>
  <p><b>В публикации</b> · ${sets.map(s=>esc(s.title)+' ('+s.ids.length+')').join(', ')||'без подборок'}</p>
  <label class="communityOptIn"><input type="checkbox" id="publicDirectory" ${discoverable?'checked':''}><span><b>Показывать профиль в Клубе зрителей</b><small>Без отметки профиль доступен только по ссылке. Подписки и история просмотров никогда не публикуются.</small></span></label>
  <small>После правок заново нажми «Обновить публикацию». Закрытие отключит старую ссылку и удалит подписки на твой профиль.</small>
  <div class="bar"><button class="primary" id="publishCard">${slug?'Обновить публикацию':'Открыть профиль'}</button>
  ${slug?`<button class="secondary" data-viewer="${slug}">Посмотреть</button><button class="link" id="shareCard">Поделиться</button><button class="link danger" id="hideCard">Закрыть доступ</button>`:''}</div>`;
  async function send(hide){
   if(owner!==account||!box.isConnected)return;
   const directory=box.querySelector('#publicDirectory').checked;
   box.inert=true;
   try{await rpc('publishCard',{hide,sets,name:owner.name,portrait:owner.portrait,cover:me.cover,frame:me.frame,directory});if(box.isConnected&&modal.open)privacy()}
   catch(err){message(err.message)}finally{box.inert=false}
  }
  $('#publishCard').onclick=()=>send(false);
  if(slug){$('#shareCard').onclick=()=>shareLink('viewer-'+slug,'Мои подборки Wiki Dorama');$('#hideCard').onclick=async()=>{if(await askFirst('Закрыть профиль? Старые ссылки и подписки на профиль перестанут работать.'))send(true)}}
 }catch(e){box.textContent=e.message}
}
async function shareLink(hash,text){
 const link=(vk?'https://vk.ru/app54996619':location.origin===service?service+'/app/':'https://regos24.github.io/wiki-dorama/')+'#'+hash;
 try{
  if(vk)return await vk.send('VKWebAppShare',{link});
  if(navigator.share)return await navigator.share({text,url:link});
  await navigator.clipboard.writeText(text+' '+link);message('Ссылка скопирована');
 }catch(e){if(e.name!=='AbortError'&&e.error_data?.error_code!==4)show(titleBar('Поделиться')+'<p style="user-select:all">'+esc(text+' '+link)+'</p>')}
}
function askFirst(text){
 return new Promise(resolve=>{
  const el=document.createElement('dialog');el.className='confirmUI';
  el.innerHTML='<h3>'+esc(text)+'</h3><div class="bar"><button class="secondary">Отмена</button><button class="primary">Подтвердить</button></div>';
  document.body.append(el);el.onclose=()=>{el.remove();resolve(el.returnValue==='yes')};
  el.querySelector('.secondary').onclick=()=>el.close();el.querySelector('.primary').onclick=()=>el.close('yes');el.showModal();
 });
}

const moods={'Хочется уюта':/Семейн|Повседнев|Дружба|Еда/,'Хочу смеяться':/Комедия/,'Хочу влюбиться':/Романтика/,'Нужна интрига':/Триллер|Мистика|Детектив/,'Хочу приключений':/Приключения|Боевик|Фэнтези/};
const airLabels={'':'Все',soon:'Скоро',live:'Онгоинги',done:'Завершённые'};
function airTabs(){
 return Object.entries(airLabels).map(([v,n])=>`<button class="chip" data-air="${v}" aria-pressed="${searchState().air===v}">${n}</button>`).join('')+'<button class="link" data-calendar>Календарь ›</button>';
}
const datesCache=new Map();
const datesOf=d=>d.schedule?.length?d.schedule:datesCache.get(d.id)?.rows||[];
function airState(d){
 if(d.air)return d.air;
 const rows=datesOf(d),now=today();
 if(rows.length){
  if(rows.every(x=>x.date>now))return 'soon';
  if(rows.some(x=>x.date>now))return 'live';
  if(d.count&&rows.length>=d.count||datesCache.get(d.id)?.ended)return 'done';
 }
 if(d.year>Number(now.slice(0,4)))return 'soon';
 if(d.year<Number(now.slice(0,4))-1&&d.count||d.count&&uniq((d.videos||[]).map(epKey)).length>=d.count)return 'done';
 return '';
}
const airGuide='https://koreandramacalendar.com/airing/';
const weekly=[
 ['Второй сигнал','tvN',8,[[28,7],[29,8]]],
 ['С девяти до шести','SBS',12,[[30,11],[31,12]]],
 ['Меч и тишина','KBS2',28,[[27,14],[2,15]]],
 ['Хороший партнёр 2','SBS',16,[[1,13],[2,14]]],
 ['Твоё поле','MBC',10,[[1,3],[2,4]]],
 ['Заманчивый роман','ENA',12,[[28,1],[29,2]]],
 ['Священная жемчужина','JTBC',14,[[27,8],[2,9]]]
].flatMap(([title,net,total,eps])=>eps.map(([n,number])=>({title,net,total,number,date:n<10?'2027-01-0'+n:'2026-12-'+n})));
function displayDate(date){return new Date(date+'T12:00Z').toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})}
function broadcasts(mode=''){
 const now=today();
 const guide=weekly.filter(x=>x.date>=now&&(!mode||(mode==='soon'?weekly.some(r=>r.title===x.title&&r.number===1&&r.date>=now):!weekly.some(r=>r.title===x.title&&r.number===1&&r.date>=now))));
 return guide.length?'<h3>Афиша Кореи · вне каталога</h3><p class="hint">Даты эфира по Сеулу. Русский перевод может выйти позже.</p>'+agenda(guide)+'<a class="link" target="_blank" rel="noopener" href="'+airGuide+'">Korean Drama Calendar ↗</a>':'';
}
function agenda(rows){
 const chunks=new Map();
 for(const r of rows.sort((a,b)=>a.date.localeCompare(b.date))){
  if(!chunks.has(r.date))chunks.set(r.date,[]);
  chunks.get(r.date).push(r);
 }
 return [...chunks].map(([day,entries])=>`<section class="agenda"><b>${displayDate(day)}</b>${entries.map(r=>r.id?`<button class="link" data-open="${r.id}">${esc(movie(r.id).title)} · ${epText(r.key)} ›</button>`:`<span>${esc(r.title)} · ${r.net} · ${r.number}/${r.total}</span>`).join('')}</section>`).join('');
}
async function fetchDates(d){
 if(!d.imdb||!/^tt\d+$/.test(d.imdb))throw Error('Для этой дорамы нет связи с TVmaze.');
 const record=await guideBackup('title/'+d.id,async()=>{
 const opts={credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)};
 const series=await (await fetch('https://api.tvmaze.com/lookup/shows?imdb='+d.imdb,opts)).json();
 if(series.externals?.imdb!==d.imdb||!Number.isInteger(series.id))throw Error();
 const episodes=await (await fetch('https://api.tvmaze.com/shows/'+series.id+'/episodes',opts)).json();
 const rows=episodes.filter(r=>r.season>0&&r.number>0&&/^\d{4}-\d\d-\d\d$/.test(r.airdate)).map(r=>({date:r.airdate,key:epKey({season:r.season,episode:r.number})}));
 if(!rows.length)throw Error();
 return {rows,ended:series.status==='Ended'};
 });
 if(!record?.rows?.length)throw Error();
 datesCache.set(d.id,record);
 return record.rows;
}
function attribution(){return '<small>Даты из <a class="link" href="https://www.tvmaze.com/" target="_blank" rel="noopener">TVmaze</a> · <a class="link" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA</a></small>'}
const airNetworks={KR:'Южная Корея',CN:'Китай',JP:'Япония',TW:'Тайвань',TH:'Таиланд'};
const dailyAir=new Map();
async function requestGuide(box){
 const date=$('#guideDay').value,country=$('#guideCountry').value;
 if(!date||!airNetworks[country])return;
 const query=country+'&date='+encodeURIComponent(date);
 const out=box.querySelector('section');
 const b=box.querySelector('button');b.disabled=true;out.textContent='Загружаю эфиры…';
 try{
  if(!dailyAir.has(query)){
   const rows=await guideBackup('day/'+country+'/'+date,async()=>{
   const r=await fetch('https://api.tvmaze.com/schedule?country='+query,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8500)});
   if(!r.ok)throw Error();
   return r.json();
   });
   if(!Array.isArray(rows))throw Error();
   dailyAir.set(query,rows.filter(x=>x.show?.name&&x.number&&x.season&&x.show.type==='Scripted'));
  }
  if(!box.isConnected)return;
  const rows=dailyAir.get(query);
  out.innerHTML=rows.length?'<h3>'+displayDate(date)+' · '+airNetworks[country]+'</h3>'+rows.map(r=>{
   const d=r.show.externals?.imdb&&visible().find(d=>d.imdb===r.show.externals.imdb);
   const name=esc(d?d.title:r.show.name)+' · '+epText(epKey({season:r.season,episode:r.number}));
   return d?'<button class="link" data-open="'+d.id+'">'+name+' ›</button>':'<p>'+name+'</p>';
  }).join(''):'На этот день в TVmaze нет данных о телесериалах.';
 }catch{out.textContent='Источник не ответил. Выбери другую дату или повтори позже.'}
 finally{b.disabled=false}
}
function calendar(d){
 const rows=(d?[d]:visible()).flatMap(item=>datesOf(item).map(r=>({...r,id:item.id})));
 const future=rows.filter(x=>x.date>=today()),past=rows.filter(x=>x.date<today());
 show(titleBar(d?d.title:'Календарь серий')+`<p class="hint">Даты выхода в стране показа. Наличие видео смотри в карточке дорамы.</p>
 ${d?'':`<input type="search" class="calendarQuery" aria-label="Найти расписание" placeholder="Найти расписание дорамы"><div id="dateResults"></div><details id="dailyGuide"><summary>Эфиры по дате и стране</summary><div class="bar"><input id="guideDay" type="date" aria-label="Дата эфира" value="${today()}"><select aria-label="Страна эфира" id="guideCountry">${Object.entries(airNetworks).map(([v,n])=>opt(v,'KR',n)).join('')}</select><button class="secondary">Показать эфиры</button></div><section aria-live="polite"></section></details>`}
 ${agenda(future)}${past.length?'<details><summary>Прошедшие даты · '+past.length+'</summary>'+agenda(past)+'</details>':''}
 ${d?`<div class="bar"><button class="secondary" data-open="${d.id}">К дораме</button>${!d.schedule?.length&&d.imdb?'<button class="link" id="findDates">Запросить даты TVmaze</button>':''}</div><p id="dateInfo">${rows.length?'':'В каталоге пока нет расписания.'}</p>`:broadcasts()+`<p><a class="link" href="${airGuide}" target="_blank" rel="noopener">Расписание на текущую неделю ↗</a></p>`}
 ${attribution()}`);
 if($('#findDates'))$('#findDates').onclick=async e=>{
  const b=e.target;b.disabled=true;b.textContent='Ищу…';
  try{await fetchDates(d);if(b.isConnected&&modal.open)calendar(d)}
  catch{b.disabled=false;b.textContent='Повторить';if(b.isConnected)$('#dateInfo').textContent='Не удалось получить подтверждённые даты.'}
 };
 if(!d)$('#dailyGuide button').onclick=()=>requestGuide($('#dailyGuide'));
 if(!d)$('.calendarQuery').oninput=e=>{
  const q=e.target.value.trim();$('#dateResults').innerHTML=q?filterTitles({...baseState(),q},visible(),saved).slice(0,10).map(item=>`<button class="answer" data-dates="${item.id}">${esc(item.title)} · ${item.year}</button>`).join(''):'';
 };
}
function nearWord(a,b){
 if(Math.abs(a.length-b.length)>1)return false;
 if(a===b)return true;
 if(a.length>b.length)return nearWord(b,a);
 let i=0;while(i<a.length&&a[i]===b[i])i++;
 if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
 return a.slice(i+1)===b.slice(i+1)||a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2);
}
const namesForSearch=new WeakMap();
function closeTitle(d,q){
 if(!namesForSearch.has(d))namesForSearch.set(d,[...indexedFields(d).slice(0,3),...castOf(d).flatMap(n=>[norm(n),norm(actorIndex.get(n)?.[0]||'')]),...d.title.split(' ').map(norm)]);
 return namesForSearch.get(d).some(x=>nearWord(q,x));
}
let trackMusic;
function musicButton(){
 return `<button data-music aria-pressed="${!!trackMusic&&!trackMusic.paused}">♫ ${trackMusic&&!trackMusic.paused?'Выключить музыку':'Зимняя музыка'}</button>`;
}
function updateMusic(){
 document.querySelectorAll('[data-music]').forEach(x=>x.outerHTML=musicButton());
}
function stopMusic(){trackMusic?.pause();updateMusic()}
async function musicToggle(){
 if(!festival()||playing)return;
 if(trackMusic&&!trackMusic.paused)return stopMusic();
 trackMusic??=new Audio('assets/winter-night.mp3');
 trackMusic.loop=true;trackMusic.volume=.28;
 try{await trackMusic.play();updateMusic()}catch{message('Не удалось запустить музыку')}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMusic()});
function positionFox(){
 $('.fox').hidden=me.foxPlace==='hidden';document.body.dataset.fox=me.foxPlace||'top';
}
function foxSettings(){
 return '<h3>Расположение Вики</h3><div class="filters">'+Object.entries({top:'В шапке',left:'Слева внизу',right:'Справа внизу',hidden:'Скрыть'}).map(([k,t])=>`<button data-place="${k}" aria-pressed="${(me.foxPlace||'top')===k}">${t}</button>`).join('')+'</div><p class="hint">Вернуть Вики можно в профиле в разделе «Образ Вики».</p>';
}
let feelTimer;
function emotion(symbol){
 clearTimeout(feelTimer);document.querySelectorAll('.feeling').forEach(el=>el.textContent=symbol);
 document.body.classList.add('happy');
 feelTimer=setTimeout(()=>document.body.classList.remove('happy'),1500);
}
let previewTimer,previewOwner;
function clearPreview(){
 clearTimeout(previewTimer);previewTimer=null;previewOwner=null;
 document.getElementById('hoverCard')?.remove();
}
function previewBounds(image,clip,w,h){
 // Keep the entire overlay within the visible part of its own poster.
 const left=Math.max(8,image.left,clip?.left??0),right=Math.min(w-8,image.right,clip?.right??w);
 const top=Math.max(8,image.top,clip?.top??0),bottom=Math.min(h-8,image.bottom,clip?.bottom??h);
 if(right-left<142||bottom-top<155)return null;
 const width=Math.min(image.width-16,right-left-16),x=left+(right-left-width)/2;
 return {x,width,bottom:bottom-8,top:top+8,maxHeight:Math.min(bottom-top-16,Math.max(130,image.height*.72),256)};
}
function previewText(d){
 if(d.plotAvailable===false)return {kind:'О дораме',body:'Описание сюжета пока отсутствует.',cast:castOf(d).slice(0,2).join(' · ')};
 const plot=String(d.plot||'').trim(),metadata=/^(Оригинальное название|Оригинальное наименование)\s*[—–:-]/i.test(plot);
 const facts=metadata?plot.replace(/^Оригинальное название\s*[—–:-]\s*«[^»]+»\.?\s*/i,''):'';
 return {kind:metadata||!plot?'О дораме':'Сюжет',body:metadata?facts||d.original||'':plot||d.original||'',cast:castOf(d).slice(0,2).join(' · ')};
}
function showPreview(b){
 if(!b.isConnected||(!b.matches(':hover')&&!b.matches(':focus-visible'))||modal.open)return;
 const d=movie(+b.dataset.open),picture=b.querySelector('img');if(!d||!picture)return;
 const bounds=previewBounds(picture.getBoundingClientRect(),b.closest('.rail')?.getBoundingClientRect(),innerWidth,innerHeight);if(!bounds)return;
 const el=document.createElement('aside'),summary=previewText(d);el.id='hoverCard';el.setAttribute('aria-hidden','true');
 el.innerHTML=`<div class="previewMeta"><span>${d.year||'—'}</span><span>${esc(d.country||'')}</span>${d.count?'<span>'+esc(d.count)+' сер.</span>':''}</div><b>${esc(d.title)}</b>${summary.body?`<p title="${esc(summary.kind)}">${esc(summary.body)}</p>`:''}${summary.cast?`<small class="previewCast">${esc(summary.cast)}</small>`:''}<span class="previewHint">Подробнее о дораме <i aria-hidden="true">›</i></span>`;
 el.style.width=bounds.width+'px';el.style.left=bounds.x+'px';el.style.maxHeight=bounds.maxHeight+'px';
 document.body.append(el);el.style.top=Math.max(bounds.top,bounds.bottom-el.offsetHeight)+'px';
}
function queuePreview(b){
 if(!b||previewOwner===b||!matchMedia('(hover:hover) and (min-width:800px)').matches)return;
 clearPreview();previewOwner=b;previewTimer=setTimeout(()=>{if(previewOwner===b)showPreview(b)},420);
 b.addEventListener('pointerleave',()=>{if(previewOwner===b)clearPreview()},{once:true});
}
document.addEventListener('pointerover',e=>{
 const b=e.target.closest('main .poster,main .rail button[data-open]');
 if(!b||e.pointerType!=='mouse'||b.contains(e.relatedTarget))return;
 queuePreview(b);
});
document.addEventListener('focusin',e=>{const b=e.target.closest('main .poster,main .rail button[data-open]');if(b?.matches(':focus-visible'))queuePreview(b)});
document.addEventListener('focusout',e=>{if(previewOwner===e.target)clearPreview()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')clearPreview()});
window.addEventListener('scroll',clearPreview,true);
window.addEventListener('resize',clearPreview);
document.addEventListener('load',e=>{if(e.target.tagName==='IMG')e.target.classList.add('ready')},true);


function passport(){
 const pins=[['Китай',31,37],['Южная Корея',64,34],['Япония',85,47],['Тайвань',61,67],['Таиланд',28,84]];
 const seen=visible().filter(d=>progress(d).state===3||me.finished.some(k=>k.split('/')[0]==d.id));
 const counts=pins.map(([n])=>seen.filter(d=>d.country===n).length);
 show(titleBar('Дорамный паспорт')+`<p>Посещено · ${counts.filter(Boolean).length} из ${pins.length}. Засчитывается просмотренная дорама или хотя бы одна завершённая серия.</p>
 <div class="asia"><svg viewBox="0 0 360 224" aria-hidden="true"><path d="M0 0h240l-19 19-9 12-5 16 24 31-13 12-14-27-16-2-10 10 16 11-2 17 10 10-13 28-30 12-12 33-15 4-2 16-10-25-16 7-1 35-13-24-9-24-15-20L0 127Z M212 138l6-4-4 18-6 2Z M310 30l15-9 9 10-16 10Z M310 46l-7 32-19 15-17-1-11 13-7-11 24-11 19-9Z"/></svg>
 ${pins.map(([n,x,y],i)=>`<button class="${counts[i]?'stamped':''}" style="left:${x}%;top:${y}%" data-land="${n}">${n} · ${counts[i]}</button>`).join('')}</div>
 <div id="landRows">${seen.length?rail(seen):'<button class="link" data-nav="catalog">Найти первую дораму ›</button>'}</div>`);
 refreshHearts();
 for(const b of modal.querySelectorAll('[data-land]'))b.onclick=()=>{
  const list=seen.filter(d=>d.country===b.dataset.land);
  $('#landRows').innerHTML=heading(esc(b.dataset.land))+(list.length?rail(list):'<p>Попробуй начать с этих дорам</p>'+rail(visible().filter(d=>d.country===b.dataset.land).slice(0,5)));refreshHearts();
 };
}
function recap(year=today().slice(0,4),shared){
 const y=me.years?.[year]||{done:[],episodes:[],seconds:0};
 const numbers=shared||[y.done.length,y.episodes.length,Math.floor(y.seconds/60)];
 const [a,b,c]=numbers;
 show(titleBar((shared?'Итоги зрителя':'Мой год в дорамах'))+`<div class="recap"><small>WIKI DORAMA</small><strong>${year}</strong><p>Дорам до финала · ${a}<br>Завершено серий · ${b}<br>В плеере · ${Math.floor(c/60)} ч ${c%60} мин</p></div>
 ${shared?'<small>По данным из ссылки зрителя</small><br><button data-year class="primary">Мои итоги</button>':`<p class="hint">Учтены отметки и время плеера с момента включения годовой статистики. По ссылке видны только год и эти три числа.</p>
 <div class="bar">${Object.keys(me.years||{}).concat(today().slice(0,4)).filter((v,i,a)=>v!==year&&a.indexOf(v)===i).map(k=>`<button class="link" data-year="${k}">${k}</button>`).join('')}<button class="primary" id="shareYear">Поделиться итогами</button></div>`}`);
 if(!shared)$('#shareYear').onclick=()=>shareLink('year-'+year+'-'+numbers.join('-'),'Мой год в Wiki Dorama');
}
function clubLink(hash){
 const v=hash.match(/^#viewer-([0-9a-f]{32})(?:-set-([0-9a-f]{24}))?$/),y=hash.match(/^#year-(20\d\d)-(\d{1,6})-(\d{1,6})-(\d{1,6})$/);
 if(v)publicView(v[1],v[2]||'');else if(y)recap(y[1],y.slice(2).map(Number));else return false;
 return true;
}
function matchGame(one){
 const chosen=new Set();
 show(titleBar('Дорамный мэтч')+'<p>'+(one?'Второй зритель, теперь твой выбор.':'Первый зритель, выбери до пяти жанров и передай устройство второму.')+'</p><div id="matchChoices" class="filters">'+genres.map(g=>`<button aria-pressed="false" value="${esc(g)}">${esc(g)}</button>`).join('')+'</div><button class="primary" id="findMatch" disabled>'+(one?'Подобрать для двоих':'Передать ход')+'</button>');
 $('#matchChoices').onclick=e=>{
  const b=e.target;if(!b.value)return;
  if(chosen.has(b.value))chosen.delete(b.value);else if(chosen.size<5)chosen.add(b.value);else return message('До пяти жанров');
  b.setAttribute('aria-pressed',String(chosen.has(b.value)));$('#findMatch').disabled=!chosen.size;
 };
 $('#findMatch').onclick=()=>{
  if(!one)return matchGame(chosen);
  const score=d=>{
   const g=d.genre.split(', '),a=g.filter(x=>one.has(x)).length,b=g.filter(x=>chosen.has(x)).length;
   return Math.min(a,b)*12+a+b;
  };
  const mutual=visible().filter(d=>score(d)>=12);
  const list=(mutual.length?mutual:visible()).sort((a,b)=>score(b)-score(a)||b.year-a.year).slice(0,6);
  show(titleBar(mutual.length?'Подойдёт вам обоим':'Ближайшие варианты')+'<p>'+(mutual.length?'В каждой дораме есть жанр из каждого списка.':'Точного пересечения нет. Вот варианты по вашим жанрам.')+'</p>'+list.map(d=>smallPick(d)).join('')+'<button class="link" data-match>Сыграть ещё</button>');refreshHearts();
 };
}
function fate(){
 const pool=visible().filter(d=>![3,4].includes(progress(d).state));
 const options=(pool.length?pool:visible()).slice();
 const six=Array.from({length:Math.min(6,options.length)},()=>options.splice(Math.floor(Math.random()*options.length),1)[0]);
 if(!six.length)return message('Каталог пуст');
 show(`<div class="games">${titleBar('Колесо судьбы')}<p>Какая история выпадет сегодня?</p><div class="wheel fate">${six.map((d,i)=>`<b style="transform:rotate(${i*60}deg) translateY(-76px)"><img alt="${esc(d.title)}" data-poster-id="${d.id}" decoding="async" referrerpolicy="no-referrer" src="${esc(art(d))}"></b>`).join('')}</div><button class="primary" id="roll">Крутить</button><div id="winner" role="status"></div></div>`);
 const btn=$('#roll'),out=$('#winner');
 btn.onclick=()=>{
  btn.disabled=true;const i=Math.floor(Math.random()*six.length);
  $('.fate').style.transform='rotate('+(1440-i*60)+'deg)';
  setTimeout(()=>{if(!out.isConnected||!modal.open)return;btn.hidden=true;out.innerHTML=smallPick(six[i])+'<button class="link" data-fate>Ещё шесть дорам</button>';refreshHearts()},motion.matches?0:2650);
 };
}
function characterGame(picks=[]){
 const q=[
 ['Ты опаздываешь на последний поезд. Что делаешь?','Делю такси с незнакомцем','Изучаю ночной маршрут','Звоню друзьям','Иду пешком под снегом'],
 ['Какой предмет лежит в твоей сумке?','Письмо','Старый ключ','Фотоаппарат','Блокнот'],
 ['Кто-то оставил в кафе загадочную записку. Твой ход?','Ищу адресата','Расшифрую подсказку','Соберу команду','Напишу ответ'],
 ['Что звучит в финальной сцене?','Признание в любви','Разгадка тайны','Смех друзей','Шум дождя']
 ];
 if(picks.length===q.length){
  const types=[['Романтик Со Юн','Замечаешь чувства раньше слов.','Романтика'],['Детектив Тэ Мин','Тебя не обманет даже идеальное алиби.','Детектив'],['Фотограф Ха Ри','С тобой даже случайные знакомые становятся друзьями.','Комедия'],['Сценарист Джи У','Видишь целую историю в одной детали.','Драма']];
  const [name,desc,genre]=types[picks.slice().reverse().sort((a,b)=>picks.filter(x=>x===b).length-picks.filter(x=>x===a).length)[0]];
  show(titleBar(name)+'<p>'+desc+' Дорамы для тебя</p>'+visible().filter(d=>d.genre.includes(genre)).slice(0,3).map(d=>smallPick(d)).join('')+'<button class="link" data-character>Пройти ещё раз</button>');refreshHearts();return;
 }
 const [title,...opts]=q[picks.length];
 show('<small>Кто ты в дораме? · '+(picks.length+1)+'/4</small>'+titleBar(title)+opts.map((t,i)=>`<button class="answer" data-rolepick="${i}">${t}</button>`).join(''));
 for(const b of modal.querySelectorAll('[data-rolepick]'))b.onclick=()=>characterGame([...picks,+b.dataset.rolepick]);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const a=b.dataset;
 if('place'in a){me.foxPlace=a.place;saveMe();positionFox();costume()}
 if('music'in a)musicToggle();
 if('favActor'in a){const n=a.favActor;me.stars=me.stars?.includes(n)?me.stars.filter(x=>x!==n):[...me.stars||[],n];saveMe();b.textContent=actorLike(n);emotion('♥')}
 if('custom'in a)customList(+a.custom);
 if(a.listAdd)addToSet(+a.listAdd);
 if('personal'in a)personalize();
 if('privacy'in a)privacy();
 if('community'in a)communityHub();
 if('collectionShare'in a)sharePublishedCollection(+a.collectionShare);
 if(a.viewer)publicView(a.viewer);
 if('match'in a)matchGame();
 if('character'in a)characterGame();
 if('year'in a)recap(a.year||undefined);
 if('map'in a)passport();
 if('fate'in a)fate();
 if('calendar'in a||a.dates)calendar(movie(+a.dates));
 if('air'in a){searchState().air=a.air;drawList()}
 if('health'in a)healthCheck();
});
