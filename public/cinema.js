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
function suggest(seed){
 const pool=visible(),liked=new Set(ratings.filter(x=>x.mine>=4).map(x=>x.title).concat(!account&&personalMode()?Object.entries(local('_privateRatings',{})||{}).filter(([,n])=>n>=4).map(([id])=>+id):[])),favs=seed?[seed]:pool.filter(d=>saved.has(d.id)||[1,3].includes(progress(d).state)||liked.has(d.id));
 const points=new Map(),keys=d=>[d.country,...d.genre.split(', ').map(g=>'g'+g),...castOf(d).map(n=>'a'+n)];
 for(const f of favs)for(const k of keys(f))points.set(k,(points.get(k)||0)+(k[0]==='g'?3:k[0]==='a'?5:1));
 if(!seed){
  for(const name of me.stars||[])points.set('a'+name,(points.get('a'+name)||0)+12);
  for(const genre of me.genres||[])points.set('g'+genre,(points.get('g'+genre)||0)+8);
 }
 const scores=new Map(pool.map(d=>[d,keys(d).reduce((n,k)=>n+(points.get(k)||0),0)])),score=d=>scores.get(d);
 const rated=ratingIndex(),quality=d=>rated.get(d.id)?.average||0;
 return pool.filter(d=>!favs.includes(d)&&(seed||![3,4].includes(progress(d).state))).sort((a,b)=>score(b)-score(a)||quality(b)-quality(a)||b.year-a.year).slice(0,10);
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
  return `<button class="continueCard" data-resume-title="${d.id}"><img data-poster-id="${d.id}" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="${esc(art(d))}" alt=""><span class="continueCopy"><b>${esc(d.title)}</b><small>${esc(track)}${p.time?' · '+clock(p.time):''}</small>${d.count?`<span class="continueTrack" role="progressbar" aria-label="Просмотрено серий" aria-valuenow="${Math.min(seen,d.count)}" aria-valuemin="0" aria-valuemax="${d.count}"><i style="width:${percent}%"></i></span><small>${seen} из ${d.count} серий</small>`:''}<span class="continueAction">${icon(playable?'play':'info')}${playable?'Продолжить':'К дораме'}</span></span></button>`;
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
 const personal=!!(saved.size||me.stars?.length||me.genres?.length||Object.keys(me.history).length||ratings.some(r=>r.mine>=4));
 const recs=suggest();
 return '<div class="homeDiscovery">'+
 (next.length?'<section class="homeContinue">'+heading('Продолжить просмотр','<button class="link" data-nav="profile-library">Мои дорамы ›</button>')+continueWatching(next)+'</section>':'')+
 '<section class="homePersonal">'+heading('Для тебя','<button class="link" data-nav="profile-settings">Мои вкусы ›</button>')+'<p class="homeSub">'+(personal?'Подбор по твоим интересам, оценкам и просмотрам.':'Отметь любимые жанры, актёров и дорамы, чтобы рекомендации стали точнее.')+'</p>'+(recs.length?rail(recs):'<p class="hint">Пока нет новых рекомендаций. Загляни в каталог, чтобы найти больше дорам.</p>')+'</section>'+
 '<section>'+heading(hits.length>=10?'Топ-10 недели':hits.length?'Популярно сейчас':'Выбор редакции','<button class="link" data-nav="catalog">Весь каталог '+icon('prev')+'</button>')+
 (hits.length&&hits.length<10?'<p class="homeSub">Сначала самые открываемые за неделю, затем выбор редакции.</p>':'')+
 rail(top,d=>hits.includes(d)?'Открытий за неделю · '+popular.find(h=>h.title===d.id).n:d.country,true)+'</section>'+
 weeklyCalendar(pool)+
 (latest.length?'<section>'+heading('Новые серии')+rail(latest.slice(0,12),d=>episodeLabel(fresh(d))+' · '+fresh(d).voice)+'</section>':'')+
 '<section>'+heading('Недавно добавили','<button class="link" data-nav="new100">Последние 100 ›</button>')+rail(pool.slice(-10).reverse())+'</section>'+
 '<section>'+heading('Подборки','<button class="link" data-nav="collections">Все подборки ›</button>')+shelves([collections.find(c=>c.key==='winter'),collections.find(c=>c.key==='freshyear'),collections.find(c=>c.key==='shortwatch')].filter(Boolean))+'</section>'+
 (festival()?'<section>'+winterHeading()+posters(winterPicks())+'</section>':'')+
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
 if(next&&auto&&me.auto&&typeOfVideo(next)===typeOfVideo(v)&&
   (next.season===v.season?next.episode===v.episode+1:next.season===v.season+1&&next.episode===1))playVideo(d,next);
 else message(next?'Следующая серия готова':'Все доступные серии просмотрены');
}
function videoAPI(){
 if(window.VK?.VideoPlayer)return Promise.resolve();
 return apiLoader??=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src='https://vk.com/js/api/videoplayer.js';s.onload=resolve;s.onerror=()=>{apiLoader=null;reject()};document.head.append(s);
 });
}
async function playVideo(d,v){
 stopVideo();
 const start=resumeAt(d,v),src=videoSource(v.url);
 stopMusic();
 const host=$('#screen');
 host.innerHTML=`<iframe allowfullscreen allow="autoplay; encrypted-media; fullscreen; picture-in-picture" title="VK Видео"></iframe><div class="bar"><a class="link" target="_blank" rel="noopener" href="${src.link}">Открыть в VK Видео ↗</a><button class="link" id="done">Серия просмотрена ✓</button></div><small id="playInfo"></small>`;
 const frame=host.querySelector('iframe'),session=playing={frame};
 setupPlayerTools(d,v,src,session,start);
 $('#done').onclick=()=>finish(d,v,false);
 host.scrollIntoView({block:'nearest'});
 if(src.kodik){
  frame.title='Kodik · '+d.title;
  frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-presentation');
  host.querySelector('a').textContent='Открыть в Kodik ↗';
  $('#playInfo').textContent='После просмотра отметь серию, чтобы перейти к следующей.';
  frame.src=src.embed+'?start_from='+start;mark(d,1,v,start);rpc('visit',{id:d.id,kind:'play'}).catch(()=>{});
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
 if(!auth.kodik||(!d.imdb&&!d.slug&&!d.kp))return;
 const info=document.createElement('small');info.textContent='Ищу серии на Kodik…';host.append(info);
 rpc('kodik',{id:d.id}).then(({videos})=>{
  if(!host.isConnected||!modal.open)return;if(playing){info.remove();return}
  info.remove();
  const manual=d.videos||[],links=new Set(manual.map(v=>v.url));
  const extra=videos.filter(v=>!links.has(v.url)&&videoSource(v.url).kodik);
  if(extra.length)renderEpisodes({...d,videos:manual.concat(extra)},manual.find(v=>v.url===host.dataset.selected));
 }).catch(()=>{info.textContent='Поиск Kodik временно недоступен.'});
}
function episodeGrid(d,seasons,v){
 const viewed=new Set(me.finished||[]);
 return '<div class="episodeGrid" role="group" aria-label="Выбрать серию">'+uniq(seasons.map(x=>x.episode)).map(number=>{
  const checked=viewed.has(d.id+'/'+v.season+'/'+number);
  return `<button type="button" class="episodeTile" data-episode-number="${number}" aria-pressed="${number===v.episode}" aria-label="Серия ${number}${checked?', просмотрена':''}">${number}${checked?'<span aria-hidden="true">✓</span>':''}</button>`;
 }).join('')+'</div>';
}
function renderEpisodes(d,selected){
 updateTopics(d);const list=episodes(d),host=$('#series');
 if(!list.length){host.innerHTML='<p class="hint">Для просмотра в приложении пока нет доступных серий.</p>';return}
 const p=progress(d),first=list.filter(x=>x.season===list[0].season&&x.episode===list[0].episode);
 const pref=me.voiceById?.[d.id],pool=list.filter(x=>x.season===p.season&&x.episode===p.episode);
 const match=pool.length?pool:first;
 const v=selected||match.find(x=>x.voice===pref?.voice&&typeOfVideo(x)===pref.track)||match.find(x=>x.url===p.url)||match.find(x=>typeOfVideo(x)===me.track)||match[0];
 const seasons=list.filter(x=>x.season===v.season),versions=seasons.filter(x=>x.episode===v.episode),track=typeOfVideo(v);
 const voices=versions.filter(x=>typeOfVideo(x)===track),kodik=videoSource(v.url).kodik;
 host.dataset.selected=v.url;
 host.innerHTML=`<p class="hint">Доступно серий · ${uniq(list.map(x=>x.season+'/'+x.episode)).length}</p><div class="bar"><select aria-label="Сезон">${uniq(list.map(x=>x.season)).map(n=>opt(n,v.season,'Сезон '+n)).join('')}</select><select aria-label="Серия">${uniq(seasons.map(x=>x.episode)).map(n=>opt(n,v.episode,'Серия '+n)).join('')}</select></div>
 ${episodeGrid(d,seasons,v)}
 <div class="filters tracks">${Object.entries(trackNames).filter(([k])=>k!=='original'||versions.some(x=>typeOfVideo(x)===k)).map(([k,t])=>`<button data-mode="${k}" aria-pressed="${k===track}" ${versions.some(x=>typeOfVideo(x)===k)?'':'disabled'}>${t}</button>`).join('')}</div>
 ${me.track&&me.track!==track?'<small>Предпочитаемый перевод для этой серии недоступен.</small>':''}
 <div class="bar"><select aria-label="Студия перевода">${voices.map(x=>opt(x.url,v.url,x.voice+' · '+(videoSource(x.url).kodik?'Kodik':'VK Видео'))).join('')}</select>
 <button class="primary" id="watch">▶ ${resumeAt(d,v)?'С '+clock(resumeAt(d,v)):esc(v.name)}</button><label><input id="auto" type="checkbox" ${me.auto?'checked':''}> Автопереход</label></div>${issueBox(d,v)}<div id="screen"></div>`;
 const [s,e,a]=host.querySelectorAll('select');
 s.onchange=e.onchange=a.onchange=ev=>{
  let pool=list.filter(x=>x.season==s.value&&(ev.target===s||x.episode==e.value));
  pool=pool.filter(x=>x.episode===pool[0].episode);
  const preferred=pool.filter(x=>typeOfVideo(x)===(me.track||track));
  const next=ev.target===a?voices.find(x=>x.url===a.value):preferred.find(x=>x.voice===v.voice)||preferred[0]||pool[0];
  stopVideo();preferVoice(d,next);renderEpisodes(d,next);
 };
 for(const btn of host.querySelectorAll('[data-episode-number]'))btn.onclick=()=>{
  const number=Number(btn.dataset.episodeNumber);
  if(number===v.episode)return;
  const variants=seasons.filter(x=>x.episode===number);
  const preferred=variants.filter(x=>typeOfVideo(x)===(me.track||track));
  const next=preferred.find(x=>x.voice===v.voice)||preferred[0]||variants[0];
  if(next){stopVideo();preferVoice(d,next);renderEpisodes(d,next);host.querySelector(`[data-episode-number="${number}"]`)?.focus({preventScroll:true})}
 };
 for(const btn of host.querySelectorAll('[data-mode]'))btn.onclick=()=>{
  me.track=btn.dataset.mode;saveMe();
  if(me.track===track)return;
  const next=versions.find(x=>typeOfVideo(x)===me.track);stopVideo();preferVoice(d,next);renderEpisodes(d,next);
 };
 if($('#auto'))$('#auto').onchange=ev=>{me.auto=ev.target.checked;saveMe()};
 $('#watch').onclick=()=>{preferVoice(d,v);playVideo(d,v)};
}
function voteView(d){
 
 const summary=modal.querySelector('.bannerRating'),publicRating=ratingIndex().get(d.id);
 if(summary){summary.hidden=!publicRating;summary.textContent=publicRating?'★ '+ratingText(publicRating)+' · '+publicRating.count+' оценок':''}
 const vote=ratings.find(x=>x.title===d.id);
 $('#stars').innerHTML=[1,2,3,4,5].map(n=>`<button aria-label="${n} из 5" data-stars="${n}" class="${vote?.mine>=n?'gold':''}" ${account?'':'disabled'}>★</button>`).join('')+'<small>'+(vote?vote.average+' из 5 · оценок '+vote.n:'Оцени первым')+'</small>'+(account?'':'<button type="button" class="link" data-member="open">Войти, чтобы оценить</button>');
 $('#stars').onclick=async e=>{
  const stars=+e.target.dataset.stars;if(!stars)return;
  if(!account){message('Войди, чтобы поставить оценку.');document.querySelector('[data-member="open"]')?.click();return}
  try{
   const r=await rpc('rate',{stars,id:d.id});ratings=ratings.filter(x=>x.title!==d.id).concat({...r,mine:stars});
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
 const safe=source&&available&&safePlotSource(source.url);
 const credit=safe?`<small class="plotCredit">${source.manual?'По материалам':'Источник'}: <a class="link" href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.name)}</a>${source.license?' · '+(source.translated?'автоматический перевод и сокращение':'сокращённое описание')+' · <a class="link" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>':''}</small>`:'';
 return `<section class="plotSection"><h3>Сюжет</h3>${available?'<p>'+esc(d.plot)+'</p>'+credit:'<p class="hint">Описание сюжета пока отсутствует.</p>'+(d.plot?'<p class="hint">Сведения о дораме: '+esc(d.plot)+'</p>':'')}</section>`;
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
 ${result?'<p>'+esc(d.why)+'</p><div class="links"><button class="link" data-quiz>Пройти заново</button><button class="link" data-next>Ещё вариант ›</button></div>':''}
 ${typeof trackingCard==='function'?trackingCard(d):''}
 <div role="navigation" class="detailJump" aria-label="Разделы дорамы">${[['filmStory','Сюжет'],['filmEpisodes','Серии'],['filmCast','Актёры'],['filmRelated','Похожие'],['filmTalk','Комментарии']].map(([id,label])=>`<button data-film-jump="${id}">${label}</button>`).join('')}</div>
 <section class="detailSection detailStory" id="filmStory" tabindex="-1">${plotView(d)}
 <aside class="detailStorySide"><div class="detailVote"><h3>Твоя оценка</h3><div class="bar" id="stars"></div></div><div class="bar refs">${officialLinks(d)}</div></aside></section>
 <div class="playerBox detailSection" id="filmEpisodes" tabindex="-1"><h3>Серии и перевод</h3>${d.count?'<small>Серий по каталогу · '+d.count+'</small>':''}<section id="series"></section>
 ${d.viki?'<small>На Viki доступность и языки зависят от региона.</small>':''}</div>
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
 return `<button data-cast="${esc(n)}">${pic?'<img data-actor="'+esc(n)+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="'+esc(pic)+'">':'<i>'+esc(label[0])+'</i>'}${esc(label)}</button>`;
}
async function actorRating(n,root){
 if(!root)return;
 const key=personKey(n);
 let busy=false;
 function draw(r){
  if(!root.isConnected)return;
  root.innerHTML=`<div class="actorScoreSummary"><span class="actorScoreMark">★</span><div><b>${r.n?Number(r.average).toLocaleString('ru-RU',{maximumFractionDigits:1})+'/5':'Нет оценок'}</b><small>${r.n?'Оценок: '+r.n:'Оцени первым'}</small></div></div><div class="actorScoreActions"><div class="actorScoreStars" role="group" aria-label="Оценка актёра">${[1,2,3,4,5].map(x=>'<button aria-label="'+x+' из 5" data-actor-stars="'+x+'" aria-pressed="'+(x===r.mine)+'" class="'+(x<=r.mine?'selected':'')+'" '+(account?'':'disabled')+'>★</button>').join('')}</div><small>${account?(r.mine?'Твоя оценка: '+r.mine+'/5':'Поставь свою оценку'):'Войти, чтобы оценить'}</small>${account?'':'<button type="button" class="discussionReplyButton" data-member="open">Войти</button>'}</div>`;
 }
 if(personalMode()){root.textContent='Оценки доступны при подключении к сервису.';return}
 try{draw(await rpc('actor.rating',{actorKey:key}))}catch{if(root.isConnected)root.textContent='Не удалось загрузить оценку.'}
 root.onclick=async e=>{const b=e.target.closest('[data-actor-stars]');if(!b||!account||busy)return;busy=true;try{draw(await rpc('actor.rate',{actorKey:key,stars:+b.dataset.actorStars}));message('Оценка сохранена')}catch(err){message(err.message)}finally{busy=false}};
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
 <div class="actorBio"><h3>Биография</h3><p class="bio">${bio||'Подтверждённая биография пока не добавлена.'}</p>${slug?'<a class="link" target="_blank" rel="noopener noreferrer" href="https://mydramalist.com/people/'+esc(slug)+'">Профиль на MyDramaList ↗</a>':''}</div></section>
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
 show(actorDetailMarkup(n,list,pic,birth,localName,place,name,slug));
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

