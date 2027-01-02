'use strict';
// A social sign-in can open the same encrypted cloud profile across providers.
const signedIn=()=>!!(account||connection()||devicePerson);
const cloudGateLabel=()=>vkViewer&&!account?'Продолжить с ВК':'Войти';
let cloudGateReturn=null;
function openCloudGate(){
 if(loginBusy)return message('Проверяем профиль…');
 if(vkViewer&&!account&&typeof vkCloudDialog==='function'){
  cloudGateReturn=modal.open?(modal.dataset.titleId?{id:+modal.dataset.titleId}:modal.dataset.actorName?{actor:modal.dataset.actorName}:modal.querySelector('#notificationInboxBody, #trackInboxBody')?{inbox:true}:null):page==='community'?{route:'community'}:null;
  return vkCloudDialog();
 }
 return signInChoices();
}
function finishCloudGate(){
 const target=cloudGateReturn;cloudGateReturn=null;modal.close();
 if(target?.id&&available(movie(target.id)))return details(movie(target.id));
 if(target?.actor)return actorPage(target.actor);
 if(target?.inbox)return openTrackingInbox();
 if(target?.route)return navigate(target.route);
 navigate('profile');
}

const providerName=()=>account?.socialLinks?.google&&account?.socialLinks?.vk?'Google + ВКонтакте':googleViewer?'Google':vkViewer||vkWebViewer?'ВКонтакте':account?'Wiki Dorama':devicePerson?'На устройстве':'Без входа';
const validClient=()=>/^[0-9]+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(googleWebClientId);
const googleSite=(typeof newVKProfileScope!=='undefined'&&newVKProfileScope||location.hostname==='wikidorama.online')?'https://wikidorama.online/#profile':'https://regos24.github.io/wiki-dorama/ru/#profile';
function providerPhoto(value,google){
 try{
  const url=new URL(value);
  if(url.protocol!=='https:'||url.username||url.password||url.port)return '';
  const domain=google?/(^|\.)googleusercontent\.com$/:/(^|\.)(vk\.com|vk\.ru|vkuserphoto\.ru|userapi\.com|vk-cdn\.net|vkuser\.net|vkuseraudio\.net)$/;
  return domain.test(url.hostname)?url.href:'';
 }catch{return ''}
}
// Keep all sizes returned by the official Bridge. A missing/invalid 200px
// image must not suppress the usable 100px avatar.
function vkPhotoCandidates(user){
 return [...new Set([user?.photo_200,user?.photo_100,user?.photo_50,user?.photo_max_orig,user?.photo_max].map(x=>providerPhoto(x,false)).filter(Boolean))];
}
function vkPhotoAvailability(user){
 const values=[user?.photo_200,user?.photo_100,user?.photo_50,user?.photo_max_orig,user?.photo_max].filter(value=>typeof value==='string'&&value.trim());
 return {received:values.length,accepted:vkPhotoCandidates(user).length};
}
function mergeVKPhotos(current,fresh){
 if(!current||vkViewer!==current||fresh.id!==current.id)return false;
 current.photo_status=fresh.photo_status;
 const merged=[...new Set([...fresh.photo_candidates,...(current.photo_candidates||[]),current.photo_100].filter(Boolean))];
 const changed=merged[0]!==current.photo_100||merged.length!==(current.photo_candidates||[]).length;
 current.photo_candidates=merged;current.photo_100=merged[0]||'';
 if(changed)updateViewer();
 return !!current.photo_100;
}
let vkAvatarRefresh=null;
function refreshVKAvatar(){
 const current=vkViewer;
 if(!current||vkAvatarRefresh===current||!trustedVKFrame())return;
 vkAvatarRefresh=current;
 // One fresh official response per sign-in, no access tokens or user data logs.
 Promise.resolve().then(()=>bridgeRequest('VKWebAppGetUserInfo')).then(raw=>{
  if(vkViewer!==current)return;
  mergeVKPhotos(current,readVKViewer(raw));
 }).catch(()=>{});
}
// Only an explicit click may request the minimal VK API token. It is never
// persisted, logged, or passed to our server; the official bridge uses it
// for the signed-in user's own photo fields only.
async function requestVKPhoto(){
 const current=vkViewer;
 if(!current||!trustedVKFrame())throw Error('Открой профиль внутри ВК.');
 const fresh=readVKViewer(await bridgeRequest('VKWebAppGetUserInfo'));
 if(vkViewer!==current||fresh.id!==current.id)throw Error('Профиль изменился.');
 if(mergeVKPhotos(current,fresh))return true;
 const auth=await bridgeRequest('VKWebAppGetAuthToken',{app_id:54996619,scope:''});
 if(vkViewer!==current)throw Error('Профиль изменился.');
 if(typeof auth?.access_token!=='string'||!auth.access_token)throw Error('ВК не предоставил доступ к фото.');
 const result=await bridgeRequest('VKWebAppCallAPIMethod',{method:'users.get',params:{user_ids:current.id,fields:'photo_50,photo_100,photo_200,photo_max_orig,photo_max',v:'5.199',access_token:auth.access_token}});
 const data=Array.isArray(result?.response)?result.response[0]:null;
 if(vkViewer!==current||String(data?.id)!==current.id)throw Error('ВК не подтвердил профиль.');
 return mergeVKPhotos(current,readVKViewer(data));
}
function vkPhotoStatus(){
 const status=vkViewer?.photo_status;
 if(vkViewer?.photo_100)return 'Фото ВК получено.';
 if(status?.received)return 'ВК передал фото, но адрес не прошёл проверку.';
 return 'ВК пока не передал фото.';
}
function viewerName(value){
 return String(value||'').replace(/[<>\u0000-\u001f]/g,'').trim().slice(0,32);
}
function trustedVKFrame(){
 if(!vk?.isEmbedded?.())return false;
 if(vk.isWebView?.())return true;
 try{
  const referring=location.ancestorOrigins?.[0]||document.referrer;
  const url=new URL(referring);
  return url.protocol==='https:'&&/(^|\.)(vk\.com|vk\.ru|vk\.me|vk-apps\.com|vk-apps\.ru)$/.test(url.hostname);
 }catch{return false}
}
function readVKViewer(user){
 const id=String(user?.id||''),first_name=viewerName(user?.first_name);
 if(!trustedVKFrame()||!first_name||!/^[1-9]\d{0,15}$/.test(id)||params.has('vk_user_id')&&id!==params.get('vk_user_id'))throw Error('Подтверди вход в приложении ВК.');
 const photo_candidates=vkPhotoCandidates(user);
 return {id,first_name,photo_100:photo_candidates[0]||'',photo_candidates,photo_status:vkPhotoAvailability(user)};
}
function switchStorage(scope){
 stopVideo();
 localKey=scope;dirty=false;tabState=1;
 ratings=ratings.map(r=>({...r,mine:0}));
 saved=decode(JSON.stringify(local('',[])));
 conversation=[];matches=[];pointer=0;earned.clear();
 const state=local('_winter_'+season(new Date()),{});
 snow=state.snow??!motion.matches;paused=state.paused??motion.matches;
 for(const k of state.earned||[])earned.add(k);
 setIdentity();loadDevicePerson();startProfile();updateViewer();
 if(typeof deferStartupRender==='function'&&deferStartupRender(true)){
  if(typeof loadScopedCatalogCache==='function')loadScopedCatalogCache();
  refreshHearts();return;
 }
 if(page==='home')navigate('home',true);else if(page!=='profile')drawList();
 refreshHearts();loadCatalog(true);
}
function activateViewer(provider,user){
 if(account||connection())throw Error('Сначала выйди из текущего профиля.');
 if(provider==='vk'){
  persist('_signedOut',false);vkViewer=user;
 }else if(provider==='google')googleViewer=user;
 else if(provider==='vk-web')vkWebViewer=user;
 else throw Error('Неизвестный способ входа.');
 switchStorage(key+'_'+(provider==='vk'?user.id:provider==='vk-web'?'vk_web_'+user.id:'google_'+user.id));
 if(provider==='vk'&&!user.photo_100)refreshVKAvatar();
}
function paintMember(){
 const btn=$('#member');if(!btn)return;
 const logged=signedIn();
 btn.disabled=loginBusy;
 btn.classList.toggle('hasMember',logged);
 btn.title=logged?profileName()+' · Мой профиль':loginBusy?'Вход выполняется':'Войти в Wiki Dorama';
 // The compact VK button hides its visible user name. Don't let an avatar's
 // one-letter alt text become the only accessible name of the profile action.
 btn.setAttribute('aria-label',btn.title);
 btn.innerHTML=logged?`${framedAvatar(profileAvatarImg())}<span>${esc(profileName())}</span>`:icon('user')+(loginBusy?'Входим…':'Войти');
}
function jwtBytes(chunk){
 if(!/^[A-Za-z0-9_-]+$/.test(chunk))throw Error('Неверный формат ответа Google.');
 return Uint8Array.from(atob(chunk.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0));
}
async function checkGoogleToken(token,nonce,client){
 const invalid=()=>{throw Error('Не удалось подтвердить вход через Google. Попробуй ещё раз.')};
 if(typeof token!=='string'||token.length>16384||!nonce||!client)return invalid();
 const parts=token.split('.');if(parts.length!==3)return invalid();
 const [header,data,sig]=parts,parse=part=>JSON.parse(new TextDecoder().decode(jwtBytes(part)));
 const h=parse(header);
 if(h.alg!=='RS256'||typeof h.kid!=='string'||!h.kid||h.crit)return invalid();
 const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),8000);
 let jwks;
 try{
  const r=await fetch('https://www.googleapis.com/oauth2/v3/certs',{credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal,redirect:'error'});
  if(!r.ok)return invalid();
  jwks=await r.json();
 }finally{clearTimeout(timeout)}
 const jwk=jwks.keys?.find(k=>k.kid===h.kid&&k.kty==='RSA'&&k.use==='sig'&&k.alg==='RS256');
 if(!jwk)return invalid();
 const algorithm={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'};
 const pub=await crypto.subtle.importKey('jwk',jwk,algorithm,false,['verify']);
 if(!await crypto.subtle.verify(algorithm,pub,jwtBytes(sig),profileEncoder.encode(header+'.'+data)))return invalid();
 const claim=parse(data),now=Date.now()/1000;
 if(!['https://accounts.google.com','accounts.google.com'].includes(claim.iss)||claim.aud!==client||
   claim.azp!==undefined&&claim.azp!==client||claim.nonce!==nonce||typeof claim.sub!=='string'||!/^[\w.-]{1,255}$/.test(claim.sub)||
   !Number.isSafeInteger(claim.exp)||claim.exp<=now||!Number.isSafeInteger(claim.iat)||claim.iat>now+90||claim.iat<now-600||
   claim.nbf!==undefined&&(!Number.isSafeInteger(claim.nbf)||claim.nbf>now+90))return invalid();
 const id=asHex(await crypto.subtle.digest('SHA-256',profileEncoder.encode('wiki-dorama:google:'+claim.sub)));
 return {id,first_name:viewerName(claim.name||claim.given_name)||'Зритель',photo_100:providerPhoto(claim.picture,true)};
}
function googleLibrary(){
 if(window.google?.accounts?.id)return Promise.resolve(window.google.accounts.id);
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script'),timer=setTimeout(failed,8500);
  function failed(){
   clearTimeout(timer);script.remove();reject(Error('Google недоступен. Проверь подключение или выбери ВК.'));
  }
  script.async=true;script.src='https://accounts.google.com/gsi/client';script.referrerPolicy='strict-origin';
  script.onerror=failed;script.onload=()=>{clearTimeout(timer);window.google?.accounts?.id?resolve(window.google.accounts.id):failed()};
  document.head.append(script);
 });
}
async function signGoogle(pair=''){
 if(fileEdition||vk||window.self!==window.top||!['regos24.github.io','wikidorama.online','localhost','127.0.0.1'].includes(location.hostname)||!validClient()){
  accountDialog('Вход через Google',`<div class="authFlow authGoogle"><p class="authLead">${!validClient()?'Вход через Google ещё не подключён. Пока можно войти через ВК или создать профиль на этом устройстве.':'Для входа через Google открой Wiki Dorama в обычном браузере.'}</p>
   ${validClient()?`<a class="provider" href="${googleSite}" target="_blank" rel="noopener noreferrer">Открыть сайт в браузере ↗</a>`:providerButtons(false)}
   <button class="secondary authBack" data-member="signin">Другой способ входа</button></div>`);
  return;
 }
 accountDialog('Вход через Google',`<div class="authFlow authGoogle"><p class="authLead">Выбери аккаунт Google, чтобы использовать своё имя и фото в профиле.</p><div class="authProviderFrame"><div id="googleButton" role="status">Загружаем Google…</div></div><p class="authNote">Избранное, история и настройки сохраняются в облаке. Вход запоминается на этом устройстве.</p><button class="secondary authBack" data-member="signin">← Другой способ входа</button></div>`);
 const host=$('#googleButton'),active=()=>modal.open&&host.isConnected;
 try{
  const google=await googleLibrary();if(!active())return;
  const {nonce}=await socialRequest('auth.begin');if(!active())return;
  let used=false;
  google.initialize({client_id:googleWebClientId,nonce,auto_select:false,ux_mode:'popup',callback:async result=>{
   if(used||!active())return;
   used=true;host.textContent='Подтверждаем вход…';
   try{
    if(!active())return;
    if(!await completeGoogle(result,nonce,pair,active))return;modal.close();navigate('profile');
    message('Вход выполнен · автовход проверен');
   }catch(e){if(active())host.innerHTML='<span>'+esc(e.message||'Google не подтвердил вход.')+'</span><button class="link" data-member="'+(pair?'confirm-google-pair':'google')+'">Повторить</button>'}
  }});
  host.replaceChildren();
  google.renderButton(host,{type:'standard',size:'large',theme:document.documentElement.dataset.theme==='dark'?'filled_black':'outline',shape:'pill',text:'signin_with',locale:'ru',width:Math.min(400,Math.max(1,host.clientWidth))});
 }catch(e){if(active())host.textContent=e.message}
}

