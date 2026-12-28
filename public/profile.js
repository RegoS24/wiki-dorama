'use strict';
const profileSlot='wiki_dorama_profile_v1',vkEntry='https://vk.ru/app54996619#profile';
const portraits=Array.from({length:4},(_,i)=>'assets/season-'+i+'.webp').concat(['assets/viki-1.webp','assets/viki-3.webp']);
const profileEncoder=new TextEncoder();
const asHex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
const newProfileCode=()=>asHex(crypto.getRandomValues(new Uint8Array(16)));
async function accountKeys(value){
 const code=value.toLowerCase().replace(/[-\s]/g,'');
 if(!/^[a-f\d]{32}$/.test(code))throw Error('Проверь личный код из 32 символов.');
 const digest=label=>crypto.subtle.digest('SHA-256',profileEncoder.encode('wiki-dorama:1:'+label+':'+code));
 const key=asHex(await digest('storage'));
 const cipher=await crypto.subtle.importKey('raw',await digest('data'),'AES-GCM',false,['encrypt','decrypt']);
 return {key,cipher,code,version:0};
}
async function sealProfile(acc,profile){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const body=await crypto.subtle.encrypt({name:'AES-GCM',iv},acc.cipher,profileEncoder.encode(JSON.stringify(profile)));
 const bytes=new Uint8Array(iv.length+body.byteLength);
 bytes.set(iv);bytes.set(new Uint8Array(body),iv.length);
 let result='';
 for(let i=0;i<bytes.length;i+=8192)result+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return btoa(result);
}
async function openProfile(acc,payload){
 const bytes=Uint8Array.from(atob(payload),x=>x.charCodeAt(0));
 const buffer=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},acc.cipher,bytes.slice(12));
 const result=JSON.parse(new TextDecoder().decode(buffer));
 if(!result.name||!result.me||!Array.isArray(result.likes))throw Error('Проверь код профиля.');
 return result;
}
async function profileRequest(acc,op,data={}){
 let r,body;
 try{
  r=await serviceRequest('profile.'+op,JSON.stringify({op:'profile.'+op,key:acc.key,version:acc.version,...data}));
  body=await r.json();
 }catch{throw Error('Проверь интернет и повтори попытку.')}
 if(!r.ok||body.error)throw Object.assign(Error(body.error||'Не удалось открыть профиль.'),{status:r.status});
 return body;
}
let account=null,vkViewer=null,loginBusy=false,sessionMessage='',profileTimer,profileFlight;
let devicePerson=null;
const profileName=()=>account?.name||devicePerson?.name||vkViewer?.first_name||'Гость';
const photoUrl=()=>account?portraits[account.portrait]||vkViewer?.photo_100||portraits[0]:portraits[devicePerson?.portrait]||vkViewer?.photo_100;
const rememberKey=()=>localKey+'_access';
function updateViewer(){
 viewer={first_name:account||vkViewer||devicePerson?profileName():'',photo_100:photoUrl()};
 if(page==='profile')drawList();
}
function snapshotProfile(name,portrait){
 return {name,portrait,me,likes:[...saved],holiday:{year:season(new Date()),snow,paused,earned:[...earned]}};
}
function syncLabel(value){
 if(!account)return;
 account.label=value;
 const el=$('#syncState');if(el)el.textContent=value;
}
function queueProfile(){
 if(!account)return;
 account.pending=true;
 syncLabel('Изменения на этом устройстве');
 if(!profileTimer&&!account.conflict)profileTimer=setTimeout(()=>flushProfile().catch(()=>{}),playing?12000:600);
}
async function flushProfile(){
 clearTimeout(profileTimer);profileTimer=null;
 const acc=account;if(!acc)return;
 if(profileFlight){await profileFlight;if(account===acc&&acc.pending)return flushProfile();return}
 if(!acc.pending)return;
 if(acc.conflict)throw Error('Открой синхронизацию и выбери версию профиля.');
 acc.pending=false;syncLabel('Сохраняю…');
 profileFlight=(async()=>{
  try{
   const payload=await sealProfile(acc,snapshotProfile(acc.name,acc.portrait));
   const r=await profileRequest(acc,'write',{payload});
   acc.version=r.version;
   if(!acc.pending)syncLabel('Синхронизировано');
  }catch(e){
   acc.pending=true;acc.conflict=e.status===409;
   syncLabel(acc.conflict?'Есть изменения на другом устройстве':'Не сохранено · повтори синхронизацию');
   throw e;
  }finally{profileFlight=null}
 })();
 return profileFlight;
}
function installProfile(acc,data,version){
 if(account?.key!==acc.key)ratings=ratings.map(r=>({...r,mine:0}));
 account=Object.assign(acc,{name:data.name,portrait:data.portrait,version,pending:false,conflict:false,label:'Синхронизировано'});
 me=data.me;saved=new Set(data.likes);dirty=true;
 earned.clear();
 if(data.holiday?.year===season(new Date())){
  snow=data.holiday.snow;paused=data.holiday.paused;
  for(const k of data.holiday.earned)earned.add(k);
 }
 tabState=1;applyLook();resetDay();updateViewer();refreshHearts();loadCatalog(true);
 if(page!=='profile')drawList();
}
async function reloadProfile(acc){
 const r=await profileRequest(acc,'read');
 return {data:await openProfile(acc,r.payload),version:r.version};
}
async function refreshProfile(){
 const acc=account;
 if(!acc||loginBusy||modal.open||profileFlight||playing)return;
 if(acc.pending){if(!acc.conflict)await flushProfile();return}
 const original=acc.version,r=await reloadProfile(acc);
 if(acc===account&&original===acc.version&&!acc.pending&&!modal.open&&!playing&&r.version!==acc.version)installProfile(acc,r.data,r.version);
}
function bridgeRequest(method,params={}){
 return Promise.race([vk.send(method,params),new Promise((_,reject)=>setTimeout(()=>reject(Error('Нет ответа ВК')),7500))]);
}
async function rememberAccount(acc,remember){
 try{localStorage.removeItem(rememberKey())}catch{}
 if(!remember)return;
 try{
  if(vk&&vkViewer){
   await bridgeRequest('VKWebAppStorageSet',{key:profileSlot,value:acc.code});acc.linked=true;
  }else if(!vk)localStorage.setItem(rememberKey(),acc.code);
  else throw Error();
 }catch{sessionMessage='Автовход недоступен. Сохрани личный код.'}
}
async function connectProfile(tryVK=false){
 if(account||loginBusy)return;
 loginBusy=true;sessionMessage='';updateViewer();
 let code='';
 try{
  if(vk){
   if(tryVK)await bridgeRequest('VKWebAppInit');
   else if(!await init)throw Error();
   try{const user=await bridgeRequest('VKWebAppGetUserInfo');
   if(!user?.id||!user.first_name||params.get('vk_user_id')&&String(user.id)!==params.get('vk_user_id'))throw Error();
   vkViewer={first_name:user.first_name,photo_100:/^https:\/\//.test(user.photo_100)?user.photo_100:''};
   updateViewer()}catch{sessionMessage='ВК не передал имя. Можно войти по личному коду.'}
   if(localEdition)return;
   try{
    const r=await bridgeRequest('VKWebAppStorageGet',{keys:[profileSlot]});
    code=r.keys.find(x=>x.key===profileSlot)?.value||'';
   }catch{sessionMessage='ВК не ответил на запрос синхронизации. Можно войти по коду.'}
  }else{try{code=localStorage.getItem(rememberKey())||''}catch{}}
  if(code){
   const acc=await accountKeys(code),r=await reloadProfile(acc);
   acc.linked=!!vk;sessionMessage='';
   installProfile(acc,r.data,r.version);
  }
 }catch(e){
  sessionMessage=code?'Автовход не удался. Проверь подключение или введи личный код.':'ВК не передал данные. Попробуй снова или создай профиль Wiki Dorama.';
  if(e.status===404){try{localStorage.removeItem(rememberKey())}catch{}}
 }finally{
  loginBusy=false;updateViewer();
  if(tryVK&&vkViewer&&!sessionMessage)message('Вход выполнен');
 }
}
function logoutProfile(deleted=false){
 clearTimeout(profileTimer);profileTimer=null;
 try{localStorage.removeItem(rememberKey())}catch{}
 ratings=ratings.map(r=>({...r,mine:0}));
 account=null;vkViewer=null;sessionMessage='';dirty=false;tabState=1;
 saved=decode(JSON.stringify(local('',[])));conversation=[];matches=[];pointer=0;earned.clear();
 const state=local('_winter_'+season(new Date()),{});
 snow=state.snow??!motion.matches;paused=state.paused??motion.matches;
 for(const k of state.earned||[])earned.add(k);
 startProfile();updateViewer();refreshHearts();loadCatalog(true);if(modal.open)modal.close();
 message(deleted?'Профиль удалён':'Выход выполнен');
}


function loadDevicePerson(){
 const record=local('_person',null);
 if(record&&typeof record.name==='string'&&record.name.trim()&&record.name.length<=32&&Number.isInteger(record.portrait)&&portraits[record.portrait])devicePerson=record;
}
function editDevicePerson(){
 const photo=devicePerson?.portrait??0;
 accountDialog(devicePerson?'Профиль на устройстве':'Создать профиль на устройстве',`<form id="deviceForm" class="form">
 <label>Имя или ник<input required name="nick" autocomplete="nickname" maxlength="32" placeholder="Например, Сора" value="${esc(devicePerson?.name||vkViewer?.first_name||'')}"></label>
 <fieldset class="faces"><legend>Выбери аватар</legend>${portraits.map((url,i)=>`<label><input type="radio" name="face" value="${i}" ${photo===i?'checked':''} aria-label="Вики ${i+1}"><img alt="" src="${esc(url)}"></label>`).join('')}</fieldset>
 <p>Профиль, история и подборки останутся в этом браузере. Если очистить данные сайта, они исчезнут.</p>
 <button class="primary">Сохранить на устройстве</button></form>`);
 const form=$('#deviceForm');
 form.onsubmit=e=>{
  e.preventDefault();
  const data=new FormData(form),name=String(data.get('nick')||'').trim(),portrait=Number(data.get('face'));
  if(!name||name.length>32||/[<>\x00-\x1f]/.test(name)||!portraits[portrait]){$('#accountError').textContent='Укажи имя и аватар.';return}
  if(!persist('_person',{name,portrait})){$('#accountError').textContent='Браузер не разрешил сохранить профиль. Проверь доступ к памяти.';return}
  devicePerson={name,portrait};updateViewer();modal.close();message('Профиль сохранён на устройстве');
 };
}
function profileHeader(){
 const photo=photoUrl(),loginMode=vkViewer?'ВКонтакте':account?'Wiki Dorama':devicePerson?'Профиль на устройстве':'Гостевой режим';
 if(!account&&personalMode()){
  return `<div class="personLine">${photo?'<img class="avatar" alt="" src="'+esc(photo)+'">':fox()}<div>
  <small>${devicePerson?'Профиль на устройстве':vkViewer?'ВКонтакте':'Личный раздел'}</small><h2>${esc(devicePerson||vkViewer?profileName():'Мои дорамы')}</h2><small>Дружба с Вики · уровень ${level()}</small></div></div>
  <div class="accessArea"><div class="bar"><button class="primary" data-account="device">${devicePerson?'Изменить профиль':'Создать профиль'}</button>
  ${!localEdition?'<button class="link" data-account="checkOnline">Проверить связь</button>':''}</div>
  <small>История, оценки и подборки доступны в этом браузере. Облачный профиль и общие обсуждения подключаются отдельно.</small></div>`;
 }
 const busy=loginBusy&&!vkViewer;
 const vkButton=vk?'<button class="vkLogin" data-account="retry">Войти через ВК</button>':`<a class="vkLogin" href="${vkEntry}">Войти через ВК ↗</a>`;
 return `<div class="personLine">${photo?'<img class="avatar" alt="" src="'+esc(photo)+'">':fox()}<div>
 <small>${esc(loginMode)}</small><h2>${busy?'Входим…':esc(profileName())}</h2><small>Дружба с Вики · уровень ${level()} · ${me.xp%50}/50</small></div></div>
 <div class="accessArea">
 ${account?`<div class="bar"><button class="secondary" data-account="edit">Изменить профиль</button><button class="link" data-account="code">Личный код</button><button class="link" data-account="sync">Синхронизация</button><button class="link" data-account="logout">Выйти</button></div><small id="syncState">${esc(account.label)}</small>`:
 loginBusy?'<small>Проверяю сохранённый профиль…</small>':`<div class="bar">${vkViewer?'':vkButton}
 <button class="secondary" data-account="device">${devicePerson?'Изменить профиль на устройстве':'На этом устройстве'}</button><button class="primary" data-account="new">${vkViewer?'Продолжить с ВК':'Создать облачный профиль'}</button>
 <button class="link" data-account="login">Войти по коду</button>${vkViewer?'<button class="link" data-account="logout">Выйти</button>':''}</div>
 <small>${vkViewer?'Сохрани имя, аватар и прогресс, чтобы открыть профиль на другом устройстве.':vk?'Пока прогресс хранится на этом устройстве.':'Вход через ВК откроет мини-приложение. Для входа здесь создай профиль или введи личный код.'}</small>`}
 ${sessionMessage?'<p role="status">'+esc(sessionMessage)+'</p>':''}</div>`;
}
function accountDialog(title,content){
 show(`<section class="passport">${titleBar(title)}${content}<p role="alert" id="accountError"></p></section>`);
}
function guarded(action){
 const box=$('.passport'),error=$('#accountError');
 if(!box||box.inert)return;
 error.textContent='';box.inert=true;
 const close=modal.querySelector('[data-close]');close.disabled=true;
 const block=e=>e.preventDefault();modal.addEventListener('cancel',block);
 Promise.resolve().then(action).catch(e=>{if(error.isConnected)error.textContent=e.message;else message(e.message)}).finally(()=>{
  box.inert=false;close.disabled=false;modal.removeEventListener('cancel',block);
 });
}
function editAccount(mode){
 const login=mode==='login',edit=mode==='edit';
 const idx=account?.portrait??(vkViewer?.photo_100?-1:0);
 const choices=portraits.map((url,i)=>[url,i]);
 if(vkViewer?.photo_100)choices.unshift([vkViewer.photo_100,-1]);
 accountDialog(login?'Войти по коду':edit?'Изменить профиль':'Создать профиль',`<form class="form" id="profileForm">
 ${login?`<p>Открой «Профиль» → «Личный код» на устройстве, где ты уже вошёл. Вставь код сюда.</p>
 <label>Личный код Wiki Dorama<input name="pass" type="password" maxlength="64" required spellcheck="false" autocomplete="off" placeholder="32 символа"></label><small>Гостевые данные останутся на этом устройстве отдельно.</small>`:
 `<label>Твоё имя или ник<input required name="nick" autocomplete="nickname" maxlength="32" placeholder="Например, Сора" value="${esc(account?.name||devicePerson?.name||vkViewer?.first_name||'')}"></label>
 <fieldset class="faces"><legend>Выбери аватар</legend>${choices.map(([url,i])=>`<label><input type="radio" name="face" value="${i}" ${i===idx||idx===-1&&!vkViewer?.photo_100&&i===0?'checked':''} aria-label="${i<0?'Фото ВК':'Вики '+(i+1)}"><img alt="" src="${esc(url)}"></label>`).join('')}</fieldset>
 ${edit?'':'<p>Скопирую в профиль избранное, историю просмотра, награды и настройки. Для входа на другом устройстве ты получишь личный код.</p>'}`}
 ${edit?'':vk&&!vkViewer?'':`<label class="remember"><input type="checkbox" name="remember" checked>${vk?'Сохранить код в хранилище ВК для автовхода':'Запомнить на этом устройстве'}</label>`}
 <button class="primary">${login?'Войти':edit?'Сохранить':'Создать профиль'}</button>
 ${edit?'<button type="button" class="link danger" data-account="delete">Удалить профиль</button>':''}</form>`);
 const form=$('#profileForm');
 form.onsubmit=e=>{
  e.preventDefault();
  const data=new FormData(form);
  guarded(async()=>{
   if(login){
    const acc=await accountKeys(data.get('pass')),r=await reloadProfile(acc);
    sessionMessage='';installProfile(acc,r.data,r.version);
    await rememberAccount(acc,data.has('remember'));updateViewer();modal.close();message('С возвращением, '+account.name+'!');
    return;
   }
   const name=data.get('nick').trim(),portrait=Number(data.get('face'));
   if(!name||name.length>32||/[<>\x00-\x1f]/.test(name))throw Error('Введи имя без угловых скобок, до 32 символов.');
   if(edit){
    if(account.pending||profileFlight)await flushProfile();
    const acc=account,payload=await sealProfile(acc,snapshotProfile(name,portrait));
    const r=await profileRequest(acc,'write',{payload});
    Object.assign(acc,{name,portrait,version:r.version});updateViewer();modal.close();message('Профиль обновлён');return;
   }
   const acc=await accountKeys(newProfileCode());
   const record=snapshotProfile(name,portrait);
   const payload=await sealProfile(acc,record);
   const r=await profileRequest(acc,'register',{payload});
   sessionMessage='';installProfile(acc,record,r.version);
   await rememberAccount(acc,data.has('remember'));
   updateViewer();codeDialog(true);
  });
 };
}
function codeDialog(first=false){
 const code=account.code.toUpperCase().match(/.{4}/g).join('-');
 accountDialog(first?'Профиль создан':'Личный код',`<p>Сохрани код в менеджере паролей. По нему можно войти на другом устройстве и получить доступ к твоему профилю.</p><div class="secretBox"><code>${code}</code></div>
 <p>Никому не отправляй код. Если выйдешь на всех устройствах и потеряешь его, восстановить профиль не получится.</p>
 ${sessionMessage?'<p>'+esc(sessionMessage)+'</p>':''}
 <div class="bar"><button class="primary" id="copyAccess">Скопировать код</button><button class="link" data-close>Готово</button></div>`);
 $('#copyAccess').onclick=async()=>{try{await navigator.clipboard.writeText(code);message('Код скопирован')}catch{message('Выдели код и скопируй вручную')}};
}
function syncDialog(){
 accountDialog('Синхронизация',`<p>${esc(account.label)}. В облаке хранятся имя, выбор аватара, избранное, история просмотра, коллекция и настройки. Оценки и публикации, сделанные в профиле, доступны после входа. Гостевые записи и права редактора остаются на устройстве.</p>
 ${account.conflict?'<p>На другом устройстве есть изменения. Выбери, какую версию оставить. Данные второй версии будут заменены.</p><div class="bar"><button class="secondary" data-account="remote">Из облака</button><button class="secondary" data-account="local">С этого устройства</button></div>':'<button class="primary" data-account="refresh">Обновить сейчас</button>'}`);
}
function leaveDialog(remove){
 if(!account)return logoutProfile();
 accountDialog(remove?'Удалить профиль?':'Выйти из профиля?',`<p>${remove?'Сотрутся облачный профиль, избранное, награды и история просмотра. Отменить удаление нельзя.':'Для повторного входа потребуется личный код. Сохрани его перед выходом.'}</p>
 ${account.linked?'<p>Код автовхода будет убран из хранилища ВК.</p>':''}
 <div class="bar"><button class="secondary" data-account="${remove?'erase':'leave'}">${remove?'Удалить навсегда':'Выйти'}</button>
 ${remove?'':'<button class="link" data-account="code">Личный код</button>'}<button class="link" data-close>Отмена</button></div>`);
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-account]')?.dataset.account;
 if(!action)return;
 if(action==='device')return editDevicePerson();
 if(action==='checkOnline'){message('Проверяю связь…');return loadCatalog(true).then(()=>{message(online?'Сервис доступен':'Общий сервис пока недоступен');if(online&&!account)connectProfile()})}
 if(['new','edit','login'].includes(action))return editAccount(action);
 if(action==='retry')return connectProfile(true);
 if(action==='code')return codeDialog();
 if(action==='sync')return syncDialog();
 if(action==='logout'||action==='delete')return leaveDialog(action==='delete');
 guarded(async()=>{
  const acc=account;
  if(action==='leave'||action==='erase'){
   if(action==='leave'){
    try{await flushProfile()}catch{
     if(!await askFirst('Сохранить последние изменения не удалось. Выйти без них?'))return;
    }
   }else if(profileFlight)await profileFlight;
   clearTimeout(profileTimer);profileTimer=null;
   if(acc.linked){
    try{await bridgeRequest('VKWebAppStorageSet',{key:profileSlot,value:''})}
    catch{throw Error('Не удалось отключить автовход ВК. Проверь подключение.')}
   }
   if(action==='erase')await profileRequest(acc,'delete');
   logoutProfile(action==='erase');return;
  }
  if(action==='refresh'||action==='local'||action==='remote'){
   if(profileFlight)await profileFlight;
   if(action==='local'){acc.version=(await profileRequest(acc,'read')).version;acc.conflict=false}
   if(action!=='remote')await flushProfile();
   const r=await reloadProfile(acc);
   installProfile(acc,r.data,r.version);modal.close();message('Синхронизировано');
  }
 });
});
window.addEventListener('online',()=>refreshProfile().catch(()=>{}));
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)flushProfile().catch(()=>{});
 else refreshProfile().catch(()=>{});
});

