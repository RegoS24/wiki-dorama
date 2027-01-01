'use strict';
const cards=[
 ['assets/winter.webp','Дорама-метр','','15 вопросов · новый набор каждый раз','Начать подбор','data-quiz'],
 ['holiday-2','На связи','Вики','Подберу дораму под настроение','Спросить Вики','data-viki'],
 ['holiday-0','Подарок','под ёлкой','Каждый день новая дорама и пожелание','Открыть подарок','data-present'],
 ['holiday-1','Миры','фэнтези','Магия и любовь за стенами дворца','К подборке','data-nav="magic"']
];
const winterIds=[1,2,6,11,50,5,7,130,61,86,129,148];
function winterPicks(){
 const byId=new Map(dramas.filter(d=>d&&!d.hidden).map(d=>[d.id,d]));
 const winter=collections.find(c=>c.key==='winter');
 const ordered=[...new Set([...winterIds,...(winter?.ids||[])])];
 return ordered.map(id=>byId.get(id)).filter(Boolean).slice(0,6);
}
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let current=0,paused=motion.matches,snow=!motion.matches,autoTimer,clockTimer,heroWarmTimer;
const earned=new Set();
const quests=[
 ['gift','Открой подарок дня','data-present'],
 ['chat','Задай Вики вопрос','data-viki'],
 ['like','Добавь дораму в избранное','data-nav="winter"'],
 ['quiz','Пройди дорамометр','data-quiz']
];
function season(date){return date.getFullYear()+(date.getMonth()>=6?1:0)}
function holidayKey(){return localKey+'_winter_'+season(new Date())}
function storeHoliday(){
 if(account){queueProfile();return}
 try{localStorage.setItem(holidayKey(),JSON.stringify({snow,paused,earned:[...earned]}))}catch{}
}
function earn(key){
 quest(key);
 if(earned.has(key))return;
 earned.add(key);storeHoliday();updateTree();
}
function updateTree(){
 const el=$('#treeCount');if(!el)return;
 const count=typeof treeOrnaments==='function'&&me?treeOrnaments().length:0;
 el.textContent=count===6?'Ёлка украшена!':count+' из 6 игрушек';
}
function countdown(now){
 const diff=new Date(now.getFullYear()+1,0,1)-now;
 const pad=n=>String(Math.floor(n)).padStart(2,'0');
 return now.getMonth()===0&&now.getDate()<=8?'С Новым годом!':Math.floor(diff/86400000)+' д '+pad(diff/3600000%24)+':'+pad(diff/60000%60)+':'+pad(diff/1000%60);
}
function seriesNoun(n){return n%10===1&&n%100!==11?'серия':[2,3,4].includes(n%10)&&![12,13,14].includes(n%100)?'серии':'серий'}
function holidayHome(){
 clearTimeout(autoTimer);clearTimeout(heroWarmTimer);clearInterval(clockTimer);
 try{
  const data=account?null:JSON.parse(localStorage.getItem(holidayKey()));
  if(data){paused=data.paused??paused;snow=data.snow??snow;quests.forEach(([k])=>{if(data.earned?.includes(k))earned.add(k)})}
 }catch{}
 
 const greeting=festival()?`<aside class="newYearWelcome heroHomeGreeting" aria-label="Новогоднее оформление">
 <div class="newYearMessage"><span class="newYearEyebrow">✦ &nbsp; Зимние каникулы</span><strong>Новогодняя сказка</strong><small>Уютные вечера и любимые дорамы</small></div>
 <button class="newYearFestival" data-tree><span aria-hidden="true">❄</span> Зимний фестиваль <span aria-hidden="true">›</span></button>
 </aside>`:'';
 return greeting+`<section class="hero heroCinema" aria-roledescription="карусель" aria-label="Рекомендуем">
 ${cards.map(([img,line,accent,desc,action,attr,id],i)=>{
 const d=movie(id),blurb=d?.plotAvailable===false?'Описание сюжета пока отсутствует.':d?.plot||(id?'':'Вики выберет историю под твоё настроение. Ответь на 15 вопросов из большого меняющегося набора.');
 return `<div class="slide ${d?'heroPoster':'heroLandscape'}" aria-hidden="${i!==current}" ${i!==current?'inert':''}>
 <img class="keyArt" alt="" decoding="async" referrerpolicy="no-referrer" ${d?'data-poster-id="'+d.id+'"':''} fetchpriority="${i===current?'high':'low'}" ${i===current?'src':'data-hero-src'}="${esc(img)}">
 <div class="slideCopy">
 <small class="tag">${icon('glint')}${d?(festival()?'Зимний выбор':'В центре внимания'):'Выбор Вики'}</small>
 <h1 class="${line.length>23?'longTitle':''}">${line}</h1>
 <div class="filmFacts">${d?[d.year,d.country,d.count?d.count+' '+seriesNoun(d.count):'',d.genre].filter(Boolean).map(x=>'<span>'+esc(x)+'</span>').join(''):desc}</div>
 <p>${esc(blurb)}</p>
 <div class="bar"><button class="primary" ${attr}>${icon(!id?'glint':d?.videos?.length?'play':'info')}${id&&!d?.videos?.length?'Подробнее':action}</button>
 ${d?`<button class="glass favHero" data-like="${d.id}">${icon('heart')}</button>`:'<button class="glass" data-lucky>Мне повезёт</button>'}</div>
 </div></div>`}).join('')}
 <div class="flakes" aria-hidden="true" ${snow?'':'hidden'}>${Array.from({length:12},(_,i)=>`<i style="left:${i*37%100}%;width:${i%3+2}px;animation-duration:${6+i%7}s;animation-delay:-${(i*5.79)%13}s"></i>`).join('')}</div>
 <button class="frost" data-snow aria-label="Снег" title="Включить или выключить снег" aria-pressed="${snow}">${icon('snow')}</button>
 <div class="controls"><button data-move="-1" aria-label="Предыдущая карточка">${icon('prev')}</button>
 ${cards.map((c,i)=>`<button data-index="${i}" aria-label="${c[1]} ${c[2]}" aria-pressed="${current===i}"><picture><source media="(min-width:691px)" srcset="${esc(c[0])}"><img alt="" decoding="async" fetchpriority="low"></picture></button>`).join('')}
 <button data-move="1" aria-label="Следующая карточка">${icon('prev')}</button><button data-pause></button></div>
 </section>
 <div class="festive">
 <div><img src="assets/clock.webp" alt=""><span><b>До Нового года</b><small id="ticks"></small></span></div>
 <button data-present><img src="assets/gift.webp" alt=""><span><b>Подарок дня</b><small>От Вики</small></span></button>
 <button data-globe><img src="assets/globe.webp" alt=""><span><b>Снежный шар</b><small>Предсказание</small></span></button>
 <button data-tree><img src="assets/winter-tree-bare.webp" alt=""><span><b>Моя ёлка</b><small id="treeCount"></small></span></button>
 </div>
`;
}
function winterHeading(){
 return `<div class="row winterRow"><h2>${icon('snow')}Зимняя подборка</h2><button class="mix" data-mix aria-label="Сменить дорамы" title="Сменить дорамы"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h3c4 0 8 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3"/></svg></button><button data-nav="winter">Все</button></div>`;
}
// Only the active slide is fetched eagerly on mobile; prepare the next one
// after the initial paint so carousel artwork cannot compete with the visible hero.
// Preserve the actual artwork: never stretch a portrait over the landscape hero.
// Derive the background from the exact same successfully loaded source. A custom
// wide cover remains a full-width image, whereas a poster is shown in its entirety.
function paintHeroArtwork(slide,img){
 if(!slide||!img?.naturalWidth||!img.naturalHeight)return;
 const panoramic=img.naturalWidth/img.naturalHeight>=1.35;
 slide.classList.toggle('heroLandscape',panoramic);
 slide.classList.toggle('heroPoster',!panoramic);
 const source=img.currentSrc||img.src;
 if(source)slide.style.setProperty('--hero-image',`url(${JSON.stringify(source)})`);
}
function bindHeroArtwork(slide){
 const img=slide?.querySelector('.keyArt');if(!img)return;
 img.addEventListener('load',()=>paintHeroArtwork(slide,img));
 if(img.complete&&img.naturalWidth)paintHeroArtwork(slide,img);
}
function loadHeroArt(slide,priority='high'){
 const img=slide?.querySelector('.keyArt');
 if(!img)return;
 if(priority==='high')img.fetchPriority='high';
 if(img.dataset.heroSrc){img.fetchPriority=priority;img.src=img.dataset.heroSrc;delete img.dataset.heroSrc}
}
function schedule(){
 clearTimeout(autoTimer);clearTimeout(heroWarmTimer);
 if(!paused&&page==='home'){
  heroWarmTimer=setTimeout(()=>{
   const hero=$('.hero');
   if(document.hidden||modal.open||!hero||hero.getBoundingClientRect().bottom<0)return;
   const next=(current+1)%cards.length;loadHeroArt(hero.querySelectorAll('.slide')[next],'low');
  },1500);
  autoTimer=setTimeout(()=>{
  const hero=$('.hero');
  if(!hero)return;
  if(document.hidden||modal.open||hero.querySelector('.slide :focus-visible')||(matchMedia('(hover:hover)').matches&&hero.matches(':hover'))||hero.getBoundingClientRect().bottom<0)schedule();
  else changeCard(current+1);
  },9000);
 }
}
function changeCard(next){
 current=(cards.length+next)%cards.length;
 document.querySelectorAll('.slide').forEach((el,i)=>{
  if(i===current)loadHeroArt(el);
  else{const img=el.querySelector('.keyArt');if(img)img.fetchPriority='low'}
  el.inert=i!==current;el.setAttribute('aria-hidden',i!==current);
  $('[data-index="'+i+'"]').setAttribute('aria-pressed',i===current);
 });
 schedule();
}
function playButton(){
 const b=$('[data-pause]');
 b.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor">'+(paused?'<path d="M7 4v16l13-8Z"/>':'<path d="M6 4h4v16H6zm8 0h4v16h-4z"/>')+'</svg>';
 b.setAttribute('aria-label',paused?'Включить автосмену':'Остановить автосмену');
}
function mountHoliday(){
 function tick(){
  const el=$('#ticks');if(!el){clearInterval(clockTimer);return}
  const now=new Date(Date.now()+10800000);
  const left=Date.UTC(now.getUTCFullYear()+1,0,1)-now;
  const pad=x=>String(Math.floor(x)).padStart(2,'0');
  el.textContent=now.getUTCMonth()===0?'С Новым годом!':Math.floor(left/86400000)+' д '+pad(left/3600000%24)+':'+pad(left/60000%60)+':'+pad(left/1000%60);
  el.previousElementSibling.textContent=now.getUTCMonth()===0?now.getUTCFullYear():'До Нового года';
 }
 tick();clockTimer=setInterval(tick,1000);updateTree();playButton();schedule();
 const hero=$('.hero');hero.querySelectorAll('.slide').forEach(bindHeroArtwork);let touch;
 hero.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null};
 hero.ontouchend=e=>{
  if(!touch)return;
  const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
  if(Math.abs(dx)>Math.max(45,Math.abs(dy)*1.5))changeCard(current+Math.sign(-dx));
  touch=null;
 };
 hero.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();changeCard(current+(e.key==='ArrowRight'?1:-1));$('[data-index="'+current+'"]').focus({preventScroll:true});
 };
}
function smallPick(d,fromChat=false){
 return `<div class="suggestion"><button data-open="${d.id}" ${fromChat?"data-from-chat":""}><img data-poster-id="${d.id}" decoding="async" loading="lazy" referrerpolicy="no-referrer" src="${esc(art(d))}" alt=""><span><b>${escapeText(d.title)}</b><small>${d.year} · ${escapeText(d.genre)}</small></span></button><button class="circle" data-like="${d.id}">${icon('heart')}</button></div>`;
}
function present(){
 resetDay();const profile=me,dayKey=today();earn('gift');
 const giftDate=new Date(today()+'T12:00Z'),day=dayNumber();emotion('✦');
 const wishes=['Пусть случайная встреча окажется началом хорошей истории.','Пусть сегодня кто-нибудь скажет именно те слова, которых тебе так хотелось услышать.','Желаю тебе вечера без спешки, с горячим чаем и любимыми героями.','Пусть в новом году будет больше поводов смеяться до слёз.','Пусть твоя мечта сбудется ещё до финальных титров.','Желаю тебе найти своё место силы и людей, с которыми там тепло.','Пусть одна хорошая новость потянет за собой целую гирлянду!'];
 const pick=dayMovie();
 show(`<div class="surprise"><img src="assets/viki-1.webp" alt="Вики с подарком"><h2 id="modal-title" tabindex="-1">Подарок на ${giftDate.toLocaleDateString('ru',{day:'numeric',month:'long'})}</h2><p>${wishes[day%wishes.length]}</p>${smallPick(pick)}<div data-gift-album aria-live="polite"></div><small>Новый подарок откроется в полночь по Москве</small><button class="link" data-tree>К моей ёлке</button></div>`);
 refreshHearts();const place=modal.querySelector('[data-gift-album]');albumDailyGift().then(card=>{if(me!==profile||today()!==dayKey||!place?.isConnected)return;if(card)place.innerHTML='<div class="giftAlbum">'+albumTile(card,true,true)+'<b>Карточка из подарка дня!</b></div>';else if(profile.albumGift?.pending)place.innerHTML='<small>Фото подарочной карточки временно недоступно. Открой подарок ещё раз позже.</small>'}).catch(()=>{});
}
const forecasts=[
 ['На этой неделе старый друг напомнит о себе. А может, написать первым?','family'],
 ['Жди неожиданного поворота. Самое интересное начнётся после слов «у меня есть идея».','twists'],
 ['У обыкновенного вторника есть все шансы превратиться в сказку.','magic'],
 ['Кто-то вспомнит вашу первую встречу и улыбнётся.','school'],
 ['Впереди маленькое путешествие. Захвати с собой человека, который любит море.','summer'],
 ['Один смелый шаг подарит тебе второй шанс.','time'],
 ['В этом сезоне главный герой романтической истории — ты!','romcom']
];
let fortune=-1;
function globe(){
 fortune=(fortune+1+Math.floor(Math.random()*(forecasts.length-(fortune<0?0:1))))%forecasts.length;
 const [line,key]=forecasts[fortune],c=collections.find(c=>c.key===key)||{title:'Все дорамы'};
 show(`<div class="surprise"><img class="shake" src="assets/globe.webp" alt=""><h2 id="modal-title" tabindex="-1">Снежный шар Вики</h2><p>${line}</p><button class="primary" data-globe>Встряхнуть ещё</button><button class="link" data-nav="${key}">Подборка «${c.title}»</button></div>`);
}
function tree(){
 const full=earned.size===quests.length;
 show(`<div class="surprise"><img class="fir" style="filter:saturate(${.25+earned.size*.25}) brightness(${.68+earned.size*.11})" src="assets/winter-tree-bare.webp" alt="">
 <h2 tabindex="-1" id="modal-title">${full?'Ёлка сияет!':'Зажги огни на ёлке'}</h2><p>${full?'Все задания выполнены. Вики приготовила тебе сюрприз!':'Каждое задание зажигает один огонёк.'}</p>
 ${full?'<button class="primary" data-bonus>Сюрприз от Вики</button>':''}
 <div class="quests">${quests.map(([k,t,attr])=>`<button ${attr} class="${earned.has(k)?'lit':''}">${icon('star')}${t}<span>${earned.has(k)?'✓':'›'}</span></button>`).join('')}</div></div>`);
}
function bonus(){
 const pool=visible().filter(d=>!saved.has(d.id));
 const pick=(pool.length?pool:visible())[Math.floor(Math.random()*(pool.length||visible().length))];
 show(`<div class="surprise"><img src="assets/viki-3.webp" alt=""><h2 id="modal-title" tabindex="-1">Тайный кинозал</h2><p>Попкорн готов! На этот сеанс я выбрала «${escapeText(pick.title)}». ${escapeText(pick.why)}</p>${smallPick(pick)}<button class="link" data-bonus>Другой билет</button></div>`);refreshHearts();
}

