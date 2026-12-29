'use strict';
const covers=['feature-0','feature-1','feature-2','winter'];
const coverView=o=>`<div class="myCover" style="background-image:url(assets/${covers[o.cover]||covers[0]}.webp)"></div>`;
const actorLike=n=>me.stars?.includes(n)?'♥ Любимый актёр':'♡ В любимые актёры';
const tone=d=>/Триллер|Боевик/.test(d.genre)?'#6BB7B5':/Истор/.test(d.genre)?'#D3AB69':/Романтика/.test(d.genre)?'#C67F91':'#A5C9B6';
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
const calendarGuide={
 signal:{title:'Второй сигнал',original:'The Second Signal',native:'두번째 시그널',net:'tvN',total:8,source:'https://tvn.cjenm.com/ko/Signal-Part2/',posterSource:'https://cplicense-front.cjenm.com/ko/featured-contents/%EB%91%90%EB%B2%88%EC%A7%B8-%EC%8B%9C%EA%B7%B8%EB%84%90/',credit:'tvN / CJ ENM',scheduleSource:'https://www.yna.co.kr/view/AKR20261229036800005',note:'Финальная серия вышла 28 декабря.',dates:[['2026-12-28',8,true]]},
 partner:{title:'Хороший партнёр 2',original:'Good Partner Season 2',native:'굿파트너2',net:'SBS',total:16,source:'https://koreandramacalendar.com/dramas/good-partner-season-2/',posterSource:'https://www.its-new.co.kr/studio/works/dramaDetail.aspx?Id=40&lang=kr&pageNum=1&type=drama',credit:'Studio&NEW / SBS',scheduleSource:'https://programs.sbs.co.kr/drama/goodpartner2/clip/88592/OC485234768',dates:[['2027-01-01',13,true],['2027-01-02',14]]},
 nine:{title:'С девяти до шести',original:'Nine to Six',native:'나인 투 식스',net:'SBS',total:12,source:'https://koreandramacalendar.com/dramas/nine-to-six/',posterSource:'https://cf.ent.sbs.co.kr/news/article.do?article_id=E10010324176',credit:'SBS',scheduleSource:'https://programs.sbs.co.kr/drama/ninetosix/clip/90025/OC485215894?cliptyp=01',note:'30 и 31 декабря эфиры отменены. Серия 11 перенесена на 6 января.',dates:[['2027-01-06',11,true],['2027-01-07',12]]},
 ground:{title:'Твоё поле',original:'On Your Ground',native:'너의 그라운드',net:'MBC',total:10,source:'https://www.soompi.com/article/1892461wpp/gong-myoung-and-han-hyo-joos-on-your-ground-announces-premiere-date-with-new-poster',posterSource:'https://www.soompi.com/article/1892461wpp/gong-myoung-and-han-hyo-joos-on-your-ground-announces-premiere-date-with-new-poster',credit:'MBC',scheduleSource:'https://enews.imbc.com/News/RetrieveNewsInfo/529695',note:'MBC подтвердил эфир 3-й серии 1 января в 21:40 по Сеулу (на 10 минут раньше).',dates:[['2027-01-01',3,true],['2027-01-02',4]]},
 sword:{title:'Меч и тишина',original:'Sword & Silence',native:'문무',net:'KBS2',total:28,source:'https://www.soompi.com/article/1877584wpp/lee-hyun-wook-kim-kang-woo-park-sung-woong-and-jang-hyuk-take-their-stands-in-sword-silence-poster',posterSource:'https://www.soompi.com/article/1877584wpp/lee-hyun-wook-kim-kang-woo-park-sung-woong-and-jang-hyuk-take-their-stands-in-sword-silence-poster',credit:'KBS',scheduleSource:'https://www.soompi.com/article/1900410wpp/sword-silence-will-not-air-this-weekend-due-to-2026-kbs-entertainment-awards',note:'После перерыва 26–27 декабря показ возобновляется со 13-й серии.',dates:[['2027-01-02',13,true],['2027-01-03',14]]},
 jewel:{title:'Священная жемчужина',original:'Sacred Jewel',native:'신의 구슬',net:'JTBC',total:14,source:'https://www.soompi.com/article/1889160wpp/ahn-bo-hyun-lee-sung-min-and-more-set-out-to-find-the-sacred-jewel-in-new-drama-poster',posterSource:'https://www.soompi.com/article/1891383wpp/ahn-bo-hyun-and-team-stand-their-ground-despite-being-surrounded-by-enemies-in-sacred-jewel-poster',credit:'JTBC',scheduleSource:'https://tv.jtbc.co.kr/trailer/pr10011963/pm10072449/vo10959277/view',dates:[['2027-01-02',9,true],['2027-01-03',10]]},
 love:{title:'Любовь в меню',original:'Love on the Menu',native:'사랑이 온다',net:'KBS2',total:50,source:'https://www.soompi.com/article/1854445wpp/ha-seok-jin-hani-and-more-capture-warm-memories-in-new-drama-love-on-the-menu-poster',posterSource:'https://www.soompi.com/article/1854445wpp/ha-seok-jin-hani-and-more-capture-warm-memories-in-new-drama-love-on-the-menu-poster',credit:'KBS',scheduleSource:'https://www.topstarnews.net/news/articleView.html?idxno=16312961',note:'KBS показал 43-ю серию 27 декабря; 44-я назначена на 2 января. 45-я на 3 января — по плану.',dates:[['2027-01-02',44,true],['2027-01-03',45]]},
 mom:{title:'Миссия: мама',original:'Mission: Mompossible',aka:'Mommy to Mi Mi',native:'엄마가 미쳤어요',net:'KBS1',total:120,source:'https://www.soompi.com/article/1871326wpp/jung-min-ah-dong-ha-and-more-come-together-around-kim-hee-jungs-restaurant-in-new-drama-mission-mompossible-poster',posterSource:'https://www.soompi.com/article/1871326wpp/jung-min-ah-dong-ha-and-more-come-together-around-kim-hee-jungs-restaurant-in-new-drama-mission-mompossible-poster',credit:'KBS',scheduleSource:'https://vod.kbs.co.kr/index.html?broadcast_complete_yn=N&local_station_code=00&program_code=T2026-0197&program_id=PS-2026223163-01-000&section_code=03&sname=vod&source=episode&stype=vod',note:'KBS подтвердил выход 67-й серии 29 декабря; 68-я ожидается 30 декабря.',dates:[['2026-12-28',66,true],['2026-12-29',67,true],['2026-12-30',68],['2026-12-31',69],['2027-01-01',70]]},
 tempt:{title:'Заманчивый роман',original:'Tempting Romance',native:'혹하는 로맨스',net:'ENA',total:12,source:'https://enews.imbc.com/News/RetrieveNewsInfo/529068',posterSource:'https://enews.imbc.com/News/RetrieveNewsInfo/529068',credit:'ENA / KT Studio Genie',promo:true,note:'Премьера назначена на 25 января 2027 года. Вместо ещё не найденного постера — опубликованные фото команды.',dates:[['2027-01-25',1,true]]}
};
const weekly=Object.entries(calendarGuide).flatMap(([guide,g])=>g.dates.map(([date,number,confirmed])=>({guide,title:g.title,net:g.net,total:g.total,number,date,confirmed:!!confirmed})));
const calendarAddDays=(date,n)=>new Date(Date.parse(date+'T12:00Z')+n*86400000).toISOString().slice(0,10);
function calendarWeek(date){return calendarAddDays(date,-((new Date(date+'T12:00Z').getUTCDay()+6)%7))}
const calendarDate=(date,opts)=>new Date(date+'T12:00Z').toLocaleDateString('ru-RU',{...opts,timeZone:'UTC'});
function displayDate(date){return calendarDate(date,{day:'numeric',month:'short',year:'numeric'})}
const calCount=n=>n+' '+(n%100>=11&&n%100<=14?'эфиров':n%10===1?'эфир':[2,3,4].includes(n%10)?'эфира':'эфиров');

