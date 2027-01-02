'use strict';
const statusNames=['Без статуса','Смотрю','В планах','Просмотрено','Брошено'];
const byTime=(a,b)=>(progress(b).stamp||0)-(progress(a).stamp||0);
const progress=d=>me.history[d.id]||{};
const today=()=>new Date(Date.now()+10800000).toISOString().slice(0,10);
const dayNumber=()=>Math.floor(Date.parse(today())/86400000);
const dayMovie=()=>visible()[dayNumber()*17%visible().length];
const opt=(v,s,t=v)=>`<option value="${esc(v)}" ${v==s?'selected':''}>${esc(t)}</option>`;
const heading=(label,action='')=>`<div class="row headingSpace"><h2>${label}</h2>${action}</div>`;
const titleBar=t=>`<h2 tabindex="-1" id="modal-title">${esc(t)}</h2>`;
const uniq=a=>[...new Set(a)];
const castOf=d=>d.cast.split(', ').filter(Boolean);
const sample=a=>a[Math.floor(Math.random()*a.length)];
function affinity(d,seed){
 return d.genre.split(', ').filter(x=>seed.genre.split(', ').includes(x)).length*3+castOf(seed).filter(x=>castOf(d).includes(x)).length*5+(d.country===seed.country);
}
// Recommendations use the active profile in memory. No extra storage, service requests or trackers.
const recoText=s=>String(s??'').trim().normalize('NFKC').toLowerCase().replace(/ё/g,'е');
const recoGenres=d=>uniq(String(d.genre||'').split(',').map(g=>g.trim()).filter(Boolean));
const recoCast=d=>uniq(String(d.cast||'').split(',').map(n=>n.trim()).filter(Boolean));
const recoSignedIn=()=>typeof signedIn==='function'?signedIn():!!(typeof account!=='undefined'&&account);
function recommendationList(seed=null){
 const pool=visible(),signed=!seed&&recoSignedIn();
 // Cache repeated genres and actor aliases for this ranking only. Fresh on every account/taste change.
 const textCache=new Map(),actorCache=new Map();
 const textKey=name=>{if(!textCache.has(name))textCache.set(name,recoText(name));return textCache.get(name)};
 const actorKey=name=>{if(!actorCache.has(name))actorCache.set(name,textKey(typeof personKey==='function'?personKey(name):name));return actorCache.get(name)};
 const ratingsRows=typeof ratings==='undefined'?[]:ratings;
 const publicVotes=ratingIndex(ratingsRows);
 const hitMap=new Map((typeof popular==='undefined'?[]:popular).map(h=>[Number(h.title),Math.max(0,Number(h.n)||0)]));
 const prior=3.5,quality=d=>{
  const r=publicVotes.get(d.id);const confidence=r?r.count/(r.count+12):0;
  // A single five-star vote must not outrank a strongly supported score.
  return (r?(r.average-prior)*confidence:0)*.7+Math.min(.9,Math.log1p(hitMap.get(d.id)||0)*.15)+Math.max(-.18,Math.min(.22,(Number(d.year)-2015)*.015));
 };
 const features=new Map(pool.map(d=>[d.id,{genres:recoGenres(d),actors:recoCast(d),country:textKey(d.country)}]));
 const genreWeights=new Map(),actorWeights=new Map(),countryWeights=new Map();
 const ownGenres=new Set(),ownActors=new Map(),historyGenre=new Map(),historyActor=new Map();
 const observed=new Set(),explicit=new Set(),counts=new Map();
 const bump=(map,key,n)=>{if(key&&n)map.set(key,(map.get(key)||0)+n)};
 for(const d of pool)for(const g of features.get(d.id).genres)bump(counts,textKey(g),1);
 const genreInfluence=new Map([...counts].map(([g,n])=>[g,1+Math.min(.75,Math.log((pool.length+1)/(1+n))*.12)]));
 let signalCount=0;
 if(seed){
  const g=recoGenres(seed),actors=recoCast(seed);
  for(const name of g)bump(genreWeights,textKey(name),4);
  for(const name of actors)bump(actorWeights,actorKey(name),9);
  bump(countryWeights,textKey(seed.country),.65);
  observed.add(seed.id);
 }else if(signed){
  const state=me||{},favorites=typeof saved==='undefined'?new Set():saved;
  const mine=new Map(ratingsRows.filter(r=>Number.isInteger(Number(r.mine))&&Number(r.mine)>=1&&Number(r.mine)<=5).map(r=>[Number(r.title),Number(r.mine)]));
  // Local profile ratings are scoped by the existing localKey and never uploaded here.
  if(!account&&typeof local==='function')for(const [id,n] of Object.entries(local('_privateRatings',{})||{}))if(Number.isInteger(Number(n))&&Number(n)>=1&&Number(n)<=5)mine.set(Number(id),Number(n));
  const finished=new Map();
  for(const item of new Set(state.finished||[])){
   const id=Number(String(item).split('/')[0]);
   bump(finished,id,1);
  }
  for(const name of state.genres||[]){const key=textKey(name);if(!key||ownGenres.has(key))continue;ownGenres.add(key);explicit.add('g:'+key);bump(genreWeights,key,8)}
  for(const name of state.stars||[]){const key=actorKey(name);if(!key||ownActors.has(key))continue;ownActors.set(key,name);explicit.add('a:'+key);bump(actorWeights,key,17)}
  const evidence=[];
  for(const d of pool){
   const watch=Number(state.history?.[d.id]?.state)||0,liked=favorites.has(d.id),rate=mine.get(d.id),episodes=finished.get(d.id)||0;
   if(watch||liked||rate||episodes)observed.add(d.id);
   let signal=0;
   if(rate===1||rate===2)signal=rate===1?-5:-3.5;
   else if(watch===4&&!(rate>=4))signal=-3.5;
   else {
    signal=rate===5?5:rate===4?3.5:0;
    signal+=liked?3:0;
    signal+=watch===3?2.3:watch===1?1.7:watch===2?.8:0;
    signal+=episodes?Math.min(1.6,.5+Math.log1p(episodes)*.3):0;
    if(rate===3)signal*=.4;
    signal=Math.min(7,signal);
   }
   if(signal)evidence.push([d,signal]);
  }
  signalCount=evidence.length;
  // Limit history influence as the user's watched list grows; explicit tastes remain important.
  const scale=1/Math.sqrt(Math.max(1,evidence.length/5));
  for(const [d,signal] of evidence){
   const f=features.get(d.id),w=signal*scale;
   for(const g of f.genres){const k=textKey(g);bump(genreWeights,k,w/Math.sqrt(Math.max(1,f.genres.length)));bump(historyGenre,k,w)}
   for(const n of f.actors){const k=actorKey(n);bump(actorWeights,k,w*1.35/Math.sqrt(Math.max(1,f.actors.length)));bump(historyActor,k,w)}
   bump(countryWeights,f.country,w*.12);
  }
 }
 const personalized=signed&&(explicit.size>0||signalCount>0);
 const rows=pool.filter(d=>!observed.has(d.id)).map(d=>{
  const f=features.get(d.id),
  gs=genreWeights.size?f.genres.map(g=>{const key=textKey(g);return [g,(genreWeights.get(key)||0)*(genreInfluence.get(key)||1)]}):[],
  as=actorWeights.size?f.actors.map(name=>[name,actorWeights.get(actorKey(name))||0]):[];
  const relevance=gs.reduce((n,x)=>n+x[1],0)/Math.sqrt(Math.max(1,gs.length))+as.reduce((n,x)=>n+x[1],0)/Math.sqrt(Math.max(1,as.length)/3+1)+(countryWeights.get(f.country)||0);
  let reason='';
  if(personalized){
   const star=as.find(([n,w])=>w>0&&ownActors.has(actorKey(n)));
   const genre=gs.find(([g,w])=>ownGenres.has(textKey(g))&&w>0);
   const fromHistory=[...gs].filter(([g,w])=>w>0&&(historyGenre.get(textKey(g))||0)>0).sort((a,b)=>b[1]-a[1])[0];
   const actorHistory=[...as].filter(([n,w])=>w>0&&(historyActor.get(actorKey(n))||0)>0).sort((a,b)=>b[1]-a[1])[0];
   if(relevance>0)reason=star?'Любимый актёр: '+ownActors.get(actorKey(star[0])):genre?'Любимый жанр: '+genre[0]:actorHistory?'Знакомый актёр: '+actorHistory[0]:fromHistory?'По просмотрам: '+fromHistory[0]:'';
  }
  return {d,score:relevance+quality(d),reason,first:textKey(f.genres[0]),country:f.country};
 });
 rows.sort((a,b)=>b.score-a.score||b.d.year-a.d.year||a.d.id-b.d.id);
 const chosen=[],genresUsed=new Map(),countriesUsed=new Map();
 // Modest diversification among similarly scored titles, never at the expense of strong taste matches.
 for(let i=0;i<10&&rows.length;i++){
  const adjusted=r=>r.score-(genresUsed.get(r.first)||0)*.16-(countriesUsed.get(r.country)||0)*.12;
  let best=0;
  for(let j=1;j<Math.min(80,rows.length);j++)if(adjusted(rows[j])>adjusted(rows[best]))best=j;
  const row=rows.splice(best,1)[0];chosen.push(row);bump(genresUsed,row.first,1);bump(countriesUsed,row.country,1);
 }
 return {items:chosen,personalized,signed};
}
function suggest(seed){return recommendationList(seed).items.map(r=>r.d)}
function recommendationShelf(list=recommendationList()){
 const reasons=new Map(list.items.map(r=>[r.d.id,r.reason]));
 return heading(list.signed?'Для тебя':'Что посмотреть','<button class="link" data-nav="profile-settings">'+(list.signed?'Мои вкусы':'Настроить профиль')+' ›</button>')+
 '<p class="homeSub">'+(list.personalized?'Подбор по твоим интересам, оценкам и просмотрам.':'Общие рекомендации: учитываем популярность, оценки зрителей и разные жанры.')+'</p>'+
 (list.items.length?rail(list.items.map(r=>r.d),d=>reasons.get(d.id)||d.year+' · '+d.genre):'<p class="hint">Пока нет новых рекомендаций. Загляни в каталог, чтобы найти больше дорам.</p>');
}
function rail(list,subtitle=d=>d.year+' · '+d.genre,top=false){
 const score=ratingIndex();
 return `<div class="shelfRail"><button class="scrollArrow" hidden data-slide-by="-1" aria-label="Предыдущие дорамы">${icon('prev')}</button><div class="rail ${top?'ranked':''}">${list.map((d,i)=>dramaCard(d,{score,subtitle:subtitle(d),rank:top?i+1:0})).join('')}</div><button class="scrollArrow" hidden data-slide-by="1" aria-label="Следующие дорамы">${icon('prev')}</button></div>`;
}
const episodeLabel=v=>`С${v.season} · Серия ${v.episode}`;
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function upcomingRows(pool,start=today(),days=7){
 const end=new Date(Date.parse(start+'T12:00Z')+(days-1)*86400000).toISOString().slice(0,10);
 return pool.flatMap(d=>datesOf(d).filter(r=>r.date>=start&&r.date<=end).map(r=>({...r,id:d.id}))).sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id||a.key.localeCompare(b.key,'ru',{numeric:true}));
}
function continueWatching(list){
 if(!list.length)return '';
 return '<div class="continueRail">'+list.slice(0,10).map(d=>{
  const p=progress(d),seen=uniq((me.finished||[]).filter(key=>key.startsWith(d.id+'/'))).length;
  const playable=episodes(d).length>0;
  const percent=d.count?Math.min(100,seen/d.count*100):0;
  const track=p.episode?episodeLabel({season:p.season||1,episode:p.episode}):'Отмечено «Смотрю»';
  return `<button class="continueCard" data-resume-title="${d.id}"><img data-poster-id="${d.id}" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="${esc(art(d))}"${typeof cardThumbAttrs==='function'?cardThumbAttrs(art(d)): ''} alt=""><span class="continueCopy"><b>${esc(d.title)}</b><small>${esc(track)}${p.time?' · '+clock(p.time):''}</small>${d.count?`<span class="continueTrack" role="progressbar" aria-label="Просмотрено серий" aria-valuenow="${Math.min(seen,d.count)}" aria-valuemin="0" aria-valuemax="${d.count}"><i style="width:${percent}%"></i></span><small>${seen} из ${d.count} серий</small>`:''}<span class="continueAction">${icon(playable?'play':'info')}${playable?'Продолжить':'К дораме'}</span></span></button>`;
 }).join('')+'</div>';
}
function weeklyCalendar(pool){
 const seen=new Set(),rows=calendarRows(pool).filter(r=>r.date>=today()&&r.date<=calendarAddDays(today(),6)).filter(r=>{const key=r.id?'d'+r.id:r.guide||r.title;if(seen.has(key))return false;seen.add(key);return true}).slice(0,6);
 return '<section class="homeCalendar">'+heading('На этой неделе','<button class="link" data-calendar>Весь календарь ›</button>')+
  (rows.length?'<p class="homeSub">Премьеры, новые серии и финалы · даты в стране показа.</p><div class="calHomeGrid">'+rows.map(r=>calendarCard(r,{home:true})).join('')+'</div><small class="agendaCredit">Русский перевод может выйти позже. Расписание может меняться.</small>':'<div class="emptyCalendar">'+icon('sets')+'<span><b>Расписание уточняется</b><small>Проверяй даты выхода любимых дорам в календаре.</small></span><button class="secondary" data-calendar>Открыть</button></div>')+'</section>';
}
function homeRows(){
 const pool=visible(),hits=popular.map(h=>movie(h.title)).filter(available).slice(0,10);
 const top=uniq([...hits,...[130,74,111,143,151,159,61,23,1,7].map(movie),...pool].filter(available)).slice(0,10);
 const next=pool.filter(d=>progress(d).state===1).sort(byTime);
 const latest=pool.filter(d=>d.videos?.length);
 const fresh=d=>[...d.videos].sort((a,b)=>b.added-a.added)[0];
 latest.sort((a,b)=>fresh(b).added-fresh(a).added);
 return '<div class="homeDiscovery">'+
 (next.length?'<section class="homeContinue">'+heading('Продолжить просмотр','<button class="link" data-nav="profile-library">Мои дорамы ›</button>')+continueWatching(next)+'</section>':'')+
 '<section class="homePersonal">'+recommendationShelf()+'</section>'+
 '<section>'+heading(hits.length>=10?'Топ-10 недели':hits.length?'Популярно сейчас':'Выбор редакции','<button class="link" data-nav="catalog">Весь каталог '+icon('prev')+'</button>')+
 (hits.length&&hits.length<10?'<p class="homeSub">Сначала самые открываемые за неделю, затем выбор редакции.</p>':'')+
 rail(top,d=>hits.includes(d)?'Открытий за неделю · '+popular.find(h=>h.title===d.id).n:d.country,true)+'</section>'+
 weeklyCalendar(pool)+
 (latest.length?'<section>'+heading('Новые серии')+rail(latest.slice(0,12),d=>episodeLabel(fresh(d))+' · '+fresh(d).voice)+'</section>':'')+
 '<section>'+heading('Недавно добавили','<button class="link" data-nav="new100">Последние 100 ›</button>')+rail(pool.slice(-10).reverse())+'</section>'+
 '<section class="homeCollections">'+heading('Подборки','<button class="link" data-nav="collections">Все подборки ›</button>')+shelves(homeCollectionPicks())+'</section>'+
 (festival()?'<section class="homeWinter">'+winterHeading()+posters(winterPicks())+'</section>':'')+
 '<section class="homeClub">'+heading('Дорамный клуб')+activities()+clubStrip()+'</section></div>';
}
let playing,apiLoader;
function stopVideo(){
 if(!playing)return;
 const old=playing;playing=null;
 try{old.player?.destroy?.()}catch{}
 old.off?.();old.frame.remove();saveMe();
}
function episodes(d){
 return (d.videos||[]).slice().sort((a,b)=>a.season-b.season||a.episode-b.episode);
}
function following(d,v){
 const later=episodes(d).filter(x=>x.season>v.season||x.season===v.season&&x.episode>v.episode);
 const group=later.filter(x=>x.season===later[0].season&&x.episode===later[0].episode);
 return group.find(x=>typeOfVideo(x)===typeOfVideo(v)&&x.voice===v.voice)||group.find(x=>typeOfVideo(x)===typeOfVideo(v))||group[0];
}
function mark(d,state,v=null,time=0){
 const p=progress(d);
 if(v&&state===1&&time>0){
  const pos=me.marks??={};const k=d.id+'-'+epKey(v);
  delete pos[k];pos[k]=Math.floor(time);
  if(Object.keys(pos).length>300)delete pos[Object.keys(pos)[0]];
 }
 if(state===3&&p.state!==3){const year=yearRecord();year.done=uniq([...year.done,d.id]);emotion('★')}
 me.history[d.id]={...p,state,stamp:Date.now(),...(v?{url:v.url,season:v.season,episode:v.episode,time}:{})};
 saveMe();if(+modal.dataset.titleId===d.id)setStatusLabel(state);
}
function finish(d,v,auto){
 const next=following(d,v);
 rememberEpisode(d,v);
 if(me.marks)delete me.marks[d.id+'-'+epKey(v)];
 me.finished=uniq([...me.finished,d.id+'/'+v.season+'/'+v.episode]);
 quest('episode');mark(d,next||d.count>v.episode?1:3,next||v,0);
 stopVideo();renderEpisodes(d,next||v);
 if(next&&auto&&(me.auto||videoSource(v.url).kodik)&&typeOfVideo(next)===typeOfVideo(v)&&
   (next.season===v.season?next.episode===v.episode+1:next.season===v.season+1&&next.episode===1))playVideo(d,next);
 else message(next?'Следующая серия готова':'Все доступные серии просмотрены');
}
function videoAPI(){
 if(window.VK?.VideoPlayer)return Promise.resolve();
 return apiLoader??=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src='https://vk.com/js/api/videoplayer.js';s.onload=resolve;s.onerror=()=>{apiLoader=null;reject()};document.head.append(s);
 });
}
// The branded outer shell never covers or modifies the provider's iframe.
function kodikSeriesSource(v){try{const p=videoSource(typeof v==='string'?v:v.url);return !!p.kodik&&/^\/(?:serial|movie)\//.test(new URL(p.url).pathname)}catch{return false}}
function cinemaSourceLabel(v){return kodikSeriesSource(v)?'Плеер Kodik':(v.name||('Серия '+v.episode))}
function cinemaReadyMarkup(d,v){
 const resume=kodikSeriesSource(v)?0:resumeAt(d,v),label=esc(cinemaSourceLabel(v)),translation=esc(kodikSeriesSource(v)?(v.voice&&v.voice!=='Русский'&&v.voice!=='Оригинал'?v.voice:'Выбор в плеере'):v.voice||'Оригинал');
 return `<div class="cinemaReadyStage"><div class="cinemaReadyGlow" aria-hidden="true"></div><div class="cinemaReadyHeader"><small>WIKI DORAMA · КИНОТЕАТР</small><span>${label} · ${translation}</span></div><div class="cinemaReadyCenter"><button class="cinemaReadyPlay" type="button" data-cinema-play aria-label="Начать просмотр">${icon('play')}</button><b>${esc(d.title)}</b><small>${resume?'Продолжить с '+clock(resume):'Начать просмотр'}</small></div><div class="cinemaReadyFooter"><span>${resume?'Последняя позиция · '+clock(resume):'Готово к просмотру'}</span><small>Плеер откроется после нажатия</small></div></div>`;
}
async function playVideo(d,v){
 stopVideo();
 const src=videoSource(v.url),start=kodikSeriesSource(v)?0:resumeAt(d,v);
 const host=$('#screen');
 host.innerHTML=`<div class="cinemaNowPlaying"><div><small>WIKI DORAMA · КИНОТЕАТР</small><b id="cinemaNowEpisode">${esc(d.title)} · ${esc(cinemaSourceLabel(v))}</b></div><span class="cinemaProvider">${src.kodik?'Kodik':'VK Видео'}</span></div><iframe allowfullscreen allow="autoplay; encrypted-media; fullscreen; picture-in-picture" title="VK Видео"></iframe><div class="cinemaPlaybackStatus"><span id="playInfo" role="status">Подключение плеера…</span><button type="button" class="link" id="wikiPlayerFull" aria-label="Полноэкранный режим"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/></svg> Экран</button></div><div class="bar playerMeta"><a class="link" target="_blank" rel="noopener noreferrer" href="${esc(src.link)}">Открыть в VK Видео ↗</a>${src.kodik?'':'<button class="link" id="done">Серия просмотрена ✓</button>'}</div>`;
 const frame=host.querySelector('iframe'),session=playing={frame};
 $('#wikiPlayerFull').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(frame.requestFullscreen)await frame.requestFullscreen();else message('Используй полноэкранную кнопку плеера.')}catch{message('Используй полноэкранную кнопку плеера.')}};
 setupPlayerTools(d,v,src,session,start);
 if($('#done'))$('#done').onclick=()=>finish(d,v,false);
 host.scrollIntoView({block:'nearest'});
 if(src.kodik){
  frame.title='Kodik · '+d.title;
  frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-presentation');
  host.querySelector('a').textContent='Открыть в Kodik ↗';
  $('#playInfo').textContent='Плеер Kodik · управление внутри видео';
  frame.src=src.embed+'?start_from='+start;
  return;
 }
 const api=videoAPI();
 frame.src=src.embed.replace('vkvideo.ru','vk.com')+'&js_api=1&autoplay=1&t='+start;
 let started=false,previous=null,wall=0;
 function begin(){
  if(started||playing!==session)return;
  started=true;mark(d,1,v,start);rpc('visit',{id:d.id,kind:'play'}).catch(()=>{});
 }
 try{
  await api;if(playing!==session)return;
  const player=session.player=VK.VideoPlayer(frame);
  player.on('inited',()=>{if(start)player.seek(start)});
  player.on('started',begin);
  player.on('timeupdate',({time})=>{
   if(playing!==session||!Number.isFinite(time)||time<=0)return;
   begin();
   const now=performance.now(),delta=time-previous;
   if(previous!==null&&delta>0&&delta<5)watchSeconds(Math.min(delta,(now-wall)/1000));
   introAt(time,v);previous=time;wall=now;
   if(Math.floor(progress(d).time)!==Math.floor(time))mark(d,1,v,time);
  });
  player.on('ended',()=>{if(playing===session)finish(d,v,true)});
 }catch{if(playing===session)$('#playInfo').textContent='Автопереход недоступен. Отметь серию вручную.'}
}
function loadEpisodes(d){
 const host=$('#series');
 renderEpisodes(d);
 if((d.videos||[]).some(kodikSeriesSource)||!auth.kodik||(!d.imdb&&!d.slug&&!d.kp))return;
 const info=document.createElement('small');info.textContent='Ищу серии на Kodik…';host.append(info);
 rpc('kodik',{id:d.id}).then(({videos})=>{
  if(!host.isConnected||!modal.open)return;if(playing){info.remove();return}
  info.remove();
  const manual=d.videos||[],links=new Set(manual.map(v=>v.url));
  const extra=videos.filter(v=>!links.has(v.url)&&videoSource(v.url).kodik);
  if(extra.length){const detailed=manual.filter(x=>!kodikSeriesSource(x)).concat(extra);renderEpisodes({...d,videos:detailed},detailed.find(v=>v.url===host.dataset.selected))}
 }).catch(()=>{info.textContent='Поиск Kodik временно недоступен.'});
}
function episodeGrid(d,seasons,v){
 const viewed=new Set(me.finished||[]);
 return '<div class="episodeGrid" role="group" aria-label="Выбрать серию">'+uniq(seasons.map(x=>x.episode)).map(number=>{
  const checked=viewed.has(d.id+'/'+v.season+'/'+number);
  return `<button type="button" class="episodeTile" data-episode-number="${number}" aria-pressed="${number===v.episode}" aria-label="Серия ${number}${checked?', просмотрена':''}">${number}${checked?'<span aria-hidden="true">✓</span>':''}</button>`;
 }).join('')+'</div>';
}
// A real, non-playing visual shell. Never invent episode/translation or quality data.
function cinemaPendingMarkup(d){
 const paths={volume:'<path d="M3 9h4l5-4v14l-5-4H3zm12-2a7 7 0 0 1 0 10m3-13a10 10 0 0 1 0 16"/>',full:'<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>'};
 const glyph=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
 const disabled=(label,content,cls='')=>'<button type="button" disabled class="cinemaPendingControl '+cls+'" aria-label="'+label+'">'+content+'</button>';
 return '<div class="cinemaPending" aria-label="Плеер Wiki Dorama">'+
 '<div class="cinemaPendingBackdrop" aria-hidden="true"></div>'+
 '<div class="cinemaPendingToolbar">'+disabled('Выбор серии','Серия <span>⌄</span>','cinemaPendingPick')+disabled('Выбор озвучки','Озвучка <span>⌄</span>','cinemaPendingPick')+'</div>'+
 '<div class="cinemaPendingCenter" role="status">'+disabled('Воспроизвести',icon('play'),'cinemaPendingPlay')+'<b>Серии пока недоступны</b><small>Просмотр откроется после подключения серий.</small></div>'+
 '<div class="cinemaPendingTransport">'+
 '<div class="cinemaPendingSeek" role="slider" aria-label="Позиция просмотра" aria-disabled="true" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></div>'+
 '<div class="cinemaPendingRow">'+disabled('Воспроизвести',icon('play'))+disabled('Громкость',glyph('volume'))+'<span class="cinemaPendingClock">00:00 / —:—</span><span class="cinemaPendingSpacer"></span>'+disabled('Качество видео','HD','cinemaPendingQuality')+disabled('Скорость воспроизведения',icon('tune'))+disabled('Полноэкранный режим',glyph('full'))+'</div></div></div>';
}
// A manually supplied whole-title embed uses the provider interface itself.
 // No extra controls, overlays, simulated transport, or automatic playback.
