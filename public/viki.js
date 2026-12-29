'use strict';
// Viki: catalog-grounded conversation. No WebGPU, model files or client API secrets.
const vikiCloud={enabled:false,checked:false,pending:null};
let vikiConversation=[],vikiScope='',vikiContext={},vikiGeneration=0,vikiController=null;
const vikiTips=['Подбери по моему вкусу','Что посмотреть сегодня?','Корея · романтика','Новые серии'];
const vikiNorm=s=>norm(String(s||''));
const vikiText=s=>String(s||'').toLowerCase().replace(/ё/g,'е');
function vikiSession(){
 const scope=localKey;
 if(scope!==vikiScope){vikiController?.abort();vikiGeneration++;vikiScope=scope;vikiConversation=[];vikiContext={};}
}
function vikiTitle(text,pool=visible()){
 const q=vikiNorm(text);if(!q)return [];
 const exact=pool.filter(d=>[d.title,d.original,d.alias].some(v=>vikiNorm(v)===q));
 if(exact.length)return exact;
 let longest=0,found=[];
 for(const d of pool){const size=Math.max(...[d.title,d.original,d.alias].map(v=>{const n=vikiNorm(v);return n.length>=4&&q.includes(n)?n.length:0}));
  if(size>longest){longest=size;found=[d]}else if(size&&size===longest)found.push(d)
 }
 return found;
}
function vikiActors(text){
 const q=vikiNorm(text),out=new Map();
 if(!q)return [];
 for(const [name,info] of actorIndex){const forms=[name,info?.[0],info?.[4]].map(vikiNorm);const rank=Math.max(...forms.map(n=>n.length>=4&&q.includes(n)?n.length:0));if(!rank)continue;
  const k=info?.[2]||name,old=out.get(k);if(!old||rank>old.rank)out.set(k,{name,rank});
 }
 const list=[...out.values()].sort((a,b)=>b.rank-a.rank);return list.length?list.filter(x=>x.rank===list[0].rank).slice(0,3).map(x=>x.name):[];
}
function vikiFilters(text,previous={}){
 const q=vikiText(text),follow=/^(а |только |но |без |с |не |лучше |и |еще|другие|другой|более |понрав|покажи еще)/.test(q),f=follow?{...previous,genres:[...(previous.genres||[])],exclude:[...(previous.exclude||[])],countries:[...(previous.countries||[])]}:{genres:[],exclude:[],countries:[]};
 const positive=[],negative=[];
 for(const [re,g] of genreTerms){if(!re.test(q))continue;
  const match=q.match(re),prefix=q.slice(Math.max(0,match.index-18),match.index);
  if(/(?:без|не|кроме|исключи)\s+(?:\S+\s+)?$/.test(prefix))negative.push(g);else positive.push(g);
 }
 f.genres=uniq([...(f.genres||[]),...positive]).filter(g=>!negative.includes(g));f.exclude=uniq([...(f.exclude||[]),...negative]).filter(g=>!positive.includes(g));
 const countriesHit=countryTerms.filter(([re])=>re.test(q)).map(x=>x[1]);if(countriesHit.length)f.countries=countriesHit;
 const range=q.match(/(?:с|от)\s*((?:19|20)\d\d)\s*(?:по|до|[-–])\s*((?:19|20)\d\d)/);
 const after=q.match(/(?:после|начиная с|не раньше|от|с)\s*((?:19|20)\d\d)/),before=q.match(/(?:до|не позднее)\s*((?:19|20)\d\d)/),year=q.match(/(?:19|20)\d\d/);
 if(range){f.from=range[1];f.to=range[2]}else if(after){f.from=after[1];f.to=''}else if(before){f.to=before[1];f.from=''}else if(year){f.from=f.to=year[0]}
 if(/новин|свеж|новы[ехй]/.test(q))f.sort='new';
 if(/популяр|лучш|рейтинг|высок.*оцен/.test(q))f.sort='rating';
 if(/онгоинг|выходят|в эфире/.test(q))f.air='live';else if(/завершен|полностью вышл/.test(q))f.air='done';else if(/премьер|скоро выйд/.test(q))f.air='soon';
 if(/не смотрел|не видела|не смотрела|не просмотрен|новое для меня/.test(q))f.unseen=true;
 if(/без спойлер/.test(q))f.noSpoilers=true;
 return f;
}
const vikiStrongFilters=f=>!!(f.genres?.length||f.exclude?.length||f.countries?.length||f.from||f.to||f.air||f.sort||f.unseen);
function vikiSelect(f,{pool=visible(),actor=''}={}){
 const score=ratingIndex(),items=pool.filter(d=>available(d)&&(!actor||castOf(d).includes(actor))&&(!f.countries?.length||f.countries.includes(d.country))&&!(f.genres||[]).some(g=>!d.genre.split(', ').includes(g))&&!(f.exclude||[]).some(g=>d.genre.split(', ').includes(g))&&(!f.from||d.year>=+f.from)&&(!f.to||d.year<=+f.to)&&(!f.air||airState(d)===f.air)&&(!f.unseen||![1,3].includes(progress(d).state)));
 const rating=d=>score.get(d.id)?.average||0;
 return items.sort((a,b)=>f.sort==='new'?b.year-a.year||rating(b)-rating(a):f.sort==='rating'?rating(b)-rating(a)||(score.get(b.id)?.count||0)-(score.get(a.id)?.count||0)||b.year-a.year:rating(b)-rating(a)||b.year-a.year);
}
function vikiDescribe(d,q){
 const title='«'+d.title+'»',head=[d.year,d.country,d.genre].filter(Boolean).join(' · ');
 if(/сколько.*сер|количество.*сер|серий|эпизод/.test(q)&&!/где|смотр|озвуч|перевод/.test(q))return {line:title+': '+(d.count?d.count+' серий по каталогу.':'Количество серий пока не подтверждено.'),ids:[d.id],action:['dates', 'Расписание серий',d.id],exact:true};
 if(/кто.*игра|актер|в ролях|состав/.test(q))return {line:'В «'+d.title+'» в каталоге указаны: '+castOf(d).join(', ')+'.',ids:[d.id],actors:castOf(d).slice(0,6),exact:true};
 if(/год|когда выш|стран|жанр/.test(q)&&!/подбери|посоветуй|похож/.test(q))return {line:title+' · '+head+'.',ids:[d.id],exact:true};
 if(/рейтинг|оценк/.test(q)){const r=ratingIndex().get(d.id);return {line:title+': '+(r?r.average.toLocaleString('ru-RU')+' из 5 · оценок '+r.count+'.':'Зрители Wiki Dorama ещё не поставили оценку.'),ids:[d.id],exact:true}}
 if(/где смотреть|озвуч|субтит|перевод|доступн|смотреть онлайн/.test(q)){const n=uniq(episodes(d).map(epKey)).length;return {line:title+': '+(n?'в каталоге доступны '+n+' серий. В карточке выбери нужный перевод.':'в каталоге пока нет подтверждённых видео. Открой карточку, чтобы посмотреть официальные источники.'),ids:[d.id],exact:true}}
 if(/когда.*сер|календар|расписан|следующ.*сер/.test(q)){const next=datesOf(d).filter(r=>r.date>=today()).sort((a,b)=>a.date.localeCompare(b.date))[0];return {line:title+': '+(next?epText(next.key)+' · '+displayDate(next.date)+'.':'Подтверждённой будущей даты пока нет.'),ids:[d.id],action:['dates','Открыть расписание',d.id],exact:true}}
 return {line:title+' · '+head+'.\n'+(d.plotAvailable===false?'Подтверждённое описание пока отсутствует.':d.plot||'Подтверждённое описание пока отсутствует.'),ids:[d.id],exact:true};
}
function vikiAnswer(text,state=vikiContext){
 const q=vikiText(text),n=vikiNorm(text),more=/^(еще|ещеварианты|ещедорамы|другие|другойвариант|дальше|продолжай)$/.test(n);
 if(more&&state.ids){const ids=state.ids.slice(state.pointer||0,(state.pointer||0)+4);state.pointer=(state.pointer||0)+ids.length;return {line:ids.length?'Вот следующие варианты по твоим условиям.':'Все подходящие варианты уже показала. Можем изменить страну или жанр.',ids,tips:ids.length?['Ещё','Другой жанр','На вечер']:['По моему вкусу','На вечер']}}
 if(/^(привет|приветвики|здравствуй|вики|приветик)$/.test(n))return {line:'Привет! Я Вики, твоя помощница в мире дорам. Расскажи, какого настроения хочется сегодня.',tips:vikiTips,exact:true};
 if(/спасибо|благодар/.test(q))return {line:'Всегда пожалуйста! Приятного просмотра 💚',tips:vikiTips,exact:true};
 if(/календар|новые серии|что выходит|эфиры/.test(q)&&!vikiTitle(text).length)return {line:'В календаре собраны подтверждённые даты эфиров, премьеры и финалы. Можно выбрать страну и день.',action:['calendar','Календарь серий'],exact:true};
 if(/мои дорамы|истори[яю] просмотра|продолжить просмотр/.test(q)){const watching=visible().filter(d=>progress(d).state===1).sort(byTime);return {line:watching.length?'Вот дорамы, которые ты сейчас смотришь.':'Пока нет дорам со статусом «Смотрю». Добавь понравившуюся в библиотеку.',ids:watching.slice(0,4).map(d=>d.id),action:['profile-library','Мои дорамы'],exact:true}}
 if(/(?:профиль|аккаунт|привязать|вход|авторизац|гугл|google)/.test(q)&&/как|где|войти|настрой|привяз|синхрон/.test(q))return {line:'В профиле открой «Настройки». Там управление входом, связью Google и ВК, а также синхронизацией.',action:['profile-settings','Настройки профиля'],exact:true};
 if(/(?:клуб|подписк|обсужден)/.test(q)&&/как|где|откры|покажи/.test(q))return {line:'В клубе зрителей можно обсуждать дорамы и обмениваться подборками.',action:['community','Клуб зрителей'],exact:true};
 const titles=vikiTitle(text),reference=!titles.length&&state.lastTitle&&/^(а сколько|а кто|а когда|а где|а какой|а какая|сколько|какой|какая|кто|когда|где|расскажи|похож)/.test(q)?movie(state.lastTitle):null;
 if(titles.length===1||reference){const d=titles[0]||reference;state.lastTitle=d.id;
  if(/похож|что.*после|напомина|как\s+у/.test(q)){const ids=suggest(d).map(x=>x.id);state.ids=ids;state.pointer=Math.min(4,ids.length);return {line:'Если понравилась «'+d.title+'», попробуй эти истории: общие жанры, страна или актёры.',ids:ids.slice(0,4),tips:['Ещё','На вечер']}}
  if(!/подбери|посоветуй|найди.*дорам.*с .*роль/.test(q)||!vikiStrongFilters(vikiFilters(text)))return vikiDescribe(d,q);
 }
 if(titles.length>1){state.ids=titles.map(d=>d.id);state.pointer=Math.min(4,titles.length);return {line:'Нашла несколько совпадений. Выбери нужную дораму по названию и году.',ids:state.ids.slice(0,4),tips:['Ещё','На вечер'],exact:true}}
 const actors=vikiActors(text),f=vikiFilters(text,state.filters||{});state.filters=f;
 if(actors.length&&/кто|актер|биограф|расскажи.*про/.test(q)&&!/дорам|фильм|сериал|посмотр/.test(q))return {line:'Нашла актёра в каталоге. В профиле есть фото и фильмография.',actors,exact:true};
 if(/по моему вкусу|мои предпочтения|для меня|с учетом вкуса/.test(q)){const ids=suggest().map(d=>d.id);state.ids=ids;state.pointer=4;return {line:'Подобрала истории с учётом твоих жанров, любимых актёров, оценок и просмотров.',ids:ids.slice(0,4),tips:['Ещё','Что посмотреть сегодня?']}}
 if(vikiStrongFilters(f)||actors.length||(/^(а |только |без |но )/.test(q)&&state.actor)){
  if(actors.length)state.actor=actors[0];else if(!/^(а |только |без |но |и )/.test(q))state.actor='';
  const pool=vikiSelect(f,{actor:state.actor||''}),ids=pool.map(d=>d.id);state.ids=ids;state.pointer=4;
  if(!ids.length)return {line:'По этим условиям ничего не нашла. Попробуй убрать один из фильтров или выбери другой жанр.',tips:['На вечер','Хочу романтику','По моему вкусу'],exact:true};
  const description=[...(f.countries||[]),...(f.genres||[]),...(f.exclude||[]).map(g=>'без '+g),f.from&&f.to&&f.from===f.to?f.from:f.from?'от '+f.from:f.to?'до '+f.to:'',state.actor].filter(Boolean).join(' · ');
  return {line:'Нашла '+labelCount(ids.length)+(description?' по запросу «'+description+'»':'')+'. Вот несколько вариантов.',ids:ids.slice(0,4),tips:ids.length>4?['Ещё','Только романтика','Без фэнтези']:['На вечер','По моему вкусу']};
 }
 const old=reply(text);if(old.action||old.ids?.length){if(old.ids?.length){state.ids=old.ids;state.pointer=old.ids.length;state.lastTitle=old.ids.length===1?old.ids[0]:state.lastTitle;}return old}
 if(/помощ|что ты умеешь|как.*поиск/.test(q))return {line:'Могу подобрать дораму, найти актёра, рассказать о сюжете без спойлеров, уточнить число серий, показать календарь или открыть раздел сайта.',tips:vikiTips,exact:true};
 return {line:'Пока не нашла точного ответа в каталоге. Уточни название дорамы, актёра, жанр или страну.',tips:vikiTips};
}
function vikiAction(action){
 if(!action)return '';
 const [route,label,id]=action;
 const attr=route==='dates'&&id?'data-dates="'+Number(id)+'"':['calendar','community','quiz','tree','present'].includes(route)?'data-'+route:'data-nav="'+esc(route)+'"';
 return '<button class="secondary vikiAction" '+attr+'>'+esc(label)+'</button>';
}
// Format only a small, safe subset of model formatting; never inject model HTML.
function vikiRichText(value){
 const inline=text=>esc(text).replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>').replace(/__([^_\n]+)__/g,'<strong>$1</strong>');
 const lines=String(value||'').trim().replace(/([^\n])\s+(?=\d{1,2}[.)]\s+(?:\*\*|["«]))/g,'$1\n').split(/\n+/).map(s=>s.trim()).filter(Boolean);
 let out='',list='';
 for(const line of lines){
  const item=line.match(/^(\d{1,2}[.)]|[-•])\s+(.+)/),type=item?( /^\d/.test(item[1])?'ol':'ul'):'';
  if(list!==type){if(list)out+='</'+list+'>';if(type)out+='<'+type+'>';list=type}
  out+=item?'<li>'+inline(item[2])+'</li>':'<p>'+inline(line.replace(/^#{1,4}\s+/,''))+'</p>';
 }
 if(list)out+='</'+list+'>';
 return out;
}
function vikiAnswerText(entry){
 // Recommendations already have clickable cards; keep the chat brief, with full AI detail one tap away.
 if(entry.cloud && entry.catalogLine && (entry.ids||[]).length>=2 && entry.line.length>360){
  return vikiRichText(entry.catalogLine)+'<details class="vikiMore"><summary>Подробный ответ ИИ</summary><div class="vikiMoreText">'+vikiRichText(entry.line)+'</div></details>';
 }
 return vikiRichText(entry.line);
}
function vikiRevealLatest(log){
 if(!log)return;
 const latest=log.querySelector('.vikiAnswer:last-child'),question=latest?.previousElementSibling;
 if(!latest||!question){log.scrollTop=log.scrollHeight;return}
 // Read the start of the newest exchange if it exceeds the viewport, rather than jumping past it.
 const position=log.scrollTop+question.getBoundingClientRect().top-log.getBoundingClientRect().top-10;
 log.scrollTop=Math.max(0,Math.min(log.scrollHeight-log.clientHeight,position));
}
function vikiBubble(entry,index){
 if(entry.user)return '<div class="vikiMessage vikiMine"><p>'+esc(entry.user)+'</p></div>';
 const ids=(entry.ids||[]).filter(id=>available(movie(id)));
 return '<article class="vikiMessage vikiAnswer" data-viki-message="'+index+'"><img class="vikiFace" src="assets/viki-2.webp" alt=""><div class="vikiAnswerBody"><div class="vikiMessageMeta"><b>Вики</b><span data-viki-source data-pending="'+!!entry.pending+'">'+ (entry.cloud?'Облачный ИИ':entry.pending?'Уточняю ответ…':'По каталогу')+'</span></div><div class="vikiText" data-viki-text>'+vikiAnswerText(entry)+'</div>'+vikiAction(entry.action)+(entry.actors?.length?'<div class="people vikiActors">'+entry.actors.map(actorChip).join('')+'</div>':'')+(ids.length?'<div class="vikiPicks">'+ids.map(id=>smallPick(movie(id),true)).join('')+'</div>':'')+'</div></article>';
}
const vikiCanCloud=()=>!localEdition&&!fileEdition&&vikiCloud.enabled;
function vikiMode(){try{return sessionStorage.getItem('wiki_dorama_viki_cloud')!=='off'}catch{return true}}
function vikiStatusUI(root){
 if(!root?.isConnected)return;const b=root.querySelector('[data-viki-mode]'),status=root.querySelector('[data-viki-status]'),note=root.querySelector('[data-viki-privacy]');
 b.hidden=!vikiCanCloud();b.setAttribute('aria-pressed',String(vikiCanCloud()&&vikiMode()));b.innerHTML=icon('glint')+(vikiMode()?' Облачный ИИ: вкл.':' Облачный ИИ: выкл.');
 status.textContent=vikiCanCloud()&&vikiMode()?'ИИ подключён':vikiCloud.checked?'По каталогу':'Подключение…';status.dataset.online=String(vikiCanCloud()&&vikiMode());
 note.textContent=vikiCanCloud()&&vikiMode()?'В облако отправляется вопрос и публичные данные выбранных дорам. Личные данные профиля не отправляю.':'Ответы по каталогу работают даже без облачной модели. Никаких загрузок.';
}
async function vikiCheck(root){
 if(localEdition||fileEdition){vikiCloud.checked=true;return vikiStatusUI(root)}
 if(!vikiCloud.pending)vikiCloud.pending=rpc('viki.status').then(r=>{vikiCloud.enabled=!!r.enabled}).catch(()=>{vikiCloud.enabled=false}).finally(()=>{vikiCloud.checked=true;vikiCloud.pending=null});
 await vikiCloud.pending;vikiStatusUI(root);
}
function vikiFacts(entry){
 return (entry.ids||[]).map(movie).filter(available).slice(0,5).map(d=>({title:d.title,year:d.year,country:d.country,genre:d.genre,episodes:d.count||null,plot:d.plotAvailable===false?'':String(d.plot||'').slice(0,260)}));
}
async function vikiEnhance(question,entry,root,index){
 if(!vikiCanCloud()||!vikiMode()||entry.exact||entry.action||vikiController)return;
 const generation=vikiGeneration,owner=vikiScope,controller=new AbortController();vikiController=controller;entry.pending=true;vikiStatusUI(root);
 const locate=()=>{const active=modal.querySelector('.vikiChatV2'),i=vikiConversation.indexOf(entry);return i<0?null:active?.querySelector('[data-viki-message="'+i+'"]')};
 const tag=locate()?.querySelector('[data-viki-source]');if(tag){tag.textContent='Уточняю ответ…';tag.dataset.pending='true'}
 try{
  const result=await fetch(service+'/api',{method:'POST',credentials:'omit',referrerPolicy:'strict-origin',body:JSON.stringify({op:'viki.ask',key:identity,question:question.slice(0,400),facts:vikiFacts(entry),draft:entry.line.slice(0,500)}),redirect:'error',signal:typeof AbortSignal.any==='function'?AbortSignal.any([controller.signal,requestTimeout(20000)]):requestTimeout(20000)});
  const data=await result.json();if(!result.ok||typeof data.text!=='string'||!data.text.trim())throw Error();
  if(controller.signal.aborted||generation!==vikiGeneration||owner!==vikiScope)return;
  entry.catalogLine=entry.line;entry.line=data.text.slice(0,900);entry.cloud=true;
  const node=locate()?.querySelector('[data-viki-text]');if(node){const log=node.closest('.vikiLog'),atEnd=log.scrollHeight-log.scrollTop-log.clientHeight<48;node.innerHTML=vikiAnswerText(entry);if(atEnd)vikiRevealLatest(log)}
 }catch{}finally{entry.pending=false;if(generation===vikiGeneration&&owner===vikiScope){const current=locate()?.querySelector('[data-viki-source]');if(current){current.textContent=entry.cloud?'Облачный ИИ':'По каталогу';current.dataset.pending='false'}}if(vikiController===controller)vikiController=null;}
}
function vikiChat(){
 vikiSession();
 show(`<div class="vikiChatV2"><section class="vikiHero"><div class="vikiHeroFace">${fox()}</div><div class="vikiIdentity"><h2 tabindex="-1" id="modal-title">Вики <span>AI</span></h2><p data-viki-status>Подключение…</p></div><details class="vikiMenu"><summary aria-label="Настройки Вики" title="Настройки Вики"><svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg></summary><div class="vikiMenuPanel"><button data-viki-mode hidden>${icon('glint')} Облачный ИИ</button><button data-look>${icon('user')} Образ Вики</button><div class="vikiPrivacy" data-viki-privacy>Ответы по каталогу работают без скачивания модели.</div></div></details><button class="vikiNew" data-viki-reset aria-label="Новый чат" title="Новый чат">${icon('edit')}</button></section>
 <div id="vikiLog" class="vikiLog" role="log" aria-label="Переписка с Вики" aria-live="polite">${vikiConversation.length?vikiConversation.map(vikiBubble).join(''):`<div class="vikiWelcome"><div class="vikiWelcomeFace"><img src="assets/viki-3.webp" alt=""></div><div class="vikiWelcomeText"><small>ТВОЯ ПОМОЩНИЦА ПО ДОРАМАМ</small><h3>Что посмотрим сегодня?</h3><p>Подберу дораму, найду актёра или расскажу о сюжете без спойлеров.</p></div><div class="vikiQuick">${[['Подбор по вкусу',vikiTips[0],'star'],['На вечер',vikiTips[1],'moon'],['Корея · романтика',vikiTips[2],'heart'],['Новые серии',vikiTips[3],'play']].map(([label,v,i])=>'<button data-viki-ask="'+esc(v)+'">'+icon(i)+'<span>'+esc(label)+'</span>'+icon('prev')+'</button>').join('')}</div></div>`}</div>
 <div class="vikiBottom"><div class="vikiSuggestions" aria-label="Подсказки" hidden></div><form id="vikiAsk" class="vikiComposer"><label class="sr-only" for="vikiQuestion">Вопрос для Вики</label><textarea rows="1" id="vikiQuestion" maxlength="400" placeholder="Напиши Вики…" autocomplete="off"></textarea><button class="vikiSend" type="submit" aria-label="Отправить" title="Отправить"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></button></form><p class="vikiFooterNote">Без скачивания модели <span>•</span> Ответы основаны на каталоге</p></div></div>`);
 const root=modal.querySelector('.vikiChatV2'),log=root.querySelector('#vikiLog'),field=root.querySelector('#vikiQuestion');
 function resizeField(){field.style.height='auto';field.style.height=Math.min(106,Math.max(28,field.scrollHeight))+'px';root.querySelector('.vikiSend').disabled=!field.value.trim()}
 function update(){if(!root.isConnected)return;const tips=root.querySelector('.vikiSuggestions'),choices=vikiConversation.length?(vikiConversation.at(-1)?.tips||[]).slice(0,3):[];tips.hidden=!choices.length;tips.innerHTML=choices.map(v=>'<button data-viki-ask="'+esc(v)+'">'+esc(v)+'</button>').join('');refreshHearts();resizeField();vikiRevealLatest(log);}
 function ask(text){
  text=String(text||'').trim().slice(0,400);if(!text||vikiScope!==localKey)return;root.querySelector('.vikiMenu').open=false;
  if(vikiController){vikiController.abort();vikiController=null;for(const e of vikiConversation)e.pending=false;}
  earn('chat');emotion('✦');const entry=vikiAnswer(text);vikiConversation.push({user:text},entry);
  if(vikiConversation.length>40)vikiConversation.splice(0,2);
  log.innerHTML=vikiConversation.map(vikiBubble).join('');field.value='';update();vikiEnhance(text,entry,root,vikiConversation.length-1)
 }
 root.onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset;
  if(a.vikiAsk)ask(a.vikiAsk);
  else if('vikiMode'in a){try{sessionStorage.setItem('wiki_dorama_viki_cloud',vikiMode()?'off':'on')}catch{};vikiStatusUI(root)}
  else if('vikiReset'in a){vikiController?.abort();vikiGeneration++;vikiConversation=[];vikiContext={};chat()}
 };
 root.querySelector('#vikiAsk').onsubmit=e=>{e.preventDefault();ask(field.value)};
 field.oninput=resizeField;field.onkeydown=e=>{if(e.key==='Escape'){root.querySelector('.vikiMenu').open=false}if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ask(field.value)}};
 update();vikiStatusUI(root);vikiCheck(root);
}
