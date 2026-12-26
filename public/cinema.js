'use strict';
const statusNames=['Без статуса','Смотрю','В планах','Просмотрено','Брошено'];
const byTime=(a,b)=>progress(b).stamp-progress(a).stamp;
const progress=d=>me.history[d.id]||{};
const today=()=>new Date().toLocaleDateString('sv-SE');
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
 const pool=visible(),favs=seed?[seed]:pool.filter(d=>saved.has(d.id)||[1,3].includes(progress(d).state)||ratings.some(x=>x.title===d.id&&x.mine>=4));
 const score=d=>favs.reduce((n,f)=>n+affinity(d,f),0);
 return pool.filter(d=>!favs.includes(d)&&(seed||![3,4].includes(progress(d).state))).sort((a,b)=>score(b)-score(a)||b.year-a.year).slice(0,10);
}
function rail(list,subtitle=d=>d.year+' · '+d.genre,top=false){
 return `<div class="rail ${top?'ranked':''}">${list.map((d,i)=>`<button data-open="${d.id}">${top?'<strong>'+(i+1)+'</strong>':''}<img loading="lazy" src="${art(d)}" alt=""><b>${esc(d.title)}</b><small>${esc(subtitle(d))}</small></button>`).join('')}</div>`;
}
const episodeLabel=v=>`С${v.season} · Серия ${v.episode}`;
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function homeRows(){
 const pool=visible(),hits=popular.map(h=>movie(h.title)).filter(available).slice(0,10);
 const top=uniq([...hits,...[130,74,111,143,151,159,61,23,1,7].map(movie),...pool].filter(available)).slice(0,10);
 const next=pool.filter(d=>progress(d).state===1).sort(byTime);
 const latest=pool.filter(d=>d.videos?.length);
 const fresh=d=>[...d.videos].sort((a,b)=>b.added-a.added)[0];
 latest.sort((a,b)=>fresh(b).added-fresh(a).added);
 return (next.length?heading('Продолжить просмотр')+rail(next,d=>progress(d).url?episodeLabel(progress(d))+' · '+clock(progress(d).time):'Смотрю'):'')+
 heading('Топ-10 недели','<button class="link" data-nav="catalog">Каталог ›</button>')+
 '<p class="note">'+(hits.length?'По открытиям за 7 дней'+(hits.length<10?' · остальные места выбрала редакция':''):'Выбор редакции · собираем первые просмотры')+'</p>'+
 rail(top,d=>hits.includes(d)?'Открытий за неделю · '+popular.find(h=>h.title===d.id).n:d.country,true)+
 heading('Новые серии')+(latest.length?rail(latest.slice(0,12),d=>episodeLabel(fresh(d))+' · '+fresh(d).voice):'<div class="box slim">Здесь появятся серии, когда редакция добавит видео из ВК.</div>')+
 heading('Для тебя','<button class="link" data-quiz>Дорамометр ›</button>')+
 '<p class="note">'+(saved.size||Object.keys(me.history).length||ratings.some(r=>r.mine>=4)?'По твоим избранным дорамам, оценкам и просмотрам':'Начни с новинок или отметь любимые дорамы')+'</p>'+rail(suggest())+
 heading('Недавно добавили','<button data-nav="new100">Подборка 100 ›</button>')+rail(pool.slice(-10).reverse())+
 heading('Подборки','<button data-nav="collections">Все подборки ›</button>')+shelves(collections.slice(0,3))+
 winterHeading()+posters(winterPicks());
}
let playing,apiLoader;
function stopVideo(){
 if(!playing)return;
 const old=playing;playing=null;
 try{old.player?.destroy?.()}catch{}
 old.frame.remove();saveMe();
}
function episodes(d){
 return (d.videos||[]).slice().sort((a,b)=>a.season-b.season||a.episode-b.episode);
}
function following(d,v){
 const later=episodes(d).filter(x=>x.season>v.season||x.season===v.season&&x.episode>v.episode);
 return later.find(x=>x.voice===v.voice&&x.season===later[0].season&&x.episode===later[0].episode)||later[0];
}
function mark(d,state,v=null,time=0){
 const p=progress(d);
 me.history[d.id]={...p,state,stamp:Date.now(),...(v?{url:v.url,season:v.season,episode:v.episode,time}:{})};
 saveMe();if($('#myState'))$('#myState').value=state;
}
function finish(d,v,auto){
 const next=following(d,v);
 me.finished=uniq([...me.finished,d.id+'/'+v.season+'/'+v.episode]);
 quest('episode');mark(d,next?1:3,next||v,0);
 stopVideo();renderEpisodes(d,next||v);
 if(next&&auto&&me.auto)playVideo(d,next);
 else message(next?'Следующая серия готова':'Все доступные серии просмотрены');
}
function videoAPI(){
 if(window.VK?.VideoPlayer)return Promise.resolve();
 return apiLoader??=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src='https://vk.com/js/api/videoplayer.js';s.onload=resolve;s.onerror=reject;document.head.append(s);
 });
}
async function playVideo(d,v){
 stopVideo();
 const start=progress(d).url===v.url?Math.floor(progress(d).time):0,src=videoSource(v.url);
 const host=$('#screen');
 host.innerHTML=`<iframe allowfullscreen allow="autoplay; encrypted-media; fullscreen; picture-in-picture" title="VK Видео"></iframe><div class="bar"><a class="link" target="_blank" rel="noopener" href="${src.link}">Открыть в VK Видео ↗</a><button class="link" id="done">Серия просмотрена ✓</button></div><small id="playInfo"></small>`;
 const frame=host.querySelector('iframe'),session=playing={frame};
 $('#done').onclick=()=>finish(d,v,false);
 host.scrollIntoView({block:'nearest'});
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
   if(previous!==null&&delta>0&&delta<5)me.seconds+=Math.min(delta,(now-wall)/1000);
   previous=time;wall=now;
   if(Math.floor(progress(d).time)!==Math.floor(time))mark(d,1,v,time);
  });
  player.on('ended',()=>{if(playing===session)finish(d,v,true)});
 }catch{if(playing===session)$('#playInfo').textContent='Автопереход недоступен. Отметь серию вручную.'}
}
function renderEpisodes(d,selected){
 const list=episodes(d),host=$('#series');
 if(!list.length){host.innerHTML='<small>Редакция пока не добавила видео.</small>';return}
 const p=progress(d),v=selected||list.find(x=>x.url===p.url)||list[0];
 const seasons=list.filter(x=>x.season===v.season),voices=seasons.filter(x=>x.episode===v.episode);
 host.innerHTML=`<div class="bar"><select aria-label="Сезон">${uniq(list.map(x=>x.season)).map(n=>opt(n,v.season,'Сезон '+n)).join('')}</select><select aria-label="Серия">${uniq(seasons.map(x=>x.episode)).map(n=>opt(n,v.episode,'Серия '+n)).join('')}</select><select aria-label="Озвучка">${voices.map(x=>opt(x.voice,v.voice)).join('')}</select></div>
 <div class="bar"><button class="primary" id="watch">▶ ${p.url===v.url&&p.time?'С '+clock(p.time):esc(v.name)}</button><label><input id="auto" type="checkbox" ${me.auto?'checked':''}> Автопереход</label></div><div id="screen"></div>`;
 const [s,e,a]=host.querySelectorAll('select');
 s.onchange=e.onchange=a.onchange=ev=>{
  const pool=list.filter(x=>x.season==s.value&&(ev.target===s||x.episode==e.value));
  stopVideo();renderEpisodes(d,pool.find(x=>x.voice===a.value&&x.episode===pool[0].episode)||pool[0]);
 };
 $('#auto').onchange=ev=>{me.auto=ev.target.checked;saveMe()};
 $('#watch').onclick=()=>playVideo(d,v);
}
function voteView(d){
 const vote=ratings.find(x=>x.title===d.id);
 $('#stars').innerHTML=[1,2,3,4,5].map(n=>`<button aria-label="${n} из 5" data-stars="${n}" class="${vote?.mine>=n?'gold':''}">★</button>`).join('')+'<small>'+(vote?vote.average+' из 5 · оценок '+vote.n:'Оцени первым')+'</small>';
 $('#stars').onclick=async e=>{
  const stars=+e.target.dataset.stars;if(!stars)return;
  try{
   const r=await rpc('rate',{stars,id:d.id});ratings=ratings.filter(x=>x.title!==d.id).concat({...r,mine:stars});
   if(+modal.dataset.titleId===d.id)voteView(d);quest('rate');
  }catch{message('Не удалось сохранить оценку')}
 };
}
async function reviews(d){
 const box=$('#reviews');
 try{
  const comments=await rpc('reviews',{id:d.id});
  box.innerHTML=comments.map(r=>`<div class="box"><small>${r.kind==='review'?'Отзыв':'Комментарий'} · ${new Date(r.stamp).toLocaleDateString('ru')} ${r.visible?'':'· На проверке'}</small><p>${esc(r.comment)}</p>${r.mine||editor?'<button class="link" data-remove="'+r.id+'">Удалить</button>':''}</div>`).join('')||'<small>Пока нет записей. Поделись впечатлениями без спойлеров.</small>';
  box.onclick=async e=>{if(e.target.dataset.remove)try{await rpc('remove',{id:+e.target.dataset.remove});if(box.isConnected)reviews(d)}catch{message('Удалить запись не удалось')}};
 }catch{box.textContent='Обсуждение временно недоступно'}
}
function openMovie(d,result){
 show(`<div class="film"><div class="still" style="--still:url(${coverHero(d)})"><img src="${art(d)}" alt=""><div><small>${result?'Твоя дорама на вечер':esc(d.original)}</small>${titleBar(d.title)}<p>${d.year} · ${esc(d.country)}<br>${esc(d.genre)}</p></div></div>
 <div class="bar"><select aria-label="Статус" id="myState">${statusNames.map((x,i)=>opt(i,progress(d).state||0,x)).join('')}</select><button class="secondary" data-like="${d.id}"></button><button class="circle" aria-label="Поделиться" data-share="${d.id}">${icon('share')}</button>${editor?'<button class="link" data-edit="'+d.id+'">Изменить</button>':''}</div>
 ${result?'<p>'+esc(d.why)+'</p><div class="links"><button class="link" data-quiz>Пройти заново</button><button class="link" data-next>Ещё вариант ›</button></div>':''}
 <div class="bar" id="stars"></div><p>${esc(d.plot)}</p>
 <h3>VK Видео</h3><section id="series"></section>
 <h3>В ролях</h3><div class="bar people">${castOf(d).map(actorChip).join('')}</div>
 <h3>Похожие дорамы</h3>${rail(suggest(d).slice(0,6))}
 <h3>Обсуждение</h3><form id="feedback" class="form"><textarea required maxlength="1000" placeholder="Напиши о дораме без спойлеров" aria-label="Текст"></textarea><div class="bar"><select aria-label="Вид записи"><option value="review">Отзыв</option><option value="comment">Комментарий</option></select><button class="primary">На проверку</button></div></form><section id="reviews">Загрузка…</section></div>`);
 modal.dataset.titleId=d.id;refreshHearts();voteView(d);reviews(d);renderEpisodes(d);quest('open');
 $('#myState').onchange=e=>{mark(d,+e.target.value);message('Статус сохранён')};
 $('#feedback').onsubmit=async e=>{
  e.preventDefault();const f=e.target;f.querySelector('button').disabled=true;
  try{await rpc('feedback',{id:d.id,text:f.querySelector('textarea').value.trim(),kind:f.querySelector('select').value});if(f.isConnected){f.reset();reviews(d);message('Запись отправлена на проверку')}}
  catch(err){message(err.message)}finally{f.querySelector('button').disabled=false}
 };
 rpc('visit',{id:d.id,kind:'open'}).catch(()=>{});
}
function photoFor(n){
 const d=visible().find(d=>Object.hasOwn(d.photos||{},n)&&d.photos[n]);
 return d?mediaURL(d.photos[n]):'';
}
function actorChip(n){
 const pic=photoFor(n);
 return `<button data-cast="${esc(n)}">${pic?'<img alt="" src="'+pic+'">':'<i>'+esc(n[0])+'</i>'}${esc(n)}</button>`;
}
async function actorPage(n){
 const list=visible().filter(d=>castOf(d).includes(n)),pic=photoFor(n);
 show(`<div class="portrait">${pic?'<img alt="" src="'+pic+'">':''}</div>${titleBar(n)}<p class="hint">В каталоге · ${labelCount(list.length)}</p>${list.map(d=>smallPick(d)).join('')}`);
 refreshHearts();if(pic)return;
 const node=$('.portrait');
 try{
  const url='https://ru.wikipedia.org/w/api.php?origin=*&action=query&format=json&prop=pageimages%7Cpageterms&piprop=thumbnail&pithumbsize=320&pilicense=free&redirects=1&titles='+encodeURIComponent(n+'|'+n+' (актёр)|'+n+' (актриса)');
  const data=await (await fetch(url,{credentials:'omit'})).json();
  const person=Object.values(data.query.pages).find(p=>p.thumbnail&&/акт[её]р|актрис/i.test(p.terms?.description?.join(' ')));
  if(person&&new URL(person.thumbnail.source).origin==='https://upload.wikimedia.org'){
   node.innerHTML=`<img src="${esc(person.thumbnail.source)}" alt=""><a class="link" target="_blank" rel="noopener" href="https://ru.wikipedia.org/?curid=${Number(person.pageid)}">Фото и авторство · Википедия ↗</a>`;
  }
 }catch{}
}