function renderKodikSeries(d,list,selected,host){
 const v=list.includes(selected)?selected:list[0],src=videoSource(v.url);
 // Kodik mislabeled the 2026 animated adaptation of Hidarikiki no Eren as the
 // 2019 drama. Keep the two 2020 live-action translations available, never
 // the mismatched Freedub Studio translation. Scope to the confirmed title.
 if(String(d.id)==='3515'){
  const path=new URL(src.embed).pathname;
  if(/^\/serial\/74740\//.test(path))src.embed='https://kodikplayer.com/serial/24058/f1c8e07c4632f9302be450514767a0fb/720p';
  if(/^\/serial\/(24058|23579)\//.test(new URL(src.embed).pathname))src.embed+='?only_translations=993,869';
 }
 stopVideo();host.dataset.selected=v.url;
 host.innerHTML='<div class="kodikFrame"><iframe title="Плеер Kodik" loading="lazy" allowfullscreen allow="encrypted-media; fullscreen; picture-in-picture" sandbox="allow-scripts allow-same-origin allow-forms allow-presentation"></iframe></div>';
 const frame=host.querySelector('iframe'),session=playing={frame};
 frame.title='Kodik · '+d.title;
 setupPlayerTools(d,v,src,session,0,true);
 frame.src=src.embed;
}
function renderEpisodes(d,selected){
 updateTopics(d);const all=episodes(d),host=$('#series'),direct=all.filter(v=>!kodikSeriesSource(v)),whole=all.filter(kodikSeriesSource);
 if(whole.length){renderKodikSeries(d,whole,selected,host);return}
 if(direct.length===1&&videoSource(direct[0].url).kodik){renderKodikSeries(d,direct,selected,host);return}
 const list=direct;if(selected&&kodikSeriesSource(selected))selected=null;
 if(!list.length){host.innerHTML=cinemaPendingMarkup(d);return}
 const p=progress(d),first=list.filter(x=>x.season===list[0].season&&x.episode===list[0].episode);
 const pref=me.voiceById?.[d.id],pool=list.filter(x=>x.season===p.season&&x.episode===p.episode);
 const match=pool.length?pool:first;
 const v=selected||match.find(x=>x.voice===pref?.voice&&typeOfVideo(x)===pref.track)||match.find(x=>x.url===p.url)||match.find(x=>typeOfVideo(x)===me.track)||match[0];
 const seasons=list.filter(x=>x.season===v.season),versions=seasons.filter(x=>x.episode===v.episode),track=typeOfVideo(v);
 const seasonNumbers=uniq(list.map(x=>x.season)),viewed=new Set(me.finished||[]);
 host.dataset.selected=v.url;
 host.innerHTML=`<p class="hint">Доступно серий · ${uniq(list.map(x=>x.season+'/'+x.episode)).length}</p><div class="cinemaLive"><div class="cinemaCompact"><select class="cinemaSeason" aria-label="Сезон" ${seasonNumbers.length<2?'hidden':''}>${seasonNumbers.map(n=>opt(n,v.season,'Сезон '+n)).join('')}</select><select aria-label="Серия">${uniq(seasons.map(x=>x.episode)).map(n=>opt(n,v.episode,'Серия '+n+(viewed.has(d.id+'/'+v.season+'/'+n)?' ✓':''))).join('')}</select><select aria-label="Студия перевода">${versions.map(x=>opt(x.url,v.url,(trackNames[typeOfVideo(x)]||'Перевод')+' · '+x.voice)).join('')}</select><button class="primary" id="watch">▶ ${resumeAt(d,v)?'С '+clock(resumeAt(d,v)):esc(v.name)}</button>${whole.length?'<button type="button" class="link" data-cinema-whole>Плеер целиком</button>':''}</div><div id="screen">${cinemaReadyMarkup(d,v)}</div></div>${issueBox(d,v)}`;
 const [s,e,a]=host.querySelector('.cinemaCompact').querySelectorAll('select');
 s.onchange=e.onchange=a.onchange=ev=>{
  let pool=list.filter(x=>x.season==s.value&&(ev.target===s||x.episode==e.value));
  if(!pool.length)return;
  pool=pool.filter(x=>x.episode===pool[0].episode);
  const preferred=pool.filter(x=>typeOfVideo(x)===(me.track||track));
  const next=ev.target===a?versions.find(x=>x.url===a.value):preferred.find(x=>x.voice===v.voice)||preferred[0]||pool[0];
  if(!next)return;
  const wasPlaying=!!playing;stopVideo();preferVoice(d,next);renderEpisodes(d,next);
  if(wasPlaying)playVideo(d,next);
 };
 if(typeof enhanceWikiSelect==='function'){enhanceWikiSelect(s);enhanceWikiSelect(e);enhanceWikiSelect(a)}
 const play=()=>{preferVoice(d,v);playVideo(d,v)};$('#watch').onclick=play;host.querySelector('[data-cinema-play]').onclick=play;const full=host.querySelector('[data-cinema-whole]');if(full)full.onclick=()=>{stopVideo();renderKodikSeries(d,whole,null,host)};
}
function voteView(d){
 
 const summary=modal.querySelector('.bannerRating'),publicRating=ratingIndex().get(d.id);
 if(summary){summary.hidden=!publicRating;summary.textContent=publicRating?'★ '+ratingText(publicRating)+' · '+publicRating.count+' оценок':''}
 const vote=ratings.find(x=>x.title===d.id);
 $('#stars').innerHTML=[1,2,3,4,5].map(n=>`<button aria-label="${n} из 5" data-stars="${n}" class="${vote?.mine>=n?'gold':''}" ${account?'':'disabled'}>★</button>`).join('')+'<small>'+(vote?vote.average+' из 5 · оценок '+vote.n:'Оцени первым')+'</small>'+(account?'':'<button type="button" class="link" data-member="cloud-gate">'+(typeof cloudGateLabel==='function'&&cloudGateLabel()!=='Войти'?cloudGateLabel():'Войти, чтобы оценить')+'</button>');
 $('#stars').onclick=async e=>{
  const stars=+e.target.dataset.stars;if(!stars)return;
  if(!account){if(typeof openCloudGate==='function')openCloudGate();else message('Подключи профиль, чтобы поставить оценку.');return}
  const acc=account;try{
   const r=await rpc('rate',{stars,id:d.id});if(account!==acc)return;ratings=ratings.filter(x=>x.title!==d.id).concat({...r,mine:stars});
   if(+modal.dataset.titleId===d.id)voteView(d);quest('rate');
  }catch{message('Не удалось сохранить оценку')}
 };
}
const plotPublisherHosts=new Set(["about.netflix.com","bkso.baidu.com","content.mbc.co.kr","dl.hunantv.com","ent.people.com.cn","gdj.beijing.gov.cn","kbsworld.kbs.co.kr","lulb.fncent.com","news.66wz.com","news.sina.com.cn","open.tving.com","piaofang.maoyan.com","tv.apple.com","tv.sohu.com","w.mgtv.com","welcon.kocca.kr","wetv.vip","www.chinawriter.com.cn","www.disneyplus.com","www.gagaoolala.com","www.huacemedia.com","www.imdb.com","www.iq.com","www.iqiyi.com","www.mgtv.com","www.netflix.com","www.primevideo.com","www.studiodragon.net","www.tving.com","www.tvmaze.com","www.viki.com","www.youtube.com","yule.360.com","tvn.cjenm.com","www.its-new.co.kr","cf.ent.sbs.co.kr","ent.sbs.co.kr","www.soompi.com","programs.sbs.co.kr","koreandramacalendar.com","news.sbs.co.kr","www.jtbcmediacomm.co.kr"]);
function safePlotSource(value){
 try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.port)return false;
  if(u.hostname==='www.tvmaze.com')return /^\/shows\/\d+\//.test(u.pathname);
  if(['ru.wikipedia.org','en.wikipedia.org'].includes(u.hostname))return u.pathname==='/w/index.php'&&/^\d+$/.test(u.searchParams.get('oldid')||'');
  return plotPublisherHosts.has(u.hostname)&&u.pathname!=='/'||u.hostname==='lulb.fncent.com'&&u.searchParams.get('uid')==='46790';
 }catch{return false}
}
function plotView(d){
 const available=d.plotAvailable!==false&&String(d.plot||'').trim();
 const source=d.plotSource;
 const safe=source?.license&&available&&safePlotSource(source.url);
 const credit=safe?`<small class="plotCredit">${source.manual?'По материалам':'Источник'}: <a class="link" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.name)}</a>${source.license?' · '+(source.translated?'автоматический перевод и сокращение':'сокращённое описание')+' · <a class="link" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>':''}</small>`:'';
 return `<section class="plotSection"><h3>Сюжет</h3>${available?'<p>'+esc(d.plot)+'</p>'+(credit?'<details class="detailCredits"><summary>Источник и лицензия</summary>'+credit+'</details>':''):'<p class="hint">Описание сюжета пока отсутствует.</p>'+(d.plot?'<p class="hint">Сведения о дораме: '+esc(d.plot)+'</p>':'')}</section>`;
}
function movieJump(target){
 const el=modal.querySelector('#'+target);
 if(el){el.scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'});el.focus({preventScroll:true})}
}
// An explicitly supplied editorial widescreen banner may be used here. When
// there is no verified wide artwork, make the real poster an atmospheric
// background, never treat a stretched portrait as a scene from the drama.
function filmBackdrop(d){
 const editorial=typeof prefs==='object'&&prefs?.heroes?.find(h=>h.id===d.id&&/^[a-f0-9]{64}\.webp$/.test(h.image||''));
 return {source:editorial?mediaURL(editorial.image):coverHero(d),wide:!!editorial};
}
function movieDetailMarkup(d,result=false){
 const rated=ratingIndex().get(d.id),state=airState(d),actors=castOf(d),related=suggest(d).slice(0,6),backdrop=filmBackdrop(d);
 const tags=[d.year,d.country,d.count?d.count+' '+seriesNoun(d.count):'',state?airLabels[state]:''].filter(Boolean);
 const summary=d.plotAvailable!==false?String(d.plot||'').trim().replace(/\s+/g,' '):'';
 const sentence=summary.match(/^.{20,190}?[.!?](?=\s|$)/u)?.[0];
 const teaser=summary.length>105?(sentence&&sentence.length<summary.length?sentence:summary.slice(0,170).replace(/\s+\S*$/,'')+'…'):'';
 return `<div class="film cinemaDetail premiumDetail" style="--tone:${tone(d)}">
 <div class="still cinemaBanner premiumFilmHero ${backdrop.wide?'hasWideArt':'hasPosterAtmosphere'}" style="--still:url(&quot;${esc(backdrop.source)}&quot;)">
 <img class="detailPoster" data-poster-id="${d.id}" decoding="async" fetchpriority="high" referrerpolicy="no-referrer" src="${esc(art(d))}" alt="Постер · ${esc(d.title)}">
 <div class="detailHeroCopy"><small class="detailKicker">${result?'Твоя дорама на вечер':'WIKI DORAMA · КИНОТЕКА'}</small>${titleBar(d.title)}${d.original?'<p class="detailOriginal">'+esc(d.original)+'</p>':''}
 <div class="detailFacts">${tags.map(tag=>'<span>'+esc(tag)+'</span>').join('')}</div>
 <p class="detailGenre">${esc(d.genre)}</p><span class="bannerRating" ${rated?'':'hidden'}>${rated?'★ '+ratingText(rated)+' · '+rated.count+' оценок':''}</span>
 ${teaser?'<p class="detailTeaser" aria-hidden="true">'+esc(teaser)+'</p>':''}</div></div>
 <div class="detailActions"><div class="detailPrimary"><button class="primary" data-film-jump="filmEpisodes">${icon('play')}${progress(d).state===1?'Продолжить просмотр':'Серии и перевод'}</button>${statusPicker()}</div>
 <div class="bar movieTools"><button class="secondary" data-list-add="${d.id}">＋ В подборку</button><button class="secondary" data-like="${d.id}"></button><button class="circle" aria-label="Поделиться" data-share="${d.id}">${icon('share')}</button>${editor?'<button class="link" data-edit="'+d.id+'">Изменить</button>':''}</div></div>
 ${result?'<p>'+esc(typeof dorometerReason==='function'?dorometerReason(d.id):d.why)+'</p><div class="links"><button class="link" data-dm-results>‹ К подборке</button><button class="link" data-quiz>Новый тест</button><button class="link" data-next>Ещё вариант ›</button></div>':''}
 ${typeof trackingCard==='function'?trackingCard(d):''}
 <div role="navigation" class="detailJump" aria-label="Разделы дорамы">${[['filmStory','Сюжет'],['filmEpisodes','Серии'],['filmCast','Актёры'],['filmRelated','Похожие'],['filmTalk','Комментарии']].map(([id,label])=>`<button data-film-jump="${id}">${label}</button>`).join('')}</div>
 <section class="detailSection detailStory" id="filmStory" tabindex="-1">${plotView(d)}
 <aside class="detailStorySide"><div class="detailVote"><h3>Твоя оценка</h3><div class="bar" id="stars"></div></div>${officialLinks(d)?'<details class="detailCredits"><summary>Авторство материалов</summary><div class="bar refs">'+officialLinks(d)+'</div></details>':''}</aside></section>
 <div class="playerBox detailSection" id="filmEpisodes" tabindex="-1"><h3>Серии и перевод</h3>${d.count?'<small>Серий по каталогу · '+d.count+'</small>':''}<section id="series"></section>
 </div>
 <section class="detailSection" id="filmCast" tabindex="-1"><h3>В ролях <span>${actors.length||''}</span></h3>${actors.length?'<div class="detailCast">'+actors.map(actorChip).join('')+'</div>':'<p class="hint">Актёрский состав пока не добавлен.</p>'}</section>
 <section class="detailSection" id="filmRelated" tabindex="-1"><h3>Похожие дорамы</h3><p class="hint">По жанрам, стране и актёрскому составу.</p>${related.length?rail(related):'<p class="hint">Похожих дорам пока нет.</p>'}</section>
 <section class="detailSection" id="filmTalk" tabindex="-1"><h3>Комментарии</h3><section id="reviews">Загрузка…</section></section></div>`;
}
function openMovie(d,result){
 const state=airState(d);
 show(movieDetailMarkup(d,result));
 modal.dataset.titleId=d.id;refreshHearts();voteView(d);reviews(d);loadEpisodes(d);quest('open');
 bindStatusPicker(d);
 if(typeof refreshTracking==='function'&&state==='live')refreshTracking().catch(()=>{});
 rpc('visit',{id:d.id,kind:'open'}).catch(()=>{});
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-film-jump],[data-resume-title]');
 if(!button)return;
 if(button.dataset.filmJump)movieJump(button.dataset.filmJump);
 if(button.dataset.resumeTitle){
  const d=movie(Number(button.dataset.resumeTitle));
  if(!available(d))return;
  details(d);if(episodes(d).length)movieJump('filmEpisodes');
 }
});
function photoFor(n){return actorSources(n)[0]||'';}
function actorChip(n){
 const pic=photoFor(n);
 const label=actorDisplayName(n);
 return `<button data-cast="${esc(n)}">${pic?'<img data-actor="'+esc(n)+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+esc(pic)+'"'+(typeof cardThumbAttrs==='function'?cardThumbAttrs(pic):'')+'>':'<i>'+esc(label[0])+'</i>'}${esc(label)}</button>`;
}
async function actorRating(n,root){
 if(!root)return;
 const key=personKey(n);
 let busy=false;
 function draw(r){
  if(!root.isConnected)return;
  root.innerHTML=`<div class="actorScoreSummary"><span class="actorScoreMark">★</span><div><b>${r.n?Number(r.average).toLocaleString('ru-RU',{maximumFractionDigits:1})+'/5':'Нет оценок'}</b><small>${r.n?'Оценок: '+r.n:'Оцени первым'}</small></div></div><div class="actorScoreActions"><div class="actorScoreStars" role="group" aria-label="Оценка актёра">${[1,2,3,4,5].map(x=>'<button aria-label="'+x+' из 5" data-actor-stars="'+x+'" aria-pressed="'+(x===r.mine)+'" class="'+(x<=r.mine?'selected':'')+'" '+(account?'':'disabled')+'>★</button>').join('')}</div><small>${account?(r.mine?'Твоя оценка: '+r.mine+'/5':'Поставь свою оценку'):(typeof cloudGateLabel==='function'&&cloudGateLabel()!=='Войти'?'Заверши вход, чтобы поставить оценку':'Войти, чтобы оценить')}</small>${account?'':'<button type="button" class="discussionReplyButton" data-member="cloud-gate">'+(typeof cloudGateLabel==='function'?cloudGateLabel():'Войти')+'</button>'}</div>`;
 }
 if(personalMode()){root.textContent='Оценки доступны при подключении к сервису.';return}
 try{draw(await rpc('actor.rating',{actorKey:key}))}catch{if(root.isConnected)root.textContent='Не удалось загрузить оценку.'}
 root.onclick=async e=>{const b=e.target.closest('[data-actor-stars]');if(!b||!account||busy)return;busy=true;const acc=account;try{const result=await rpc('actor.rate',{actorKey:key,stars:+b.dataset.actorStars});if(account!==acc)return;draw(result);message('Оценка сохранена')}catch(err){message(err.message)}finally{busy=false}};
}
function actorDetailMarkup(n,list,pic,birth,localName,place,name,slug){
 const edit=actorEditFor(n),label=actorDisplayName(n);
 if(edit){birth=edit.birth;localName=edit.original;place=edit.place}
 const intro=[name!==label?name||actorArticles.get(n):'',localName].filter(Boolean).join(' · ');
 const geography=uniq(list.map(d=>d.country)).join(', ');
 const first=list[0],last=list.at(-1);
 const appearances=new Map();
 for(const role of list)for(const peer of castOf(role))if(personKey(n)!==personKey(peer))appearances.set(peer,(appearances.get(peer)||0)+1);
 const [peer,times]=[...appearances].sort((a,b)=>b[1]-a[1])[0]||[];
 const expansionBio=typeof expansionActors==='undefined'?null:expansionActors.find(a=>a.name===n);
 const bio=edit?.bio?esc(edit.bio).replace(/\n/g,'<br>'):expansionBio?esc(expansionBio.biography):first?`${esc(label)} — в актёрском составе ${list.length>1?'сериалов':'сериала'} «${esc(first.title)}» (${first.year})${list.length>1?' и «'+esc(last.title)+'» ('+last.year+')':''}. ${times>1?'Совместных работ с '+esc(actorDisplayName(peer))+' в каталоге — '+times+'. ':''}Производство · ${esc(geography)}.`:'';
 const date=birth&&Number.isFinite(Date.parse(birth))?new Date(birth).toLocaleDateString('ru-RU',{timeZone:'UTC',dateStyle:'long'}):'';
 const credit=pic?portraitCredit(n,pic):null;
 const facts=[['Работы в каталоге',list.length],['Годы работ',first?(first.year===last.year?first.year:first.year+'–'+last.year):''],['Страны',geography],['Дата рождения',date],['Место рождения',place]].filter(([,v])=>v!==''&&v!==undefined&&v!==null);
 const score=ratingIndex();
 const ordered=[...list].reverse();
 return `<article class="actorDetail premiumDetail">
 <section class="actorCard"><div class="actorHero"><div class="portrait">${pic?'<img data-actor="'+esc(n)+'" alt="'+esc(n)+'" decoding="async" fetchpriority="high" referrerpolicy="no-referrer" src="'+esc(pic)+'">':'<div class="actorPortraitEmpty" aria-label="Фото пока недоступно">'+esc(n.slice(0,1))+'</div>'}
 ${credit?'<div class="actorPortraitCredits"><a class="link" data-wiki-photo-credit href="'+esc(credit.link)+'" target="_blank" rel="noopener noreferrer">'+esc(credit.label||'Источник фото ↗')+'</a>'+(credit.license?'<a class="link" href="'+esc(credit.license)+'" target="_blank" rel="noopener noreferrer">Лицензия фото</a>':'')+'</div>':''}</div>
 <div class="actorCopy"><small class="actorKicker">WIKI DORAMA · АКТЁР</small>${titleBar(label)}${intro?'<p class="actorOriginal">'+esc(intro)+'</p>':''}</div>
 <dl class="actorFacts">${facts.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')}</dl>
 <div class="actorActions"><button class="secondary actorFavorite" data-fav-actor="${esc(n)}">${actorLike(n)}</button>${typeof editor!=='undefined'&&editor?'<button type="button" class="secondary actorFavorite" data-edit-actor="'+esc(n)+'">Редактировать актёра</button>':''}</div></div>
 <div class="actorBio"><h3>Биография</h3><p class="bio">${bio||'Подтверждённая биография пока не добавлена.'}</p></div></section>
 <section class="actorRatingArea"><div id="actorRating" class="actorRatingCard" aria-live="polite">Загрузка оценок…</div></section>
 <section class="actorWorks"><div class="actorSectionHead"><h3>Фильмография <span>${list.length}</span></h3><small>Сначала новые работы</small></div>
 ${ordered.length?'<div class="grid dramaGrid actorFilmGrid">'+ordered.map((d,i)=>dramaCard(d,{score,eager:i<4})).join('')+'</div>':'<p class="hint">В каталоге пока нет работ этого актёра.</p>'}</section>
 <section class="actorDiscussionPanel"><h3>Комментарии</h3><section id="actorComments"></section></section>
 </article>`;
}
async function actorPage(n){
 const list=visible().filter(d=>castOf(d).some(x=>personKey(x)===personKey(n))),pic=photoFor(n);
 const [name,,slug,birth,localName,place]=actorIndex.get(n)||[];
 list.sort((a,b)=>a.year-b.year||a.id-b.id);
 show(actorDetailMarkup(n,list,pic,birth,localName,place,name,slug));modal.dataset.actorName=n;
 refreshHearts();actorRating(n,$('#actorRating'));reviews(null,'comment',n);
 moreAbout(n,list,$('.actorCard'),pic,actorEditFor(n)?.birth||birth);
}

