'use strict';
function field(k,title,value='',type='text',required=false){
 const attrs=`name="${k}" ${required?'required':''}`;
 return `<label>${title}${type==='area'?`<textarea ${attrs}>${esc(value)}</textarea>`:`<input type="${type}" ${attrs} value="${esc(value)}">`}</label>`;
}
const fileField=title=>`<label>${title}<input type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"><small class="hint">JPG, PNG или WebP · автоматически оптимизируем размер</small></label>`;
const cancelBtn='<button type="button" class="link" data-studio>‹ Студия</button>';
const saveBtn='<div class="bar"><button class="primary" type="submit">Опубликовать</button>'+cancelBtn+'</div>';
// Limit decoded WebP bytes before base64/JSON encoding, not the original file.
const studioImageLimit=1000000;
async function encodeStudioImage(file){
 if(!file||!file.size)throw Error('Выбери непустой файл JPG, PNG или WebP.');
 if(file.size>40*1024*1024)throw Error('Изображение больше 40 МБ. Выбери файл поменьше.');
 if(file.type&&!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Выбери JPG, PNG или WebP.');
 let bitmap,url;
 try{
  if(typeof createImageBitmap==='function')try{bitmap=await createImageBitmap(file)}catch{}
  if(!bitmap){
   url=URL.createObjectURL(file);bitmap=new Image();bitmap.src=url;
   try{await bitmap.decode()}catch{throw Error('Не удалось открыть изображение. Проверь файл.')}
  }
  const width=bitmap.naturalWidth||bitmap.width,height=bitmap.naturalHeight||bitmap.height;
  if(!width||!height||width*height>60000000)throw Error('Слишком большое разрешение изображения.');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  if(!ctx)throw Error('Браузер не смог обработать изображение.');
  let last=0;
  for(const size of [1600,1440,1280,1120,960,800,640,480,320]){
   const ratio=Math.min(1,size/Math.max(width,height)),w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
   if(Math.max(w,h)===last)continue;last=Math.max(w,h);
   canvas.width=w;canvas.height=h;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,0,0,w,h);
   for(const quality of [.88,.82,.76,.68,.58]){
    const data=canvas.toDataURL('image/webp',quality),prefix='data:image/webp;base64,';
    if(!data.startsWith(prefix))throw Error('Для загрузки нужен браузер с поддержкой WebP.');
    const raw=data.slice(prefix.length),bytes=raw.length*3/4-(raw.endsWith('==')?2:raw.endsWith('=')?1:0);
    if(bytes>0&&bytes<=studioImageLimit)return raw;
   }
  }
  throw Error('Не удалось сжать изображение. Попробуй другой файл.');
 }finally{if(typeof bitmap?.close==='function')bitmap.close();if(url)URL.revokeObjectURL(url)}
}
async function uploadPic(box,original=''){
 const f=box.querySelector('input[type=file]').files[0];
 if(!f)return original;
 try{return (await rpc('upload',{image:await encodeStudioImage(f)})).image}
 catch(e){throw Error(`${f.name||'Изображение'}: ${e.message}`)}
}
async function publish(button,task){
 const label=button.textContent;button.disabled=true;button.textContent='Публикую…';
 try{
  await task();await loadCatalog(true);
  if(button.isConnected){await studio();message(online?'Изменения опубликованы':'Сохранено. Обнови каталог.')}
 }catch(e){message(e.message)}
 finally{button.disabled=false;button.textContent=label}
}
function selectTitle(id){
 return '<select aria-label="Тайтл">'+visible().map(d=>opt(d.id,id,d.id+' · '+d.title)).join('')+'</select>';
}
function commentModerationPanel(current){
 if(!auth.owner)return '';
 const comments=current.comments||[],reports=current.commentReports||[];
 const moderationCard=(c,reported=false)=>{
  const label=c.actorKey?actorDisplayName(actorNameForKey(c.actorKey)):movie(c.title)?.title||'Дорама',edited=Number(c.edited)||0,id=Number(c.id);
  const reasons=String(c.reasons||'').split(',').filter(k=>Object.hasOwn(discussionReportReasons,k)).map(k=>discussionReportReasons[k]);
  return `<article class="box moderationCard"><div class="moderationHead"><b>${esc(label)} · Комментарий</b><small>${esc(c.author||'Зритель')}${c.spoiler?' · Спойлер':''}${c.parent?' · Ответ':''} · ${c.visible?'Опубликовано':'На проверке'}</small></div>${reported?'<div class="moderationReportCount"><b>Жалоб: '+Number(c.reportCount)+'</b><small>'+esc(reasons.join(' · '))+'</small></div>':''}${discussionPostText(c)}<div class="bar moderationActions">${!c.visible?'<button class="primary" data-edited="'+edited+'" data-approve="'+id+'">Одобрить</button>':''}${!c.spoiler?'<button class="secondary" data-edited="'+edited+'" data-comment-spoiler="'+id+'">'+(c.visible?'Пометить спойлером':'Одобрить как спойлер')+'</button>':''}${reported?'<button class="secondary" data-edited="'+edited+'" data-comment-dismiss="'+id+'">Закрыть жалобы</button>':''}<button class="link discussionDanger" data-edited="${edited}" data-reject="${id}">Удалить</button></div></article>`;
 };
 return `<details class="moderationPanel"><summary>Комментарии · ${comments.length} на проверке</summary><p class="hint">Публикации проверяет только создатель сайта.</p>${comments.map(c=>moderationCard(c)).join('')||'<p class="hint">Новых комментариев нет.</p>'}</details><details class="moderationPanel"><summary>Жалобы · ${reports.length} записей</summary><p class="hint">Жалоба не скрывает опубликованный комментарий автоматически. Проверь причину и выбери, как поступить.</p>${reports.map(c=>moderationCard(c,true)).join('')||'<p class="hint">Открытых жалоб нет.</p>'}</details>`;
}
function tools(){
 const {roles,comments,stats}=report;
 return `<div class="studio">${titleBar(auth.owner?'Студия создателя':'Студия редактора')}
 <div class="bar"><button class="primary" data-edit="0">+ Тайтл</button><button class="secondary" data-edit-actors>Актёры</button><button class="secondary" data-settings>Главная и события</button></div>
 ${deskTools()}
 ${auth.owner?'<details><summary>Резервная копия каталога</summary><p class="hint">Сохраняются опубликованные правки и оформление главной страницы. Основной каталог хранится в истории версий сайта. Личные профили, комментарии и ключи в архив не включаются.</p><p id="backupState" role="status">Проверяю ежедневную копию…</p><button class="secondary" type="button" id="downloadBackup">Скачать актуальную копию</button></details>':''}
 ${commentModerationPanel(report)}
 <details><summary>Статистика за 7 дней</summary><p>Один зритель с одного устройства учитывается один раз за сутки для каждого тайтла и типа действия.</p><table><tr><th>Тайтл</th><th>Открытия</th><th>Запуски</th></tr>${stats.map(x=>`<tr><td>${esc(movie(x.title)?.title)}</td><td>${x.opens}</td><td>${x.plays}</td></tr>`).join('')}</table></details>
 ${auth.owner?`<details><summary>Kodik · ${auth.kodik?'подключён':'подключить'}</summary><p>Поиск серий при открытии дорамы по ID. Используй ключ поставщика, выданный для твоего сайта. Без ключа доступны отдельные ссылки на плеер.</p><form class="form" id="provider"><label>Ключ API Kodik<input autocomplete="off" type="password" required name="token" maxlength="256"></label><button class="primary">Проверить и подключить</button></form>${auth.kodik?'<button class="link" id="unlink">Отключить Kodik</button>':''}</details><details><summary>Редакторы · ${roles.length}</summary><p>Укажи код из профиля редактора на его устройстве. Редактор сможет менять каталог и главную страницу. Модерация комментариев доступна только создателю.</p><form class="form" id="role">${field('person','Код из профиля','','text',true)}${field('label','Имя для владельца','','text',true)}<button class="primary">Назначить</button></form>${roles.map(x=>`<div class="bar">${esc(x.label)} <button class="link" data-revoke="${x.person}">Отозвать права</button></div>`).join('')}</details>`:''}
 <label class="form">Поиск по названию или номеру · до 80 совпадений<input id="findTitle" type="search"></label><div id="titles"></div></div>`;
}
async function studio(){
 if(!editor)return;
 try{
  report=await rpc('panel');show(tools());
  if($('#downloadBackup')){
   const state=$('#backupState'),button=$('#downloadBackup');
   const refresh=async()=>{try{const result=await rpc('catalog.backup.status');if(state.isConnected)state.textContent=result.lastDaily?'Последняя ежедневная копия · '+result.lastDaily:'Ежедневной копии пока нет. Можно создать сейчас.'}catch{if(state.isConnected)state.textContent='Не удалось проверить резервную копию.'}};
   refresh();
   button.onclick=async()=>{button.disabled=true;try{
    const {backup}=await rpc('catalog.backup');if(!backup||backup.format!=='wiki-dorama-catalog-v1')throw Error('Не удалось получить резервную копию.');
    const a=document.createElement('a');a.download='wiki-dorama-catalog-'+backup.created.slice(0,10)+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);await refresh();
   }catch(e){message(e.message)}finally{button.disabled=false}};
  }
  if($('#provider'))$('#provider').onsubmit=e=>{
   e.preventDefault();const f=e.target,token=f.elements.token.value.trim();f.reset();
   publish(f.querySelector('button'),()=>rpc('configurePlayer',{token}));
  };
  if($('#unlink'))$('#unlink').onclick=async e=>{if(await askFirst('Отключить поиск серий Kodik?'))publish(e.target,()=>rpc('configurePlayer',{disconnect:true}))};
  const search=$('#findTitle');
  search.oninput=()=>$('#titles').innerHTML=dramas.filter(d=>!search.value||norm(d.title+' '+d.original).includes(norm(search.value))||String(d.id)===search.value).slice(0,80).map(d=>`<div class="bar entry"><b>${d.id} · ${esc(d.title)}</b>${d.hidden?'':`<button class="link" data-edit="${d.id}">Изменить</button>`}<button class="link" data-title-history="${d.id}">История</button><button class="link" data-archive="${d.id}">${d.hidden?'Вернуть':'В архив'}</button></div>`).join('');
  search.oninput();
  if($('#role'))$('#role').onsubmit=e=>{
   e.preventDefault();const f=e.target;
   publish(f.querySelector('button'),()=>rpc('role',Object.fromEntries(new FormData(f))));
  };
 }catch(e){message(e.message)}
}
const removeRow='<button type="button" class="link" data-cut>Удалить строку</button>';
function studioActors(){
 if(!editor)return;
 const uniqueActors=new Map();for(const n of [...actorIndex.keys(),...visible().flatMap(castOf)])if(!uniqueActors.has(personKey(n)))uniqueActors.set(personKey(n),n);
 const names=[...uniqueActors.values()].sort((a,b)=>actorDisplayName(a).localeCompare(actorDisplayName(b),'ru'));
 show(`<div class="studio">${titleBar('Актёры · '+names.length)}<p class="hint">Изменения применяются к актёру во всех дорамах и коллекционных карточках.</p><label class="form">Поиск по имени или ID<input id="findActor" type="search" placeholder="Имя актёра"></label><p id="actorFound" role="status" class="hint"></p><div id="actorEditorList"></div><div class="bar">${cancelBtn}</div></div>`);
 const search=$('#findActor'),out=$('#actorEditorList');
 const draw=()=>{const q=norm(search.value),found=names.filter(n=>!q||norm(n+' '+actorAliases(n)+' '+personKey(n)).includes(q));
  $('#actorFound').textContent='Найдено: '+found.length+(found.length>60?' · показано 60':'');
  out.innerHTML=found.slice(0,60).map(n=>`<div class="bar entry">${actorChip(n)}<button type="button" class="secondary" data-edit-actor="${esc(n)}">Редактировать</button></div>`).join('')||'<p class="hint">Ничего не найдено</p>'};
 search.oninput=draw;draw();
}
function editActor(n){
 if(!editor||!actorIndex.has(n)&&!visible().some(d=>castOf(d).includes(n)))return message('Актёр не найден в каталоге.');
 const key=personKey(n),edit=actorEditFor(n),rev=edit?.rev||0,base=actorIndex.get(n)||[],pic=photoFor(n);
 const verified=typeof expansionActors==='undefined'?null:expansionActors.find(a=>personKey(a.name)===key);
 const valuesNow=edit||{name:n,original:base[4]||'',birth:base[3]||'',place:base[5]||'',bio:verified?.biography||'',photo:''};
 show(`<div class="studio">${titleBar('Редактировать актёра')}<p class="hint">ID: ${esc(key)} · фильмография, оценки, комментарии и полученные карточки сохранятся.</p><form class="form" id="editActorForm"><div class="meta form">${pic?'<img class="mini" data-actor="'+esc(n)+'" src="'+esc(pic)+'" alt="Текущее фото">':''}${fileField('Новое фото актёра')}${edit?.photo?'<label><input type="checkbox" name="resetPhoto"> Вернуть исходное фото</label>':''}${field('name','Имя на сайте',valuesNow.name,'text',true)}${field('original','Имя на родном языке',valuesNow.original)}${field('birth','Дата рождения',valuesNow.birth,'date')}${field('place','Место рождения',valuesNow.place)}${field('bio','Биография',valuesNow.bio,'area')}</div><p class="hint">После публикации эти данные увидят все зрители.</p><div class="bar"><button type="submit" class="primary">Опубликовать</button><button type="button" class="link" data-edit-actors>‹ Актёры</button><button type="button" class="link" data-cast="${esc(n)}">Профиль актёра</button></div></form></div>`);
 const form=$('#editActorForm');
 form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('button[type=submit]');button.disabled=true;button.textContent='Публикую…';
  try{const fields=values(form.querySelector('.meta'));const photo=await uploadPic(form,form.elements.resetPhoto?.checked?'':valuesNow.photo||'');
   await rpc('actor.save',{actorKey:key,rev,record:{name:fields.name,original:fields.original,birth:fields.birth,place:fields.place,bio:fields.bio,photo}});
   await loadCatalog(true);if(form.isConnected){await actorPage(n);message('Данные актёра опубликованы.')}
  }catch(err){message(err.message)}finally{button.disabled=false;button.textContent='Опубликовать'}
 };
}
function kodikRow(v){
 const whole=kodikSeriesSource(v),label=whole?'Плеер Kodik':(v.voice||'Kodik')+' · серия '+v.episode;
 const hidden=(key,val)=>`<input type="hidden" name="${key}" value="${esc(val)}">`;
 return `<fieldset class="ep kodikImportRow"><div class="row"><b>${esc(label)}</b><small class="hint">${whole?'Весь сериал / фильм':'Данные перевода'}</small></div>${field('url','Ссылка iframe',v.url,'text',true)}${hidden('name',whole?'Плеер Kodik':v.name||'Серия '+v.episode)}${hidden('season',v.season||1)}${hidden('episode',v.episode||1)}${hidden('track',v.track||'dub')}${hidden('voice',whole?(v.voice&&!['Русский','Оригинал'].includes(v.voice)?v.voice:'Выбор в плеере'):v.voice||'Kodik')}${hidden('intro',v.intro||0)}${removeRow}</fieldset>`;
}
function episodeForm(v,advanced=false){
 if(!advanced&&v.url){try{if(videoSource(v.url).kodik)return kodikRow(v)}catch{}}
 return `<fieldset class="ep">${field('name','Подпись',v.name,'text',true)}${field('url','Ссылка или iframe VK Видео / Kodik',v.url,'text',true)}<div class="bar">${field('season','Сезон',v.season||1,'number',true)}${field('episode','Серия',v.episode,'number',true)}</div>${trackSelect(v)}${field('voice','Студия или язык',v.voice||'Оригинал','text',true)}${field('intro','Конец заставки в секундах · 0 без пропуска',v.intro||0,'number')}${removeRow}</fieldset>`;
}

