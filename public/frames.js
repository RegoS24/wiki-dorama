'use strict';
// Gold collection release; verified assets are immutable by their cache version.
// IDs are shared with saved profiles and published club cards. Keep 0–7 stable.
const avatarFrames=[
 {name:'Без рамки'},
 {name:'Сирень'},
 {name:'Северное сияние',level:2},
 {name:'Золото',level:4},
 {name:'Хвойный звон',goal:1,task:'Пройди дорамометр',hint:'Ответь на все вопросы и получи подборку от Вики.',
  count:()=>Number(earned.has('quiz')||!!me.daily?.includes('quiz')),action:'data-quiz',label:'Пройти дорамометр'},
 {name:'Ледяная звезда',goal:3,task:'Добавь 3 дорамы в избранное',hint:'Нажми на сердечко у трёх разных дорам.',
  count:()=>saved.size},
 {name:'Снежная сакура',goal:2,task:'Выбери 2 любимых актёров',hint:'Открой дораму, нажми на имя актёра и выбери «В любимые актёры».',
  count:()=>new Set(me.stars).size},
 {name:'Корона киномана',goal:5,task:'Отметь 5 дорам как просмотренные',hint:'В карточке каждой дорамы выбери статус «Просмотрено».',
  count:()=>Object.values(me.history||{}).filter(p=>p?.state===3).length},
 {name:'Императорский дракон',premium:true,goal:50,task:'Заверши 50 дорам',hint:'Отметь 50 разных дорам как просмотренные. Эту рамку можно заслужить, а не купить.',count:()=>Object.values(me.history||{}).filter(p=>p?.state===3).length,action:'data-nav="profile-library"',label:'Мои дорамы'},
 {name:'Рубиновый феникс',premium:true,goal:500,task:'Посмотри 500 серий',hint:'Заверши 500 разных серий. Повторный просмотр одной серии не увеличивает счётчик.',count:()=>new Set(me.finished||[]).size},
 {name:'Небесная династия',premium:true,goal:25,task:'Достигни 25-го уровня дружбы',hint:'Выполняй задания Вики и повышай уровень дружбы до 25.',count:()=>1+Math.floor((Number(me.xp)||0)/50),action:'data-tree',label:'К заданиям Вики'},
 {name:'Вечное кино',premium:true,goal:150,task:'Набери 150 часов просмотра',hint:'Накопи 150 часов просмотра дорам. Пройденное время сохраняется в профиле.',count:()=>Math.floor((me.seconds||0)/3600),action:'data-nav="profile-library"',label:'Мои дорамы'}
];
const rewardIds=avatarFrames.flatMap((f,i)=>f.goal&&!f.premium?[i]:[]);
const premiumFrameIds=avatarFrames.flatMap((f,i)=>f.premium?[i]:[]);
const allRewardFrameIds=[...rewardIds,...premiumFrameIds];
const frameAvailable=id=>{
 const f=avatarFrames[id];
 return Number.isInteger(id)&&!!f&&(f.goal?!!me.unlockedFrames?.includes(id):!f.level||level()>=f.level);
};
const wornFrame=()=>frameAvailable(me.frame)?me.frame:0;

