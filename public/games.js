'use strict';
// Gold collection release; verified assets are immutable by their cache version.
let me,tabState=1,guestSnapshot={};
function mergeGuest(){
 if(account||!me)return;
 const other=local('_cinema',null);if(!other)return;
 for(const [key,value] of Object.entries(other)){
  if(key==='history')continue;
  if(key==='rewardNotifications'){me[key]=mergeRewardNotifications(me[key],value);continue}
  if(key==='notificationActions'){me[key]=mergeNoticeActions(me[key],value);continue}
  if(['unlockedFrames','unlockedAchievements','unlockedAvatars','albumCards','albumClaimed','cards'].includes(key)&&Array.isArray(value)){me[key]=uniq([...(me[key]||[]),...value]);continue}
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
// Notification history belongs to the same account-scoped profile as rewards.
function mergeRewardNotifications(...lists){
 const rows=new Map();
 for(const list of lists)for(const e of Array.isArray(list)?list:[]){
  if(!e||typeof e.id!=='string'||e.id.length>120||!['quest','achievement','frame','avatar','card'].includes(e.kind)||typeof e.title!=='string'||typeof e.detail!=='string'||!Number.isFinite(e.stamp))continue;
  const old=rows.get(e.id),next={id:e.id,kind:e.kind,title:e.title.slice(0,160),detail:e.detail.slice(0,220),stamp:e.stamp,seen:!!e.seen||!!old?.seen};
  const cardKey=e.cardKey||old?.cardKey;if(e.kind==='card'&&typeof cardKey==='string'&&/^[ad]:.{1,120}$/.test(cardKey))next.cardKey=cardKey;
  if(old&&old.stamp<next.stamp)next.stamp=old.stamp;
  rows.set(e.id,next);
 }
 return [...rows.values()].sort((a,b)=>b.stamp-a.stamp||a.id.localeCompare(b.id)).slice(0,100);
}
// Keep an account-scoped, monotonic read receipt even if an older cloud
// snapshot is restored or a profile write is interrupted by page reload.
function rewardReadKey(){
 if(typeof localKey==='undefined')return '';
 return account?account.draftId?'wiki_reward_read_v2_'+account.draftId:'':localKey+'_reward_read_v2';
}
function rewardReadReceipts(){
 try{const key=rewardReadKey(),rows=key?JSON.parse(localStorage.getItem(key)||'[]'):[];return new Map((Array.isArray(rows)?rows:[]).filter(r=>Array.isArray(r)&&typeof r[0]==='string'&&r[0].length<=120&&Number.isFinite(r[1])))}catch{return new Map()}
}
function rememberRewardReads(rows){
 const reads=rewardReadReceipts();let changed=false;
 for(const e of rows)if(e.seen&&!reads.has(e.id)){reads.set(e.id,e.stamp);changed=true}
 if(changed)try{const key=rewardReadKey();if(key)localStorage.setItem(key,JSON.stringify([...reads].sort((a,b)=>b[1]-a[1]).slice(0,2000)))}catch{}
 return reads;
}
// A deleted notification is a durable tombstone, not a deleted reward.
function mergeNoticeActions(...lists){
 const rows=new Map();
 for(const list of lists)for(const r of Array.isArray(list)?list:[]){
  if(!Array.isArray(r)||typeof r[0]!=='string'||r[0].length>120||!Number.isFinite(r[1]))continue;
  const old=rows.get(r[0]);rows.set(r[0],[r[0],Math.max(r[1],old?.[1]||0),!!r[2]||!!old?.[2]]);
 }
 return [...rows.values()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,600);
}
function noticeActions(){
 let local=[];try{const key=rewardReadKey();if(key)local=JSON.parse(localStorage.getItem(key+'_actions')||'[]')}catch{}
 return mergeNoticeActions(me?.notificationActions,local);
}
function noticeActionMap(){return new Map(noticeActions().map(r=>[r[0],r]))}
function visibleRewardNotifications(){
 const actions=noticeActionMap();return rewardNotificationRows().filter(e=>!actions.get(e.id)?.[2]);
}
function commitNoticeAction(id,deleted){
 if(!me||typeof id!=='string'||id.length>120)return;
 const rows=mergeNoticeActions(noticeActions(),[[id,Date.now(),!!deleted]]);
 me.notificationActions=rows;
 try{const key=rewardReadKey();if(key)localStorage.setItem(key+'_actions',JSON.stringify(rows))}catch{}
 me.rewardNotifications=rewardNotificationRows();saveMe();
}
function rewardNotificationRows(){
 const rows=mergeRewardNotifications(me?.rewardNotifications),reads=rememberRewardReads(rows),actions=noticeActionMap();
 return rows.map(e=>(reads.has(e.id)||actions.has(e.id))&&!e.seen?{...e,seen:true}:e);
}
function reconcileRewardReads(){
 if(!me)return false;
 const rows=rewardNotificationRows(),old=mergeRewardNotifications(me.rewardNotifications),changed=rows.some((e,i)=>e.seen&&!old[i]?.seen);
 if(changed)me.rewardNotifications=rows;
 const actions=noticeActions(),actionChanged=JSON.stringify(actions)!==JSON.stringify(me.notificationActions||[]);
 if(actionChanged)me.notificationActions=actions;
 return changed||actionChanged;
}
function recordRewardNotification(id,kind,title,detail,cardKey){
 if(!me||rewardNotificationRows().some(e=>e.id===id)||rewardReadReceipts().has(id)||noticeActionMap().has(id))return false;
 me.rewardNotifications=mergeRewardNotifications(me.rewardNotifications,[{id,kind,title,detail,cardKey,stamp:Date.now(),seen:false}]);return true;
}
function readRewardNotifications(){
 if(!me)return;
 me.rewardNotifications=rewardNotificationRows().map(e=>({...e,seen:true}));rememberRewardReads(me.rewardNotifications);saveMe();
}
function saveMe(){
 if(!account){mergeGuest();mergeGuestHistory()}
 unlockFrames();unlockAvatars();unlockAchievements();
 if(typeof updateTrackingUI==='function')updateTrackingUI();
 if(account){queueProfile();return true}
 const ok=persist('_cinema',me);if(ok)rememberGuest();return ok;
}
window.addEventListener('storage',e=>{
 if(account||e.key!==localKey+'_cinema')return;
 mergeGuest();mergeGuestHistory();rememberGuest();
 if(!modal.open){applyLook();paintMember()}
 if(typeof updateTrackingUI==='function')updateTrackingUI();
 if(page==='profile'&&!modal.open)drawList();
});
const tasks={open:'Открой дораму',like:'Добавь в избранное',chat:'Спроси Вики',quiz:'Пройди дорамометр',gift:'Забери подарок',guess:'Угадай дораму',rate:'Оцени дораму',episode:'Посмотри серию'};
const rewardTaskMeta={open:['play','data-lucky'],like:['heart','data-lucky'],chat:['glint','data-viki'],quiz:['star','data-quiz'],gift:['snow','data-present'],guess:['glint','data-guess'],rate:['star','data-lucky'],episode:['play','data-nav="catalog"']};
const looks=['По сезону','Зима','Весна','Лето','Осень'];
// Stable ornament IDs preserve the user's existing purchases and the six-ornament achievement.
const decor=[
 {name:'Золотая звезда',asset:'star',price:35,x:50,y:8,w:20},
 {name:'Звонкие колокольчики',asset:'bells',price:10,x:40,y:39,w:19},
 {name:'Бархатный бант',asset:'ribbon',price:15,x:64,y:43,w:21},
 {name:'Карамельная конфета',asset:'candy',price:20,x:32,y:66,w:18},
 {name:'Снежный мишка',asset:'bear',price:30,x:51,y:69,w:22},
 {name:'Ледяной кристалл',asset:'crystal',price:50,x:71,y:64,w:21}
];
function treeOrnaments(){
 return [...new Set((Array.isArray(me?.toys)?me.toys:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<decor.length))];
}
function purchaseToy(i){
 if(!festival()||!Number.isInteger(i)||!decor[i])return {ok:false,reason:'Эта игрушка недоступна'};
 const toys=treeOrnaments(),item=decor[i];
 if(toys.includes(i))return {ok:false,reason:'Игрушка уже на ёлке'};
 if(me.coins<item.price)return {ok:false,reason:'Нужно ещё '+(item.price-me.coins)+' ❄'};
 me.coins-=item.price;me.toys=[...toys,i];saveMe();updateTree();
 return {ok:true,reason:item.name+' — на ёлке!'};
}
function winterTreeMarkup(){
 const owned=treeOrnaments(),total=decor.length;
 return `<section class="treeCollect"><div class="treeCollectHead"><div><small>ПРАЗДНИЧНАЯ КОЛЛЕКЦИЯ</small><h3>Моя ёлка</h3></div><b aria-label="Собрано игрушек">${owned.length} / ${total}</b></div>
 <div class="treeStage"><div class="treeAura"></div><div class="treeArtwork"><img class="treeBare" src="assets/winter-tree-bare.webp" alt="Ёлка">${owned.map(i=>{const x=decor[i];return `<img class="treePlacedToy" src="assets/tree-toy-${x.asset}.webp" alt="${esc(x.name)}" style="--toy-x:${x.x}%;--toy-y:${x.y}%;--toy-width:${x.w}%">`}).join('')}</div>
 <div class="treeStageNote">${owned.length===total?'Все игрушки собраны!':owned.length?'Твои украшения остаются на ёлке':'Укрась ёлку — выбери первую игрушку'}</div></div>
 <div class="treeCollectProgress"><progress value="${owned.length}" max="${total}" aria-label="Прогресс украшения ёлки"></progress><small>${total-owned.length?'Осталось: '+(total-owned.length):'Коллекция завершена'}</small></div>
 <div class="treeStore">${decor.map((item,i)=>{const have=owned.includes(i),enough=me.coins>=item.price;return `<button class="treeToyCard" type="button" data-toy="${i}" aria-label="${esc(item.name)}: ${have?'уже куплено':item.price+' снежинок'}" ${have?'disabled':''}><span class="treeToyArt"><img src="assets/tree-toy-${item.asset}.webp" alt="" loading="lazy"></span><b>${esc(item.name)}</b><small class="${have?'treeToyOwned':enough?'':'treeToyShort'}">${have?'✓ На ёлке':item.price+' ❄'}</small></button>`}).join('')}</div>
 </section>`;
}
function startProfile(){
 const starting=!me||loginBusy,mode=window.wikiInitialAppearance?.mode;
 me={history:{},finished:[],seconds:0,auto:true,xp:0,coins:0,daily:[],cards:[],toys:[],gifts:[],look:0,theme:vk?'auto':'dark',...local('_cinema',{})};
 if(starting&&['auto','dark','light'].includes(mode))me.theme=mode;
 rememberGuest();restoreFrames();applyLook();resetDay();
 if(typeof updateTrackingUI==='function')updateTrackingUI();
}
function resetDay(){
 if(me.date===today())return;
 me.date=today();me.daily=[];me.spun=false;me.rounds=0;me.prize='';saveMe();
}
function grant(n){me.xp+=n;me.coins+=n;saveMe()}
function quest(k){
 if(!me||!tasks[k])return;
 resetDay();
 if(k==='gift'){
  // Keep the durable Advent claim and the daily grant in the same saved state.
  // Recover either half of an older partial save without awarding another 15.
  const day=me.date,received=(me.gifts||[]).includes(day),marked=me.daily.includes(k);
  if(!received)me.gifts=[...(me.gifts||[]),day];
  if(received||marked){if(!marked)me.daily.push(k);if(!received||!marked)saveMe();return}
 }else if(me.daily.includes(k))return;
 me.daily.push(k);
 if(typeof collectionRecordDay==='function')collectionRecordDay(me);
 if(typeof recordRewardNotification==='function')recordRewardNotification('quest:'+me.date+':'+k,'quest','Задание выполнено',tasks[k]+' · +'+(k==='gift'?15:5)+' XP');
 grant(k==='gift'?15:5);const owner=me,day=me.date;albumQuestReward().then(card=>{if(card&&me===owner){
  const name=albumName(card);if(typeof recordRewardNotification==='function'&&recordRewardNotification('card:quest:'+day,'card','Карточка за задания',name,card))saveMe();
  message('Карточка за задания: '+name);
 }}).catch(()=>{});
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
 ${festival()?`<button data-tree>${fox()}<span><small>${esc(prefs.name||'Зимний фестиваль')}</small><b>Игры и подарки ›</b></span></button>`:'<button data-quiz>'+fox()+'Дорама-метр ›</button>'}</div>`;
}
function album(){
 return albumSummary();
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
 if(unlocked.length!==before||unlocked.some(x=>!me.unlockedAchievements?.includes(x))){
  const fresh=achievementRows().filter(x=>x.won&&!me.unlockedAchievements?.includes(x.id));
  me.unlockedAchievements=unlocked;
  if(typeof recordRewardNotification==='function')for(const x of fresh)recordRewardNotification('achievement:'+x.id,'achievement','Достижение получено',x.name);
  return true;
 }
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
 </div><section class="dashPanel">${sectionHead('Твой киномир','Персональные инструменты и активности')}<div class="dashShortcuts">${profileCard('Дорамный паспорт','Карта просмотренных стран','data-map','layers')}${profileCard('Мой год в дорамах','Персональная статистика','data-year','star')}${profileCard('Дорама-метр','15 вопросов · новый набор','data-quiz','glint')}${profileCard('Календарь','Премьеры и новые серии','data-calendar','sets')}${profileCard('Уведомления','Награды, задания и новые серии','data-track-inbox','bell')}${profileCard('Для двоих','Совпадение вкусов','data-match','heart')}${profileCard('Колесо судьбы','Случайная дорама','data-fate','glint')}${profileCard('Кто ты в дораме?','Тест на персонажа','data-character','user')}${personalMode()?'':profileCard('Сообщество','Обсуждения и подборки зрителей','data-community','user')}</div></section>`;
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
/* Reward hub: earned entries use the existing permanent unlock rules and IDs. */
let rewardTab='overview',rewardFilter='all';
const rewardTabs=[['overview','Обзор','home'],['achievements','Достижения','star'],['frames','Рамки аватара','glint'],['avatars','Аватарки','user'],['cards','Альбом карточек','sets']];
const rewardProgress=(current,goal)=>Math.max(0,Math.min(goal,Number(current)||0));
function rewardEntries(){
 const achievement=achievementRows().map(x=>({...x,kind:'achievement',tier:'achievement',available:x.won,art:'badge-'+x.id+'.webp'}));
 const frames=allRewardFrameIds.map(id=>{const f=avatarFrames[id],available=frameAvailable(id);return {id,name:f.name,task:f.task,goal:f.goal,current:available?f.goal:rewardProgress(f.count(),f.goal),available,kind:'frame',tier:f.premium?'gold':'quest'}});
 const avatars=avatarCollection.filter(a=>a.goal).map(a=>{const available=portraitAvailable(a.id);return {...a,current:available?a.goal:rewardProgress(a.count(),a.goal),available,kind:'avatar'}});
 return [...achievement,...frames,...avatars];
}
function rewardDailyTasks(){
 const active=Object.keys(tasks).filter(k=>(festival()||!['gift','guess'].includes(k))&&(k!=='episode'||visible().some(d=>d.videos?.length)));
 const meta=rewardTaskMeta;
 return active.map(id=>({id,name:tasks[id],done:!!me.daily?.includes(id),points:id==='gift'?15:5,ico:meta[id][0],action:meta[id][1]}));
}
function rewardStats(rows){
 const count=kind=>rows.filter(x=>x.kind===kind);
 const group=kind=>({total:count(kind).length,won:count(kind).filter(x=>x.available).length});
 const gold=rows.filter(x=>x.tier==='gold'),won=rows.filter(x=>x.available).length;
 return {total:rows.length,won,achievement:group('achievement'),frame:group('frame'),avatar:group('avatar'),gold:{total:gold.length,won:gold.filter(x=>x.available).length}};
}
function rewardBest(rows){
 const order={achievement:0,frame:1,avatar:2};
 const candidates=rows.filter(x=>!x.available).sort((a,b)=>Number(a.tier==='gold')-Number(b.tier==='gold')||b.current/b.goal-a.current/a.goal||a.goal-b.goal||order[a.kind]-order[b.kind]);
 // Show one near-term goal from each category before repeating a category.
 const best=[];for(const kind of ['achievement','frame','avatar']){const first=candidates.find(x=>x.kind===kind);if(first)best.push(first)}
 return [...best,...candidates.filter(x=>!best.includes(x))].slice(0,3).sort((a,b)=>b.current/b.goal-a.current/a.goal);
}
function rewardArtwork(x){
 if(x.kind==='frame')return framePreview(x.id);
 if(x.kind==='avatar')return avatarPreview(x.id);
 const url=typeof offlineAssets!=='undefined'&&typeof fileEdition!=='undefined'&&fileEdition?offlineAssets[x.art]:'assets/'+x.art;
 return '<img class="rewardBadgeArt" loading="eager" decoding="async" src="'+esc(url)+'" alt="">';
}
function rewardMeter(x,visibleLabel=true){
 return '<div class="rewardMeter"><progress aria-label="'+esc(x.name)+' · прогресс" max="'+x.goal+'" value="'+x.current+'"></progress>'+(visibleLabel?'<span>'+x.current+' / '+x.goal+'</span>':'')+'</div>';
}
function rewardAction(x){
 if(x.kind==='frame')return 'data-try-frame="'+x.id+'"';
 if(x.kind==='avatar')return 'data-try-avatar="'+x.id+'"';
 return 'data-reward-achievement="'+esc(x.id)+'"';
}
function rewardGoalCard(x){
 const labels={achievement:'Достижение',frame:'Рамка',avatar:'Аватарка'};
 return `<button class="rewardGoalCard" ${rewardAction(x)} aria-haspopup="dialog"><span class="rewardGoalArt" data-kind="${x.kind}">${rewardArtwork(x)}</span><span class="rewardGoalInfo"><small>${x.tier==='gold'?'GOLD · ':''}${labels[x.kind]}</small><b>${esc(x.name)}</b><span>${esc(x.task)}</span>${rewardMeter(x)}</span>${icon('prev')}</button>`;
}
function rewardHero(rows,stats,daily){
 const percent=Math.round(stats.won/Math.max(1,stats.total)*100),done=daily.filter(x=>x.done).length;
 return `<section class="rewardHero">
  <div class="rewardHeroMain"><div class="rewardHeroCopy"><span class="rewardEyebrow">${icon('star')} ЛИЧНАЯ КОЛЛЕКЦИЯ</span><h2>Твоя коллекция наград</h2><p>Смотри дорамы, выполняй задания и открывай уникальные достижения, рамки и аватарки.</p><div class="rewardTotal"><strong>${stats.won}<small> / ${stats.total}</small></strong><span>наград получено · ${percent}%</span></div><progress aria-label="Общий прогресс наград" max="${stats.total}" value="${stats.won}"></progress><small>Учитываются достижения и награды за задания. Базовые образы учитываются отдельно.</small></div>
  <div class="rewardHeroArt" aria-hidden="true"><img src="assets/badge-cinema.webp" alt=""><img src="assets/badge-viki.webp" alt=""><img src="assets/badge-critic.webp" alt=""></div></div>
  <div class="rewardHeroSide"><div class="rewardFriend"><span class="rewardFriendAvatar">${fox()}</span><div><small>ДРУЖБА С ВИКИ</small><strong>Уровень ${level()}</strong></div></div><div class="rewardXp"><progress aria-label="Прогресс дружбы" max="50" value="${me.xp%50}"></progress><span>${me.xp%50} / 50 XP до уровня ${level()+1}</span></div><div class="rewardWallet"><div>${icon('snow')}<strong>${Number(me.coins)||0}</strong><span>снежинок</span></div><div>${icon('check')}<strong>${done}/${daily.length}</strong><span>заданий сегодня</span></div></div><button class="primary" data-tree>Задания и игры</button></div>
 </section>`;
}
function rewardNavigation(stats){
 const count={achievements:stats.achievement,frames:stats.frame,avatars:stats.avatar};
 return '<div class="rewardTabs" role="group" aria-label="Категории наград">'+rewardTabs.map(([key,title,ico])=>`<button data-reward-tab="${key}" aria-pressed="${rewardTab===key}">${icon(ico)}<span>${title}</span>${count[key]?'<small>'+count[key].won+'/'+count[key].total+'</small>':key==='cards'?'<small>'+albumKeys().length+'</small>':''}</button>`).join('')+'</div>';
}
function rewardDaily(daily){
 const done=daily.filter(x=>x.done).length;
 const ordered=[...daily].sort((a,b)=>Number(a.done)-Number(b.done));
 return `<section class="rewardPanel rewardDaily"><div class="rewardPanelHead"><div><h2>Задания на сегодня</h2><p>Обновляются в полночь по Москве.</p></div><span class="rewardCount">${done}/${daily.length}</span></div>
 <div class="rewardDailyList">${ordered.map(t=>`<div class="rewardDailyRow ${t.done?'is-done':''}"><span class="rewardTaskIcon">${icon(t.ico)}</span><span class="rewardDailyName"><b>${esc(t.name)}</b><small>${t.done?'Выполнено':'+'+t.points+' XP · +'+t.points+' снежинок'}</small></span>${t.done?'<span class="rewardDone">'+icon('check')+' Готово</span>':'<button class="rewardTaskButton" '+t.action+'>Начать '+icon('prev')+'</button>'}</div>`).join('')}</div>
 <button class="link rewardLink" data-tree>Все задания и игры ${icon('prev')}</button></section>`;
}
function rewardGoldPreview(rows,stats){
 const list=rows.filter(x=>x.tier==='gold');
 // Four thematic pairs across the real approved frame and portrait artwork.
 return `<section class="rewardPanel rewardGoldPanel"><div class="rewardPanelHead"><div><span class="rewardGoldLabel">✦ GOLD</span><h2>Премиум-коллекция</h2><p>Восемь анимированных наград за выдающиеся достижения. Только за активность.</p></div><span class="rewardCount">${stats.gold.won}/${stats.gold.total}</span></div>
 <div class="rewardGoldGrid">${list.map(x=>`<button class="rewardGoldCard" ${rewardAction(x)} aria-haspopup="dialog"><span class="rewardGoldArt" data-kind="${x.kind}">${rewardArtwork(x)}</span><span class="rewardGoldType">${x.kind==='frame'?'РАМКА':'АВАТАРКА'}</span><b>${esc(x.name)}</b><small>${esc(x.task)}</small>${x.available?'<span class="rewardDone">'+icon('check')+' Получено</span>':rewardMeter(x)}</button>`).join('')}</div></section>`;
}
function rewardAchievementPanel(rows,stats){
 const all=rows.filter(x=>x.kind==='achievement');
 const filtered=all.filter(x=>rewardFilter==='all'||(rewardFilter==='earned'?x.available:!x.available));
 return `<section class="rewardPanel rewardAchievementPanel"><div class="rewardPanelHead"><div><h2>Достижения</h2><p>Коллекционные медали остаются в профиле навсегда.</p></div><span class="rewardCount">${stats.achievement.won}/${stats.achievement.total}</span></div>
 <div class="rewardFilters" role="group" aria-label="Фильтр достижений">${[['all','Все'],['earned','Полученные'],['locked','В процессе']].map(([key,title])=>'<button data-reward-filter="'+key+'" aria-pressed="'+(rewardFilter===key)+'">'+title+'</button>').join('')}</div>
 <div class="rewardMedalGrid">${filtered.map(x=>`<button class="rewardMedal ${x.available?'is-earned':''}" ${rewardAction(x)} aria-haspopup="dialog"><span class="rewardMedalArt">${rewardArtwork(x)}<span class="rewardMedalState">${icon(x.available?'check':'lock')}</span></span><b>${esc(x.name)}</b><small>${esc(x.task)}</small>${x.available?'<span class="rewardDone">'+icon('check')+' Получено</span>':rewardMeter(x)}</button>`).join('')||'<p class="rewardEmpty">Пока здесь нет наград. Выбери другой фильтр.</p>'}</div></section>`;
}
function rewardAchievementDialog(id){
 const x=rewardEntries().find(v=>v.kind==='achievement'&&v.id===id);if(!x)return;
 show(titleBar('Достижение')+`<div class="rewardDetail"><span class="rewardDetailArt">${rewardArtwork(x)}</span><h3>${esc(x.name)}</h3><span class="${x.available?'rewardDone':'rewardDetailLocked'}">${icon(x.available?'check':'lock')} ${x.available?'Получено':'Ещё не получено'}</span><p>${esc(x.task)}</p>${rewardMeter(x)}<p class="hint">Награда сохраняется в коллекции после выполнения условия.</p>${x.available&&!(me.albumClaimed||[]).includes(x.id)?'<button class="secondary" data-album-claim="'+esc(x.id)+'">Забрать карточку за достижение</button>':''}<button class="primary" data-close>Готово</button></div>`);
}
function rewardCardsPanel(){return albumOverview()}
function profileRewards(){
 const rows=rewardEntries(),stats=rewardStats(rows),daily=rewardDailyTasks(),best=rewardBest(rows);
 let content='';
 if(rewardTab==='achievements')content=rewardAchievementPanel(rows,stats);
 else if(rewardTab==='frames')content='<section class="rewardPanel rewardCollection dashFrames"><div class="rewardPanelHead"><div><h2>Коллекция рамок</h2><p>Примеряй любые рамки; надеть можно только открытые.</p></div><span class="rewardCount">'+stats.frame.won+'/'+stats.frame.total+' за задания</span></div>'+frameGallery()+'</section>';
 else if(rewardTab==='avatars')content='<section class="rewardPanel rewardCollection dashAvatars">'+avatarGallery()+'</section>';
 else if(rewardTab==='cards')content=rewardCardsPanel();
 else content=`<div class="rewardOverview"><section class="rewardPanel rewardGoals"><div class="rewardPanelHead"><div><h2>Ближайшие цели</h2><p>Награды, до которых тебе осталось меньше всего.</p></div><span class="rewardCount">${best.length}</span></div><div class="rewardGoalsList">${best.length?best.map(rewardGoalCard).join(''):'<p class="rewardEmpty">Все награды уже получены. Отличная коллекция!</p>'}</div><div class="rewardMiniStats">${[['achievements','Достижения',stats.achievement],['frames','Рамки',stats.frame],['avatars','Аватарки',stats.avatar]].map(([key,title,stat])=>`<button data-reward-tab="${key}"><strong>${stat.won}/${stat.total}</strong><span>${title}</span><progress aria-label="${title}" max="${stat.total}" value="${stat.won}"></progress></button>`).join('')}</div></section>${rewardDaily(daily)}</div>${rewardGoldPreview(rows,stats)}`;
 return '<div class="rewardHub">'+rewardHero(rows,stats,daily)+'<button class="secondary ccEntry" data-nav="collection-center">'+icon('sets')+' Коллекционный центр '+icon('prev')+'</button>'+rewardNavigation(stats)+'<div class="rewardTabContent">'+content+'</div></div>';
}
function profileAppearance(){
 const selected=presetCoverIndex(me),custom=privateCoverData(me);
 return `<div class="dashTwo"><section class="dashPanel">${sectionHead('Аватар и рамка','Персональный образ')}<div class="dashAvatarPreview">${framePreview(wornFrame())}<div><b>${avatarFrames[wornFrame()].name}</b><small>Текущая рамка</small></div></div><div class="dashActions"><button class="primary" data-avatar-menu>Коллекция аватарок</button><button class="secondary" data-frame-menu>Примерить рамку</button><button class="link" data-account="device">Редактировать профиль</button></div></section>
 <section class="dashPanel">${sectionHead('Образ Вики','Выбери любимую помощницу')}<div class="dashAvatarPreview">${fox()}<div><b>${looks[me.look||0]}</b><small>Текущий образ</small></div></div><button class="secondary" data-look>Открыть гардероб</button></section></div>
 <section class="dashPanel dashAvatars">${avatarGallery()}</section>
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
 <section class="dashPanel">${sectionHead('Уведомления о сериях','Настрой отслеживание и способы доставки')}<div class="dashShortcuts">${profileCard('Мои подписки','Уведомления и выход новых серий','data-track-inbox','bell')}</div><div data-tracking-settings>${typeof trackingChannels==='function'?trackingChannels():''}</div></section>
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
 ${festival()?`${winterTreeMarkup()}
 <h3>Адвент · ${now.toLocaleString('ru',{month:'long'})}</h3><div class="week">${giftDays.map(day=>`<button data-present ${day!==today()||!albumGiftCanOpen()?'disabled':''}>${day.slice(8)}<br>${me.gifts.includes(day)?'✓':day===today()?'🎁':day>today()?'◇':'·'}</button>`).join('')}</div>
 <div class="bar"><button class="primary" data-wheel>Колесо удачи</button><button class="secondary" data-guess>Угадай дораму</button></div>`:''}
 ${earned.size>=4?'<button class="link" data-bonus>Тайный кинозал ›</button>':''}<h3>Задания на сегодня</h3><div class="quests">${Object.keys(tasks).filter(k=>(festival()||!['gift','guess'].includes(k))&&(k!=='episode'||visible().some(d=>d.videos?.length))).map(k=>`<button ${keys[k]} class="${me.daily.includes(k)?'lit':''}">${icon('star')}${tasks[k]}<span>${me.daily.includes(k)?'✓':'›'}</span></button>`).join('')}</div>
 <div class="albumGameActions"><button class="primary" data-card>Колесо карточек · 20 ❄</button><button class="secondary" data-album-open>Альбом</button></div>${album()}<button class="link" data-secret>✦</button></div>`);
}
function wheel(){albumWheel('luck')}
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
 if(a.rewardTab&&rewardTabs.some(([key])=>key===a.rewardTab)){
  rewardTab=a.rewardTab;rewardFilter='all';drawList();
  document.querySelector('.rewardTabs [data-reward-tab="'+rewardTab+'"]')?.focus({preventScroll:true});
 }
 if(['all','earned','locked'].includes(a.rewardFilter)){rewardFilter=a.rewardFilter;drawList();document.querySelector('[data-reward-filter="'+rewardFilter+'"]')?.focus({preventScroll:true})}
 if(a.rewardAchievement)rewardAchievementDialog(a.rewardAchievement)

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
 if('toy'in a){
  const result=purchaseToy(Number(a.toy));if(!result.ok)return message(result.reason);
  gameRoom();emotion('✦');message(result.reason);
 }
 if('card'in a)albumWheel('card');
 if('secret'in a&&++taps%3===0){if(!me.secret){me.secret=true;grant(30)}bonus()}
 if('guess'in a)guess();
 if('wheel'in a)wheel();
});
