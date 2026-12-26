'use strict';
const staticCatalog=!!document.querySelector('meta[name="catalog-mode"]')||location.hostname.endsWith('.github.io');
let editor=false, draft=false;
function escapeText(v){return String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))}
function headers(){
 return {'Content-Type':'application/json','X-Wiki-Editor':'1',...(vk?{'X-VK-Launch':location.search.slice(1)}:{})};
}
async function loadCatalog(){
 if(location.protocol==='file:')return;
 try{
  const response=staticCatalog
   ?await fetch('../catalog-import.json',{cache:'no-store'})
   :await fetch('./api/catalog',{headers:headers(),cache:'no-store'});
  if(!response.ok)throw Error();
  const data=staticCatalog?{items:await response.json()}:await response.json();
  for(const d of dramas){
   const item=data.items[d.id];
   if(item)Object.assign(d,cleanTitle(item),{rev:item.rev});
  }
  editor=data.editor===true;draft=data.draft===true;
  if(editor&&draft){
   const exportBtn=document.createElement('button');exportBtn.textContent='Скачать правки для GitHub';
   exportBtn.onclick=()=>{
    const changes={};
    for(const d of dramas)if(d.rev)changes[d.id]=cleanTitle(d);
    if(!Object.keys(changes).length){message('Сначала сохрани правки в карточке дорамы');return}
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(changes,null,2)],{type:'application/json'}));
    a.download='catalog-import.json';a.click();
    show('<h2 id="modal-title" tabindex="-1">Обновить каталог</h2><p class="story" style="margin-top:16px">Загрузи скачанный файл catalog-import.json в корень репозитория без переименования и подтверди изменения. После публикации GitHub Pages их увидят зрители.</p><p class="note">Репозиторий открыт. В файле будут названия, описания и ссылки на ролики из всех изменённых карточек.</p><a href="https://github.com/RegoS24/wiki-dorama/upload/main" class="link" target="_blank" rel="noopener noreferrer">Открыть загрузку на GitHub</a>');setTimeout(()=>URL.revokeObjectURL(a.href),5000);
   };
   $('footer').append(exportBtn);
  }
  drawList();
  if(modal.open&&modal.dataset.titleId)details(dramas[modal.dataset.titleId-1],modal.dataset.result==='true');
 }catch{message('Не удалось загрузить правки. Показана исходная подборка.')}
}
function videoBlock(d){
 const entries=d.videos||[];
 return (entries.length?`<section class="videos"><h3>VK Видео</h3><div id="player"></div>${entries.map((v,i)=>`<button class="watch" data-play="${i}"><span>▶</span>${escapeText(v.name)}</button>`).join('')}</section>`:'')+
 (editor?`<button class="link edit" data-edit="${d.id}">Редактировать тайтл и видео</button>`:'');
}
function play(i){
 const d=dramas[modal.dataset.titleId-1],v=d.videos[i];
 const {embed,link}=videoSource(v.url);
 $('#player').innerHTML=`<iframe title="${escapeText(v.name)}" src="${escapeText(embed)}" referrerpolicy="no-referrer" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>
 <div class="links"><a class="link" href="${link}" target="_blank" rel="noopener noreferrer">Открыть в VK Видео</a><button type="button" class="link" data-stop>Скрыть плеер</button></div>`;
 document.querySelectorAll('.watch').forEach(b=>b.classList.toggle('accent',+b.dataset.play===i));
 $('#player').scrollIntoView({block:'nearest'});
}
function newRow(video={}){
 const row=document.createElement('div');row.className='videoRow';
 row.innerHTML=`<div class="order"><strong></strong><button type="button" data-move="-1" aria-label="Поднять">↑</button><button type="button" data-move="1" aria-label="Опустить">↓</button><button type="button" class="remove" data-remove>Удалить</button></div>
 <input aria-label="Название видео" required maxlength="100" placeholder="Например, серия 1">
 <input aria-label="Ссылка на видео ВК" required maxlength="4096" placeholder="Ссылка или код плеера ВК">`;
 const [name,url]=row.querySelectorAll('input');
 name.value=video.name||'Серия '+($('#rows').children.length+1);url.value=video.url||'';
 $('#rows').append(row);renumber();return url;
}
function renumber(){
 const rows=[...$('#rows').children];
 rows.forEach((row,i)=>{
  row.querySelector('strong').textContent='Видео '+(i+1);
  const [up,down]=row.querySelectorAll('[data-move]');up.disabled=i===0;down.disabled=i===rows.length-1;
 });
}
function edit(id){
 if(!editor)return;
 const d=dramas[id-1];
 show(`<h2 id="modal-title" tabindex="-1">Правка тайтла</h2>
 <form id="editForm">
 <p class="note">${draft?'Это личная версия. После сохранения нажми «Скачать правки для GitHub» внизу страницы, чтобы перенести их в публичный каталог.':'Сохранённые правки будут видны зрителям при следующем открытии.'}</p>
 <label>Название<input name="title" maxlength="120" required></label>
 <label>Год выпуска<input name="year" type="number" min="1900" max="2100" required></label>
 <label>Описание<textarea name="plot" rows="4" maxlength="1400" required></textarea></label>
 <label>Почему стоит посмотреть<textarea name="why" rows="3" maxlength="600" required></textarea></label>
 <h3>VK Видео</h3><p class="note">Вставь ссылку на ролик или код из меню «Поделиться». Если автор ограничил показ, видео можно открыть в ВК.</p>
 <div id="rows"></div><button type="button" class="link" data-add>＋ Добавить видео</button>
 <p role="alert"></p>
 <div class="actions"><button type="button" class="secondary" data-cancel="${id}">Отмена</button><button type="submit" class="primary">Сохранить</button></div>
 </form>`);
 const form=$('#editForm');
 for(const key of ['title','year','plot','why'])form.elements[key].value=d[key];
 (d.videos||[]).forEach(newRow);
 form.onsubmit=async e=>{
  e.preventDefault();
  const submit=form.querySelector('button[type=submit]'),err=form.querySelector('[role=alert]');
  if(submit.disabled)return;
  submit.disabled=true;err.textContent='';
  try{
   const videos=[...form.querySelectorAll('.videoRow')].map(row=>{
    const [name,url]=row.querySelectorAll('input');
    return {name:name.value,url:url.value};
   });
   const data=cleanTitle({...Object.fromEntries(new FormData(form)),videos});
   const r=await fetch('./api/catalog',{method:'PUT',headers:headers(),body:JSON.stringify({...data,id,rev:d.rev||0})});
   const out=await r.json();
   if(!r.ok)throw Error(out.error||'Не удалось сохранить. Открой приложение заново.');
   Object.assign(d,cleanTitle(out),{rev:out.rev});drawList();
   if(form.isConnected&&modal.open){details(d);message(draft?'Личная версия сохранена':'Изменения сохранены')}
  }catch(ex){err.textContent=ex instanceof TypeError?'Нет связи с сервером. Повтори попытку.':ex.message}
  finally{submit.disabled=false}
 };
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 const a=b.dataset;
 if('play' in a)play(+a.play);
 if('stop' in a){$('#player').replaceChildren();document.querySelectorAll('.watch').forEach(w=>w.classList.remove('accent'))}
 if(a.edit)edit(+a.edit);
 if(a.cancel)details(dramas[a.cancel-1]);
 if('add' in a)newRow().focus();
 if('remove' in a||a.move){
  const row=b.closest('.videoRow');
  if('remove' in a)row.remove();
  else if(+a.move===-1&&row.previousElementSibling)row.previousElementSibling.before(row);
  else if(+a.move===1&&row.nextElementSibling)row.nextElementSibling.after(row);
  renumber();
 }
});