function statusPicker(){
 return `<div class="statePicker"><button type="button" class="stateChoice" id="myState" aria-haspopup="listbox" aria-controls="stateList" aria-expanded="false"><span></span><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button>
 <div id="stateList" role="listbox" aria-label="Статус просмотра" hidden>${statusNames.map((s,i)=>`<button role="option" tabindex="-1" type="button" data-choice-state="${i}">${s}</button>`).join('')}</div></div>`;
}
function setStatusLabel(n){
 const trigger=$('#myState');if(!trigger)return;
 trigger.querySelector('span').textContent=statusNames[n];
 trigger.setAttribute('aria-label','Статус просмотра · '+statusNames[n]);
 trigger.dataset.state=n;
 for(const b of document.querySelectorAll('#stateList [role=option]'))b.setAttribute('aria-selected',String(+b.dataset.choiceState===n));
}
function bindStatusPicker(d){
 const trigger=$('#myState'),root=trigger.parentElement,panel=$('#stateList'),options=[...panel.children];
 setStatusLabel(progress(d).state||0);
 const close=(focus=true)=>{
  panel.hidden=true;trigger.setAttribute('aria-expanded','false');
  if(focus)trigger.focus({preventScroll:true});
 };
 const open=()=>{
  panel.hidden=false;trigger.setAttribute('aria-expanded','true');
  panel.classList.remove('above');
  const box=modal.getBoundingClientRect(),at=trigger.getBoundingClientRect();
  if(panel.getBoundingClientRect().bottom>box.bottom-10&&at.top-box.top>panel.offsetHeight+12)panel.classList.add('above');
  panel.scrollIntoView({block:'nearest'});
  options[+trigger.dataset.state].focus({preventScroll:true});
 };
 trigger.onclick=()=>panel.hidden?open():close();
 root.onkeydown=e=>{
  if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopPropagation();close();return}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  e.preventDefault();
  if(panel.hidden)return open();
  const i=options.indexOf(e.target),len=options.length;
  options[e.key==='Home'?0:e.key==='End'?len-1:(i+(e.key==='ArrowDown'?1:-1)+len)%len].focus();
 };
 root.onfocusout=e=>{if(e.relatedTarget&&!root.contains(e.relatedTarget))close(false)};
 for(const btn of options)btn.onclick=()=>{
  const n=+btn.dataset.choiceState;
  if(+trigger.dataset.state!==n){mark(d,n);message('Статус сохранён')}
  close();
 };
}
document.addEventListener('pointerdown',e=>{
 const panel=document.querySelector('#stateList:not([hidden])');
 if(panel&&!panel.parentElement.contains(e.target)){
  panel.hidden=true;$('#myState').setAttribute('aria-expanded','false');
 }
});
function updateRail(el){
 if(!el?.isConnected)return;
 const max=el.scrollWidth-el.clientWidth;
 el.previousElementSibling.hidden=el.scrollLeft<2;
 el.nextElementSibling.hidden=el.scrollLeft>=max-2;
}
function bindRails(){
 document.querySelectorAll('.shelfRail .rail').forEach(el=>{
  if(!el.onscroll){
   el.onscroll=()=>updateRail(el);
   for(const btn of [el.previousElementSibling,el.nextElementSibling])btn.onclick=()=>{
    const [a,b]=el.children;
    if(!b)return;
    const step=b.offsetLeft-a.offsetLeft;
    const size=Math.max(1,Math.round(el.clientWidth/step));
    el.scrollBy({left:Number(btn.dataset.slideBy)*step*size,behavior:motion.matches?'instant':'smooth'});
   };
  }
  updateRail(el);
 });
}
window.addEventListener('resize',()=>requestAnimationFrame(bindRails));