// The helper only uses the current catalogue. No queries leave the browser.
const genreTerms=[
 [/романти|любов|любви|ромком|романтич/,'Романтика'],[/смешн|комеди|посме|весел|ромком/,'Комедия'],
 [/триллер|страш|напряж|жутк/,'Триллер'],[/детектив|расслед|загад/,'Детектив'],
 [/фэнт|фент|магич|маги[яю]|волшеб/,'Фэнтези'],[/историч|дворц/,'Исторический'],
 [/мелодрам/,'Мелодрама'],[/фантаст/,'Фантастика'],[/спорт/,'Спорт'],[/кримин/,'Криминал'],
 [/семейн/,'Семейная'],[/боеви|экшен/,'Боевик'],[/мистик/,'Мистика'],[/повседнев/,'Повседневность'],
 [/медицин|врач|доктор/,'Медицина'],[/ужас|хоррор/,'Ужасы'],[/музык/,'Музыка'],[/сатир/,'Сатира'],[/политик/,'Политика'],
 [/молодеж/,'Молодёжный'],[/приключ/,'Приключения'],[/(^|\s)драм[аыуеой]*(\s|$)/,'Драма']
];
const countryTerms=[[/коре/,'Южная Корея'],[/япон/,'Япония'],[/кита/,'Китай'],[/таиланд|тайск/,'Таиланд'],[/тайван/,'Тайвань']];
function recommend(query){
 const q=query.toLowerCase().replace(/ё/g,'е'),flat=norm(q);
 if(!flat)return [];
 if(/по моему вкусу|мои предпочтения/.test(q)&&typeof suggest==='function')return suggest();
 const exact=dramas.filter(d=>!d.hidden&&[d.title,d.original,d.alias].some(v=>v&&norm(v)===flat));
 if(exact.length)return exact;
 const mentioned=dramas.filter(d=>[d.title,d.original].some(v=>v&&norm(v).length>=6&&flat.includes(norm(v))));
 if(mentioned.length)return mentioned;
 const f=baseState();
 f.genres=genreTerms.filter(([re])=>re.test(q)).map(t=>t[1]);
 f.countries=countryTerms.filter(([re])=>re.test(q)).map(t=>t[1]);
 const year=q.match(/(?:19|20)\d{2}/)?.[0];
 if(year)f.from=f.to=year;
 const actor=dramas.flatMap(d=>d.cast.split(', ')).find(name=>norm(name).length>3&&flat.includes(norm(name)));
 if(actor)f.q=actor;
 const list=[[/зим|новогод|снег|снеж|рождеств/,'winter'],[/плак|груст|слез/,'tears'],[/школ/,'school'],[/уют|тепл|добры/,'family'],[/выжив/,'danger'],[/летн|мор[ея]/,'summer'],[/месть|отомст/,'revenge'],[/времен/,'time']].find(([re])=>re.test(q));
 const source=list?(collections.find(c=>c.key===list[1])?.ids.map(i=>dramas[i-1])||dramas):dramas;
 if(/новин|свеж|новы[ехй]/.test(q))f.sort='new';
 if(!list&&!actor&&!f.genres.length&&!f.countries.length&&!year&&f.sort==='default'){
  const direct=filterTitles({...f,q},dramas,saved);
  if(direct.length)return direct;
  if(!/на вечер|что (бы )?посмотр|сюрприз|что угодно|случайн|посоветуй дораму$|подбери дораму$/.test(q))return [];
  const shuffled=dramas.filter(d=>!saved.has(d.id));
  for(let i=shuffled.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
  }
  return shuffled.length?shuffled:dramas;
 }
 return filterTitles(f,source,saved);
}
let conversation=[],matches=[],pointer=0;
function reply(text){
 const q=norm(text);
 if(typeof festival==='function'&&!festival()&&/^(привет|приветвики|вики|здравствуй|ктоты|помощь|чтотыумеешь)$/.test(q))return {line:'Я Вики. Могу подобрать дораму по жанру, стране, актёрам и году.',tips:['Где видео?','Как искать?','Избранное']};
 if(/^(еще|ещеварианты|дальше|другие|другойвариант)$/.test(q)&&pointer>=matches.length)
  return {line:'Мы уже посмотрели все варианты. Как насчёт другого жанра?',tips:['Хочу комедию','Зимнее','На вечер']};
 if(!dramas.some(d=>norm(d.title)===q||norm(d.original)===q)&&/^(привет|приветвики|вики|здравствуй|ктоты|помощь|чтотыумеешь|помоги)/.test(q))
  return {line:'Я Вики, хранительница Wiki Dorama! Могу искать по названию, актёру, стране, жанру и году. Ещё я знаю, где найти видео и как зажечь ёлку.',tips:['Где видео?','Как искать?','Моя ёлка','Избранное']};
 if(q.includes('спасибо'))return {line:'Всегда пожалуйста! Удачного просмотра.'};
 if(/избран|сохранить|сердеч/.test(q))return {line:'Нажми сердечко на обложке. Твои дорамы соберутся в разделе «Избранное». Сейчас там '+labelCount(saved.size)+'.',action:['favorites','Избранное']};
 if(/видео|гдесмотреть|серии|включить|озвуч|субтит|кодик|kodik/.test(q)){
  const videos=dramas.filter(d=>!d.hidden&&d.videos?.length);
  return {line:'Открой дораму и раздел «Серии и перевод». Если серия доступна, выбирай озвучку или субтитры, затем студию. Серии из VK Видео и Kodik появляются только при наличии ссылок.',ids:videos.slice(0,3).map(d=>d.id)};
 }
 if(/фильтр|какискать|гдепоиск|какнайти/.test(q))return {line:'В каталоге нажми «Фильтры» и выбери страну, жанры и годы. Название или имя актёра введи в строку поиска.',action:['search','К поиску']};
 if(typeof festival==='function'&&!festival()&&/елк|огоньк|подар/.test(q))return {line:'Праздничные игры доступны с 1 декабря по 8 января. А пока подберём дораму?',action:['quiz','Дорама-метр']};
 if(/елк|огоньк|задани/.test(q))return {line:'Открой подарок, задай мне вопрос, сохрани дораму и пройди тест. За все четыре огонька откроется тайный кинозал.',action:['tree','Моя ёлка']};
 if(/подар/.test(q))return {line:'Под ёлкой каждый день новая дорама с пожеланием. Открываем?',action:['present','Открыть подарок']};
 if(/^(новинки|чтодобавили|100новых|новыедорамы)$/.test(q))return {line:'Собрала все сто новых дорам в одном месте. Выбирай страну и жанр в фильтрах.',action:['new100','Посмотреть все 100']};
 if(/подборк/.test(q))return {line:'Я собрала истории по настроению. Моя любимая подборка — «Первый снег».',action:['collections','Все подборки']};
 if(/тест|дорамометр/.test(q))return {line:'Ответь на 15 разных вопросов, и Дорама-метр подберёт дорамы на вечер.',action:['quiz','Пройти тест']};
 if(!/^(еще|ещеварианты|дальше|другие|другойвариант)$/.test(q)){
  matches=recommend(text).filter(d=>!d.hidden);pointer=0;
 }
 if(!matches.length)return {line:'Такого совпадения я не нашла. Попробуй короткий запрос, например «Китай фэнтези», «Ли Мин Хо» или «зимнее».',action:['search','Открыть поиск']};
 const chunk=matches.slice(pointer,pointer+3);pointer+=chunk.length;
 return {line:matches.length===1?(chunk[0].plotAvailable===false?'Описание сюжета пока отсутствует.':chunk[0].plot):'Мой выбор для тебя. Нажми на название, чтобы узнать сюжет.',ids:chunk.map(d=>d.id),tips:pointer<matches.length?['Ещё','На вечер','Помощь']:['Зимнее','На вечер','Помощь']};
}
function chat(){vikiChat()}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const a=b.dataset;
 if((a.nav||a.set)&&modal.open&&modal.contains(b))modal.close();
 if('viki' in a)chat();
 else if('present' in a)present();
 else if('globe' in a)globe();
 else if("tree" in a)gameRoom();
 else if('bonus' in a)bonus();
 else if('mix' in a){winterIds.unshift(...winterIds.splice(-2));drawList()}
 else if('snow' in a){snow=!snow;$('.flakes').hidden=!snow;b.setAttribute('aria-pressed',snow);storeHoliday()}
 else if('move' in a)changeCard(current+Number(a.move));
 else if('index' in a)changeCard(+a.index);
 else if('pause' in a){paused=!paused;playButton();storeHoliday();schedule()}
});
