'use strict';
// Новый российский сервис имеет отдельную БД. Не читаем и не перезаписываем прежний VK-код.
const newVKProfileScope=typeof location!=='undefined'&&/^(?:prod|stage)-app54996619(?:-[a-z0-9-]+)?[.]pages(?:-ac)?[.]vk-apps[.](?:com|ru)$/.test(location.hostname);
const profileSlot=newVKProfileScope?'wiki_dorama_profile_online_v1':'wiki_dorama_profile_v1',vkEntry='https://vk.ru/app54996619#profile';
const portraits=Array.from({length:4},(_,i)=>'assets/season-'+i+'.webp').concat(['assets/viki-1.webp','assets/viki-3.webp','assets/avatar-base-sakura.webp','assets/avatar-base-cafe.webp','assets/avatar-base-city.webp','assets/avatar-base-rain.webp','assets/avatar-quest-snow.webp','assets/avatar-quest-jade.webp','assets/avatar-quest-lantern.webp','assets/avatar-quest-moon.webp','assets/avatar-gold-dragon.webp','assets/avatar-gold-phoenix.webp','assets/avatar-gold-dynasty.webp','assets/avatar-gold-cinema.webp']);
const profileEncoder=new TextEncoder();
const asHex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
const newProfileCode=()=>asHex(crypto.getRandomValues(new Uint8Array(16)));
async function accountKeys(value){
 const code=value.toLowerCase().replace(/[-\s]/g,'');
 if(!/^[a-f\d]{32}$/.test(code))throw Error('Проверь личный код из 32 символов.');
 const digest=label=>crypto.subtle.digest('SHA-256',profileEncoder.encode('wiki-dorama:1:'+label+':'+code));
 const key=asHex(await digest('storage'));
 const cipher=await crypto.subtle.importKey('raw',await digest('data'),'AES-GCM',false,['encrypt','decrypt']);
 const draftId=asHex(await digest('draft-local'));
 return {key,cipher,code,draftId,version:0};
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
let googleViewer=null,vkWebViewer=null;
const connection=()=>vkViewer||googleViewer||vkWebViewer;
const profileName=()=>account?.name||devicePerson?.name||connection()?.first_name||'Гость';
const photoUrl=()=>{const id=(account||devicePerson)?.portrait;return (portraitAvailable(id)?portraits[id]:null)||connection()?.photo_100||portraits[0]};
const rememberKey=()=>localKey+'_access';
function updateViewer(){
 viewer={first_name:account||connection()||devicePerson?profileName():'',photo_100:photoUrl()};
 paintMember();
 if(page==='profile'&&!(typeof deferStartupRender==='function'&&deferStartupRender()))drawList();
}
function snapshotProfile(name,portrait){
 return {name,portrait,me,likes:[...saved],privateData:{notes:local('_notes',{}),ratings:local('_privateRatings',{})},holiday:{year:season(new Date()),snow,paused,earned:[...earned]}};
}
function syncLabel(value){
 if(!account)return;
 account.label=value;
 const el=$('#syncState');if(el)el.textContent=value;
 document.querySelectorAll?.('[data-sync-label]').forEach(x=>x.textContent=value);
}
// A queued cloud write is also an encrypted, account-scoped recovery draft.
// A different device's revision is never overwritten automatically.
const profileDraftKey=acc=>(newVKProfileScope?'wiki_dorama_online_pending_v1:':'wiki_dorama_pending_v1:')+acc.draftId;
function readProfileDraft(acc){
 try{const d=JSON.parse(localStorage.getItem(profileDraftKey(acc)));return d&&Number.isInteger(d.version)&&typeof d.payload==='string'?d:null}catch{return null}
}
function clearProfileDraft(acc,expected){
 try{if(readProfileDraft(acc)?.payload===expected)localStorage.removeItem(profileDraftKey(acc))}catch{}
}
function stageProfileDraft(acc){
 const seq=acc.draftSeq=(acc.draftSeq||0)+1;
 // sealProfile serializes synchronously before its first await, so later changes cannot alter this snapshot.
 const promise=sealProfile(acc,snapshotProfile(acc.name,acc.portrait)).then(payload=>{
  const d={version:acc.draftBase??acc.version,payload};
  if(account===acc&&acc.draftSeq===seq){
   try{localStorage.setItem(profileDraftKey(acc),JSON.stringify(d));acc.draftPayload=payload}catch{}
  }
  return d;
 });
 acc.draftFlight=promise;promise.catch(()=>{});return promise;
}
async function installRecoveredProfile(acc,data,version,payload){
 const draft=readProfileDraft(acc);
 if(draft?.payload===payload){clearProfileDraft(acc,payload);installProfile(acc,data,version);return}
 if(draft){
  try{const restored=await openProfile(acc,draft.payload);installProfile(acc,restored,version,draft);return}catch{/* A damaged draft must not prevent a verified cloud login. */}
 }
 installProfile(acc,data,version);
}
function queueProfile(){
 if(!account)return;
 account.pending=true;stageProfileDraft(account);
 syncLabel('Изменения на этом устройстве');
 if(!profileTimer&&!account.conflict)profileTimer=setTimeout(()=>flushProfile().catch(()=>{}),playing?12000:600);
}
async function flushProfile(){
 clearTimeout(profileTimer);profileTimer=null;
 const acc=account;if(!acc)return;
 if(profileFlight){await profileFlight;if(account===acc&&acc.pending)return flushProfile();return}
 if(!acc.pending)return;
 if(acc.conflict)throw Error('Открой синхронизацию и выбери версию профиля.');
 acc.pending=false;const draftPromise=stageProfileDraft(acc);syncLabel('Сохраняю…');
 profileFlight=(async()=>{
  try{
   const {payload}=await draftPromise;
   const r=await profileRequest(acc,'write',{payload});
   acc.version=r.version;acc.draftBase=undefined;
   if(acc.pending){
    // Rebase our own newer snapshot on the acknowledged write, never another tab's draft.
    const later=readProfileDraft(acc);
    if(later&&later.payload===acc.draftPayload&&later.payload!==payload){try{localStorage.setItem(profileDraftKey(acc),JSON.stringify({...later,version:r.version}))}catch{}}
    else clearProfileDraft(acc,payload);
   }else clearProfileDraft(acc,payload);
   if(!acc.pending)syncLabel('Синхронизировано');
  }catch(e){
   acc.pending=true;acc.conflict=e.status===409;
   syncLabel(acc.conflict?'Есть изменения на другом устройстве':'Не сохранено · повтори синхронизацию');
   throw e;
  }finally{profileFlight=null}
 })();
 await profileFlight;
 if(account===acc&&acc.pending)return flushProfile();
}
function installProfile(acc,data,version,draft=null){
 if(account?.key!==acc.key)ratings=ratings.map(r=>({...r,mine:0}));
 account=Object.assign(acc,{name:data.name,portrait:data.portrait,version,draftPayload:draft?.payload,pending:!!draft,conflict:!!draft&&draft.version!==version,draftBase:draft&&draft.version!==version?draft.version:undefined,label:draft?(draft.version!==version?'Есть изменения на другом устройстве':'Восстановлены несохранённые изменения'):'Синхронизировано'});
 me=data.me;saved=new Set(data.likes);dirty=true;
 if(data.privateData&&typeof data.privateData==='object'){try{for(const [field,storage] of [['notes','_notes'],['ratings','_privateRatings']])if(data.privateData[field]&&typeof data.privateData[field]==='object')localStorage.setItem(localKey+storage,JSON.stringify(data.privateData[field]));}catch{}}
 earned.clear();
 if(data.holiday?.year===season(new Date())){
  snow=data.holiday.snow;paused=data.holiday.paused;
  for(const k of data.holiday.earned)earned.add(k);
 }
 tabState=1;restoreFrames();applyLook();resetDay();updateViewer();refreshHearts();
 if(!(typeof deferStartupRender==='function'&&deferStartupRender(true))){
  loadCatalog(true);
  if(page!=='profile')drawList();
 }
 if(typeof refreshTracking==='function')refreshTracking().catch(()=>{});
 if(draft&&!account.conflict)queueProfile();
}
async function reloadProfile(acc){
 const r=await profileRequest(acc,'read');
 return {data:await openProfile(acc,r.payload),version:r.version,payload:r.payload};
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
   const existing=await bridgeRequest('VKWebAppStorageGet',{keys:[profileSlot]});
   if(!Array.isArray(existing.keys)||existing.keys.some(k=>k.key===profileSlot&&k.value&&k.value!==acc.code))throw Error('Другой профиль уже привязан. Код ВК оставлен прежним.');
   if(typeof confirmedVKStorage==='function')await confirmedVKStorage(acc.code);else await bridgeRequest('VKWebAppStorageSet',{key:profileSlot,value:acc.code});acc.linked=true;
  }else if(!vk&&!googleViewer)localStorage.setItem(rememberKey(),acc.code);
  else throw Error();
 }catch{sessionMessage='Автовход недоступен. Сохрани личный код.'}
}
async function connectProfile(tryVK=false){
 if(account||googleViewer||loginBusy)return;
 if(vk&&!tryVK&&local('_signedOut',false))return;
 loginBusy=true;sessionMessage='';updateViewer();
 let code='';
 try{
  if(vk){
   if(!trustedVKFrame())throw Error('Открой мини-приложение ВК.');
   if(!vkViewer){if(tryVK)await bridgeRequest('VKWebAppInit');else if(!await init)throw Error()}
   if(!vkViewer){const user=readVKViewer(await bridgeRequest('VKWebAppGetUserInfo'));activateViewer('vk',user);loadSaved()}
   if(!vkViewer)return;
   try{
    const r=await bridgeRequest('VKWebAppStorageGet',{keys:[profileSlot]});
    code=r.keys.find(x=>x.key===profileSlot)?.value||'';
   }catch{sessionMessage='ВК не ответил на запрос синхронизации. Можно войти по коду.'}
  }else{if(typeof resumeGoogle==='function'&&await resumeGoogle())return;try{code=localStorage.getItem(rememberKey())||''}catch{}}
  if(code){
   const acc=await accountKeys(code),r=await reloadProfile(acc);
   acc.linked=!!vk;sessionMessage='';
   await installRecoveredProfile(acc,r.data,r.version,r.payload);
   if(vkViewer&&typeof socialRequest==='function'){try{const status=await socialRequest('auth.vkconfirm',{code:acc.code});acc.socialLinks=status.links}catch{}}
  }
 }catch(e){
  sessionMessage=code?'Автовход не удался. Проверь подключение или введи личный код.':'ВК не передал данные. Открой мини-приложение внутри ВК или создай профиль на устройстве.';
  if(e.status===404){try{localStorage.removeItem(rememberKey())}catch{}}
 }finally{
  loginBusy=false;updateViewer();
  if(tryVK){
   if(vkViewer&&modal.querySelector('[data-signin]')&&modal.open)modal.close();
   if(vkViewer&&page!=='profile')navigate('profile');
   message(vkViewer?'Вход выполнен':sessionMessage||'Открой приложение внутри ВК.');
  }
 }
}
function logoutProfile(deleted=false){
 clearTimeout(profileTimer);profileTimer=null;
 try{localStorage.removeItem(rememberKey())}catch{}
 if(googleViewer||vkWebViewer){if(googleViewer)window.google?.accounts?.id?.disableAutoSelect();if(typeof clearSocialSession==='function')clearSocialSession()}
 account=null;vkViewer=null;googleViewer=null;vkWebViewer=null;sessionMessage='';
 if(typeof resetTracking==='function')resetTracking();
 switchStorage(guestKey);
 if(vk)persist('_signedOut',true);
 if(modal.open)modal.close();
 message(deleted?'Профиль удалён':'Выход выполнен');
}


