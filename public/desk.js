'use strict';
function airEditor(d){
 return `<details><summary>Расписание выхода</summary><label>Статус<select name="air">${Object.keys(airLabels).map(k=>opt(k,d.air||'',k?airLabels[k]:'Определить автоматически')).join('')}</select></label>
 ${field('schedule','Дата, сезон и серия на каждой строке · 2027-01-03 1:2',datesOf(d).map(x=>x.date+' '+x.key).join('\n'),'area')}
 ${d.imdb?'<button type="button" class="link" id="importDates">Загрузить из TVmaze</button>':''}</details>`;
}
function parseSchedule(raw){
 const seen=new Set();
 return raw.split(/\n/).map(x=>x.trim()).filter(Boolean).map(line=>{
  const [date,key,extra]=line.split(/\s+/);
  if(extra||!key||!/^[1-9]\d{0,3}:[1-9]\d{0,3}$/.test(key)||seen.has(key)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw Error('Проверь строку расписания «'+line+'»');
  seen.add(key);return {date,key};
 });
}
async function importDates(b,d){
 const field=b.form.elements.schedule;
 if(field.value.trim()&&!await askFirst('Заменить даты в черновике?'))return;
 b.disabled=true;
 try{const rows=await fetchDates(d);field.value=rows.map(x=>x.date+' '+x.key).join('\n');message('Проверь расписание перед публикацией')}
 catch{message('TVmaze не вернул даты для этого ID')}finally{b.disabled=false}
}
function deskTools(){
 return `<div class="bar">${auth.owner&&ownerSite?'<button class="primary" data-quality>Качество каталога</button>':''}<button class="secondary" data-audit>Проверка каталога</button><button class="secondary" data-mass>Массовая правка</button></div>
 <details><summary>Проблемы с видео · ${report.problems?.length||0}</summary>
 ${(report.problems||[]).map((r,i)=>`<div class="box"><b>${esc(movie(r.title)?.title)}</b><p>${epText(r.episode)} · ${problems[r.kind]} · ${r.n}</p><div class="bar"><button class="link" data-edit="${r.title}">Проверить</button><button class="secondary" data-resolved="${i}">Решено</button></div></div>`).join('')}</details>`;
}
function massEdit(){
 show(titleBar('Массовая правка')+`<form class="form" id="massForm">
 ${field('ids','Номера тайтлов через запятую · до 40','','area',true)}
 <label>Что изменить<select name="key"><option value="genre">Добавить жанр</option><option value="country">Заменить страну</option><option value="air">Изменить статус выхода</option></select></label>
 <input name="value" aria-label="Новое значение" maxlength="40" required><select name="state" aria-label="Статус выхода" hidden>${Object.keys(airLabels).map(k=>opt(k,'',airLabels[k]||'Авто')).join('')}</select>
 <button class="primary">Проверить правки</button>${cancelBtn}</form><div id="pendingChanges"></div>`);
 const f=$('#massForm'),el=f.elements,box=$('#pendingChanges');
 f.oninput=()=>{
  box.replaceChildren();el.value.hidden=el.key.value==='air';el.value.required=!el.value.hidden;el.state.hidden=!el.value.hidden;
 };
 f.onsubmit=e=>{
  e.preventDefault();const ids=uniq(el.ids.value.trim().split(/[,\s]+/).map(Number)),k=el.key.value,value=k==='air'?el.state.value:el.value.value.trim();
  if(!ids.length||ids.length>40||ids.some(id=>!Number.isInteger(id)||!available(movie(id))))return message('Проверь номера тайтлов');
  if(k!=='air'&&(!value||/[<>]/.test(value)))return message('Нужно новое значение');
  const jobs=ids.map(id=>{
   const d=movie(id),result=k==='genre'?uniq([...d.genre.split(', '),value]).join(', '):value;
   return {id,rev:d.rev||0,from:d[k],record:{original:'',videos:[],...d,[k]:result}};
  }).filter(x=>x.from!==x.record[k]);
  const fmt=v=>esc(k==='air'?(v?airLabels[v]:'Авто'):v);
  box.innerHTML=jobs.map(x=>`<p><b>${esc(x.record.title)}</b> · ${fmt(x.from)} → ${fmt(x.record[k])}</p>`).join('')+(jobs.length?'<button class="primary">Опубликовать · '+jobs.length+'</button>':'<p>Изменений нет</p>');
  if(!jobs.length)return;
  box.querySelector('button').onclick=async e=>{
   f.inert=true;e.target.disabled=true;const bad=[];let passed=0;
   for(const j of jobs){
    if(!box.isConnected||!modal.open)break;
    try{await rpc('save',j);passed++}catch(err){bad.push(j.id+' · '+err.message)}
    e.target.textContent='Обработано · '+(passed+bad.length)+' из '+jobs.length;
   }
   await loadCatalog(true);f.inert=false;
   box.innerHTML='<p>Опубликовано · '+passed+'</p>'+bad.map(v=>'<p>'+esc(v)+'</p>').join('');
  };
 };
}
function auditCatalogContext(list){
 const identityFields={
  imdb:d=>d.imdb,kp:d=>d.kp,slug:d=>d.slug,source:d=>d.sourceKey,viki:d=>d.viki,
  title:d=>d.title&&d.year?norm(d.title)+'|'+d.year:''
 };
 const groups=new Map(),duplicates=new Map(),editedActors=new Set();
 for(const d of list){
  for(const [name,get] of Object.entries(identityFields)){
   const value=get(d);if(!value)continue;
   const key=name+':'+value;
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(d.id);
  }
  for(const [n,p] of Object.entries(d.photos||{}))if(p)editedActors.add(personKey(n));
 }
 for(const ids of groups.values())if(ids.length>1)for(const id of ids){
  const found=duplicates.get(id)||new Set();for(const other of ids)if(other!==id)found.add(other);duplicates.set(id,found);
 }
 return {duplicates,editedActors};
}
function knownActorPhoto(n,context){
 return !!((typeof actorEditFor==='function'&&actorEditFor(n)?.photo)||context?.editedActors.has(personKey(n))||actorLocalPhotos.has(n)||privateMediaCredits[personKey(n)]||actorWikiPhotos.has(n)||actorOtherPhotos.has(n)||actorAgencyPhoto.has(n)||actorIndex.get(n)?.[1]);
}
function inspectTitle(d,context){
 const issues=[];
 if(!d.cover&&!storedArt(d.id)&&!d.poster&&!privatePosterCredits[d.id]&&!publisherPosters[d.id])issues.push('Нет источника постера');
 if(!d.plotAvailable||!d.plot?.trim())issues.push('Нет подтверждённого описания');
 const repeats=context?.duplicates.get(d.id);if(repeats?.size)issues.push('Возможный дубликат · '+[...repeats].join(', '));
 if(!d.cast?.trim())issues.push('Нет актёров');
 else{
  const missing=castOf(d).filter(n=>!d.photos?.[n]&&!knownActorPhoto(n,context));
  if(missing.length)issues.push('Нет известного источника фото · '+missing.join(', '));
  const unknown=castOf(d).filter(n=>!actorIndex.get(n)?.[3]);
  if(unknown.length)issues.push('Нет даты рождения · '+unknown.join(', '));
 }
 const count=uniq((d.videos||[]).map(epKey)).length;
 if(!d.count)issues.push('Не подтверждено число серий');
 if(!count)issues.push('Нет добавленных серий');
 else if(d.count>count)issues.push('Добавлено серий · '+count+' из '+d.count);
 for(const v of d.videos||[])try{videoSource(v.url)}catch{issues.push('Неверная ссылка · '+episodeLabel(v))}
 return issues;
}
// This dashboard is independent of the editor's existing on-demand link
// audit. It never requests external images; actual cache metadata is supplied
// by the creator-only catalog.quality RPC, and missing evidence remains unknown.
const qualitySourceLabels={manual:'Ручная правка · ссылка',bundled:'Встроено в сайт',approved:'R2 · утверждённые метаданные',packaged:'R2 · из сборки',legacy:'R2 · старый кэш',uncertain:'R2 · без подтверждения',external:'Внешний источник · не проверен',none:'Нет известного источника'};
const qualityR2States=new Set(['approved','packaged','legacy','uncertain']);
function qualityIdentityGroups(rows,keys,id){
 const groups=new Map(),matches=new Map();
 for(const r of rows)for(const raw of keys(r)){
  if(!raw)continue;
  const list=groups.get(raw)||new Set();list.add(id(r));groups.set(raw,list);
 }
 for(const ids of groups.values())if(ids.size>1)for(const v of ids){
  const found=matches.get(v)||new Set();for(const other of ids)if(other!==v)found.add(other);matches.set(v,found);
 }
 return matches;
}
function qualityCatalogSnapshot(list,media={}){
 const context=auditCatalogContext(list),posterCache=new Map((media.posters?.items||[]).map(r=>[String(r.id),r.state])),actorCache=new Map((media.actors?.items||[]).map(r=>[String(r.id),r.state]));
 const observed=(cache,inventory,id)=>{const state=cache.get(String(id));return qualityR2States.has(state)?state:inventory?.complete?'absent':'unknown'};
 const source=(manual,bundled,r2,external)=>manual?'manual':bundled?'bundled':qualityR2States.has(r2)?r2:external?'external':'none';
 const has=v=>typeof v==='string'&&v.trim().length>0;
 const nameKey=(name,d)=>has(name)&&d.year?('name:'+norm(name)+'|'+d.year+'|'+norm(d.country||'')):'';
 const titleDup=qualityIdentityGroups(list,d=>[
  d.imdb&&'imdb:'+d.imdb,d.kp&&'kp:'+d.kp,d.slug&&'slug:'+d.slug,d.sourceKey&&'source:'+d.sourceKey,d.viki&&'viki:'+d.viki,
  ...[d.title,d.original,d.alias].map(n=>nameKey(n,d))
 ],d=>d.id);
 const titles=list.map(d=>{
  const r2=observed(posterCache,media.posters,d.id),bundled=!!storedArt(d.id),manual=!!d.cover;
  const external=!!(d.poster||privatePosterCredits[d.id]||publisherPosters[d.id]),kind=source(manual,bundled,r2,external);
  const fields=[];
  if(!has(d.title))fields.push('Название');if(!has(d.original)&&!has(d.alias))fields.push('Оригинальное название');
  if(!Number.isInteger(+d.year)||+d.year<1900||+d.year>new Date().getFullYear()+5)fields.push('Год');
  if(!has(d.country))fields.push('Страна');if(!has(d.genre))fields.push('Жанры');if(!d.plotAvailable||!has(d.plot))fields.push('Подтверждённое описание');
  if(!has(d.cast))fields.push('Актёрский состав');if(!Number.isInteger(+d.count)||+d.count<1)fields.push('Подтверждённое число серий');
  const related=titleDup.get(d.id)||context.duplicates.get(d.id)||new Set();
  return {id:d.id,name:d.title,original:d.original||d.alias||'',kind,r2,fields,related:[...related],approved:!!privatePosterCredits[d.id],type:'title'};
 });
 const aliases=new Map();
 for(const n of [...actorIndex.keys(),...list.flatMap(castOf)]){
  if(typeof n!=='string'||!n.trim())continue;const key=personKey(n);
  if(!aliases.has(key))aliases.set(key,n);
 }
 const expansion=new Map((typeof expansionActors==='undefined'?[]:expansionActors).map(a=>[personKey(a.name),a]));
 const actors=[...aliases].map(([key,n])=>{
  const base=actorIndex.get(n)||[],edit=typeof actorEditFor==='function'?actorEditFor(n):null,exp=expansion.get(key),r2=observed(actorCache,media.actors,key);
  const name=typeof actorDisplayName==='function'?actorDisplayName(n):n;
  const native=edit?edit.original:exp?.native||base[4],birth=edit?edit.birth:exp?.birth||base[3],place=edit?edit.place:exp?.birthplace||base[5],bio=edit?edit.bio:exp?.biography;
  const manual=!!(edit?.photo||context.editedActors.has(key)),bundled=actorLocalPhotos.has(n);
  const external=!!(privateMediaCredits[key]||actorWikiPhotos.has(n)||actorOtherPhotos.has(n)||actorAgencyPhoto.has(n)||base[1]);
  const fields=[];if(!has(native))fields.push('Имя на родном языке');if(!has(birth))fields.push('Дата рождения');if(!has(place))fields.push('Место рождения');if(!has(bio))fields.push('Биография');
  return {id:key,n,name,original:native||base[0]||'',birth:birth||'',kind:source(manual,bundled,r2,external),r2,approved:!!privateMediaCredits[key],fields,related:[],type:'actor'};
 });
 // Same normalized name and birth, or original name and birth, is a review
 // candidate only. Names alone cannot safely establish an actor's identity.
 const actorDup=qualityIdentityGroups(actors,a=>a.birth?[a.name&&'actor:'+norm(a.name)+'|'+a.birth,a.original&&'actor:'+norm(a.original)+'|'+a.birth]:[],a=>a.id);
 for(const a of actors)a.related=[...(actorDup.get(a.id)||[])];
 const counts=rows=>({total:rows.length,noSource:rows.filter(r=>r.kind==='none').length,external:rows.filter(r=>r.kind==='external').length,incomplete:rows.filter(r=>r.fields.length).length,duplicates:rows.filter(r=>r.related.length).length,r2:rows.filter(r=>qualityR2States.has(r.r2)).length,approved:rows.filter(r=>r.r2==='approved'||r.r2==='packaged').length,legacy:rows.filter(r=>r.r2==='legacy').length,uncertain:rows.filter(r=>r.r2==='uncertain').length,bundled:rows.filter(r=>r.kind==='bundled').length,manual:rows.filter(r=>r.kind==='manual').length});
 return {titles,actors,counts:{titles:counts(titles),actors:counts(actors)}};
}
function qualityAllowed(){return !!(editor&&auth.owner&&ownerSite)}
async function catalogQualityDashboard(){
 if(!qualityAllowed())return;
 show('<div class="studio quality-dashboard">'+titleBar('Качество каталога')+
 '<p class="hint">Панель создателя · только чтение. Никакие записи автоматически не объединяются, не удаляются и не исправляются.</p>'+
 '<div class="quality-grid" id="qualityMetrics"></div><p id="qualityStatus" role="status" class="quality-status">Проверяю состояние частного хранилища и журнал…</p>'+
 '<div class="bar quality-nav" role="group" aria-label="Раздел качества"><button type="button" class="secondary" data-quality-tab="titles" aria-pressed="true">Дорамы</button><button type="button" class="secondary" data-quality-tab="actors" aria-pressed="false">Актёры</button><button type="button" class="secondary" data-quality-tab="duplicates" aria-pressed="false">Дубли</button><button type="button" class="secondary" data-quality-tab="history" aria-pressed="false">Журнал</button></div>'+
 '<div id="qualityFilters" class="quality-filters"><label>Поиск по названию, имени или ID<input id="qualitySearch" type="search" placeholder="Например, 438"></label><label>Состояние<select id="qualityFilter"><option value="all">Все записи</option><option value="missing">Нет известного источника</option><option value="external">Только внешний источник</option><option value="incomplete">Неполные данные</option><option value="duplicates">Возможные дубли</option><option value="unconfirmed">R2 · старый или неподтверждённый</option></select></label></div>'+
 '<div id="qualityRows"></div><p class="hint">R2 показывает наличие объекта и метаданных на момент проверки, не повторное чтение и хеширование всех файлов. Внешние ссылки не проверяются и не означают, что изображение загружается. Скрытые тайтлы исключены из показателей; журнал сохраняет их версии.</p><div class="bar">'+cancelBtn+'</div></div>');
 const box=$('#qualityRows'),metrics=$('#qualityMetrics'),status=$('#qualityStatus'),search=$('#qualitySearch'),filter=$('#qualityFilter'),filters=$('#qualityFilters');
 let tab='titles',limit=40,data=null,snapshot=qualityCatalogSnapshot(visible());
 const active=()=>box.isConnected&&qualityAllowed();
 const number=n=>Number(n).toLocaleString('ru-RU');
 const stat=(label,n,detail)=>'<div class="quality-stat"><small>'+esc(label)+'</small><strong>'+esc(n)+'</strong><span>'+esc(detail)+'</span></div>';
 const mediaDetail=(which,c)=>data?.media?.[which]?.complete?'Подтвержд. метаданные: '+number(c.approved)+' · старый: '+number(c.legacy)+' · неизвестно: '+number(c.uncertain):'Полнота проверки неизвестна';
 function renderMetrics(){
  const t=snapshot.counts.titles,a=snapshot.counts.actors;
  metrics.innerHTML=stat('Дорамы',number(t.total),number(t.incomplete)+' с неполными данными')+
   stat('Актёры',number(a.total),number(a.incomplete)+' с неполными данными')+
   stat('Постеры · без источника',number(t.noSource),number(t.external)+' только внешних')+
   stat('Фото · без источника',number(a.noSource),number(a.external)+' только внешних')+
   stat('Постеры · объекты R2',data?.media?.posters?.complete?number(t.r2):'—',mediaDetail('posters',t))+
   stat('Фото · объекты R2',data?.media?.actors?.complete?number(a.r2):'—',mediaDetail('actors',a))+
   stat('Постеры · встроенные',number(t.bundled),number(t.manual)+' ссылок ручной правки')+
   stat('Фото · встроенные',number(a.bundled),number(a.manual)+' ссылок ручной правки');
 }
 const queryRow=r=>{const q=norm(search.value);return !q||String(r.id)===search.value.trim()||norm([r.name,r.original,r.id].join(' ')).includes(q)};
 const filterRow=r=>({all:true,missing:r.kind==='none',external:r.kind==='external',incomplete:r.fields.length>0,duplicates:r.related.length>0,unconfirmed:r.r2==='legacy'||r.r2==='uncertain'}[filter.value]);
 function historyHTML(){
  if(!data)return '<p class="hint">Журнал пока недоступен. Повторно открой панель после подключения.</p>';
  const stamp=v=>Number(v)>0?new Date(v).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})+' МСК':'Снимок на начало ведения истории';
  const recent=(data.history||[]).slice(0,100).map(r=>'<div class="quality-row"><div><b>'+esc(r.title||movie(+r.id)?.title||('Тайтл '+r.id))+'</b><small>'+esc(stamp(r.stamp))+' · версия '+esc(r.rev)+(r.hidden?' · в архиве':'')+'</small></div><button type="button" class="link" data-title-history="'+Number(r.id)+'">История →</button></div>').join('');
  const actors=(data.actorEdits||[]).slice(0,100).map(r=>'<div class="quality-row"><div><b>'+esc(r.name||actorNameForKey(r.actorKey)||'Актёр')+'</b><small>Текущая версия · '+esc(r.rev)+'</small></div><button type="button" class="link" data-edit-actor="'+esc(actorNameForKey(r.actorKey))+'">Открыть →</button></div>').join('');
  return '<h3>Последние сохранённые версии тайтлов · до 100</h3>'+(recent||'<p class="hint">Сохранённых ревизий пока нет.</p>')+
   '<h3>Опубликованные правки актёров · до 100</h3><p class="hint">Сохраняются текущие ревизии актёров; предыдущие версии и даты правок не ведутся. Это не хронологический журнал.</p>'+(actors||'<p class="hint">Правок пока нет.</p>');
 }
 function rowHTML(r){
  const key=r.type==='title'?'data-edit="'+Number(r.id)+'"':'data-edit-actor="'+esc(r.n)+'"';
  const peer=(r.type==='title'?snapshot.titles:snapshot.actors),related=r.related.map(id=>{const item=peer.find(x=>x.id===id);return item?'<button type="button" class="link" '+(r.type==='title'?'data-edit="'+Number(id)+'"':'data-edit-actor="'+esc(item.n)+'"')+'>'+esc(item.name)+' · '+esc(id)+'</button>':''}).join(' ');
  const cache=qualityR2States.has(r.r2)?qualitySourceLabels[r.r2]:r.r2==='absent'?'R2 · объект не найден':'R2 · не проверен';
  return '<div class="quality-row"><div><b>'+esc(r.name)+'</b><small>'+esc(r.original)+' · ID '+esc(r.id)+'</small><span class="quality-tag">'+esc(qualitySourceLabels[r.kind])+'</span><small>'+esc(cache)+(r.approved?' · источник утверждён в каталоге':'')+'</small>'+
   (r.fields.length?'<small>Не заполнено: '+esc(r.fields.join(', '))+'</small>':'')+(related?'<div class="quality-related"><small>Возможные совпадения · '+related+'</small></div>':'')+'</div><button type="button" class="secondary" '+key+'>Проверить</button></div>';
 }
 function display(){
  if(!active())return;renderMetrics();filters.hidden=tab==='history';
  if(tab==='history'){box.innerHTML=historyHTML();return}
  const rows=tab==='duplicates'?[...snapshot.titles,...snapshot.actors].filter(r=>r.related.length):snapshot[tab],matched=rows.filter(r=>queryRow(r)&&filterRow(r));
  box.innerHTML=(tab==='duplicates'?'<p class="hint">Это кандидаты для ручной сверки. Одинаковое название или имя не является основанием для объединения.</p>':'')+
   '<p role="status" class="hint">Найдено: '+number(matched.length)+' · показано '+number(Math.min(limit,matched.length))+'</p>'+matched.slice(0,limit).map(rowHTML).join('')+
   (matched.length>limit?'<button type="button" id="qualityMore" class="secondary">Показать ещё</button>':'')+(!matched.length?'<p class="hint">Нет совпадений по выбранным условиям.</p>':'');
  if($('#qualityMore'))$('#qualityMore').onclick=()=>{limit+=40;display()};
 }
 for(const b of modal.querySelectorAll('[data-quality-tab]'))b.onclick=()=>{
  tab=b.dataset.qualityTab;limit=40;filter.value='all';search.value='';
  for(const other of modal.querySelectorAll('[data-quality-tab]'))other.setAttribute('aria-pressed',String(other===b));
  display();
 };
 search.oninput=filter.onchange=()=>{limit=40;display()};display();
 try{
  const result=await rpc('catalog.quality');if(!active())return;
  data=result;snapshot=qualityCatalogSnapshot(visible(),result.media||{});
  status.textContent='Проверено '+new Date(result.checkedAt).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})+' МСК'+(result.media?.posters?.complete&&result.media?.actors?.complete?' · инвентаризация завершена':' · проверка R2 неполная; неизвестное не считается отсутствующим');
 }catch{if(!active())return;status.textContent='R2 и журнал недоступны. Показаны только известные источники и поля текущего каталога.';}
 display();
}
function testPicture(url){
 return new Promise(resolve=>{
  const img=new Image(),end=ok=>{clearTimeout(timer);img.onerror=img.onload=null;resolve(ok)};
  const timer=setTimeout(()=>end(false),7000);
  img.referrerPolicy='no-referrer';img.onload=()=>end(img.naturalWidth>10);img.onerror=()=>end(false);img.src=url;
 });
}
function audit(){
 const list=visible(),context=auditCatalogContext(list),rows=list.map(d=>({d,issues:inspectTitle(d,context)}));
 const posters=list.map(d=>({d})),videos=list.flatMap(d=>(d.videos||[]).map((v,index)=>({d,v,index})));
 show(titleBar('Проверка каталога')+`<p>Проверено записей · ${list.length}. Описания, источники обложек и фото, число серий и возможные дубли. Наличие источника не гарантирует, что картинка доступна. Серии из поиска Kodik не входят в отчёт.</p>
 <div class="bar"><button data-run="posters" class="secondary">Проверить обложки</button><button data-run="links" class="secondary">Проверить видео · ${videos.length}</button><button class="link" id="stopScan" hidden>Остановить</button></div>
 <p class="hint">Проверка ссылки показывает ответ сервера. Для проверки воспроизведения открой серию.</p>
 <p id="scanProgress" role="status"></p><div class="bar"><select aria-label="Проблема" id="issueKind">${['Все','описания','дубликат','постер','актёр','фото','рождения','серий','ссылка','HTTP','таймаут'].map(x=>opt(x,'Все')).join('')}</select><button class="link" id="exportLog">Скачать CSV</button></div><div id="auditRows"></div>${cancelBtn}`);
 const results=$('#auditRows'),kind=$('#issueKind'),info=$('#scanProgress'),stop=$('#stopScan');
 let halt=false,limit=35;
 const current=()=>rows.filter(r=>r.issues.some(x=>kind.value==='Все'||x.toLowerCase().includes(kind.value.toLowerCase())));
 const display=()=>{
  const matches=current();
  results.innerHTML='<p>Требуют проверки · '+matches.length+'</p>'+matches.slice(0,limit).map(r=>`<p><button class="link" data-edit="${r.d.id}">${r.d.id} · ${esc(r.d.title)} ›</button><br><small>${esc(r.issues.join(' / '))}</small></p>`).join('')+(matches.length>limit?'<button class="secondary" id="nextIssues">Показать ещё</button>':'');
  if($('#nextIssues'))$('#nextIssues').onclick=()=>{limit+=35;display()};
 };
 kind.onchange=()=>{limit=35;display()};display();
 $('#exportLog').onclick=()=>{
  const cell=x=>'"'+String(x).replace(/^\s*[=+\-@]/,"'$&").replaceAll('"','""')+'"';
  const lines=current().map(r=>[r.d.id,r.d.title,r.issues.join(' / ')].map(cell).join(';'));
  const a=document.createElement('a');a.download='wiki-dorama-'+today()+'.csv';
  a.href=URL.createObjectURL(new Blob(['\ufeffНомер;Название;Проблемы\r\n'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
 };
 stop.onclick=()=>halt=true;
 const buttons=modal.querySelectorAll('[data-run]');
 for(const b of buttons)b.onclick=async()=>{
  halt=false;stop.hidden=false;buttons.forEach(x=>x.disabled=true);
  const links=b.dataset.run==='links',jobs=links?videos:posters;
  let i=0,total=0;
  async function worker(){
   while(!halt&&modal.open&&info.isConnected&&i<jobs.length){
    const {d,v,index}=jobs[i++],r=rows.find(x=>x.d===d);
    let note='';
    if(links){
     const result=await rpc('probe',{id:d.id,index}).catch(()=>({status:0}));
     if(result.status<200||result.status>=300)note=episodeLabel(v)+' · '+(result.status?'HTTP '+result.status:'таймаут или нет связи');
    }else if(!await testPicture(art(d))){
     note=await testPicture(service+'/poster/'+d.id)?'Основной постер недоступен, резерв работает':'Недоступен постер';
    }
    if(!info.isConnected||!modal.open)return;
    if(note&&!r.issues.includes(note))r.issues.unshift(note);
    info.textContent='Проверено · '+(++total)+' / '+jobs.length;
    if(total%35===0)display();
   }
  }
  await Promise.all([worker(),worker()]);if(!info.isConnected)return;
  info.textContent=(halt?'Остановлено':'Проверено')+' · '+total+' / '+jobs.length;
  stop.hidden=true;buttons.forEach(x=>x.disabled=false);display();
 };
}
async function healthCheck(){
 show(titleBar('Проверка подключения')+'<p>Проверка идёт из текущей сети. Результат может отличаться в другой стране или у другого оператора.</p><div id="diagnostics"></div>');
 const box=$('#diagnostics');
 if(localEdition){
  box.innerHTML='<p>Каталог доступен · '+labelCount(visible().length)+'</p><p>Профиль и история хранятся на устройстве. В этой версии нет запросов к облачному сервису профилей и обсуждений.</p><p><a class="link" href="https://regos24.github.io/wiki-dorama/" rel="noreferrer">Основная версия</a></p>';
  return;
 }
 const provider=document.createElement('p');box.append(provider);
 provider.textContent=!online?'Каталог · статус источников неизвестен':'Kodik · '+(auth.kodik?'поиск подключён':'поиск не подключён')+' · с добавленными видео '+visible().filter(d=>d.videos?.length).length+' из '+visible().length;
 const tests=[['Интерфейс',testPicture('assets/season-0.webp')],['Каталог и обсуждения',fetch(service+'/api',{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:requestTimeout(8000)}).then(r=>r.ok)],['Резервная обложка',testPicture(service+'/poster/636')],['Источник постеров',testPicture(movie(1).poster)],['ВК',vk?init:Promise.resolve(null)]];
 if(staticCatalog){
  const copy=document.createElement('p');box.append(copy);
  copy.textContent='Каталог без сети · проверка…';
  offlineStatus().then(result=>copy.textContent='Каталог без сети · '+result);
  tests.push([location.origin===service?'Основной адрес':'Резервный адрес',checkSecondAddress()]);
 }
 for(const [name,promise] of tests){
  const row=document.createElement('p');box.append(row);row.textContent=name+' · проверка…';
  promise.catch(()=>false).then(ok=>row.textContent=name+' · '+(ok===null?'вне приложения':ok?'доступно':'нет ответа'));
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!editor||!b)return;
 if('mass'in b.dataset)massEdit();
 if('audit'in b.dataset)audit();
 if('quality'in b.dataset&&qualityAllowed())catalogQualityDashboard();
 if('resolved'in b.dataset)publish(b,()=>rpc('resolved',{...report.problems[+b.dataset.resolved],id:report.problems[+b.dataset.resolved].title}));
});