function unlockFrames(notify=true){
 const fresh=allRewardFrameIds.filter(id=>!frameAvailable(id)&&avatarFrames[id].count()>=avatarFrames[id].goal);
 if(!fresh.length)return false;
 me.unlockedFrames=[...me.unlockedFrames||[],...fresh];
 if(notify){
  if(typeof recordRewardNotification==='function')for(const id of fresh)recordRewardNotification('frame:'+id,'frame','Открыта рамка',avatarFrames[id].name);
  const owner=me;
  queueMicrotask(()=>{
   if(me===owner)message(fresh.length===1?'Открыта рамка «'+avatarFrames[fresh[0]].name+'»!':'Открыто рамок в профиле — '+fresh.length);
  });
 }
 return true;
}
function restoreFrames(){
 // Credit existing collections before the daily quiz record is cleared.
 const frames=unlockFrames(false),avatars=unlockAvatars(false),achievements=unlockAchievements();
 if(frames||avatars||achievements)saveMe();
}
function wearFrame(id){
 if(!frameAvailable(id))return false;
 me.frame=id;saveMe();paintMember();
 return true;
}
function framedAvatar(content,id=wornFrame()){
 const ring=Number.isInteger(id)&&avatarFrames[id]?id:0;
 // Effects live outside the photo and do not intercept avatar clicks.
 const premium=avatarFrames[ring].premium,glints=premium?'<span class="premiumMotion" aria-hidden="true"></span>':'';
 return `<i class="framedAvatar" data-ring="${ring}"${premium?' data-premium':''}>${content}${avatarMotionForContent(content)}${glints}</i>`;
}
function framePreview(id){
 const src=portraits[foxIndex()];
 return framedAvatar(signedIn()?profileAvatarImg():`<img alt="" referrerpolicy="no-referrer" src="${esc(src)}">`,id);
}
function frameStatus(id,compact=false){
 const f=avatarFrames[id];
 if(!f)return '';
 if(frameAvailable(id))return `<span class="frameWon">${icon('check')}${wornFrame()===id?(id?'Надета':'Выбрано'):f.goal?'Получена':'Доступна'}</span>`;
 const goal=f.goal||f.level||1,n=Math.max(0,Math.min(goal,f.goal?Number(f.count())||0:level()));
 return `<span class="frameProgress">${icon('lock')}<progress ${compact?'aria-hidden="true"':'aria-label="'+esc(f.name)+'"'} max="${goal}" value="${n}"></progress>${n} / ${goal}</span>`;
}
const premiumTier=()=>'<span class="premiumTier" aria-label="Премиальная рамка уровня GOLD">✦ GOLD</span>';
function frameTier(id){
 const f=avatarFrames[id];
 return f.premium?'gold':f.goal?'quest':f.level?'level':'base';
}
function frameTierLabel(id){
 const tier=frameTier(id);
 return {gold:'✦ GOLD',quest:'ЗА ЗАДАНИЕ',level:'ЗА УРОВЕНЬ',base:'БАЗОВАЯ'}[tier];
}
function frameCondition(id){
 const f=avatarFrames[id];
 return f.task||(f.level?'Уровень дружбы '+f.level:id?'Доступна всем':'Аватар без украшения');
}
const frameCollections=[
 {tier:'base',title:'Базовая коллекция',desc:'Обычные варианты. Часть открывается по мере роста уровня дружбы.',ids:[0,1,2,3]},
 {tier:'quest',title:'Коллекция за задания',desc:'Получай редкие рамки за активность на сайте.',ids:[4,5,6,7]},
 {tier:'gold',title:'Премиум-коллекция GOLD',desc:'Четыре анимированные рамки с уникальными эффектами.',ids:[8,9,10,11]}
];
function frameCollectionHeading(group){
 return '<div class="avatarTierHead"><div><h3>'+group.title+'</h3><p>'+group.desc+'</p></div>'+(group.tier==='gold'?premiumTier():'')+'</div>';
}
function frameGallery(){
 return '<div class="avatarCollectionHead"><div><h2>Коллекция рамок</h2><p>12 вариантов · '+avatarFrames.filter((_,id)=>frameAvailable(id)).length+' / 12 открыто</p></div><button class="link" data-frame-menu>Примерить ›</button></div>'+
 frameCollections.map(group=>'<section class="avatarTier frameCollectionTier" data-avatar-tier="'+group.tier+'">'+frameCollectionHeading(group)+'<div class="frameGrid frameUnifiedGrid" aria-label="'+group.title+'">'+group.ids.map(id=>{
  const f=avatarFrames[id],tier=frameTier(id);
  return `<button class="frameCard frameUnifiedCard${f.premium?' premiumFrameCard':''}" data-frame-tier="${tier}" data-try-frame="${id}" aria-haspopup="dialog" aria-pressed="${wornFrame()===id}"><span class="frameUnifiedTier">${frameTierLabel(id)}</span><span class="frameUnifiedArt">${framePreview(id)}</span><b>${esc(f.name)}</b><span class="frameTask">${esc(frameCondition(id))}</span>${frameStatus(id,true)}</button>`;
 }).join('')+'</div></section>').join('');
}
function frameDialog(id){
 const f=avatarFrames[id];if(!f)return;
 const active=wornFrame()===id,open=frameAvailable(id);
 const label=active&&!id?'Готово':active||!id?'Снять рамку':'Надеть рамку';
 const action=open?`<button class="primary" data-wear-frame="${active?0:id}">${label}</button>`
 :f.goal?`<button class="primary" ${f.action||'data-nav="catalog"'}>${f.label||'В каталог'}</button>`
 :'<button class="primary" data-tree>К заданиям Вики</button>';
 const desc=f.goal?(open?'Задание выполнено. Рамка останется в коллекции.':f.hint)
 :open?(id?'Базовая рамка':'Аватар без украшений'):'Достигни уровня дружбы '+f.level+'. Сейчас у тебя уровень '+level()+'.';
 show(titleBar('Рамки аватара')+`<div class="frameRoom">
  <div class="frameFitting" data-try-frame="${id}"${f.premium?' data-premium-fit':''}>${f.premium?premiumTier():''}${framePreview(id)}
   <h3>${f.name}</h3>${frameStatus(id)}<p>${desc}</p>${action}
  </div>
  ${frameCollections.map(group=>`<section class="frameChoiceSection" data-frame-group="${group.tier}"><h3 class="baseFrameTitle">${group.title}</h3><div class="frameChoices frameUnifiedChoices">${group.ids.map(i=>{const v=avatarFrames[i];return `<button data-frame-tier="${frameTier(i)}" aria-label="${esc(v.name)}${frameAvailable(i)?'':', закрыта'}" data-try-frame="${i}" aria-pressed="${id===i}"><span class="frameChoiceArt">${framePreview(i)}</span><b>${esc(v.name)}</b><small>${frameTierLabel(i)}</small>${frameAvailable(i)?'':'<span class="frameChoiceLock">'+icon('lock')+'</span>'}</button>`;}).join('')}</div></section>`).join('')}
 </div>`);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const a=b.dataset;
 if('frameMenu'in a)frameDialog(wornFrame()||rewardIds[0]);
 if('tryFrame'in a)frameDialog(+a.tryFrame);
 if('wearFrame'in a&&wearFrame(+a.wearFrame))modal.close();
});

