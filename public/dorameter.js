'use strict';
// Each run chooses one of four distinct prompts from every dimension.
// Scores are derived from existing programme metadata, never invented reviews.
const dmOption=(label,detail,test)=>({label,detail,test});
const dmGenre=(...words)=>d=>words.some(w=>String(d.genre||'').toLowerCase().includes(w))?1:0;
const dmPlot=(...words)=>d=>words.some(w=>String(d.plot||'').toLowerCase().includes(w))?1:0;
const dmAny=(...rules)=>(d,c)=>Math.max(...rules.map(f=>f(d,c)));
const dmCountry=(...words)=>d=>words.some(w=>String(d.country||'').toLowerCase().includes(w))?1:0;
const dmCount=(lo,hi)=>d=>Number(d.count)>=lo&&Number(d.count)<=hi?1:0;
const dmYear=(lo,hi)=>d=>Number(d.year)>=lo&&Number(d.year)<=hi?1:0;
const dmNovel=(d,c)=>c.history?.[d.id]?.state?0:1;
const dmLoved=(d,c)=>c.saved?.has(d.id)?1:0;
const dmStarted=(d,c)=>c.history?.[d.id]?.state===1?1:0;
const dmFinished=(d,c)=>c.history?.[d.id]?.state===3?1:0;
const dmGenreText=(...words)=>dmAny(dmGenre(...words),dmPlot(...words));
const dmGroup=(id,tag,weight,art,prompts,options)=>({id,tag,weight,art,prompts,options});
const dorometerBank=[
 dmGroup('mood','Настроение',5,'heart',[
  'Какое чувство хочется унести с собой после титров?','Представь идеальный вечер. Как он должен ощущаться?','Что сейчас больше всего не хватает твоему настроению?','Если бы сегодняшний день был фильмом, какой тон подошёл бы финалу?'],[
  dmOption('Романтика','Тепло и бабочки',dmGenre('романт','мелодрам')),
  dmOption('Комедия','От души посмеяться',dmGenre('комед')),
  dmOption('Драма','Сильные чувства',dmGenre('драм','мелодрам')),
  dmOption('Триллер','Загадки и напряжение',dmGenre('триллер','детектив','мистик','криминал','ужас'))]),
 dmGroup('world','Мир истории',4,'world',[
  'В какой мир хочется ненадолго сбежать?','Выбери место, где мог бы начаться сюжет.','Какую атмосферу хочется увидеть на экране?','Какая дверь в другую реальность выглядит заманчивее?'],[
  dmOption('Наше время','Город, обычная жизнь',dmGenreText('повседнев','офис','город','современ')),
  dmOption('Дворец и прошлое','История и костюмы',dmGenre('истор','воен')),
  dmOption('Магический мир','Необычные способности и легенды',dmGenre('фэнтез','фантаст','мистик')),
  dmOption('Непростая реальность','Расследования и тайны',dmGenre('детектив','криминал','триллер'))]),
 dmGroup('tempo','Темп',4,'speed',[
  'С какой скоростью должен развиваться сюжет?','Ты включаешь первую серию. Какой ритм тебе ближе?','Насколько быстро хочется погрузиться в историю?','Как провести ближайший час перед экраном?'],[
  dmOption('Без спешки','Уютная повседневность',dmGenre('повседнев','семейн','мелодрам')),
  dmOption('Легко и смешно','Динамика без лишнего напряжения',dmGenre('комед','молодёж','спорт')),
  dmOption('На одном дыхании','Триллер и приключения',dmGenre('триллер','боевик','приключен','криминал')),
  dmOption('С паузами для размышлений','Драма и сложные решения',dmGenre('драм','психолог','истор'))]),
 dmGroup('genre','Жанр',5,'film',[
  'Какой жанр выбираешь первым сегодня?','Какой полкой кинотеки ты бы заинтересовался?','Что должно быть в центре сценария?','Какой постер первым привлёк бы твой взгляд?'],[
  dmOption('Любовь и комедия','Романтические истории',dmGenre('романт','комед')),
  dmOption('Детектив и триллер','Загадки и расследования',dmGenre('детектив','триллер','криминал')),
  dmOption('Фэнтези и приключения','Магия и новые миры',dmGenre('фэнтез','приключен','фантаст')),
  dmOption('Драма и семья','Жизнь, характеры и эмоции',dmGenre('драм','семейн','мелодрам'))]),
 dmGroup('love','Отношения',3,'ribbon',[
  'Какую историю отношений тебе было бы интересно смотреть?','Что важнее всего между героями?','Какая эмоциональная связь лучше цепляет?','Выбери, за какой союз героев хочется болеть.'],[
  dmOption('Любовная линия','Чувства в центре истории',dmGenre('романт','мелодрам')),
  dmOption('Дружба и команда','Друзья, коллеги, союзники',dmGenreText('друж','команд','спорт','семейн')),
  dmOption('Семья и близкие','Непростые связи поколений',dmGenre('семейн','драм')),
  dmOption('Любовь необязательна','Сюжет важнее романа',dmGenre('детектив','триллер','криминал','боевик'))]),
 dmGroup('stakes','Ставки',3,'key',[
  'Вокруг какого конфликта должен строиться сюжет?','Какой поворот истории сильнее всего зацепит?','Какое испытание героя заставит досмотреть серию?','Что интереснее всего в сюжете: мечта, риск или тайна?'],[
  dmOption('Личная мечта','Учёба, карьера, спорт',dmGenreText('спорт','молодёж','музык','карьер','мечт')),
  dmOption('Большая тайна','Преступление или загадка',dmGenre('детектив','мистик','криминал','триллер')),
  dmOption('Чувства и выбор','Отношения и жизненные решения',dmGenre('романт','драм','мелодрам')),
  dmOption('Невероятное событие','Фантастика или приключение',dmGenre('фэнтез','фантаст','приключен'))]),
 dmGroup('hero','Герои',3,'person',[
  'За каким главным героем хочется наблюдать?','В чьей истории ты бы провёл вечер?','Какая профессия или роль героя интереснее?','Какой персонаж легче всего удержит твоё внимание?'],[
  dmOption('Тот, кто строит новую жизнь','Повседневность, молодость',dmGenreText('молодёж','повседнев','школ','студент')),
  dmOption('Специалист своего дела','Врачи, юристы, спортсмены',dmGenreText('медицин','спорт','врач','адвокат','юрист')),
  dmOption('Тот, кто раскрывает тайны','Следователь, детектив',dmGenre('детектив','криминал')),
  dmOption('Герой из другого мира','Магия, история, приключения',dmGenre('фэнтез','истор','фантаст'))]),
 dmGroup('emotion','Эмоциональная глубина',4,'moon',[
  'Какую эмоциональную нагрузку ты готов принять?','Много ли драматизма хочется сегодня?','Какие эмоции точно не испортят вечер?','Представь финал серии: что допустимо почувствовать?'],[
  dmOption('Только лёгкость','Комедия и тёплая повседневность',dmGenre('комед','повседнев')),
  dmOption('Немного грусти','Мелодрама и романтика',dmGenre('мелодрам','романт')),
  dmOption('Сильные чувства','Драма, переживания, семья',dmGenre('драм','семейн')),
  dmOption('Максимум напряжения','Мистика, триллер и детектив',dmGenre('триллер','ужас','детектив','мистик'))]),
 dmGroup('country','Страна',5,'compass',[
  'В какую страну отправляемся сегодня?','Чья киноиндустрия ближе твоему настроению?','Какой язык и культурный мир хочется услышать?','Где должен разворачиваться сегодняшний киновечер?'],[
  dmOption('Южная Корея','K-drama',dmCountry('корея')),
  dmOption('Китай и Тайвань','C-drama и тайваньские сериалы',dmCountry('китай','тайван')),
  dmOption('Япония','J-drama',dmCountry('япони')),
  dmOption('Таиланд и другие страны','Лакорны и другие азиатские истории',dmCountry('таиланд','филиппин','вьетнам','индоне','малайз','сингапур'))]),
 dmGroup('length','Длительность',4,'clock',[
  'Сколько серий хочется до финала?','Сколько времени ты готов уделить новой истории?','Ищешь короткий марафон или долгую компанию?','Какой объём сериала лучше впишется в твои планы?'],[
  dmOption('До 8 серий','Короткая история',dmCount(1,8)),
  dmOption('9–16 серий','Классический сезон',dmCount(9,16)),
  dmOption('17–30 серий','Больше времени с героями',dmCount(17,30)),
  dmOption('Больше 30 серий','Долгий сериал',dmCount(31,9999))]),
 dmGroup('era','Эпоха выпуска',3,'calendar',[
  'Дорама какого времени выпуска тебе интересна?','Откроем недавнюю премьеру или проверенную классику?','В какой период кино хочется заглянуть?','Какой год выпуска привлёк бы тебя в каталоге?'],[
  dmOption('Совсем свежая','2024 и новее',dmYear(2024,2100)),
  dmOption('Недавние хиты','2019–2023',dmYear(2019,2023)),
  dmOption('Проверенные временем','2010–2018',dmYear(2010,2018)),
  dmOption('Настоящая классика','До 2010 года',dmYear(1900,2009))]),
 dmGroup('theme','Тема истории',3,'book',[
  'О чём должен быть сюжет, помимо основного жанра?','Какая тема сегодня отзывается больше остальных?','Какой мир повседневных занятий покажется интересным?','Выбери тему, о которой хотелось бы узнать через дораму.'],[
  dmOption('Школа и молодость','Учёба, взросление',dmGenreText('молодёж','школ','студент','университет')),
  dmOption('Работа и мечта','Карьера, профессия, творчество',dmGenreText('офис','карьер','музык','медицин','спорт')),
  dmOption('Дом и близкие','Семейные и бытовые истории',dmGenre('семейн','повседнев')),
  dmOption('Власть и история','Политика, прошлое и большие события',dmGenreText('истор','политик','дворец','королев','воен'))]),
 dmGroup('mystery','Необычность сюжета',3,'spark',[
  'Насколько необычным должен быть мир истории?','Что бы ты добавил в сценарий одним движением?','Какой элемент отличит эту дораму от вчерашней?','Что удивит тебя сильнее всего?'],[
  dmOption('Реальная жизнь','Без мистики, истории людей',dmGenre('повседнев','семейн','романт','медицин')),
  dmOption('Магия и легенды','Сверхъестественное и фэнтези',dmGenre('фэнтез','мистик')),
  dmOption('Технологии и фантастика','Фантастические события',dmGenre('фантаст')),
  dmOption('Тайны и криминал','Интеллектуальное расследование',dmGenre('детектив','криминал','триллер'))]),
 dmGroup('novel','Открытия',4,'diamond',[
  'Хочется открыть новую историю или вернуться к знакомой?','Как использовать твою историю просмотров?','Каких дорам в личной подборке должно быть больше?','Дай Дорамометру подсказку о том, что ты уже смотрел.'],[
  dmOption('Только незнакомые','Без отмеченных просмотров',dmNovel),
  dmOption('Из избранного','То, что уже понравилось',dmLoved),
  dmOption('Продолжить начатое','Найти сериал в процессе',dmStarted),
  dmOption('Пересмотреть любимое','Уже завершённые истории',dmFinished)]),
 dmGroup('watch','На сегодня',3,'ticket',[
  'Что важно при выборе именно сегодня?','Что должно быть удобно в следующем просмотре?','Какой результат хочется получить от Дорамометра?','Что в первую очередь покажем в финальной подборке?'],[
  dmOption('Серии уже в каталоге','Указанные доступные видео',d=>Array.isArray(d.videos)&&d.videos.length>0?1:0),
  dmOption('Есть описание сюжета','Можно заранее понять историю',d=>d.plotAvailable!==false&&String(d.plot||'').trim().length>20?1:0),
  dmOption('Мини-сериал','Меньше времени на просмотр',dmCount(1,10)),
  dmOption('Новинки каталога','Более свежие дорамы',dmYear(2023,2100))])
];
function dmShuffle(items,random=Math.random){
 const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;
}
function makeDorometerSession(previous=[],random=Math.random){
 const seen=new Set(previous);
 const questions=dorometerBank.map(g=>{
  const variants=g.prompts.map((prompt,i)=>({id:g.id+'-'+i,prompt,variant:i}));
  const prior=variants.find(x=>seen.has(x.id));
  const fresh=variants.filter(x=>!seen.has(x.id)&&(!prior||dmPhotoVariant(g.id,x.variant)!==dmPhotoVariant(g.id,prior.variant)));
  const q=(fresh.length?fresh:variants)[Math.floor(random()*(fresh.length||variants.length))];
  return {...g,...q,options:dmShuffle(g.options,random)};
 });
 return [questions[0],...dmShuffle(questions.slice(1),random)];
}
function rankDorometer(source,questions,answers,context={},random=Math.random){
 const used=questions.map((q,i)=>({q,o:q.options[answers[i]]})).filter(x=>x.o);
 const max=used.reduce((s,x)=>s+x.q.weight,0);
 const unique=[...new Map(source.filter(d=>d&&!d.hidden&&Number(d.id)>0).map(d=>[d.id,d])).values()];
 const scores=dmShuffle(unique,random).map((d,i)=>{
  let value=0;const matches=[];
  for(const {q,o} of used){let match=0;try{match=Number(o.test(d,context))||0}catch{}
   if(match>0){value+=q.weight*Math.min(1,match);matches.push({label:o.label,tag:q.tag,weight:q.weight})}}
  return {d,score:max?value/max:0,matches:matches.sort((a,b)=>b.weight-a.weight),tie:i};
 });
 scores.sort((a,b)=>b.score-a.score||a.tie-b.tie);
 return scores.slice(0,6);
}
// Approved original photorealistic cutouts. Four prompt variants per
// dimension share three images, so all 60 questions are illustrated.
function dmPhotoVariant(group,variant){return variant<3?variant:(group.length+1)%3}
const dmPhotoRevisions={"dm-mood-2.webp":"7c8d379595b9","dm-emotion-3.webp":"af9cb0ed15a4","dm-love-2.webp":"8ce9b046bdd1","dm-theme-2.webp":"8901aa4edb9a","dm-watch-1.webp":"0b8a9916b447","dm-world-2.webp":"e1779153eee4","dm-world-1.webp":"daa35bf91307","dm-length-1.webp":"5edb8e33757d","dm-genre-2.webp":"7a04b466ee99","dm-country-3.webp":"f843698b532a","dm-emotion-2.webp":"b8583485f0a9","dm-genre-1.webp":"440d22a77a99","dm-genre-3.webp":"ea1552716637","dm-length-2.webp":"9f703a9bc714","dm-length-3.webp":"ff7bbe228bee","dm-love-1.webp":"b951bbc5722b","dm-mystery-1.webp":"58ca5eb92df5","dm-novel-2.webp":"65e19803a8c0","dm-watch-2.webp":"02f5dc23860d"};
function dmPhotoPath(group,variant=0){
 const file='dm-'+group+'-'+(dmPhotoVariant(group,variant)+1)+'.webp';
 return typeof fileEdition!=='undefined'&&fileEdition&&typeof offlineAssets!=='undefined'?offlineAssets[file]:'assets/'+file+(dmPhotoRevisions[file]?'?v='+dmPhotoRevisions[file]:'');
}
// Load only the current scene and two upcoming images; never block answering.
const dmPreloadedScenes=new Map();
function preloadDorometerScenes(questions,n){
 if(typeof Image==='undefined')return;
 const upcoming=questions.slice(n,n+3).map(q=>dmPhotoPath(q.id.split('-')[0],q.variant));
 for(const path of dmPreloadedScenes.keys())if(!upcoming.includes(path))dmPreloadedScenes.delete(path);
 for(const path of upcoming){
  if(!path||dmPreloadedScenes.has(path))continue;
  const image=new Image();image.decoding='async';image.src=path;dmPreloadedScenes.set(path,image);
 }
}
// Visible lower edge measured from the original transparent cutouts (alpha > 48).
const dmFloorOffsets={"country":[0.06811,0.04012,0.0],"emotion":[0.06811,0.0,0.05156],"era":[0.06481,0.06173,0.02778],"genre":[0.0,0.06719,0.0],"hero":[0.06811,0.04012,0.07121],"length":[0.04688,0.0,0.04762],"love":[0.0,0.06563,0.04321],"mood":[0.06481,0.05,0.04321],"mystery":[0.0,0.06481,0.02778],"novel":[0.06481,0.0625,0.02778],"stakes":[0.06811,0.03704,0.07121],"tempo":[0.06481,0.05556,0.04321],"theme":[0.06481,0.10469,0.02778],"watch":[0.06719,0.00625,0.02778],"world":[0.02813,0.03906,0.04321]};
function dorometerIllustration(group,variant=0){
 return '<img class="dmArt dmPhoto" style="--dm-floor-gap:'+(dmFloorOffsets[group]?.[dmPhotoVariant(group,variant)]??0)+'" src="'+esc(dmPhotoPath(group,variant))+'" alt="" aria-hidden="true" loading="eager" decoding="async" />';
}
function dorometerQuestionMarkup(questions,n,answers){
 const q=questions[n],letters=['01','02','03','04'];
 const match=q.prompt.match(/^(.+?[.!])\s+(.+)$/);
 const headline=match?match[1]:q.prompt,subtitle=match?match[2]:'Выбери то, что ближе именно сейчас.';
 return '<section class="dmShell"><div class="dmTop"><span class="dmEyebrow">WIKI DORAMA</span><strong class="dmTitle">Дорама-метр</strong></div>'+
 '<div class="dmStatus"><span>Вопрос '+(n+1)+' из '+questions.length+'</span><span class="dmTopic">'+esc(q.tag)+'</span></div>'+
 '<div class="dmProgress" role="progressbar" aria-label="Прогресс" aria-valuenow="'+(n+1)+'" aria-valuemax="'+questions.length+'"><i style="width:'+((n+1)/questions.length*100)+'%"></i></div>'+
 '<div class="dmQuestion"><div class="dmIllustration">'+dorometerIllustration(q.id.split("-")[0],q.variant)+'</div><div class="dmText"><h2 id="modal-title" tabindex="-1">'+esc(headline)+'</h2><p>'+esc(subtitle)+'</p>'+(match?'<small class="dmHint">Выбери то, что ближе сейчас.</small>':'')+'</div></div>'+
 '<span class="dmChoose">Выбери один вариант</span><div class="dmAnswers">'+q.options.map((o,i)=>'<button class="dmAnswer" data-dm-answer="'+i+'"><span class="dmLetter">'+letters[i]+'</span><span><b>'+esc(o.label)+'</b><small>'+esc(o.detail)+'</small></span><span class="dmChevron">›</span></button>').join('')+'</div>'+
 '<div class="dmFooter"><button class="link" data-dm-back '+(n?'':'disabled')+'>‹ Назад</button><button class="link" data-dm-skip>Пропустить ›</button></div><small class="dmNote">Каждый проход — новый набор вопросов</small></section>';
}
function dorometerResultsMarkup(rows,answered,total){
 const intro=answered?'Подборка по твоим ответам и данным каталога.':'Случайная подборка из доступного каталога. Пройди вопросы, чтобы уточнить рекомендации.';
 return '<section class="dmShell dmResults"><span class="dmEyebrow">✦ &nbsp; ТВОЙ КИНОВЕЧЕР</span><div class="dmQuestion"><div class="dmIllustration">'+dorometerIllustration('watch',2)+'</div><div><h2 id="modal-title" tabindex="-1">Твои дорамы на сегодня</h2><p>'+intro+' '+answered+' из '+total+' ответов.</p></div></div>'+
 (rows.length?'<div class="dmPicks">'+rows.map((r,i)=>{
  const facts=[r.d.country,r.d.year,r.d.count?r.d.count+' сер.':'',r.d.genre].filter(Boolean).join(' · ');
  const reasons=r.matches.slice(0,3).map(x=>esc(x.label)).join(' · ');
  return '<button class="dmPick" data-dm-open="'+i+'"><img src="'+esc(art(r.d))+'"'+(typeof cardThumbAttrs==='function'?cardThumbAttrs(art(r.d)):'')+' data-poster-id="'+r.d.id+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"><span><small>ПОДБОРКА '+(i+1)+'</small><b>'+esc(r.d.title)+'</b><span>'+esc(facts)+'</span><em>'+(reasons||'Случайная рекомендация без точного совпадения')+'</em></span><span class="dmChevron">›</span></button>';
 }).join('')+'</div>':'<p class="hint">Каталог пока недоступен. Попробуй позже.</p>')+
 '<div class="dmFooter"><button class="secondary" data-quiz>✦ Новый набор вопросов</button><button class="link" data-close>Закрыть</button></div></section>';
}