const calendarTitleKey=s=>norm(String(s||''));
function calendarLookup(pool=visible()){
 const titles=new Map(),imdbs=new Map();
 for(const d of pool){if(d.imdb)imdbs.set(d.imdb,d);for(const n of [d.title,d.original,d.alias]){const k=calendarTitleKey(n);if(!k)continue;const hits=titles.get(k)||new Set();hits.add(d);titles.set(k,hits)}}
 return {titles,imdbs};
}
function findCalendarDrama(names,imdb,index=calendarLookup()){
 const byImdb=imdb&&index.imdbs.get(imdb);
 if(byImdb)return byImdb;
 const matches=new Set(names.map(calendarTitleKey).filter(Boolean).flatMap(k=>[...index.titles.get(k)||[]]));
 return matches.size===1?[...matches][0]:null;
}
function guideRow(r,index){
 const g=calendarGuide[r.guide],d=findCalendarDrama([g.title,g.original,g.native,g.aka],null,index);
 return {...r,id:d?.id,key:'1:'+r.number,country:'Южная Корея',source:'guide'};
}
const liveCalendarRecords=new Map();
function mergeCalendarRows(rows){
 const map=new Map();
 for(const r of rows){
  const k=[r.date,r.guide?'g:'+r.guide:r.id?'d:'+r.id:'x:'+calendarTitleKey(r.title),r.key||'1:'+r.number].join('/');
  const old=map.get(k);
  if(!old||r.source==='catalog'&&old.source!=='catalog')map.set(k,r);
 }
 // If an editorial guide title now has a catalogue entry, show only one card.
 const catalogKeys=new Set([...map.values()].filter(r=>r.id&&r.source==='catalog').map(r=>[r.date,r.id,r.key].join('/')));
 return [...map.values()].filter(r=>!(r.source!=='catalog'&&r.id&&catalogKeys.has([r.date,r.id,r.key].join('/')))).sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||'')||calendarName(a).localeCompare(calendarName(b),'ru'));
}
function calendarName(r){return (r.id&&movie(r.id)?.title)||r.title||calendarGuide[r.guide]?.title||'Дорама'}
function calendarRows(pool=visible()){
 const index=calendarLookup(pool);
 return mergeCalendarRows([...pool.flatMap(d=>datesOf(d).map(row=>({...row,id:d.id,country:d.country,source:'catalog'}))),...weekly.map(r=>guideRow(r,index)),...[...liveCalendarRecords.values()].flat()]);
}
function calendarPoster(r){
 const d=r.id&&movie(r.id),g=calendarGuide[r.guide],src=d&&available(d)?art(d):'';
 // Keep authentic catalogue artwork and source-checked programme posters only.
 if(src&&!/(?:^|\/)icon\.svg(?:$|[?#])/i.test(src)&&!/^data:image\/svg\+xml/i.test(src))return '<img src="'+esc(src)+'" data-poster-id="'+d.id+'" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="">';
 if(g)return '<img src="'+esc(typeof offlineAssets!=='undefined'&&fileEdition?offlineAssets['calendar-'+r.guide+'.webp']:'assets/calendar-'+r.guide+'.webp')+'" loading="lazy" decoding="async" alt="">';
 return '<span class="calArtMissing">'+icon('sets')+'<small>Нет официальной обложки</small></span>';
}
const calendarEpisode=r=>r.number||Number((r.key||'').split(':')[1])||0;
const calendarIsPremiere=r=>(r.key||'1:'+r.number)==='1:1';
const calendarIsPlan=r=>r.confirmed===false||r.source==='guide'&&!r.confirmed;
function calendarCard(r,{home=false,search=false,premiereSpot=false}={}){
 const d=r.id&&movie(r.id),g=calendarGuide[r.guide],title=calendarName(r),now=today();
 const attr=d?'data-calendar-open="'+d.id+'"':g?'data-guide-title="'+esc(r.guide)+'"':'data-live-calendar="'+esc(r.extraKey||'')+'"';
 const n=calendarEpisode(r),total=d?.count||r.total||g?.total||0,plan=calendarIsPlan(r),premiere=calendarIsPremiere(r),finale=n>0&&total===n;
 const phase=search?'search':r.date===now?'today':r.date<now?'past':'future';
 const badge=search?'Расписание':premiere?'Премьера':finale?'Финал':phase==='today'?'Сегодня':phase==='past'?'Дата прошла':'Скоро';
 const sub=search?[d?.year||g?.dates?.[0]?.[0]?.slice(0,4),d?.country||r.country].filter(Boolean).join(' · '):(n?'Серия '+n+(total?' из '+total:''):'Дата уточняется');
 const meta=r.net||d?.country||r.country||'';
 const state=search?'':plan?'План эфира':r.confirmed===true?'Дата подтверждена':'По расписанию';
 const date=home||premiereSpot?displayDate(r.date):'';
 return `<button class="calCard ${home?'calHomeCard ':''}${premiereSpot?'calPremiereCard ':''}calPhase-${phase}${premiere&&!search?' calPremiere':''}" ${attr} ${search?'data-calendar-search="1"':''} aria-label="${esc([title,sub,date,state].filter(Boolean).join(' · '))}"><span class="calArt">${calendarPoster(r)}</span><span class="calCardCopy"><span class="calCardTop"><span class="calBadge ${(premiere||finale)&&!search?'calHighlight':''}">${badge}</span>${date?'<small class="calDateLabel">'+esc(date)+'</small>':''}</span><b>${esc(title)}</b><span class="calCardMeta"><strong>${esc(sub)}</strong>${!search&&meta?'<small>'+esc(meta)+'</small>':''}</span>${state?'<span class="calCardState '+(plan?'calPlan':r.confirmed===true?'calConfirmed':'')+'"><i aria-hidden="true"></i>'+esc(state)+'</span>':''}${!d&&g?.promo?'<small class="calCredit">Фото команды</small>':''}</span><span class="calArrow" aria-hidden="true">›</span></button>`;
}
function agenda(rows){
 const chunks=new Map(),now=today();
 for(const r of [...rows].sort((a,b)=>a.date.localeCompare(b.date))){if(!chunks.has(r.date))chunks.set(r.date,[]);chunks.get(r.date).push(r)}
 return [...chunks].map(([day,entries])=>`<section class="calDayGroup${day===now?' is-today':''}"><div class="calDayHead"><span class="calDayNumber">${Number(day.slice(8))}</span><div><h3>${calendarDate(day,{weekday:'long',day:'numeric',month:'long'})}</h3><small>${calCount(entries.length)}</small></div>${day===now?'<span class="calTodayTag">Сегодня</span>':''}</div><div class="calCards">${entries.map(r=>calendarCard(r)).join('')}</div></section>`).join('');
}
function calendarPremieres(rows,state,now=today()){
 const limit=calendarAddDays(now,30),seen=new Set();
 return rows.filter(r=>r.date>=now&&r.date<=limit&&calendarIsPremiere(r)&&(!state.country||r.country===state.country)&&(!state.mine||r.id&&(saved.has(r.id)||progress(movie(r.id)).state===1))).sort((a,b)=>a.date.localeCompare(b.date)||calendarName(a).localeCompare(calendarName(b),'ru')).filter(r=>{const key=r.id?'d:'+r.id:r.guide?'g:'+r.guide:calendarTitleKey(r.title);if(seen.has(key))return false;seen.add(key);return true}).slice(0,3);
}
function calendarPremieresSection(rows,state){
 // The spotlight is a quick jump from the whole-week view; dates always come from the actual schedule.
 if(state.day||state.query.trim())return '';
 const list=calendarPremieres(rows,state);if(!list.length)return '';
 return '<section class="calPremiereSpotlight" data-cal-spot-count="'+list.length+'"><div class="calSpotHead"><span class="calSpotIcon">'+icon('star')+'</span><div><small>В БЛИЖАЙШИЕ 30 ДНЕЙ</small><h3>Ближайшие премьеры</h3></div><span class="calSpotCount">'+list.length+'</span></div><div class="calCards">'+list.map(r=>calendarCard(r,{premiereSpot:true})).join('')+'</div></section>';
}
function broadcasts(mode=''){
 const now=today(),index=calendarLookup(),guide=weekly.map(r=>guideRow(r,index)).filter(x=>!x.id&&x.date>=now&&(!mode||(mode==='soon'?x.number===1:x.number!==1)));
 return guide.length?'<section class="calBroadcasts"><h3>Афиша Кореи · отдельные карточки</h3><p class="hint">Даты эфира по Сеулу. Русский перевод может выйти позже.</p>'+agenda(guide)+'<a class="link" target="_blank" rel="noopener" href="'+airGuide+'">Источник расписания ↗</a></section>':'';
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
const dailyAir=new Map(),calendarExtras=new Map();
let calendarState=null;
function calendarEmpty(title,detail){return '<div class="calEmpty">'+icon('sets')+'<b>'+esc(title)+'</b><p>'+esc(detail)+'</p></div>'}
function calendarSourceLinks(){return '<div class="calSources">Даты выхода в стране показа, а не даты русской озвучки. <a class="link" href="'+airGuide+'" target="_blank" rel="noopener">Афиша Кореи ↗</a> · '+attribution()+'</div>'}
function calendarSearchMatches(q){const search=calendarTitleKey(q);if(!search)return [];const index=calendarLookup();
 const guide=Object.entries(calendarGuide).filter(([,g])=>[g.title,g.original,g.native,g.aka].some(x=>calendarTitleKey(x).includes(search))).filter(([,g])=>!findCalendarDrama([g.title,g.original,g.native,g.aka],null,index)).map(([slug,g])=>({guide:slug,title:g.title,country:'Южная Корея',source:'guide'}));
 const list=filterTitles({...baseState(),q},visible(),saved).slice(0,12).map(d=>({id:d.id,title:d.title,country:d.country,source:'catalog'}));
 return [...list,...guide].slice(0,16);
}
function calendarFilterRows(rows,state){
 const dates=rows.filter(r=>r.date>=state.start&&r.date<=calendarAddDays(state.start,6)&&(!state.day||r.date===state.day));
 return dates.filter(r=>(!state.country||r.country===state.country)&&(!state.mine||r.id&&(saved.has(r.id)||progress(movie(r.id)).state===1))&&(!state.premiere||calendarIsPremiere(r)));
}
function calendar(d){
 if(d)return titleCalendar(d);
 const now=today();
 if(!calendarState||calendarState.today!==now)calendarState={today:now,start:calendarWeek(now),day:'',country:'',mine:false,premiere:false,query:''};
 const state=calendarState;
 show(titleBar('Календарь серий')+`<div class="calendarShell"><section class="calHero"><div><span class="calEyebrow">WIKI DORAMA · АФИША</span><h3>Твоя неделя в дорамах</h3><p>Премьеры, новые серии и финалы. Выбирай день, чтобы не пропустить эфир.</p></div><div class="calHeroDate"><span>${calendarDate(now,{weekday:'long'})}</span><strong>${Number(now.slice(8))}</strong><small>${calendarDate(now,{month:'long',year:'numeric'})}</small><small id="calTodayCount" class="calHeroCount"></small></div></section>
 <div class="calTools"><label class="field calSearch">${icon('search')}<input type="search" class="calendarQuery" aria-label="Найти расписание" placeholder="Название дорамы или актёр" value="${esc(state.query)}" maxlength="100"></label><label class="calCountry">Страна<select id="calCountry" aria-label="Страна эфира"><option value="">Все страны</option>${Object.values(airNetworks).map(n=>opt(n,state.country,n)).join('')}</select></label></div>
 <div class="calFilters" role="group" aria-label="Фильтры расписания"><button class="chip" data-cal-filter="all">Все эфиры</button><button class="chip" data-cal-filter="mine" aria-pressed="${state.mine}">${icon('heart')} Мои дорамы</button><button class="chip" data-cal-filter="premiere" aria-pressed="${state.premiere}">${icon('star')} Премьеры</button></div>
 <div class="calWeekHeader"><div><small>РАСПИСАНИЕ</small><h3 id="calRange"></h3></div><div class="calWeekActions"><button class="circle" data-cal-shift="-7" aria-label="Предыдущая неделя">${icon('prev')}</button><button class="secondary" data-cal-today>Сегодня</button><button class="circle calNext" data-cal-shift="7" aria-label="Следующая неделя">${icon('prev')}</button></div></div>
 <div id="calWeek" class="calWeek" role="group" aria-label="Выбери день недели"></div>
 <div class="calWeekSecond"><button class="link" data-cal-all>Вся неделя</button><label class="calJumpDate">Перейти к дате <input id="calJump" type="date" aria-label="Перейти к дате" value="${state.day||state.start}"></label></div>
 <div class="calProgramme"><div id="calPremiereSpot"></div><section id="calResults" aria-live="polite"></section></div><div class="calFetch"><div><b>Нужны дополнительные эфиры?</b><p>Выбери день и страну, чтобы проверить TVmaze.</p></div><button class="secondary" data-cal-fetch>Обновить эфиры</button></div><p id="calFetchStatus" class="hint" role="status"></p>${calendarSourceLinks()}</div>`);
 const box=modal.querySelector('.calendarShell');
 function render(keepFocus=false){
  if(!box.isConnected)return;
  const rows=calendarRows(),filtered=calendarFilterRows(rows,state),dateEnd=calendarAddDays(state.start,6);
  box.querySelector('#calTodayCount').textContent=calCount(rows.filter(r=>r.date===now).length);
  box.querySelector('#calRange').textContent=calendarDate(state.start,{day:'numeric',month:'short',...(state.start.slice(0,4)!==dateEnd.slice(0,4)?{year:'numeric'}:{})})+' – '+calendarDate(dateEnd,{day:'numeric',month:'short',year:'numeric'});
  box.querySelector('#calWeek').innerHTML=Array.from({length:7},(_,i)=>{const date=calendarAddDays(state.start,i),n=calendarFilterRows(rows,{...state,day:date}).length;return `<button class="calDay ${date===now?'calToday':''}" data-cal-day="${date}" aria-pressed="${state.day===date}" ${date===now?'aria-current="date"':''} aria-label="${date===now?'Сегодня, ':''}${displayDate(date)}, ${calCount(n)}"><span>${calendarDate(date,{weekday:'short'})}</span><strong>${Number(date.slice(8))}</strong><small class="calDayCount">${n?'<i aria-hidden="true"></i>'+n:'—'}</small><span class="calDayNow" aria-hidden="true">${date===now?'Сегодня':''}</span></button>`}).join('');
  box.querySelector('[data-cal-all]').setAttribute('aria-pressed',String(!state.day));
  box.querySelector('[data-cal-filter=all]').setAttribute('aria-pressed',String(!state.mine&&!state.premiere));
  box.querySelector('[data-cal-filter=mine]').setAttribute('aria-pressed',String(state.mine));
  box.querySelector('[data-cal-filter=premiere]').setAttribute('aria-pressed',String(state.premiere));
  box.querySelector('#calJump').value=state.day||state.start;
  const q=state.query.trim(),results=box.querySelector('#calResults');
  box.querySelector('#calPremiereSpot').innerHTML=calendarPremieresSection(rows,state);
  if(q){const matches=calendarSearchMatches(q);results.innerHTML='<div class="calListTitle"><h3>Найденные дорамы</h3><span>'+matches.length+'</span></div>'+(matches.length?'<div class="calCards">'+matches.map(r=>calendarCard(r,{search:true})).join('')+'</div>':calendarEmpty('Ничего не нашлось','Попробуй оригинальное название или имя актёра.'));return}
  results.innerHTML='<div class="calListTitle"><h3>'+(state.day?'Эфиры дня':'Эфиры недели')+'</h3><span>'+filtered.length+'</span></div>'+(filtered.length?agenda(filtered):calendarEmpty('Нет эфиров в расписании','Попробуй другую дату, отключи фильтры или обнови расписание из TVmaze.'));
 }
 box.querySelector('.calendarQuery').oninput=e=>{state.query=e.target.value;render()};
 box.querySelector('#calCountry').onchange=e=>{state.country=e.target.value;render()};
 box.querySelector('#calJump').onchange=e=>{if(/^\d{4}-\d\d-\d\d$/.test(e.target.value)){state.start=calendarWeek(e.target.value);state.day=e.target.value;state.query='';box.querySelector('.calendarQuery').value='';render()}};
 box.onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;const a=b.dataset;
  if(a.calDay){state.day=state.day===a.calDay?'':a.calDay;state.query='';box.querySelector('.calendarQuery').value='';render()}
  else if(a.calShift){state.start=calendarAddDays(state.start,+a.calShift);state.day='';state.query='';box.querySelector('.calendarQuery').value='';render()}
  else if('calToday'in a){state.start=calendarWeek(today());state.day=today();state.query='';box.querySelector('.calendarQuery').value='';render()}
  else if('calAll'in a){state.day='';state.query='';box.querySelector('.calendarQuery').value='';render()}
  else if(a.calFilter){if(a.calFilter==='all'){state.mine=false;state.premiere=false}else if(a.calFilter==='mine')state.mine=!state.mine;else state.premiere=!state.premiere;render()}
  else if('calFetch'in a){
   const date=state.day|| (state.start===calendarWeek(today())?today():state.start),country=Object.keys(airNetworks).find(k=>airNetworks[k]===state.country)||'KR',status=box.querySelector('#calFetchStatus');
   b.disabled=true;status.textContent='Проверяю эфиры '+displayDate(date)+' · '+airNetworks[country]+'…';
   try{const rows=await calendarFetch(date,country);if(box.isConnected){state.day=date;state.query='';box.querySelector('.calendarQuery').value='';status.textContent=rows.length?'Данные TVmaze добавлены · '+rows.length:'TVmaze не вернул эфиры на эту дату. Известные данные сохранены.';render()}}
   catch{if(box.isConnected)status.textContent='Источник не ответил. Известное расписание сохранено.'}
   finally{b.disabled=false}
  }
 };
 render();
}
async function calendarFetch(date,country){
 if(!/^\d{4}-\d\d-\d\d$/.test(date)||!airNetworks[country])throw Error();
 const key=country+'|'+date;
 let rows=dailyAir.get(key);
 if(!rows){const query=country+'&date='+encodeURIComponent(date);rows=await guideBackup('day/'+country+'/'+date,async()=>{
  const r=await fetch('https://api.tvmaze.com/schedule?country='+query,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8500)});if(!r.ok)throw Error();return r.json()
 });if(!Array.isArray(rows))throw Error();dailyAir.set(key,rows.slice(0,500));}
 const output=[],index=calendarLookup();
 for(const raw of rows.slice(0,500)){
  const s=raw.show;if(!s||s.type!=='Scripted'||typeof s.name!=='string'||!Number.isInteger(raw.number)||raw.number<1||!Number.isInteger(raw.season)||raw.season<1)continue;
  const title=s.name.slice(0,180),d=findCalendarDrama([title],s.externals?.imdb,index),number=raw.number,keyEp=raw.season+':'+number;
  const g=Object.entries(calendarGuide).find(([,x])=>[x.title,x.original,x.native,x.aka].some(n=>calendarTitleKey(n)===calendarTitleKey(title)));
  // Never overwrite an exact editorial correction with an older source.
  if(g){const edits=g[1].dates;const sameDate=edits.filter(([dt])=>dt===date);if(edits.some(([dt,n])=>n===number&&dt!==date)||sameDate.length&&!sameDate.some(([,n])=>n===number))continue;}
  const extraKey=key+'|'+output.length,link=Number.isInteger(s.id)&&s.id>0?'https://www.tvmaze.com/shows/'+s.id:'https://www.tvmaze.com/';
  const record={id:d?.id,guide:g?.[0],title,number,key:keyEp,date,country:airNetworks[country],source:'tvmaze',extraKey,link,net:typeof s.network==='string'?s.network.slice(0,40):s.network?.name?.slice(0,40),time:/^\d{2}:\d{2}$/.test(raw.airtime||'')?raw.airtime:undefined};
  if(!d&&!g)calendarExtras.set(extraKey,record);output.push(record);
 }
 liveCalendarRecords.set(key,output);return output;
}
function calendarTimeline(rows){
 return '<div class="calTimeline">'+rows.map(r=>{const n=r.number||Number((r.key||'').split(':')[1])||0;const badge=r.date<today()?'Прошла':r.date===today()?'Сегодня':'Скоро';
 return '<div class="calTimelineRow"><span class="calTimelineDate">'+displayDate(r.date)+'</span><b>'+esc(r.key?epText(r.key):'Серия '+n)+'</b><span class="calBadge">'+((r.source==='guide'&&!r.confirmed||r.confirmed===false)?'План эфира':badge)+'</span></div>'}).join('')+'</div>';
}
function titleCalendar(d){
 const rows=datesOf(d).map(r=>({...r,id:d.id,country:d.country,source:'catalog'})).sort((a,b)=>a.date.localeCompare(b.date)),future=rows.filter(r=>r.date>=today()),past=rows.filter(r=>r.date<today());
 show(titleBar('Расписание дорамы')+`<div class="calendarShell"><div class="calTitleHero">${calendarPoster({id:d.id})}<div><small class="calEyebrow">РАСПИСАНИЕ СЕРИЙ</small><h3>${esc(d.title)}</h3><p>${esc(d.year+' · '+d.country)}${d.count?' · '+d.count+' серий':''}</p><div class="bar"><button class="primary" data-open="${d.id}">Открыть дораму ›</button><button class="secondary" data-calendar>Весь календарь</button></div></div></div>${future.length?calendarTimeline(future):calendarEmpty('Нет будущих дат','В каталоге пока нет подтверждённого расписания новых серий.')}${past.length?'<details class="calPast"><summary>Прошедшие даты · '+past.length+'</summary>'+calendarTimeline(past)+'</details>':''}<div class="calFetch"><span>Уточнение дат из TVmaze</span>${!d.schedule?.length&&d.imdb?'<button class="secondary" id="findDates">Запросить даты</button>':''}</div><p id="dateInfo" class="hint"></p>${calendarSourceLinks()}</div>`);
 const b=$('#findDates');if(b)b.onclick=async()=>{b.disabled=true;b.textContent='Ищу…';try{await fetchDates(d);if(b.isConnected&&modal.open)titleCalendar(d)}catch{if(b.isConnected){b.disabled=false;b.textContent='Повторить';$('#dateInfo').textContent='Не удалось получить подтверждённые даты.'}}};
}
function calendarGuideDetail(slug,extra){
 const g=calendarGuide[slug];if(!g&&!extra)return;
 const title=g?.title||extra.title,d=g&&findCalendarDrama([g.title,g.original,g.native,g.aka]);
 if(d){details(d);addCalendarBack();return}
 const rows=g?weekly.filter(r=>r.guide===slug).map(r=>guideRow(r)):[extra],poster=calendarPoster(g?{guide:slug}:extra);
 show(titleBar(title)+`<div class="calendarShell"><div class="calTitleHero">${poster}<div><small class="calEyebrow">ДОРАМА ИЗ АФИШИ</small><h3>${esc(title)}</h3><p>${esc(g?.original||extra.title)}${g?.native?' · '+esc(g.native):''}</p><p>${esc(g?.net||extra.country)}${g?.total?' · '+g.total+' серий':''}</p>${g?.note?'<p>'+esc(g.note)+'</p>':''}<div class="bar"><button class="primary" data-calendar>К календарю</button><a class="secondary" href="${esc(g?.source||extra.link)}" target="_blank" rel="noopener noreferrer">О дораме ↗</a></div></div></div>
 <p class="hint">Дорама пока не добавлена в основной каталог. Показываем отдельную карточку афиши и доступные даты, без неподтверждённых ссылок на просмотр.</p>${calendarTimeline(rows)}${g?'<p class="calSources">'+(g.promo?'Промофото':'Промопостер')+': <a class="link" href="'+esc(g.posterSource)+'" target="_blank" rel="noopener">'+esc(g.credit)+'</a>'+(g.scheduleSource?' · <a class="link" href="'+esc(g.scheduleSource)+'" target="_blank" rel="noopener">Уточнение расписания ↗</a>':'')+'</p>':''}${calendarSourceLinks()}</div>`);
}
function addCalendarBack(){modal.querySelector('.film')?.insertAdjacentHTML('afterbegin','<button class="link calBack" data-calendar>'+icon('prev')+' Вернуться к календарю</button>')}
function nearWord(a,b){
 if(Math.abs(a.length-b.length)>1)return false;
 if(a===b)return true;
 if(a.length>b.length)return nearWord(b,a);
 let i=0;while(i<a.length&&a[i]===b[i])i++;
 if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
 return a.slice(i+1)===b.slice(i+1)||a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2);
}
const namesForSearch=new WeakMap(),fuzzyActorNames=new Map();
let fuzzyActorEpoch;
function fuzzyNamesForActor(n,epoch){
 if(fuzzyActorEpoch!==epoch){fuzzyActorNames.clear();fuzzyActorEpoch=epoch}
 let names=fuzzyActorNames.get(n);
 if(!names){names=[normCastName(n),norm(actorIndex.get(n)?.[0]||''),norm(typeof actorDisplayName==='function'?actorDisplayName(n):n)];fuzzyActorNames.set(n,names)}
 return names;
}
function closeTitle(d,q){
 const epoch=actorSearchEpoch();let cached=namesForSearch.get(d);
 if(!cached||cached.epoch!==epoch){cached={epoch,names:[...titleSearchFields(d),...castOf(d).flatMap(n=>fuzzyNamesForActor(n,epoch)),...d.title.split(' ').map(norm)]};namesForSearch.set(d,cached)}
 return cached.names.some(x=>nearWord(q,x));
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
 if(hash==='#calendar')calendar();else if(v)publicView(v[1],v[2]||'');else if(y)recap(y[1],y.slice(2).map(Number));else return false;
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
 if(a.calendarOpen){const d=movie(+a.calendarOpen);if(available(d)){if(a.calendarSearch)titleCalendar(d);else{details(d);addCalendarBack()}}}
 if(a.guideTitle)calendarGuideDetail(a.guideTitle);
 if(a.liveCalendar)calendarGuideDetail('',calendarExtras.get(a.liveCalendar));
 if('calendar'in a||a.dates)calendar(movie(+a.dates));
 if('air'in a){searchState().air=a.air;drawList()}
 if('health'in a)healthCheck();
});