const values=row=>Object.fromEntries(Array.from(row.querySelectorAll('[name]'),x=>[x.name,x.value.trim()]));
function editTitle(id,restore=false){
 if(!editor)return;
 const originalRevision=id?movie(id).rev||0:0;
 const d=id?{...movie(id),...(restore?oldDrafts[id]:{})}:{year:new Date().getFullYear()};
 show(`<div class="studio">${titleBar(id?'Изменить тайтл':'Новый тайтл')}
 ${id?'<button type="button" class="secondary" data-title-history="'+id+'">История изменений</button>':''}
 ${oldDrafts[id]&&!restore?'<button class="link" data-restore="'+id+'">Вставить старый личный черновик</button>':''}
 <form class="form" id="editMovie"><div class="meta form">
 ${[['title','Название'],['original','Оригинальное название'],['year','Год','number'],['country','Страна'],['genre','Жанры через запятую'],['cast','Актёры через запятую'],['plot','Описание','area'],['why','Почему стоит посмотреть','area']].map(([k,t,type])=>field(k,t,d[k],type,k!=='original')).join('')}
 ${id?'<img class="mini" data-poster-id="'+d.id+'" decoding="async" referrerpolicy="no-referrer" src="'+esc(art(d))+'" alt="">':''}${fileField('Новая обложка')}</div>
 ${airEditor(d)}
 <details><summary>Фото актёров</summary><div id="photos"></div><button type="button" class="link" id="plusPhoto">+ Фото</button></details>
 <section class="kodikStudio"><h3>Видео · Kodik</h3><p class="hint">Вставь код официального iframe целого сериала. Номер серии и подпись вводить не нужно.</p><fieldset><legend>Плеер на всю дораму</legend>${field('kodikEmbed','Ссылка или iframe Kodik','','area')}<div class="bar"><button class="primary" type="button" id="addKodikPlayer">Добавить плеер</button>${id&&auth.kodik?'<button class="secondary" type="button" id="loadKodikMetadata">Подтянуть серии и озвучки из API</button>':''}</div><small class="hint">${auth.kodik?'API доступен: студии и серии можно подтянуть автоматически.':'API Kodik не подключён. Для автоматических серий и озвучек нужен ключ в студии создателя.'}</small><p class="hint" id="kodikImportStatus" role="status"></p></fieldset><div id="episodeList">${(d.videos||[]).map((v,i)=>episodeForm({...v,episode:v.episode||i+1})).join('')}</div></section>
 <details><summary>Дополнительно · отдельные серии и VK Видео</summary><fieldset id="bulk"><legend>Импорт отдельных серий</legend>${field('links','Каждая ссылка или iframe с новой строки','','area')}<div class="bar">${field('season','Сезон',1,'number')}${field('episode','С серии',(d.videos||[]).length+1,'number')}</div>${trackSelect({track:'dub'})}${field('voice','Студия или язык','Русский')}<button class="secondary" type="button" id="plusVideo">+ Добавить в список</button></fieldset>
 <p class="hint">Пустое поле создаёт одну строку для ручного ввода.</p></details><p class="hint">Добавляй только плееры, на публичный показ которых есть разрешение. Публикация изменит каталог у всех зрителей.</p>${saveBtn}</form></div>`);
 if($('#importDates'))$('#importDates').onclick=e=>importDates(e.target,d);
 const addPhoto=(name='',pic='')=>$('#photos').insertAdjacentHTML('beforeend',`<fieldset data-pic="${pic}">${field('person','Актёр',name,'text',true)}${pic?'<img class="mini" src="'+mediaURL(pic)+'" alt="">':''}${fileField('Фото')}${removeRow}</fieldset>`);
 Object.entries(d.photos||{}).forEach(([n,pic])=>addPhoto(n,pic));
 $('#plusPhoto').onclick=()=>addPhoto();
 const kodikInput=()=>$('#editMovie').elements.kodikEmbed;
 const episodeRows=()=>Array.from($('#episodeList').querySelectorAll('.ep'),values);
 function addKodik(){
  const raw=kodikInput().value.trim();if(!raw)throw Error('Вставь iframe или ссылку Kodik.');
  const source=videoSource(raw);if(!source.kodik||!kodikSeriesSource(source.url))throw Error('Нужен iframe всей дорамы или фильма. Для одной серии используй дополнительные настройки.');
  if(episodeRows().some(v=>{try{return videoSource(v.url).url===source.url}catch{return false}}))throw Error('Этот плеер уже добавлен.');
  $('#episodeList').insertAdjacentHTML('beforeend',kodikRow({url:source.url,season:1,episode:1,track:'dub',voice:'Выбор в плеере'}));
  kodikInput().value='';$('#kodikImportStatus').textContent='Плеер добавлен в список. Нажми «Опубликовать», когда готово.';
 }
 $('#addKodikPlayer').onclick=()=>{try{addKodik()}catch(e){$('#kodikImportStatus').textContent=e.message}};
 if($('#loadKodikMetadata'))$('#loadKodikMetadata').onclick=async e=>{
  const button=e.target,status=$('#kodikImportStatus');button.disabled=true;status.textContent='Получаю данные от API…';
  try{
   const r=await rpc('kodik',{id});if(!status.isConnected)return;
   const seen=new Set(episodeRows().map(v=>{try{return videoSource(v.url).url}catch{return v.url}}));let n=0,studios=new Set();
   for(const v of (r.videos||[])){if(seen.size>=600)break;try{const parsed=videoSource(v.url);if(!parsed.kodik||kodikSeriesSource(parsed.url)||seen.has(parsed.url)||!v.voice||!Number.isInteger(v.season)||!Number.isInteger(v.episode))continue;seen.add(parsed.url);studios.add(v.voice);$('#episodeList').insertAdjacentHTML('beforeend',kodikRow({...v,url:parsed.url}));n++}catch{}}
   status.textContent=n?'Добавлено '+n+' серий/переводов · студий: '+studios.size+'. Проверь список перед публикацией.':'Новых данных API не вернул.';
  }catch(err){if(status.isConnected)status.textContent=err.message}finally{if(button.isConnected)button.disabled=false}
 };

 function append(){
  const {links,season,episode,voice,track}=values($('#bulk'));
  const urls=links?links.split(/\n/).filter(s=>s.trim()).map(s=>videoSource(s).url):[''];
  urls.forEach((url,i)=>$('#episodeList').insertAdjacentHTML('beforeend',episodeForm({name:'Серия '+(+episode+i),season,episode:+episode+i,voice,track,url},true)));
  $('#bulk textarea').value='';$('#bulk [name=episode]').value=+episode+urls.length;
 }
 $('#plusVideo').onclick=()=>{try{append()}catch(e){message(e.message)}};
 $('#editMovie').onsubmit=e=>{
  e.preventDefault();const form=e.target;
  publish(form.querySelector('[type=submit]'),async()=>{
   if(kodikInput().value.trim())addKodik();if($('#bulk textarea').value.trim())append();
   const meta=form.querySelector('.meta'),record=values(meta);
   for(const k of ['cast','genre'])record[k]=uniq(record[k].split(',').map(s=>s.trim()).filter(Boolean)).join(', ');
   record.air=form.elements.air.value;record.schedule=parseSchedule(form.elements.schedule.value);
   record.videos=Array.from(form.querySelectorAll('.ep'),values);cleanTitle(record);
   const photos=Array.from(form.querySelectorAll('[data-pic]'));
   record.photos={};record.cover=await uploadPic(meta,d.cover);
   for(const row of photos){
    const name=values(row).person;
    if(!castOf(record).includes(name))throw Error('Проверь имя актёра в составе');
    record.photos[name]=await uploadPic(row,row.dataset.pic);
   }
   await rpc(id?'save':'add',{id,rev:originalRevision,record});
  });
 };
}
async function titleHistory(id){
 if(!editor)return;
 const d=movie(id);if(!d)return;
 show('<div class="studio">'+titleBar('История изменений')+'<h3>'+esc(d.title)+'</h3><div id="titleHistory" role="status">Загружаю версии…</div><div class="bar">'+cancelBtn+'</div></div>');
 const box=$('#titleHistory');
 try{
  const log=await rpc('catalog.history',{id});
  if(!box.isConnected)return;
  const stamp=r=>r.base?'Исходный каталог (актуальная базовая запись)':r.stamp?new Date(r.stamp).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})+' МСК':'Снимок на начало ведения истории';
  const thumbnail=r=>r.cover&&/^[a-f0-9]{64}\.webp$/.test(r.cover)?'<img class="mini" decoding="async" loading="lazy" src="'+esc(mediaURL(r.cover))+'" alt="Сохранённая обложка">':'';
  box.innerHTML='<p class="hint">Текущая версия · '+log.current+'. Восстановление создаёт новую версию. Обложки и старые снимки не удаляются.</p>'+log.revisions.map(r=>`<div class="box">${thumbnail(r)}<b>${r.base?'Базовая запись':'Версия '+r.rev}${r.rev===log.current?' · текущая':''}</b><p>${esc(stamp(r))}${r.title?' · '+esc(r.title):''}${r.hidden?' · в архиве':''}</p>${log.canRestore&&r.rev<log.current?`<button class="secondary" type="button" data-revision="${r.rev}">Восстановить</button>`:''}</div>`).join('');
  for(const button of box.querySelectorAll('[data-revision]'))button.onclick=async()=>{
   const rev=+button.dataset.revision;
   if(!await askFirst('Восстановить '+(rev?'версию '+rev:'актуальную базовую запись')+' «'+d.title+'» для всех зрителей?'))return;
   button.disabled=true;
   try{await rpc('catalog.restore',{id,rev:log.current,target:rev});await loadCatalog(true);if(box.isConnected){message('Версия восстановлена.');await titleHistory(id)}}
   catch(e){message(e.message);button.disabled=false}
  };
 }catch(e){if(box.isConnected)box.textContent=e.message}
}
function settingsForm(){
 const rev=prefs.rev||0;
 show(`<div class="studio">${titleBar('Главная и события')}<form class="form" id="settings">
 <label><input type="checkbox" name="event" ${prefs.event?'checked':''}> Праздничные игры и подарки</label>${field('name','Название события',prefs.name)}${field('greeting','Приветствие Вики',prefs.greeting,'area')}
 <h3>Баннеры · до 8</h3><p>Порядок показа сверху вниз. Без баннеров вернутся три стандартных.</p><div id="banners"></div><button type="button" class="link" id="plusBanner">+ Баннер</button>
 <h3>Мои подборки · до 50</h3><div id="sets"></div><button type="button" class="link" id="plusSet">+ Подборка</button>
 <details><summary>Показывать стандартные подборки</summary>${basicSets.map(c=>`<label><input type="checkbox" data-standard="${c.key}" ${prefs.hiddenSets.includes(c.key)?'':'checked'}>${esc(c.title)}</label>`).join('')}</details>${saveBtn}</form></div>`);
 function banner(h={}){
  $('#banners').insertAdjacentHTML('beforeend',`<fieldset data-image="${h.image||''}">${selectTitle(h.id)}${fileField('Фон 3 к 1, по умолчанию обложка')}<div class="bar"><button type="button" class="link" data-higher>↑ Выше</button>${removeRow}</div></fieldset>`);
 }
 function addSet(c={}){
  $('#sets').insertAdjacentHTML('beforeend',`<fieldset>${field('title','Название',c.title,'text',true)}${field('desc','Подпись',c.desc)}${field('ids','Номера тайтлов через запятую',c.ids?.join(', '),'text',true)}${selectTitle()}<button type="button" data-include class="link">Добавить в подборку</button>${removeRow}</fieldset>`);
 }
 (prefs.heroes.length?prefs.heroes:defaultBanners.map(id=>({id}))).forEach(banner);prefs.sets.forEach(addSet);
 $('#plusSet').onclick=()=>addSet();$('#plusBanner').onclick=()=>banner();
 $('#settings').onsubmit=e=>{
  e.preventDefault();const f=e.target;
  publish(f.querySelector('[type=submit]'),async()=>{
   const out=values(f);
   out.event=f.elements.event.checked;
   out.hiddenSets=Array.from(f.querySelectorAll('[data-standard]:not(:checked)'),x=>x.dataset.standard);
   out.sets=Array.from(f.querySelectorAll('#sets fieldset'),row=>{
    const c=values(row);c.ids=c.ids.split(/[\s,]+/).filter(Boolean).map(Number);
    if(c.ids.some(id=>!Number.isInteger(id)||!available(movie(id))))throw Error('Проверь номера тайтлов в подборке');
    return c;
   });
   const banners=Array.from(f.querySelectorAll('#banners fieldset'));
   if(banners.length>8||out.sets.length>50)throw Error('Слишком много баннеров или подборок');
   out.heroes=[];
   for(const row of banners)out.heroes.push({id:+row.querySelector('select').value,image:await uploadPic(row,row.dataset.image)});
   await rpc('prefs',{prefs:out,rev});
  });
 };
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!editor||!b)return;
 const a=b.dataset,row=b.closest('fieldset');
 if('studio'in a)studio();
 if('editActors'in a)studioActors();
 if('editActor'in a)editActor(a.editActor);
 if('settings'in a)settingsForm();
 if('cut'in a)row.remove();
 if('higher'in a&&row.previousElementSibling)row.previousElementSibling.before(row);
 if('include'in a){const x=row.querySelector('[name=ids]');x.value+=(x.value?', ':'')+row.querySelector('select').value}
 if(a.edit)editTitle(+a.edit);
 if(a.titleHistory)titleHistory(+a.titleHistory);
 if(a.restore)editTitle(+a.restore,true);
 if(a.archive){
  const d=movie(+a.archive);
  if(!d.hidden&&visible().length===1)return message('Оставь хотя бы один тайтл');
  if(await askFirst((d.hidden?'Вернуть в каталог':'Убрать из каталога')+' «'+d.title+'»?'))publish(b,()=>rpc('archive',{id:d.id,hidden:!d.hidden,rev:d.rev||0}));
 }
 if(a.approve&&auth.owner)publish(b,()=>rpc('approve',{id:+a.approve,edited:+a.edited||0}));
 if(a.commentSpoiler&&auth.owner)publish(b,()=>rpc('comment.moderate',{id:+a.commentSpoiler,edited:+a.edited||0,action:'spoiler'}));
 if(a.commentDismiss&&auth.owner)publish(b,()=>rpc('comment.moderate',{id:+a.commentDismiss,edited:+a.edited||0,action:'dismiss'}));
 if(a.reject&&auth.owner&&await askFirst('Удалить этот комментарий?'))publish(b,()=>rpc('remove',{id:+a.reject,edited:+a.edited||0}));
 if(a.revoke)publish(b,()=>rpc('role',{person:a.revoke,remove:true}));
});