// Permanent portrait IDs: legacy mascot presets 0–5, base 6–9, quests 10–13, GOLD 14–17.
const avatarCollection=[
 {id:6,name:'Весенняя Сора',tier:'base'},
 {id:7,name:'Книжное кафе',tier:'base'},
 {id:8,name:'Утро в Сеуле',tier:'base'},
 {id:9,name:'Город под дождём',tier:'base'},
 {id:10,name:'Снежная лисица',tier:'quest',goal:5,task:'Добавь 5 дорам в избранное',count:()=>saved.size,action:'data-nav="catalog"',label:'В каталог'},
 {id:11,name:'Страж нефрита',tier:'quest',goal:15,task:'Заверши 15 разных серий',count:()=>new Set(me.finished||[]).size,action:'data-nav="profile-library"',label:'Мои дорамы'},
 {id:12,name:'Хранительница фонарей',tier:'quest',goal:5,task:'Выбери 5 любимых актёров',count:()=>new Set(me.stars||[]).size,action:'data-nav="catalog"',label:'В каталог'},
 {id:13,name:'Лунный мудрец',tier:'quest',goal:8,task:'Достигни 8-го уровня дружбы',count:()=>1+Math.floor((Number(me.xp)||0)/50),action:'data-tree',label:'К заданиям Вики'},
 {id:14,name:'Нефритовый император',tier:'gold',goal:60,task:'Заверши 60 разных дорам',count:()=>Object.values(me.history||{}).filter(x=>x?.state===3).length,action:'data-nav="profile-library"',label:'Мои дорамы'},
 {id:15,name:'Императрица феникса',tier:'gold',goal:600,task:'Посмотри 600 разных серий',count:()=>new Set(me.finished||[]).size,action:'data-nav="profile-library"',label:'Мои дорамы'},
 {id:16,name:'Небесная императрица',tier:'gold',goal:30,task:'Достигни 30-го уровня дружбы',count:()=>1+Math.floor((Number(me.xp)||0)/50),action:'data-tree',label:'К заданиям Вики'},
 {id:17,name:'Повелитель кино',tier:'gold',goal:180,task:'Набери 180 часов просмотра',count:()=>Math.floor((me.seconds||0)/3600),action:'data-nav="profile-library"',label:'Мои дорамы'}
];
const avatarTierBadge=()=>'<span class="premiumTier" aria-label="Премиальная аватарка GOLD">✦ GOLD</span>';
const avatarDefinition=id=>avatarCollection.find(a=>a.id===id);
const portraitAvailable=id=>Number.isInteger(id)&&id>=0&&id<18&&(id<10||(Array.isArray(me?.unlockedAvatars)&&me.unlockedAvatars.includes(id)));
const portraitLabel=id=>id===-1?'Фото профиля':avatarDefinition(id)?.name||'Вики '+(id+1);
const chosenPortrait=()=>Number.isInteger((account||devicePerson)?.portrait)?(account||devicePerson).portrait:-1;
function availablePortraitChoices(){return portraits.flatMap((url,id)=>portraitAvailable(id)?[[url,id]]:[])}
function unlockAvatars(notify=true){
 const fresh=avatarCollection.filter(a=>a.goal&&!portraitAvailable(a.id)&&Number(a.count())>=a.goal).map(a=>a.id);
 if(!fresh.length)return false;
 me.unlockedAvatars=[...new Set([...(Array.isArray(me.unlockedAvatars)?me.unlockedAvatars.filter(id=>id>=10&&id<=17):[]),...fresh])];
 if(notify){if(typeof recordRewardNotification==='function')for(const id of fresh)recordRewardNotification('avatar:'+id,'avatar','Открыта аватарка',avatarDefinition(id).name);const owner=me;queueMicrotask(()=>{if(me===owner)message(fresh.length===1?'Открыта аватарка «'+avatarDefinition(fresh[0]).name+'»!':'Открыто новых аватарок: '+fresh.length)})}
 return true;
}
function avatarMotionMarkup(id){
 return Number.isInteger(id)&&id>=14&&id<=17?'<span class="avatarMotion" data-avatar-motion="'+id+'" aria-hidden="true"></span>':'';
}
function avatarMotionForContent(content){
 if(typeof portraits==='undefined')return '';
 for(let id=14;id<=17;id++)if(portraits[id]&&content.includes('src="'+esc(portraits[id])+'"'))return avatarMotionMarkup(id);
 return '';
}
function avatarPreview(id,ring=0){
 return framedAvatar('<img alt="" loading="lazy" decoding="async" src="'+esc(portraits[id])+'">',ring);
}
function portraitStatus(a){
 if(portraitAvailable(a.id))return '<span class="frameWon">'+icon('check')+(chosenPortrait()===a.id?'Выбрана':a.goal?'Получена':'Доступна')+'</span>';
 return '<span class="frameProgress">'+icon('lock')+'<progress aria-label="'+esc(a.name)+'" max="'+a.goal+'" value="'+Math.min(a.goal,Math.max(0,Number(a.count())||0))+'"></progress>'+Math.min(a.goal,Math.max(0,Number(a.count())||0))+' / '+a.goal+'</span>';
}
function avatarGallery(){
 const tiers=[['base','Базовая коллекция','Четыре истории из повседневных дорам. Доступны сразу.'],['quest','Коллекция за задания','Получай редкие портреты за активность на сайте.'],['gold','Премиум-коллекция GOLD','Живые блики на кристаллах, украшениях и одежде.']];
 return '<div class="avatarCollectionHead"><div><h2>Коллекция аватарок</h2><p>12 новых образов · '+avatarCollection.filter(a=>portraitAvailable(a.id)).length+' / 12 открыто</p></div><button class="link" data-avatar-menu>Примерить ›</button></div>'+tiers.map(([tier,title,desc])=>'<section class="avatarTier" data-avatar-tier="'+tier+'"><div class="avatarTierHead"><div><h3>'+title+'</h3><p>'+desc+'</p></div>'+(tier==='gold'?avatarTierBadge():'')+'</div><div class="avatarCollectionGrid frameUnifiedGrid">'+avatarCollection.filter(a=>a.tier===tier).map(a=>'<button class="avatarCollectCard frameCard frameUnifiedCard" data-frame-tier="'+a.tier+'" data-try-avatar="'+a.id+'" aria-haspopup="dialog" aria-pressed="'+(chosenPortrait()===a.id)+'"><span class="frameUnifiedTier">'+({base:'БАЗОВАЯ',quest:'ЗА ЗАДАНИЕ',gold:'✦ GOLD'}[a.tier])+'</span><span class="frameUnifiedArt">'+avatarPreview(a.id)+'</span><b>'+a.name+'</b><span class="frameTask">'+(a.task||'Доступна всем')+'</span>'+portraitStatus(a)+'</button>').join('')+'</div></section>').join('');
}
function avatarDialog(id){
 const a=avatarDefinition(id);if(!a)return;
 const available=portraitAvailable(id),chosen=chosenPortrait()===id;
 show(titleBar('Примерка аватарок')+'<div class="avatarFitting" data-avatar-tier="'+a.tier+'">'+(a.tier==='gold'?avatarTierBadge():'')+'<div class="avatarFittingArt">'+avatarPreview(id,wornFrame())+'</div><h3>'+a.name+'</h3>'+portraitStatus(a)+'<p>'+(a.task?(available?'Награда получена и останется в коллекции.':a.task+'. Аватарка откроется автоматически.'):'Доступна всем зрителям.')+'</p>'+(available?'<button class="primary" data-wear-avatar="'+id+'">'+(chosen?'Готово':'Выбрать аватарку')+'</button>':'<button class="primary" '+a.action+'>'+a.label+'</button>')+'</div><div class="avatarDialogChoices">'+avatarCollection.map(p=>'<button data-try-avatar="'+p.id+'" title="'+esc(p.name)+'" aria-label="'+esc(p.name)+'" aria-pressed="'+(id===p.id)+'">'+avatarPreview(p.id)+(portraitAvailable(p.id)?'':'<span class="avatarChoiceLock">'+icon('lock')+'</span>')+'</button>').join('')+'</div>');
}
function wearPortrait(id){
 if(!portraitAvailable(id)||loginBusy)return false;
 if(!account&&!devicePerson&&!connection()){viewerSettings(0,id);return false}
 if(account){account.portrait=id;saveMe()}
 else{
  const record={name:profileName(),portrait:id};
  if(!persist('_person',record)){message('Не удалось сохранить аватарку.');return false}
  devicePerson=record;saveMe();
 }
 updateViewer();message('Аватарка выбрана');return true;
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if('avatarMenu'in b.dataset)avatarDialog(avatarDefinition(chosenPortrait())?.id||6);
 if('tryAvatar'in b.dataset)avatarDialog(Number(b.dataset.tryAvatar));
 if('wearAvatar'in b.dataset&&wearPortrait(Number(b.dataset.wearAvatar)))modal.close();
});

