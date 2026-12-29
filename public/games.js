'use strict';
let me,tabState=1,guestSnapshot={};
function mergeGuest(){
 if(account||!me)return;
 const other=local('_cinema',null);if(!other)return;
 for(const [key,value] of Object.entries(other)){
  if(key==='history')continue;
  if(['unlockedFrames','unlockedAchievements'].includes(key)&&Array.isArray(value)){me[key]=uniq([...(me[key]||[]),...value]);continue}
  if(JSON.stringify(me[key])===guestSnapshot[key])me[key]=value;
 }
}
function rememberGuest(){guestSnapshot=Object.fromEntries(Object.entries(me).filter(([k])=>k!=='history').map(([k,v])=>[k,JSON.stringify(v)]))}
const level=()=>1+Math.floor(me.xp/50);
function mergeGuestHistory(){
 if(account||!me)return;
 const recent=local('_cinema',null)?.history;
 if(!recent)return;
 for(const [id,p] of Object.entries(recent)){
  if(!/^[1-9]\d*$/.test(id)||!p||!Number.isFinite(p.stamp)||p.stamp<=(me.history[id]?.stamp||0))continue;
  me.history[id]=p;
  if(modal.open&&modal.dataset.titleId===id)setStatusLabel(p.state);
 }
}
function saveMe(){
 if(!account){mergeGuest();mergeGuestHistory()}
 unlockFrames();unlockAchievements();
 if(account){queueProfile();return true}
 const ok=persist('_cinema',me);if(ok)rememberGuest();return ok;
}
window.addEventListener('storage',e=>{
 if(account||e.key!==localKey+'_cinema')return;
 mergeGuest();mergeGuestHistory();rememberGuest();
 if(!modal.open){applyLook();paintMember()}
 if(page==='profile'&&!modal.open)drawList();
});
const tasks={open:'Открой дораму',like:'Добавь в избранное',chat:'Спроси Вики',quiz:'Пройди дорамометр',gift:'Забери подарок',guess:'Угадай дораму',rate:'Оцени дораму',episode:'Посмотри серию'};
const looks=['По сезону','Зима','Весна','Лето','Осень'];
const decor=['⭐','🔔','🎀','🍬','🧸','💎'];
function startProfile(){
 const starting=!me||loginBusy,mode=window.wikiInitialAppearance?.mode;
 me={history:{},finished:[],seconds:0,auto:true,xp:0,coins:0,daily:[],cards:[],toys:[],gifts:[],look:0,theme:vk?'auto':'dark',...local('_cinema',{})};
 if(starting&&['auto','dark','light'].includes(mode))me.theme=mode;
 rememberGuest();restoreFrames();applyLook();resetDay();
}
function resetDay(){
 if(me.date===today())return;
 me.date=today();me.daily=[];me.spun=false;me.rounds=0;me.prize='';saveMe();
}
function grant(n){me.xp+=n;me.coins+=n;saveMe()}
function quest(k){
 if(!me||!tasks[k])return;
 resetDay();if(me.daily.includes(k))return;
 me.daily.push(k);grant(k==='gift'?15:5);
 document.querySelectorAll('[data-balance]').forEach(x=>x.textContent=me.coins);
}
function foxIndex(){
 return me.look?me.look-1:festival()?0:Math.floor((new Date().getMonth()+1)%12/3)||1;
}
function fox(){
 const index=foxIndex();
 return `<span class="mascot" style="--fur:url(assets/season-${index}.webp);animation-delay:-${performance.now()%5400}ms"><img src="assets/season-${index}.webp" alt="Вики"><i class="tail"></i><i class="ear"></i><i class="eyes" style="background-image:url(assets/season-${index+4}.webp)"></i><i class="feeling"></i></span>`;
}
function applyLook(){
 paintTheme();
 document.documentElement.dataset.season=me.look||1+Math.floor((new Date().getMonth()+1)%12/3);
 $('.fox').innerHTML=fox()+'Вики';positionFox();
}
function activities(){
 const d=dayMovie();
 return `<div class="activity"><button data-open="${d.id}"><img data-poster-id="${d.id}" decoding="async" loading="lazy" referrerpolicy="no-referrer" src="${esc(art(d))}" alt=""><span><small>Дорама дня</small><b>${esc(d.title)}</b></span></button>
 ${festival()?`<button data-tree>${fox()}<span><small>${esc(prefs.name||'Зимний фестиваль')}</small><b>Игры и подарки ›</b></span></button>`:'<button data-quiz>'+fox()+'Дорамометр ›</button>'}</div>`;
}
function album(){
 return me.cards.length?'<div class="bar people">'+me.cards.map(actorChip).join('')+'</div>':'<small>Выиграй карточку в колесе Вики или обменяй 20 снежинок.</small>';
}
// Milestone IDs are permanent so old profiles and switched devices keep their rewards.
const milestones=[
 ['cinema','Киноман','Отметь дораму как просмотренную',1,()=>Object.values(me.history||{}).filter(x=>x?.state===3).length||(me.finished?.length?1:0),'play'],
 ['expert','Знаток','Угадай дораму',1,()=>Number(!!me.guessed||!!me.daily?.includes('guess')),'glint'],
 ['collector','Коллекционер','Собери пять карточек актёров',5,()=>new Set(me.cards||[]).size,'sets'],
 ['viki','Друг Вики','Достигни третьего уровня дружбы',3,()=>level(),'heart'],
 ['designer','Дизайнер','Укрась ёлку шестью игрушками',6,()=>new Set(me.toys||[]).size,'snow'],
 ['secret','Секрет Вики','Открой тайну помощницы',1,()=>Number(!!me.secret),'star'],
 ['critic','Кинокритик','Поставь свою первую оценку',1,()=>Number(ratings.some(r=>r.mine)||Object.entries(local('_privateRatings',{})||{}).some(([id,n])=>/^[1-9]\d*$/.test(id)&&Number.isInteger(n)&&n>=1&&n<=5)),'star'],
 ['advent','Адвент','Собери семь подарков',7,()=>new Set(me.gifts||[]).size,'snow'],
 ['marathon','Марафон','Заверши 25 серий',25,()=>new Set(me.finished||[]).size,'play'],
 ['fan','Звёздный клуб','Добавь в любимое пять актёров',5,()=>new Set(me.stars||[]).size,'user'],
 ['library','Библиотекарь','Создай три личные подборки',3,()=>me.lists?.length||0,'sets'],
 ['time','Киновечера','Посмотри 20 часов дорам',20,()=>Math.floor((me.seconds||0)/3600),'play']
];
function achievementRows(){
 const old=new Set((me.unlockedAchievements||[]).filter(k=>milestones.some(x=>x[0]===k)));
 return milestones.map(([id,name,task,goal,count,ico])=>{
  const current=Math.max(0,Math.min(goal,Number(count())||0)),won=old.has(id)||current>=goal;
  return {id,name,task,goal,current:won?goal:current,ico,won};
 });
}
function unlockAchievements(){
 const before=(me.unlockedAchievements||[]).length;
 const unlocked=achievementRows().filter(x=>x.won).map(x=>x.id);
 if(unlocked.length!==before||unlocked.some(x=>!me.unlockedAchievements?.includes(x))){me.unlockedAchievements=unlocked;return true}
 return false;
}
function awards(){
 const rows=achievementRows(),unlocked=rows.filter(x=>x.won).length;
 return `<div class="dashAchievements"><div class="achievementSummary"><b>${unlocked} из ${rows.length}</b><progress aria-label="Получено достижений" max="${rows.length}" value="${unlocked}"></progress><small>Достижения сохраняются в коллекции</small></div><div class="achievementGrid">${rows.map(x=>`<article class="achievementCard ${x.won?'earnedAchievement':''}"><span class="achievementIcon">${icon(x.ico)}</span><div><h3>${x.name}</h3><p>${x.task}</p><progress max="${x.goal}" value="${x.current}" aria-label="${x.name}"></progress><small>${x.won?'Получено · ✓':x.current+' / '+x.goal}</small></div></article>`).join('')}</div></div>`;
}
const profileNav=[
 ['overview','Обзор','home','Самое важное'],
 ['library','Мои дорамы','sets','Личная библиотека'],
 ['rewards','Награды','star','Задания и коллекция'],
 ['appearance','Оформление','glint','Твой стиль'],
 ['settings','Настройки','tune','Аккаунт и просмотр']
];
// Uploaded photos are compressed to a bounded, inert JPEG data URL. They never enter a public card.
const maxCoverLength=36000;
function privateCoverData(o){
 const value=o?.customCover;
 return typeof value==='string'&&value.length<=maxCoverLength&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(value)?value:'';
}
function presetCoverIndex(o){return o?.cover??(festival()?3:0)}
function personalCoverView(o){
 const custom=privateCoverData(o);
 return custom?`<div class="myCover" style="background-image:url('${custom}')"></div>`:coverView({...o,cover:presetCoverIndex(o)});
}
async function encodeCover(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024||file.size<1)throw Error('Выбери JPG, PNG или WebP размером до 12 МБ.');
 const url=URL.createObjectURL(file),img=new Image();
 try{
  img.src=url;await img.decode();
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>50000000)throw Error('Слишком большое разрешение изображения.');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw Error('Браузер не смог открыть изображение.');
  for(const w of [960,840,720,600,480,360]){
   const h=Math.round(w/3);canvas.width=w;canvas.height=h;
   const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight),dw=img.naturalWidth*scale,dh=img.naturalHeight*scale;
   ctx.fillStyle='#102824';ctx.fillRect(0,0,w,h);ctx.drawImage(img,(w-dw)/2,(h-dh)/2,dw,dh);
   for(const q of [.78,.62,.48,.35]){
    const result=canvas.toDataURL('image/jpeg',q);
    if(privateCoverData({customCover:result}))return result;
   }
  }
  throw Error('Не удалось уменьшить изображение. Выбери другое.');
 }finally{URL.revokeObjectURL(url)}
}
function choosePresetCover(index){
 if(!Number.isInteger(index)||!covers[index])return false;
 const old=me.cover,custom=me.customCover;
 me.cover=index;me.customCover='';
 if(saveMe())return true;
 me.cover=old;if(custom!==undefined)me.customCover=custom;
 return false;
}
async function applyCustomCover(file,input){
 const owner=me,currentAccount=account,old=me.customCover;
 if(input)input.disabled=true;
 try{
  const result=await encodeCover(file);
  if(owner!==me||currentAccount!==account||loginBusy)return;
  me.customCover=result;
  // Leave room for AES-GCM framing and future progress in the existing 256k payload limit.
  if(account&&profileEncoder.encode(JSON.stringify(snapshotProfile(account.name,account.portrait))).length>180000){
   if(old===undefined)delete me.customCover;else me.customCover=old;
   return message('Облачный профиль почти заполнен. Выбери стандартную обложку.');
  }
  if(!saveMe()){
   if(old===undefined)delete me.customCover;else me.customCover=old;
   return;
  }
  drawList();
  if(account){try{await flushProfile();if(owner===me)message('Обложка сохранена в облачном профиле')}catch{if(owner===me)message('Фото выбрано, но синхронизация пока не удалась')}}
  else message('Обложка сохранена на устройстве');
 }catch(e){if(owner===me)message(e.message||'Не удалось открыть изображение.')}
 finally{if(input){input.disabled=false;input.value=''}}
}
const profileTitles={overview:'Обзор профиля',library:'Мои дорамы',rewards:'Награды и достижения',appearance:'Оформление профиля',settings:'Настройки'};
const sectionHead=(title,desc='',action='')=>`<div class="dashHead"><div><h2>${title}</h2>${desc?'<p>'+desc+'</p>':''}</div>${action}</div>`;
const profileCard=(title,desc,action,ico)=>`<button class="dashShortcut" ${action}><span class="dashIcon">${icon(ico)}</span><span><b>${title}</b><small>${desc}</small></span><i aria-hidden="true">›</i></button>`;
function profileStats(){
 const completed=visible().filter(d=>progress(d).state===3).length;
 return `<div class="dashStats">
 ${[['Просмотрено',completed,'check'],['В избранном',saved.size,'heart'],['Серий завершено',me.finished.length,'play'],['Время просмотра',Math.floor(me.seconds/3600)+' ч '+Math.floor(me.seconds/60%60)+' м','sets']].map(([label,n,ico])=>`<div class="dashStat"><span class="dashIcon">${icon(ico)}</span><div><strong>${n}</strong><small>${label}</small></div></div>`).join('')}
 </div>`;
}
function profileOverview(){
 const watching=visible().filter(d=>progress(d).state===1).sort(byTime);
 const recent=watching.slice(0,6);
 const nextReward=rewardIds.filter(id=>!frameAvailable(id)).sort((a,b)=>avatarFrames[b].count()/avatarFrames[b].goal-avatarFrames[a].count()/avatarFrames[a].goal)[0];
 const next=nextReward===undefined?null:avatarFrames[nextReward];
 const railTitle=recent.length?'Продолжить просмотр':'Выбор Вики для тебя';
 const picks=recent.length?recent:suggest().slice(0,6);
 return profileStats()+`<div class="dashOverview">
 <section class="dashPanel dashWatch">${sectionHead(railTitle,recent.length?'Твои последние открытые дорамы':'Истории под твои вкусы и настроение','<button class="link" data-nav="profile-library">В библиотеку ›</button>')}
 ${picks.length?rail(picks,d=>recent.length?(progress(d).url?episodeLabel(progress(d))+' · '+clock(progress(d).time||0):'Смотрю'):d.year+' · '+d.genre):'<div class="dashEmpty">Добавь первую дораму. <button class="primary" data-nav="catalog">Открыть каталог</button></div>'}
 </section>
 <aside class="dashSide"><section class="dashPanel dashFriend"><div class="dashFriendTop">${fox()}<div><small>ДРУЖБА С ВИКИ</small><h2>Уровень ${level()}</h2><p>${me.coins} снежинок</p></div></div><progress class="level" max="50" value="${me.xp%50}" aria-label="Прогресс дружбы"></progress><small>${me.xp%50} из 50 до следующего уровня</small><button class="primary" data-tree>Задания Вики</button></section>
 <section class="dashPanel dashNextReward">${sectionHead('Ближайшая награда','')}
 ${next?`<div class="dashRewardPreview">${framePreview(nextReward)}<div><b>${next.name}</b><small>${next.task}</small>${frameStatus(nextReward,true)}</div></div><button class="link" data-try-frame="${nextReward}">Посмотреть задание ›</button>`:'<p>Все четыре коллекционные рамки получены!</p>'}
 <button class="link" data-nav="profile-rewards">Все награды ›</button></section></aside>
 </div><section class="dashPanel">${sectionHead('Твой киномир','Персональные инструменты и активности')}<div class="dashShortcuts">${profileCard('Дорамный паспорт','Карта просмотренных стран','data-map','layers')}${profileCard('Мой год в дорамах','Персональная статистика','data-year','star')}${profileCard('Дорамометр','Найди историю на вечер','data-quiz','glint')}${profileCard('Календарь','Премьеры и новые серии','data-calendar','sets')}${profileCard('Для двоих','Совпадение вкусов','data-match','heart')}${profileCard('Колесо судьбы','Случайная дорама','data-fate','glint')}${profileCard('Кто ты в дораме?','Тест на персонажа','data-character','user')}${personalMode()?'':profileCard('Сообщество','Обсуждения и подборки зрителей','data-community','user')}${festival()?'<div class="dashMusic">'+musicButton()+'</div>':''}</div></section>`;
}
function profileLibrary(){
 const counts=[1,2,3,4].map(state=>visible().filter(d=>progress(d).state===state).length);
 const list=tabState===5?visible().filter(d=>saved.has(d.id)):visible().filter(d=>progress(d).state===tabState).sort(byTime);
 const tabs=[...statusNames.slice(1),'Избранное'];
 const desc=tabState===5?'Дорамы, которые ты сохранил сердечком.':'Выбери статус в карточке дорамы, и она появится здесь.';
 return `<section class="dashPanel">${sectionHead('Моя библиотека','Все списки просмотра в одном месте','<button class="link" data-nav="catalog">Каталог ›</button>')}
 <div class="dashLibraryTabs" role="group" aria-label="Статусы просмотра">${tabs.map((n,i)=>`<button data-tab="${i+1}" aria-pressed="${tabState===i+1}">${n}<b>${i===4?saved.size:counts[i]}</b></button>`).join('')}</div>
 ${list.length?posters(list):`<div class="dashEmpty"><span class="dashIcon">${icon(tabState===5?'heart':'sets')}</span><h3>Здесь пока пусто</h3><p>${desc}</p><button class="primary" data-nav="catalog">Найти дораму</button></div>`}
 </section>
 <section class="dashPanel">${sectionHead('Любимые актёры','Твои любимые лица на экране')}${me.stars?.length?'<div class="bar people">'+me.stars.map(actorChip).join('')+'</div>':'<div class="dashEmpty"><p>Добавь любимого актёра в его карточке.</p><button class="link" data-nav="catalog">Открыть каталог ›</button></div>'}</section>
 <section class="dashPanel">${sectionHead('Личные подборки','Создавай свои списки дорам','<button class="primary" data-custom="-1">＋ Создать</button>')}${myLists().length?personalSets():'<div class="dashEmpty"><p>Создай первую подборку под настроение или событие.</p></div>'}</section>
 <section class="dashPanel">${sectionHead(personalMode()?'Мои заметки':'Мои публикации','Личные записи и обсуждения','<button class="secondary" data-posts>Открыть ›</button>')}</section>`;
}
function profileRewards(){
 const total=rewardIds.length,unlocked=rewardIds.filter(frameAvailable).length;
 return `<div class="dashRewardLead"><section class="dashPanel"><span class="dashIcon">${icon('snow')}</span><strong>${me.coins}</strong><p>Снежинок</p><button class="primary" data-tree>Задания и игры</button></section><section class="dashPanel"><span class="dashIcon">${icon('star')}</span><strong>${unlocked} / ${total}</strong><p>Коллекционные рамки</p><button class="secondary" data-frame-menu>Примерить рамки</button></section><section class="dashPanel"><span class="dashIcon">${icon('glint')}</span><strong>${level()}</strong><p>Уровень дружбы · ${me.xp%50}/50</p><progress class="level" max="50" value="${me.xp%50}"></progress></section></div>
 <section class="dashPanel dashFrames">${frameGallery()}</section>
 <div class="dashTwo"><section class="dashPanel">${sectionHead('Достижения','Награды за активность')}<div class="dashAwards">${awards()}</div></section>
 <section class="dashPanel">${sectionHead('Карточки актёров · '+me.cards.length,'Твоя коллекция')}${album()}<button class="link" data-tree>Открыть задания ›</button></section></div>`;
}
function profileAppearance(){
 const selected=presetCoverIndex(me),custom=privateCoverData(me);
 return `<div class="dashTwo"><section class="dashPanel">${sectionHead('Аватар и рамка','Персональный образ')}<div class="dashAvatarPreview">${framePreview(wornFrame())}<div><b>${avatarFrames[wornFrame()].name}</b><small>Текущая рамка</small></div></div><div class="dashActions"><button class="primary" data-account="device">Изменить аватар</button><button class="secondary" data-frame-menu>Примерить рамку</button></div></section>
 <section class="dashPanel">${sectionHead('Образ Вики','Выбери любимую помощницу')}<div class="dashAvatarPreview">${fox()}<div><b>${looks[me.look||0]}</b><small>Текущий образ</small></div></div><button class="secondary" data-look>Открыть гардероб</button></section></div>
 <section class="dashPanel">${sectionHead('Обложка профиля','Выбери фон шапки. Смена применяется сразу.')}<div class="dashCovers">${covers.map((name,i)=>`<button data-profile-cover="${i}" aria-pressed="${!custom&&i===selected}" aria-label="Обложка ${i+1}"><img alt="" src="assets/${name}.webp"><span>${['Киноистория','Вечер вдвоём','Мир дорам','Зимняя сказка'][i]||'Обложка '+(i+1)}${!custom&&i===selected?' · ✓':''}</span></button>`).join('')}</div>
 <div class="customCoverPanel"><div class="customCoverSample">${custom?`<img alt="Моя обложка" src="${custom}">`:`<span>${icon('edit')}</span>`}</div><div><h3>Своя обложка ${custom?'· ✓':''}</h3><p>JPG, PNG или WebP до 12 МБ. Кадрируем центр в формате 3:1. Фото видно только в твоём профиле.</p><small>${account?'Хранится в зашифрованном облачном профиле.':'Хранится в этом браузере.'}</small><div class="dashActions"><label class="coverUpload secondary">${custom?'Заменить фото':'Загрузить фото'}<input type="file" accept="image/jpeg,image/png,image/webp" data-upload-cover></label>${custom?'<button class="link" data-reset-cover>Вернуть стандартную</button>':''}</div></div></div>
 </section>`;
}
function profileSettings(){
 const active=signedIn();
 return `<div class="dashTwo"><section class="dashPanel">${sectionHead('Аккаунт и безопасность','Вход, облачная синхронизация и связанные аккаунты')}
 ${!active&&!loginBusy?providerButtons():''}${profileAccess()}
 ${(account||connection())&&!loginBusy?'<button class="secondary" data-account="logout">Выйти из аккаунта</button>':''}
 </section><section class="dashPanel">${sectionHead('Личные данные','Имя, описание и приватность')}<div class="dashShortcuts dashSingle">${profileCard(active?'Редактировать профиль':'Создать профиль','Имя, аватар и описание','data-account="device"','edit')}${personalMode()?'':profileCard('Публичный профиль','Управление публикацией подборок','data-privacy','share')}</div></section></div>
 <section class="dashPanel">${sectionHead('Любимые жанры','Выбор сразу влияет на персональные рекомендации.')}<div class="dashGenreList">${genres.map(g=>`<button data-profile-genre="${esc(g)}" aria-pressed="${preferences().includes(g)}">${esc(g)}</button>`).join('')}</div></section>
 <section class="dashPanel">${sectionHead('Приложение','Тема и воспроизведение')}<div class="dashPreferences">
 <div><h3>Тема сайта</h3><div class="dashChoice">${[['auto','Системная'],['light','Светлая'],['dark','Тёмная']].map(([value,label])=>`<button data-profile-theme="${value}" aria-pressed="${me.theme===value}">${label}</button>`).join('')}</div></div>
 <div><h3>Воспроизведение и эффекты</h3>${[['auto','Следующая серия автоматически',me.auto],['rotate','Автосмена баннеров',!paused],...(festival()?[['snow','Снег на главной',snow]]:[])].map(([key,label,on])=>`<button class="dashToggle" data-profile-pref="${key}" aria-pressed="${!!on}"><span>${label}</span><i aria-hidden="true"></i></button>`).join('')}</div></div><div class="dashShortcuts">${profileCard('Помощница Вики','Внешность и расположение','data-look','user')}${!fileEdition?profileCard('Проверить подключение','Диагностика сервиса','data-health','info'):''}</div></section>
 <section class="dashPanel">${sectionHead('Дополнительно','Служебные возможности')}<div class="dashActions">${editor?'<button class="primary" data-studio>Студия редактора</button>':''}${!localEdition&&!ownerSite?'<a class="link" href="https://regos24.github.io/wiki-dorama/ru/" rel="noreferrer">Версия для России</a>':''}</div>
 ${auth.person?'<details><summary>Код для назначения редактором</summary><code>'+auth.person+'</code> <button class="link" data-code>Копировать</button></details>':''}</section>`;
}
function profileView(){
 resetDay();
 const render={overview:profileOverview,library:profileLibrary,rewards:profileRewards,appearance:profileAppearance,settings:profileSettings};
 return `<div class="profileDashboard"><section class="box account dashIdentity">${profileHeader()}</section>
 <div class="dashNav" role="navigation" aria-label="Разделы профиля">${profileNav.map(([part,title,ico,sub])=>`<button class="dashNavButton" data-nav="${profileRoute(part)}" ${profileSection===part?'aria-current="page"':''}>${icon(ico)}<span><b>${title}</b><small>${sub}</small></span></button>`).join('')}</div>
 <div class="dashBody"><h1 class="dashPageTitle">${profileTitles[profileSection]}</h1>${(render[profileSection]||render.overview)()}</div></div>`;
}
function costume(){
 show(titleBar('Гардероб Вики')+'<div class="outfits">'+looks.map((n,i)=>`<button class="box" data-costume="${i}" aria-pressed="${me.look===i}"><img src="assets/season-${i?i-1:Math.floor((new Date().getMonth()+1)%12/3)}.webp" alt="">${n}</button>`).join('')+'</div>'+foxSettings()+'<button class="link" data-viki>Спросить Вики ›</button>');
}
function gameRoom(){
 resetDay();
 const now=new Date(today()+'T12:00:00Z'),days=now.getUTCMonth()===0?8:31;
 const giftDays=Array.from({length:days},(_,i)=>today().slice(0,8)+String(i+1).padStart(2,'0'));
 const keys={open:'data-lucky',like:'data-lucky',chat:'data-viki',quiz:'data-quiz',gift:'data-present',guess:'data-guess',rate:'data-lucky',episode:'data-nav="catalog"'};
 show(`<div class="games">${titleBar(festival()?prefs.name||'Зимний фестиваль':'Задания Вики')}<p>${esc(prefs.greeting||'Каждое задание приносит 5 снежинок один раз в день. За подарок дня получишь 15!')}</p>
 <div class="bar"><b>❄ <span data-balance>${me.coins}</span></b> · Дружба ур. ${level()}<button data-look class="link">Гардероб</button><button class="link" data-frame-menu>Рамки аватара</button></div>
 ${festival()?`${musicButton()}<div class="firBox"><img src="assets/winter-tree-photo.webp" alt="Моя ёлка">${me.toys.map(i=>`<span style="left:${[50,40,59,32,49,66][i]}%;top:${[14,38,38,64,64,64][i]}%">${decor[i]}</span>`).join('')}</div>
 <small>Укрась ёлку · 10 ❄ за игрушку</small><div class="bar">${decor.map((x,i)=>`<button aria-label="Игрушка ${i+1}" data-toy="${i}" ${me.toys.includes(i)?'disabled':''}>${x}</button>`).join('')}</div>
 <h3>Адвент · ${now.toLocaleString('ru',{month:'long'})}</h3><div class="week">${giftDays.map(day=>`<button data-present ${day!==today()||me.gifts.includes(day)?'disabled':''}>${day.slice(8)}<br>${me.gifts.includes(day)?'✓':day===today()?'🎁':day>today()?'◇':'·'}</button>`).join('')}</div>
 <div class="bar"><button class="primary" data-wheel>Колесо удачи</button><button class="secondary" data-guess>Угадай дораму</button></div>`:''}
 ${earned.size>=4?'<button class="link" data-bonus>Тайный кинозал ›</button>':''}<h3>Задания на сегодня</h3><div class="quests">${Object.keys(tasks).filter(k=>(festival()||!['gift','guess'].includes(k))&&(k!=='episode'||visible().some(d=>d.videos?.length))).map(k=>`<button ${keys[k]} class="${me.daily.includes(k)?'lit':''}">${icon('star')}${tasks[k]}<span>${me.daily.includes(k)?'✓':'›'}</span></button>`).join('')}</div>
 <button class="link" data-card>Новая карточка актёра · 20 ❄</button>${album()}<button class="link" data-secret>✦</button></div>`);
}
function drawActor(cost){
 const actors=uniq(visible().flatMap(castOf)).filter(n=>!me.cards.includes(n));
 if(!actors.length)return 'Коллекция полна';
 if(me.coins<cost)return 'Не хватает снежинок';
 const n=sample(actors);me.coins-=cost;me.cards.push(n);saveMe();return 'Новая карточка · '+n;
}
function wheel(){
 resetDay();
 const labels=['5 ❄','Актёр','10 ❄','15 ❄','Актёр','25 ❄'];
 show(`<div class="games">${titleBar('Колесо удачи')}<p>Одна попытка в день</p><div class="wheel">${labels.map((n,i)=>`<b style="transform:rotate(${i*60}deg) translateY(-82px)">${n}</b>`).join('')}</div><button class="primary" id="spin" ${me.spun?'disabled':''}>${me.spun?esc(me.prize):'Крутить'}</button><button class="link" data-tree>К заданиям</button></div>`);
 const button=$('#spin'),disc=$('.wheel');
 button.onclick=()=>{
  if(me.spun)return;
  me.spun=true;button.disabled=true;
  const i=Math.floor(Math.random()*6),n=parseInt(labels[i]);
  me.prize=n?'Выигрыш · '+labels[i]:drawActor(0);grant(n||0);
  disc.style.transform='rotate('+(1440-i*60)+'deg)';
  setTimeout(()=>button.textContent=me.prize,motion.matches?0:2650);
 };
}
function guess(){
 const pool=visible().filter(d=>d.id<=160),choices=[];
 while(choices.length<Math.min(4,pool.length)){const d=sample(pool);if(!choices.includes(d))choices.push(d)}
 if(!choices.length)return message('Сейчас нет дорам для игры');
 const right=sample(choices);
 show(`<div id="riddle">${titleBar('Угадай дораму')}<p>${esc(right.plot)}</p>${choices.map(d=>`<button class="answer" value="${d.id}">${esc(d.title)}</button>`).join('')}</div>`);
 $('#riddle').onclick=e=>{
  if(!e.target.value)return;
  const ok=+e.target.value===right.id;
  if(ok){me.guessed=true;quest('guess');saveMe()}
  show(titleBar(ok?'Верно!':'Правильный ответ')+smallPick(right)+'<div class="bar"><button class="primary" data-guess>Ещё раз</button><button class="link" data-tree>К заданиям</button></div>');refreshHearts();
 };
}
let taps=0;
document.addEventListener('change',e=>{const input=e.target;if(input?.matches?.('[data-upload-cover]')&&input.files?.[0])applyCustomCover(input.files[0],input)});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const a=b.dataset;
 if('theme'in a){me.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';paintTheme();saveMe();if(page==='profile')drawList()}
 if(a.tab&&[1,2,3,4,5].includes(+a.tab)){tabState=+a.tab;drawList()}
 if(a.profileGenre&&genres.includes(a.profileGenre)){me.genres=preferences().includes(a.profileGenre)?preferences().filter(g=>g!==a.profileGenre):[...preferences(),a.profileGenre];saveMe();drawList()}
 if(['auto','light','dark'].includes(a.profileTheme)){me.theme=a.profileTheme;paintTheme();saveMe();drawList()}
 if(['auto','rotate','snow'].includes(a.profilePref)){
  if(a.profilePref==='auto')me.auto=!me.auto;
  else if(a.profilePref==='rotate'){paused=!paused;storeHoliday()}
  else if(a.profilePref==='snow'&&festival()){snow=!snow;storeHoliday()}
  saveMe();drawList()
 }
 if('profileCover'in a&&choosePresetCover(+a.profileCover)){drawList();message('Обложка обновлена')}
 if('resetCover'in a&&choosePresetCover(presetCoverIndex(me))){drawList();message('Стандартная обложка восстановлена')}
 if('lucky'in a)details(sample(visible()));
 if('look'in a)costume();
 if(a.costume){me.look=+a.costume;saveMe();applyLook();costume();if(page==='home'||page==='profile')navigate(page,true)}
 if('code'in a)try{await navigator.clipboard.writeText(auth.person);message('Код скопирован')}catch{message(auth.person)}
 if(a.toy&&!me.toys.includes(+a.toy)){
  if(me.coins<10)return message('Нужно ещё '+(10-me.coins)+' ❄');
  me.coins-=10;me.toys.push(+a.toy);saveMe();gameRoom();emotion('✦');
 }
 if('card'in a){const msg=drawActor(20);gameRoom();message(msg)}
 if('secret'in a&&++taps%3===0){if(!me.secret){me.secret=true;grant(30)}bonus()}
 if('guess'in a)guess();
 if('wheel'in a)wheel();
 if('ai'in a)toggleAI();
});
let brain,brainReady=false,percent=0,asked=new Map(),seq=0;
const aiLabel=()=>brainReady?'ИИ включён · выключить':brain?'Загрузка '+percent+'% · отменить':'Включить ИИ';
function resetAI(){
 brain?.terminate();brain=null;brainReady=false;asked.clear();percent=0;
 if($('[data-ai]'))$('[data-ai]').textContent=aiLabel();
}
async function toggleAI(){
 if(brain)return resetAI();
 if(!navigator.gpu)return message('WebGPU недоступен. Вики работает по каталогу.');
 if(!await askFirst('Скачать модель Qwen на устройство? Понадобится около 500 МБ трафика и совместимый графический процессор. Ответы ИИ могут содержать ошибки.'))return;
 brain=new Worker(new URL('brain.js',document.baseURI),{type:'module'});
 const fail=()=>{resetAI();message('ИИ недоступен. Продолжаю подбор из каталога.')};
 brain.onerror=fail;
 brain.onmessage=({data})=>{
  if(data.error)return fail();
  if(data.ready)brainReady=true;
  if(data.percent)percent=data.percent;
  if($('[data-ai]'))$('[data-ai]').textContent=aiLabel();
  if(data.id&&asked.has(data.id)){
   const {node,reply}=asked.get(data.id);asked.delete(data.id);
   if(data.text){reply.line=data.text;node.querySelector('div').firstChild.textContent=data.text}
  }
 };
 $('[data-ai]').textContent=aiLabel();
}
function compose(text,reply,node){
 if(asked.size||reply.action)return;
 const id=++seq;asked.set(id,{reply,node});
 const context=(reply.ids||[]).map(movie).map(d=>d.title+' — '+d.plot).join('\n');
 brain.postMessage({id,text,context:context||reply.line});
}