function loadDevicePerson(){
 devicePerson=null;
 const record=local('_person',null);
 if(record&&typeof record.name==='string'&&record.name.trim()&&record.name.length<=32&&Number.isInteger(record.portrait)&&(portraits[record.portrait]||record.portrait===-1&&connection()))devicePerson=record;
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
 const login=mode==='login';
 const savedPortrait=(account||devicePerson)?.portrait,idx=portraitAvailable(savedPortrait)?savedPortrait:(vkViewer?.photo_100?-1:0);
 const choices=availablePortraitChoices();
 if(vkViewer?.photo_100)choices.unshift([vkViewer.photo_100,-1]);
 accountDialog(login?'Войти по коду':'Создать облачный профиль',`<form class="form" id="profileForm">
 ${login?`<p>Открой «Профиль» → «Личный код» на устройстве, где ты уже вошёл. Вставь код сюда.</p>
 <label>Личный код Wiki Dorama<input name="pass" type="password" maxlength="64" required spellcheck="false" autocomplete="off" placeholder="32 символа"></label><small>Гостевые данные останутся на этом устройстве отдельно.</small>`:
 `<label>Твоё имя или ник<input required name="nick" autocomplete="nickname" maxlength="32" placeholder="Например, Сора" value="${esc(account?.name||devicePerson?.name||connection()?.first_name||'')}"></label>
 <fieldset class="faces"><legend>Выбери аватар</legend>${choices.map(([url,i])=>`<label><input type="radio" name="face" value="${i}" ${i===idx||idx===-1&&!vkViewer?.photo_100&&i===0?'checked':''} aria-label="${portraitLabel(i)}"><img alt="" src="${esc(url)}"></label>`).join('')}</fieldset>
 <p>Скопирую в профиль избранное, историю просмотра, награды и настройки. Для входа на другом устройстве ты получишь личный код.</p>`}
 ${googleViewer||vk&&!vkViewer?'':`<label class="remember"><input type="checkbox" name="remember" checked>${vk?'Сохранить код в хранилище ВК для автовхода':'Запомнить на этом устройстве'}</label>`}
 <button class="primary">${login?'Войти':'Создать профиль'}</button>
 </form>`);
 const form=$('#profileForm');
 form.onsubmit=e=>{
  e.preventDefault();
  const data=new FormData(form);
  guarded(async()=>{
   if(login){
    const acc=await accountKeys(data.get('pass')),r=await reloadProfile(acc);
    sessionMessage='';await installRecoveredProfile(acc,r.data,r.version,r.payload);
    await rememberAccount(acc,data.has('remember'));updateViewer();modal.close();message('С возвращением, '+account.name+'!');
    return;
   }
   const name=data.get('nick').trim(),portrait=Number(data.get('face'));
   if(!name||name.length>32||!choices.some(([,id])=>id===portrait)||/[<>\x00-\x1f]/.test(name))throw Error('Введи имя без угловых скобок, до 32 символов.');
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
 ${account.linked?'<p>'+(remove?'Код автовхода будет убран из хранилища ВК.':'ВК запомнит привязанный профиль для следующего входа.')+'</p>':''}
 <div class="bar"><button class="secondary" data-account="${remove?'erase':'leave'}">${remove?'Удалить навсегда':'Выйти'}</button>
 ${remove?'':'<button class="link" data-account="code">Личный код</button>'}<button class="link" data-close>Отмена</button></div>`);
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-account]')?.dataset.account;
 if(!action)return;
 if(action==='device')return viewerSettings(Number(e.target.closest('[data-account]').dataset.initialPart||0));
 if(action==='checkOnline'){message('Проверяю связь…');return loadCatalog(true).then(()=>{message(online?'Сервис доступен':'Общий сервис пока недоступен');if(online&&!account)connectProfile()})}
 if(action==='edit')return viewerSettings();
 if(['new','login'].includes(action))return editAccount(action);
 if(action==='retry')return connectProfile(true);
 if(action==='code')return codeDialog();
 if(action==='sync')return syncDialog();
 if(action==='logout'&&loginBusy)return;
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
   if(acc.linked&&action==='erase'){
    try{await bridgeRequest('VKWebAppStorageSet',{key:profileSlot,value:''})}
    catch{throw Error('Не удалось отключить автовход ВК. Проверь подключение.')}
   }
   if(action==='erase'){await profileRequest(acc,'delete');try{localStorage.removeItem(profileDraftKey(acc))}catch{}}
   logoutProfile(action==='erase');return;
  }
  if(action==='refresh'||action==='local'||action==='remote'){
   if(profileFlight)await profileFlight;
   if(action==='local'){acc.version=(await profileRequest(acc,'read')).version;acc.conflict=false;acc.draftBase=undefined}
   if(action!=='remote')await flushProfile();
   const r=await reloadProfile(acc);
   if(action==='remote'){const draft=readProfileDraft(acc);if(draft&&draft.payload===acc.draftPayload)clearProfileDraft(acc,draft.payload);acc.draftSeq=(acc.draftSeq||0)+1}
   installProfile(acc,r.data,r.version);modal.close();message('Синхронизировано');
  }
 });
});
const retryCloudProfile=()=>{if(vkViewer&&!account&&!loginBusy&&!modal.open)connectProfile().catch(()=>{});else refreshProfile().catch(()=>{})};
window.addEventListener('online',retryCloudProfile);
window.addEventListener('pagehide',()=>flushProfile().catch(()=>{}));
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)flushProfile().catch(()=>{});
 else retryCloudProfile();
});