// The ornament overlays are pre-rendered with a verified alpha channel.
// Never cover the photo with a hardware-composited canvas: some Chromium/Windows
// GPU configurations present transparent low-latency canvas pixels as opaque black.
function initPremiumMotion(){
 if(typeof window==='undefined'||typeof document==='undefined'||!document.body)return;
 const media=window.matchMedia('(prefers-reduced-motion: reduce)'),visible=new Set(),known=new Set();
 const update=el=>{el.toggleAttribute('data-motion-visible',visible.has(el)&&!media.matches&&!document.hidden)};
 let observer=null;
 if(window.IntersectionObserver)observer=new IntersectionObserver(entries=>{
  for(const entry of entries){entry.isIntersecting?visible.add(entry.target):visible.delete(entry.target);update(entry.target)}
 },{rootMargin:'40px',threshold:[0,.01]});
 function add(el){
  if(known.has(el))return;known.add(el);
  if(observer)observer.observe(el);else{visible.add(el);update(el)}
 }
 function scan(node=document.body){
  if(node.nodeType!==1)return;
  if(node.matches?.('span.premiumMotion,span.avatarMotion,span.albumFrameMotion,span.albumShimmer'))add(node);
  node.querySelectorAll?.('span.premiumMotion,span.avatarMotion,span.albumFrameMotion,span.albumShimmer').forEach(add);
 }
 const refresh=()=>known.forEach(update);
 if(window.MutationObserver){
  const mutation=new MutationObserver(records=>{
   for(const record of records)for(const node of record.addedNodes)scan(node);
   for(const el of known)if(!el.isConnected){observer?.unobserve(el);known.delete(el);visible.delete(el)}
  });
  mutation.observe(document.body,{childList:true,subtree:true});
 }
 scan();document.addEventListener('visibilitychange',refresh);media.addEventListener?.('change',refresh);
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initPremiumMotion,{once:true});else initPremiumMotion();
}
