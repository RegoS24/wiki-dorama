'use strict';
let me,tabState=1,guestSnapshot={};
function mergeGuest(){
 if(account||!me)return;
 const other=local('_cinema',null);if(!other)return;
 for(const [key,value] of Object.entries(other)){
  if(key==='history')continue;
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
 if(account)return queueProfile();
 mergeGuest();mergeGuestHistory();
 persist('_cinema',me);rememberGuest();
}
window.addEventListener('storage',e=>{
 if(account||e.key!==localKey+'_cinema')return;
 mergeGuest();mergeGuestHistory();rememberGuest();
 if(page==='profile'&&!modal.open)drawList();
});
const tasks={open:'Открой дораму',like:'Добавь в избранное',chat:'Спроси Вики',quiz:'Пройди дорамометр',gift:'Забери подарок',guess:'Угадай дораму',rate:'Оцени дораму',episode:'Посмотри серию'};
const looks=['По сезону','Зима','Весна','Лето','Осень'];
const decor=['⭐','🔔','🎀','🍬','🧸','💎'];
function startProfile(){
 me={history:{},finished:[],seconds:0,auto:true,xp:0,coins:0,daily:[],cards:[],toys:[],gifts:[],look:0,theme:'auto',...local('_cinema',{})};
 rememberGuest();applyLook();resetDay();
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
function fox(){
 const index=me.look?me.look-1:festival()?0:Math.floor((new Date().getMonth()+1)%12/3)||1;
 return `<span class="mascot" style="--fur:url(assets/season-${index}.webp);animation-delay:-${performance.now()%5400}ms"><img src="assets/season-${index}.webp" alt="Вики"><i class="tail"></i><i class="ear"></i><i class="eyes" style="background-image:url(assets/season-${index+4}.webp)"></i><i class="feeling"></i></span>`;
}
function applyLook(){
 paintTheme();
 document.documentElement.dataset.season=me.look||1+Math.floor((new Date().getMonth()+1)%12/3);
 $('.fox').innerHTML=fox()+'Вики';positionFox();
}
function activities(){
 const d=dayMovie();
 return `<div class="activity"><button data-open="${d.id}"><img src="${art(d)}" alt=""><span><small>Дорама дня</small><b>${esc(d.title)}</b></span></button>
 ${festival()?`<button data-tree>${fox()}<span><small>${esc(prefs.name||'Зимний фестиваль')}</small><b>Игры и подарки ›</b></span></button>`:'<button data-quiz>'+fox()+'Дорамометр ›</button>'}</div>`;
}
function album(){
 return me.cards.length?'<div class="bar people">'+me.cards.map(actorChip).join('')+'</div>':'<small>Выиграй карточку в колесе Вики или обменяй 20 снежинок.</small>';
}
function awards(){
 return [['Киноман',me.finished.length>=1],['Знаток',me.daily.includes('guess')||me.guessed],['Коллекционер',me.cards.length>=5],['Друг Вики',level()>=3],['Дизайнер',me.toys.length===6],['Секрет Вики',me.secret],['Кинокритик',ratings.some(r=>r.mine)],['Адвент',me.gifts.length>=7]].map(([n,ok])=>`<span class="badge ${ok?'won':''}">${ok?'★':'☆'} ${n}</span>`).join('');
}
function profileView(){
 resetDay();
 const list=visible().filter(d=>progress(d).state===tabState).sort(byTime);
 return `<section class="box account">${coverView(me)}${profileHeader()}
 <progress class="level" max="50" value="${me.xp%50}" aria-label="Прогресс уровня"></progress><div class="metrics"><b>${me.finished.length}<small>Серий</small></b><b>${Math.floor(me.seconds/3600)} ч ${Math.floor(me.seconds/60%60)} м<small>В плеере</small></b><b>${me.coins} ❄<small>Снежинок</small></b></div>
 <div class="bar"><button class="secondary" data-theme>${document.documentElement.dataset.theme==='dark'?'☀ Светлая':'☾ Тёмная'} тема</button><button class="link" data-auto-theme>Как в ВК</button><button class="link" data-posts>${personalMode()?'Мои заметки':'Мои публикации'}</button><button class="link" data-look>Образ Вики</button><button class="link" data-tree>Задания</button>${editor?'<button class="primary" data-studio>Студия редактора</button>':''}</div>
 <small>${online?'Каталог подключён':catalogChecked?'Каталог на устройстве · '+labelCount(visible().length):'Подключаюсь к каталогу…'}</small>
 ${!localEdition&&!ownerSite?'<p><a class="link" href="https://regos24.github.io/wiki-dorama/ru/" rel="noreferrer">Версия без облачного сервиса</a></p>':''}
 ${auth.person?'<details><summary>Код для назначения редактором</summary><code>'+auth.person+'</code> <button class="link" data-code>Копировать</button></details>':''}</section>
 ${clubProfile()}${heading('Мои дорамы')}<div class="filters">${statusNames.slice(1).map((n,i)=>`<button data-tab="${i+1}" aria-pressed="${i+1===tabState}">${n}</button>`).join('')}</div>
 ${list.length?rail(list):'<p class="hint">Выбери статус в карточке дорамы. <button data-nav="catalog" class="link">В каталог ›</button></p>'}
 ${heading('Достижения')}<div class="bar">${awards()}</div>${heading('Карточки актёров · '+me.cards.length)}${album()}`;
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
 <div class="bar"><b>❄ <span data-balance>${me.coins}</span></b> · Дружба ур. ${level()}<button data-look class="link">Гардероб</button></div>
 ${festival()?`${musicButton()}<div class="firBox"><img src="assets/tree.webp" alt="Моя ёлка">${me.toys.map(i=>`<span style="left:${[50,40,59,32,49,66][i]}%;top:${[14,38,38,64,64,64][i]}%">${decor[i]}</span>`).join('')}</div>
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
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const a=b.dataset;
 if('theme'in a){me.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';paintTheme();saveMe();if(page==='profile')drawList()}
 if(a.tab){tabState=+a.tab;drawList()}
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