const googleMark='<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="#4285f4" d="M22.6 12.25c0-.76-.07-1.49-.19-2.19H12v4.15h5.94a5.1 5.1 0 0 1-2.21 3.34v2.76h3.58c2.1-1.93 3.29-4.77 3.29-8.06z"/><path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.31-2.69l-3.58-2.76c-.98.66-2.23 1.05-3.73 1.05-2.88 0-5.31-1.94-6.18-4.56H2.13v2.85A11 11 0 0 0 12 23z"/><path fill="#fbbc05" d="M5.82 14.04a6.72 6.72 0 0 1 0-4.08V7.11H2.13a11.07 11.07 0 0 0 0 9.78z"/><path fill="#ea4335" d="M12 5.4c1.62 0 3.06.56 4.2 1.65l3.14-3.14A10.54 10.54 0 0 0 12 1a11 11 0 0 0-9.87 6.11l3.69 2.85A6.55 6.55 0 0 1 12 5.4z"/></svg>';
function providerButtons(google=true){
 if(fileEdition)return '';
 const brand=$('footer a svg').outerHTML+'Войти через ВК';
 return `<div class="providers">
 ${vk?`<button class="provider vkLogin" data-account="retry" ${loginBusy?'disabled':''}>${brand}</button>`:location.hostname==='wikidorama.online'?`<button class="provider vkLogin" data-member="vk-web">${brand}</button>`:`<a class="provider vkLogin" href="${vkEntry}" rel="noreferrer">${brand}</a>`}
 ${google&&!vk?`<button class="provider google" data-member="google">${googleMark}Войти через Google${!validClient()?'<small>Пока недоступно</small>':''}</button>`:''}</div>`;
}
function cloudActions(){
 if(account)return `<div class="accountLinks"><button class="link" data-account="sync">Синхронизация</button><button class="link" data-account="code">Личный код</button><button class="link" data-account="delete">Удалить профиль</button></div><small id="syncState">${esc(account.label)}</small>`;
 if(localEdition)return '';
 if(vkViewer&&!account)return '<div class="accountLinks"><button class="primary" data-member="cloud-gate">Продолжить с ВК</button></div>';
 if(personalMode())return '<button class="link" data-account="checkOnline">Проверить связь с облаком</button>';
 return '<div class="accountLinks"><button class="link" data-account="login">Войти по коду</button><button class="link" data-account="new">Создать облачный профиль</button></div>';
}
function signInChoices(){
 if(loginBusy)return message('Проверяем профиль…');
 if(vkViewer&&!account&&typeof vkCloudDialog==='function')return vkCloudDialog();
 accountDialog('Вход в Wiki Dorama',`<div class="authFlow" data-signin><p class="authLead">${vk?'Выбери удобный способ входа, чтобы настроить личный профиль.':'Сохраняй любимые дорамы, историю и настройки в своём профиле.'}</p>
 ${providerButtons()}<div class="authDivider"><span>или</span></div><button class="secondary deviceChoice" data-account="device">${icon('user')}${devicePerson?'Настроить профиль':'Создать профиль на устройстве'}</button>
 ${cloudActions()}${!vk&&typeof googleOrigin==='function'&&googleOrigin()?'<button class="secondary authBack" data-member="google-code">У меня есть код привязки</button>':''}${page!=='profile'?'<button class="link guestContinue" data-member="library">Открыть мой профиль</button>':''}<p class="authNote">${vk?'Вход через ВК использует имя и фото аккаунта.'+(typeof newVKProfileScope!=='undefined'&&newVKProfileScope?' Прежняя библиотека сохранена отдельно. Создай новый облачный профиль или привяжи профиль с wikidorama.online в настройках.':''):location.hostname==='wikidorama.online'?'Вход через VK ID вернёт тебя на этот сайт. Google и гостевой профиль также доступны в браузере.':'Вход через ВК откроет новую версию мини-приложения с отдельной базой. Твой профиль этой версии сайта остаётся здесь.'}</p></div>`);
}
function guestLibrary(){
 if(localKey===guestKey||account||!connection()||me.guestCopied)return null;
 try{
  const likes=decode(localStorage.getItem(guestKey)),history=JSON.parse(localStorage.getItem(guestKey+'_cinema'))?.history||{};
  if(likes.size||Object.keys(history).length)return {likes,history};
 }catch{}
 return null;
}
function offerImport(){
 const other=guestLibrary();if(!other)return;
 accountDialog('Перенос из гостевого режима',`<p>В избранном гостя — ${other.likes.size}, в истории — ${Object.keys(other.history).length}. Добавить их в профиль «${esc(profileName())}»? Уже сохранённый прогресс останется без изменений. Гостевая копия сохранится.</p>
 <div class="bar"><button class="primary" data-member="copy">Добавить в профиль</button><button class="link" data-close>Отмена</button></div>`);
}
function copyGuestLibrary(){
 const other=guestLibrary();if(!other)return;
 for(const id of other.likes)saved.add(id);
 for(const [id,p] of Object.entries(other.history))if(/^[1-9]\d*$/.test(id)&&movie(+id)&&!me.history[id])me.history[id]=p;
 dirty=true;
 if(!cache())return message('Не удалось записать избранное');
 if(vkViewer)writeVKLiked(true);
 me.guestCopied=true;saveMe();refreshHearts();modal.close();message('Гостевые дорамы добавлены');
}
function profileHeader(){
 const active=signedIn(),title=loginBusy&&!active?'Открываем профиль…':active?profileName():'Твой киномир';
 const badge=active?providerName()+(account&&connection()?' · Облако':vkViewer&&!account?' · завершить вход':''):'Личный киномир · Wiki Dorama';
 const bio=me.bio||(!active?'Собирай любимые дорамы, следи за сериями и открывай новые истории.':'');
 const cover=me.cover==null&&festival()?{...me,cover:3}:me;
 return `<div class="identityHero ${active?'identified':''}">
 ${personalCoverView(cover)}<div class="personLine">
 ${framedAvatar(active?profileAvatarImg('avatar'):fox())}
 <div><small class="profileType">${esc(badge)}</small><h2>${esc(title)}</h2>${bio?'<p>'+esc(bio)+'</p>':''}</div></div>
 <div class="welcomeActions">
 ${loginBusy?'<span>Проверяем вход…</span>':!active?providerButtons():''}
 <div class="actionLine">${'<button '+(loginBusy?'disabled':'')+' class="'+(active||fileEdition?'primary':'link')+'" data-account="device">'+icon('edit')+(active?'Редактировать профиль':'Создать профиль на устройстве')+'</button>'}
 ${devicePerson&&!connection()&&!account&&!fileEdition?'<button class="glass" data-member="signin">Войти</button>':''}
 ${active?'<button class="glass" data-nav="profile-settings">'+icon('tune')+'Настройки</button>':''}${vkViewer&&!account&&!loginBusy?'<button class="primary" data-member="cloud-gate">Продолжить с ВК</button>':''}</div>
 ${account?'<small class="profileSync" data-sync-label>'+esc(account.label)+'</small>':active?'<small class="profileSync">'+(vkViewer?'Остался один шаг для оценок, клуба и синхронизации':'Данные на этом устройстве')+'</small>':''}
 </div></div>`;
}
function profileAccess(){
 const active=signedIn();
 return `<div class="accessArea">
 ${!account?`<small>Настройки и прогресс хранятся на этом устройстве.${!vk&&!active&&!fileEdition?' Вход через ВК откроет мини-приложение.':''}</small>`:''}
 ${guestLibrary()?'<button class="link" data-member="import">Перенести гостевые дорамы</button>':''}
 ${connection()||account?'<button class="link" data-member="connections">Связанные аккаунты · Google и ВК</button>':''}
 ${!vk&&!active&&typeof googleOrigin==='function'&&googleOrigin()?'<button class="link" data-member="google-code">Ввести код привязки</button>':''}
 ${cloudActions()}${sessionMessage?'<small role="status">'+esc(sessionMessage)+'</small>':''}</div>`;
}
function viewerSettings(part=0,preferred=null){
 if(loginBusy)return message('Подожди завершения входа.');
 const person=account||devicePerson;
 const images=avatarCollection.map(a=>[portraits[a.id],a.id]);
 if(connection()?.photo_100)images.unshift([connection().photo_100,-1]);
 const current=person?.portrait,legacyId=Number.isInteger(current)&&current>=0&&current<6?current:null;
 const canChoosePortrait=id=>images.some(([,i])=>i===id)&&(id===-1||portraitAvailable(id));
 const imageFor=id=>images.find(([,i])=>i===id)?.[0]||(legacyId!==null&&id===legacyId?portraits[id]:undefined);
 // Retain a legacy avatar until the viewer explicitly selects a new open one.
 const face=canChoosePortrait(preferred)?preferred:canChoosePortrait(current)?current:legacyId??images.find(([,i])=>canChoosePortrait(i))[1];
 const avatarOption=([url,i])=>{const open=canChoosePortrait(i),name=portraitLabel(i);return `<label class="memberAvatarChoice" title="${esc(name+(open?'':', закрыта'))}"><input type="radio" name="face" value="${i}" ${face===i?'checked':''} ${open?'':'disabled'} aria-label="${esc(name+(open?'':', закрыта'))}">${avatarChoiceImg(i,url)}${open?'':'<span class="memberFrameLock" aria-hidden="true">'+icon('lock')+'</span>'}</label>`;};
 const frameChoices=()=>avatarFrames.map((f,id)=>{const available=frameAvailable(id);return '<label class="memberFrameChoice" title="'+esc(f.name+(available?'':', закрыта'))+'"><input type="radio" name="frame" value="'+id+'" '+(wornFrame()===id?'checked':'')+' '+(available?'':'disabled')+' aria-label="'+esc(f.name+(available?'':', закрыта'))+'"><span class="memberFrameTile"><span class="memberFrameArt">'+framedAvatar(avatarChoiceImg(face,imageFor(face)),id)+'</span><b>'+esc(f.name)+'</b>'+(available?'':'<span class="memberFrameLock" aria-hidden="true">'+icon('lock')+'</span>')+'</span></label>';}).join('');
 const prefsToggle=(name,text,check)=>`<label class="prefToggle">${text}<input type="checkbox" name="${name}" ${check?'checked':''}></label>`;
 accountDialog(signedIn()?'Настройки профиля':'Новый профиль',`<form id="memberForm" novalidate>
 <div class="sectionTabs">${['Профиль','Интересы','Просмотр'].map((t,i)=>`<button type="button" aria-pressed="${i===0}" data-part="${i}">${t}</button>`).join('')}</div>
 <div class="memberParts">
 <section>
 <div class="miniBanner">${personalCoverView(me)}${framedAvatar(avatarChoiceImg(face,imageFor(face),'facePreview'))}</div>
 <fieldset class="faces memberAvatarChoices"><legend>Аватар</legend>${images.map(avatarOption).join('')}</fieldset>
 <fieldset class="memberFrameChoices"><legend>Рамка аватара</legend><div class="memberFrameGrid">${frameChoices()}</div><small>Выбери открытую рамку. Она применится после сохранения.</small></fieldset>
 ${vkViewer&&!vkViewer.photo_100?`<button type="button" class="secondary" id="vkPhotoRetry">Загрузить фото из ВК</button><small id="vkPhotoStatus" role="status">${esc(vkPhotoStatus())}</small>`:''}
 <label class="editText">Имя или ник<input required autocomplete="nickname" name="nick" placeholder="Например, Сора" maxlength="32" value="${esc(signedIn()?profileName():'')}"></label>
 ${connection()||account?'<button type="button" class="secondary authSettingsLink" data-member="connections">Связанные аккаунты · Google и ВК</button>':''}
 <label class="editText">О себе<textarea rows="2" name="bio" maxlength="120" placeholder="Что тебе нравится смотреть?">${esc(me.bio||'')}</textarea></label>
 <fieldset class="faces backgrounds"><legend>Обложка</legend>${covers.map((name,i)=>`<label><input type="radio" name="cover" value="${i}" ${!privateCoverData(me)&&i===presetCoverIndex(me)?'checked':''} aria-label="Обложка ${i+1}"><img alt="" src="assets/${name}.webp"></label>`).join('')}${privateCoverData(me)?`<label><input type="radio" name="cover" value="custom" checked aria-label="Моя обложка"><img alt="" src="${privateCoverData(me)}"></label>`:''}</fieldset>
 </section>
 <section hidden><h3>Любимые жанры</h3><p>Отметь несколько жанров. Они помогут Вики подобрать дорамы для раздела «Для тебя».</p>
 <div class="genreGrid">${genres.map(g=>`<label><input type="checkbox" name="genres" value="${esc(g)}" ${preferences().includes(g)?'checked':''}><span>${esc(g)}</span></label>`).join('')}</div></section>
 <section hidden><h3>Тема сайта</h3><div class="genreGrid">${[['auto',vk?'Как в ВК':'Системная'],['light','Светлая'],['dark','Тёмная']].map(([value,label])=>`<label><input type="radio" name="theme" value="${value}" ${me.theme===value?'checked':''}><span>${label}</span></label>`).join('')}</div>
 <h3>Воспроизведение</h3>
 ${prefsToggle('auto','Следующая серия автоматически',me.auto)}
 ${prefsToggle('rotate','Смена карточек на главной',!paused)}
 ${festival()?prefsToggle('snow','Снег на главной',snow):''}
 <p>${account?'Настройки сохранятся в облачном профиле Wiki Dorama.':'Изменения действуют в этом браузере. Очистка данных сайта удалит локальный профиль.'}</p></section>
 </div>
 <div class="saveBar"><button type="button" class="link" data-close>Отмена</button><button class="primary">Сохранить</button></div>
 </form>`);
 const form=$('#memberForm'),tabs=form.querySelectorAll('[data-part]');
 const retry=form.querySelector('#vkPhotoRetry');
 if(retry)retry.onclick=async()=>{
  const status=form.querySelector('#vkPhotoStatus'),current=vkViewer;retry.disabled=true;status.textContent='Запрашиваем фотографию…';
  try{
   const ok=await requestVKPhoto();if(!form.isConnected||vkViewer!==current)return;
   if(!ok){status.textContent=vkPhotoStatus();return}
   if(!images.some(([,id])=>id===-1)){
    images.unshift([current.photo_100,-1]);
    form.querySelector('.memberAvatarChoices').querySelector('label').insertAdjacentHTML('beforebegin',avatarOption([current.photo_100,-1]));
   }
   status.textContent='Фото ВК получено. Выбери его и сохрани профиль.';retry.hidden=true;
  }catch{if(form.isConnected)status.textContent=vkPhotoStatus()+' Повторить можно позже.'}
  finally{if(form.isConnected)retry.disabled=false}
 };
 const select=i=>{
  tabs.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
  Array.from($('.memberParts').children).forEach((el,k)=>el.hidden=i!==k);
  modal.scrollTop=0;
 };
 tabs.forEach((b,i)=>b.onclick=()=>select(i));
 select([0,1,2].includes(part)?part:0);
 form.onchange=e=>{
  const field=e.target;
  if(field.name==='face'||field.name==='frame'){
   const checked=form.querySelector('input[name="face"]:checked'),idx=checked?Number(checked.value):face,url=imageFor(idx),ring=Number(form.querySelector('input[name="frame"]:checked')?.value);
   if(!url||!frameAvailable(ring)||(checked&&!canChoosePortrait(idx)))return;
   const preview=form.querySelector('.miniBanner .framedAvatar');
   if(preview)preview.outerHTML=framedAvatar(avatarChoiceImg(idx,url,'facePreview'),ring);
   if(field.name==='face')for(const art of form.querySelectorAll('.memberFrameArt')){const id=Number(art.closest('label').querySelector('input').value);art.innerHTML=framedAvatar(avatarChoiceImg(idx,url),id)}
  }
  if(field.name==='cover')$('.miniBanner .myCover').style.backgroundImage='url("'+field.nextElementSibling.src+'")';
 };
 form.onsubmit=e=>{
  e.preventDefault();
  const data=new FormData(form),name=String(data.get('nick')||'').trim(),faceValue=data.get('face'),portrait=faceValue===null?face:Number(faceValue),bio=String(data.get('bio')||'').trim();
  if(!canChoosePortrait(portrait)&&!(faceValue===null&&legacyId!==null&&portrait===legacyId)){select(0);$('#accountError').textContent='Эта аватарка пока закрыта.';return}
  if(!name||name!==viewerName(name)||bio.length>120||/[<>]/.test(bio)){
   select(0);form.elements.nick.focus();$('#accountError').textContent='Укажи имя до 32 символов. Убери угловые скобки из имени и описания.';return;
  }
  const selectedFrame=data.get('frame'),frame=selectedFrame===null?wornFrame():Number(selectedFrame);
  if(!frameAvailable(frame)){select(0);$('#accountError').textContent='Эта рамка пока закрыта.';return}
  if(account){
   Object.assign(account,{name,portrait});
  }else{
   if(!persist('_person',{name,portrait})){$('#accountError').textContent='Не удалось сохранить профиль в браузере.';return}
   devicePerson={name,portrait};
  }
  Object.assign(me,{bio,frame,genres:data.getAll('genres').filter(x=>genres.includes(x)),theme:data.get('theme'),auto:data.has('auto')});
  if(data.get('cover')!=='custom'&&covers[Number(data.get('cover'))]){me.cover=Number(data.get('cover'));me.customCover=''}
  if(festival())snow=data.has('snow');
  paused=!data.has('rotate');
  saveMe();storeHoliday();applyLook();updateViewer();
  modal.close();if(page!=='profile')navigate('profile');
  message(account?'Профиль обновлён. Проверяем синхронизацию…':'Профиль сохранён');
 };
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-member]')?.dataset.member;
 if(action==='open')return signedIn()?navigate('profile'):signInChoices();
 if(action==='cloud-gate')return openCloudGate();
 if(action==='library'){modal.close();navigate('profile');return}
 if(action==='google')return signGoogle();
 if(action==='vk-web')return signVKWeb();
 if(action==='link-vk-web')return signVKWeb(true);
 if(action==='signin')return signInChoices();
 if(action==='import')return offerImport();
 if(action==='copy')return copyGuestLibrary();
});

