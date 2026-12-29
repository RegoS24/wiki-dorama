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
 return `<div class="bar"><button class="secondary" data-audit>Проверка каталога</button><button class="secondary" data-mass>Массовая правка</button></div>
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
 if('resolved'in b.dataset)publish(b,()=>rpc('resolved',{...report.problems[+b.dataset.resolved],id:report.problems[+b.dataset.resolved].title}));
});
