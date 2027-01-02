'use strict';
// Provider access to one encrypted cloud profile. Google tokens are never stored.
const socialSessionSlot='wiki_dorama_google_session_v2';
const pairPattern=/^[a-f0-9]{64}$/;
const googleOrigin=()=>['regos24.github.io','wikidorama.online'].includes(location.hostname)&&!vk&&window.self===window.top;
const pendingPair=()=>location.hash.match(/^#link-([a-f0-9]{64})$/)?.[1]||'';
let pairingCode=pendingPair();
const socialSession=()=>{try{return localStorage.getItem(socialSessionSlot)||''}catch{return ''}};
function keepSocialSession(token){
 if(!pairPattern.test(token))return false;
 try{localStorage.setItem(socialSessionSlot,token);return localStorage.getItem(socialSessionSlot)===token}catch{return false}
}
function clearSocialSession(){
 const session=socialSession();try{localStorage.removeItem(socialSessionSlot)}catch{};clearVKWebSession()
 if(pairPattern.test(session))socialRequest('auth.logout',{session}).catch(()=>{});
}
async function socialRequest(op,fields={}){
 const r=await serviceRequest(op,JSON.stringify({op,...fields}));
 let data;try{data=await r.json()}catch{throw Error('Сервис профилей недоступен. Повтори попытку.')}
 if(!r.ok||data.error)throw Object.assign(Error(data.error||'Не удалось открыть профиль.'),{status:r.status});return data;
}
async function confirmedVKStorage(code){
 const current=vkViewer;
 if(!current||!trustedVKFrame()||!/^[a-f0-9]{32}$/i.test(code))throw Error('Подтверди вход в мини-приложении ВК.');
 const before=await bridgeRequest('VKWebAppStorageGet',{keys:[profileSlot]});
 const rows=Array.isArray(before.keys)?before.keys.filter(k=>k?.key===profileSlot):[];
 if(vkViewer!==current||rows.length!==1||typeof rows[0].value!=='string')throw Error('ВК не подтвердил хранилище. Повтори попытку.');
 if(rows[0].value&&rows[0].value!==code)throw Error('Другой профиль уже привязан. Код ВК оставлен прежним.');
 if(rows[0].value!==code)await bridgeRequest('VKWebAppStorageSet',{key:profileSlot,value:code});
 const r=await bridgeRequest('VKWebAppStorageGet',{keys:[profileSlot]});
 if(vkViewer!==current||r.keys?.find(k=>k.key===profileSlot)?.value!==code)throw Error('ВК не подтвердил сохранение. Попробуй снова.');
}
async function socialLoad(data,provider){
 const acc=await accountKeys(data.code),record=await openProfile(acc,data.payload);
 acc.socialLinks=data.links||{};acc.linked=provider==='vk';
 if(provider==='google'){
  const user=data.viewer;if(!user||!/^[a-f0-9]{64}$/.test(user.id)||!viewerName(user.first_name))throw Error('Не удалось подтвердить профиль Google.');
  if(!googleViewer)activateViewer('google',{id:user.id,first_name:viewerName(user.first_name),photo_100:providerPhoto(user.photo_100,true)});
  else if(googleViewer.id!==user.id)throw Error('Сначала выйди из текущего профиля.');
 }
 await installRecoveredProfile(acc,record,data.version,data.payload);
}
async function resumeGoogle(){
 if(await resumeVKWeb())return true;
 const session=socialSession();if(!googleOrigin()||!pairPattern.test(session))return false;
 const previous=localKey;
 try{
  const r=await socialRequest('auth.resume',{session});await socialLoad(r,'google');
  sessionMessage='Автовход Google восстановлен.';return true;
 }catch(e){
  if(!account&&googleViewer){googleViewer=null;switchStorage(previous)}
  if(e.status===401||e.status===404){try{localStorage.removeItem(socialSessionSlot)}catch{};sessionMessage='Сессия Google больше не действует. Войди снова.'}
  else sessionMessage='Сессия Google сохранена, но восстановление не удалось. Повтори проверку подключения.';
  return false;
 }
}
function googleLocalCandidate(user){
 // Read the old Google-scoped library without showing a signed-in profile early.
 const scope=key+'_google_'+user.id;
 const read=(suffix,fallback)=>{try{return JSON.parse(localStorage.getItem(scope+suffix))??fallback}catch{return fallback}};
 const object=(value,fallback)=>value&&typeof value==='object'&&!Array.isArray(value)?value:fallback;
 const old=object(read('_cinema',{}),{}),person=object(read('_person',{}),{}),year=season(new Date()),winter=object(read('_winter_'+year,{}),{});
 const state={history:{},finished:[],seconds:0,auto:true,xp:0,coins:0,daily:[],cards:[],toys:[],gifts:[],look:0,theme:'dark',...old};
 state.history=object(state.history,{});for(const field of ['finished','daily','cards','toys','gifts'])if(!Array.isArray(state[field]))state[field]=[];
 const portrait=Number.isInteger(person.portrait)&&(person.portrait===-1||portraits[person.portrait])?person.portrait:-1;
 return {name:viewerName(person.name)||user.first_name,portrait,me:state,likes:[...decode(JSON.stringify(read('',[])))],privateData:{notes:object(read('_notes',{}),{}),ratings:object(read('_privateRatings',{}),{})},holiday:{year,snow:winter.snow??!motion.matches,paused:winter.paused??motion.matches,earned:Array.isArray(winter.earned)?winter.earned:[]}};
}
async function completeGoogle(result,nonce,pair,active=()=>true){
 if(account||connection())throw Error('Сначала выйди из текущего профиля.');
 const user=await checkGoogleToken(result.credential,nonce,googleWebClientId);
 const code=newProfileCode(),keys=await accountKeys(code),payload=await sealProfile(keys,googleLocalCandidate(user));
 const data=await socialRequest('auth.google',{code,payload,nonce,credential:result.credential,pair:pair||undefined});
 if(!active()){socialRequest('auth.logout',{session:data.session}).catch(()=>{});throw Error('Вход отменён.')}
 if(data.viewer?.id!==user.id||!pairPattern.test(data.session))throw Error('Сервер не подтвердил постоянную сессию Google.');
 // Store and read back the opaque session BEFORE activating the visible profile.
 // Do not display success if the browser did not actually persist it.
 if(!keepSocialSession(data.session)){
  socialRequest('auth.logout',{session:data.session}).catch(()=>{});
  throw Error('Браузер запрещает сохранять автовход. Разреши хранение данных сайта.');
 }
 // Verify the exact restore path used by a fresh page reload.
 const restored=await socialRequest('auth.resume',{session:data.session});
 if(restored.viewer?.id!==user.id||restored.code!==data.code){clearSocialSession();throw Error('Сервер не подтвердил восстановление сессии.')}
 if(!active())return false; // Saved login remains recoverable if dialog was closed during confirmation.
 await socialLoad(restored,'google');
 sessionMessage='Автовход Google сохранён и проверен.';updateViewer();
 pairingCode='';return true;
}
async function refreshSocialLinks(){
 const acc=account;if(!acc)return;
 try{const result=await socialRequest('auth.status',{code:acc.code});if(account===acc)acc.socialLinks=result.links}catch{}
}
// A cloud profile is provisioned only after a deliberate choice. Do not
// replace an existing web/mini-app account on a temporary Bridge failure.
let vkCloudFlight=null,vkCloudPending=null;
async function ensureVKCloud(allowCreate=false){
 if(!vkViewer||!trustedVKFrame())throw Error('Войди через ВК в мини-приложении.');
 const current=vkViewer;
 if(vkCloudFlight?.viewer===current)return vkCloudFlight.promise;
 const check=()=>{if(vkViewer!==current)throw Error('Профиль изменился.')};
 const op=(async()=>{
  if(account){const acc=account;await confirmedVKStorage(acc.code);check();if(account!==acc)throw Error('Профиль изменился.');acc.linked=true}
  else{
   const existing=await readVKProfileSlot();check();
   if(existing)return restoreVKCloudCode(existing);
   if(!allowCreate)throw Error('Существующая привязка ВК не найдена. Подключи профиль с сайта или создай новый.');
   if(typeof pairingCode!=='undefined'&&pairingCode)throw Error('Сначала заверши привязку существующего профиля.');
   let pending=vkCloudPending?.viewer===current?vkCloudPending:null;
   if(!pending){
    const acc=await accountKeys(newProfileCode()),record=snapshotProfile(profileName(),devicePerson?.portrait??-1);
    const payload=await sealProfile(acc,record);check();
    const r=await profileRequest(acc,'register',{payload});check();
    pending=vkCloudPending={viewer:current,acc,record,version:r.version};
   }
   await confirmedVKStorage(pending.acc.code);check();
   pending.acc.linked=true;sessionMessage='';installProfile(pending.acc,pending.record,pending.version);vkCloudPending=null;
  }
  const acc=account;
  try{const data=await socialRequest('auth.vkconfirm',{code:acc.code});if(account===acc)acc.socialLinks=data.links}catch{}
  return acc;
 })();
 vkCloudFlight={viewer:current,promise:op};
 try{return await op}finally{if(vkCloudFlight?.promise===op)vkCloudFlight=null}
}
function vkCloudDialog(){
 if(account)return navigate('profile');
 if(!vkViewer||!trustedVKFrame())return signInChoices();
 accountDialog('Продолжить с ВКонтакте',`<div class="authFlow authVKContinue"><p class="authLead">Вход в ВК подтверждён. Остался один шаг: подключи профиль, чтобы ставить оценки, общаться в клубе и сохранять карточки.</p><button class="primary" data-member="vk-cloud-continue">Продолжить с ВК</button><small class="authNote">Если профиль уже был связан, он восстановится. Если его нет, будет создан новый.</small><button class="secondary" data-member="vk-cloud-existing">У меня уже есть профиль</button>${sessionMessage?'<small role="status">'+esc(sessionMessage)+'</small>':''}</div>`);
}
function vkExistingDialog(){
 if(!vkViewer||!trustedVKFrame())return signInChoices();
 accountDialog('Твой существующий профиль',`<div class="authFlow"><p class="authLead">Если ты уже собираешь карточки на сайте, подключи эту же коллекцию к ВК.</p><button class="primary" data-member="vk-cloud-restore">Восстановить связанный профиль</button><a class="provider" href="https://wikidorama.online/#profile-settings" target="_blank" rel="noopener noreferrer">Открыть настройки сайта</a><p class="authNote">На сайте выбери «Связанные аккаунты» → «Привязать ВКонтакте». Нажми ссылку, чтобы вернуться в приложение.</p><button class="secondary" data-member="vk-code">У меня есть код привязки</button><details><summary>Другой способ восстановления</summary><button class="link" data-account="login">Войти по личному коду профиля</button></details><button class="link authBack" data-member="vk-cloud">Назад</button></div>`);
}
function connectionsPanel(){
 if(!connection()&&!account)return message('Сначала войди в профиль.');
 if(fileEdition)return message('Для привязки нужна версия с интернетом.');
 const l=account?.socialLinks||{},google=!!googleViewer||!!l.google,vkLinked=!!vkViewer&&!!account?.linked||!!l.vk;
 accountDialog('Связанные аккаунты',`<div class="authFlow"><p class="authLead">Два способа входа, одна библиотека. Избранное, история просмотра и настройки хранятся в общем профиле.</p>
 <div class="authConnection"><span><b>Google</b><small>${google?'Подключён':'Не подключён'}</small></span>${google?'<span class="authConnected">✓</span>':vkViewer?'<button class="secondary" data-member="pair-google">Привязать</button>':'<small>Открой ВК</small>'}</div>
 <div class="authConnection"><span><b>ВКонтакте</b><small>${vkLinked?'Подключённое хранилище ВК':vkViewer?'Вход выполнен, облако не настроено':'Не подключён'}</small></span>${vkLinked?'<span class="authConnected">✓</span>':googleViewer||account&&!vkViewer?(location.hostname==='wikidorama.online'?'<button class="secondary" data-member="pair-vk">Привязать</button>':'<small>Новая база ВК доступна на wikidorama.online</small>'):vkViewer?'<button class="secondary" data-member="vk-cloud">Подключить облако</button>':''}</div>
 ${!vk&&location.hostname==='wikidorama.online'&&account&&!l.vkWeb?'<button class="secondary" data-member="link-vk-web">Привязать VK ID на сайте</button>':''}
 ${vkViewer&&typeof newVKProfileScope!=='undefined'&&newVKProfileScope?'<p class="authNote">Старое хранилище ВК не изменялось. Привязка доступна только к профилю новой базы на wikidorama.online.</p>':''}
 ${vkViewer&&!account?'<button class="secondary authBack" data-member="vk-code">У меня есть код привязки</button>':''}
 <p class="authNote">Google запоминает вход на 30 дней с последнего открытия. ВК сохраняет личный код в хранилище своего аккаунта. Код привязки действует 10 минут; не передавай его другим.</p><button class="secondary authBack" data-member="connections-back">К настройкам профиля</button></div>`);
}
async function showConnections(){await refreshSocialLinks();connectionsPanel()}
async function startPair(target){
 if(target==='vk'&&location.hostname!=='wikidorama.online')throw Error('Теперь мини-приложение использует новую базу. Прежний профиль останется на этом сайте. Связать аккаунт с ВК можно на wikidorama.online.');
 if(target==='google'){if(!account&&vkViewer)return vkCloudDialog();await ensureVKCloud()}
 if(!account)throw Error('Сначала войди в облачный профиль.');
 const {pair}=await socialRequest('auth.pair',{code:account.code,target});
 const url=(target==='google'?(typeof newVKProfileScope!=='undefined'&&newVKProfileScope?'https://wikidorama.online/':'https://regos24.github.io/wiki-dorama/'):'https://vk.ru/app54996619')+'#link-'+pair;
 accountDialog(target==='google'?'Привязать Google':'Привязать ВКонтакте',`<div class="authFlow"><p class="authLead">${target==='google'?'Открой ссылку в обычном браузере и подтверди свой Google-аккаунт.':'Открой мини-приложение ВК под нужным аккаунтом и подтверди привязку.'}</p><a class="provider" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${target==='google'?'Открыть Google-вход':'Открыть Wiki Dorama в ВК'}</a><button class="secondary" id="copyPair">Скопировать одноразовый код</button><p class="authNote">Код действует 10 минут. Если ссылка не передала код, вставь его в разделе «Связанные аккаунты». Не отправляй код другим людям.</p><button class="secondary authBack" data-member="connections">Назад к аккаунтам</button></div>`);
 $('#copyPair').onclick=async()=>{try{await navigator.clipboard.writeText(pair);message('Код скопирован')}catch{accountDialog('Одноразовый код',`<p>Скопируй этот код вручную. Он действителен 10 минут.</p><div class="secretBox"><code>${esc(pair)}</code></div><button class="secondary" data-member="connections">Назад</button>`)}};
}
function googleCodeDialog(){
 if(!googleOrigin()||account||connection())return message('Открой сайт без входа в другом профиле.');
 accountDialog('Код привязки Google',`<form class="form authFlow" id="googlePairForm"><p>Вставь одноразовый код из настроек профиля ВК.</p><label>Код привязки<input name="pair" autocomplete="off" spellcheck="false" maxlength="64" required></label><button class="primary">Продолжить</button></form>`);
 $('#googlePairForm').onsubmit=e=>{e.preventDefault();const p=String(new FormData(e.target).get('pair')||'').trim();if(!pairPattern.test(p))return message('Проверь код привязки.');googlePairDialog(p)};
}
function googlePairDialog(pair){
 if(account||connection())return accountDialog('Связать Google с профилем',`<p>В этом браузере уже открыт профиль. Чтобы не объединить разные аккаунты случайно, выйди из него и снова открой ссылку привязки.</p><button class="secondary" data-account="logout">Выйти</button>`);
 accountDialog('Привязать Google',`<div class="authFlow"><p class="authLead">Вход добавит твой Google-аккаунт к библиотеке, из которой создана ссылка.</p><button class="primary" data-member="confirm-google-pair">Подтвердить через Google</button><button class="secondary authBack" data-close>Отмена</button></div>`);
 pairingCode=pair;
}
// A deliberate link keeps both libraries; the already-existing common wallet
// and selected appearance remain authoritative to prevent double grants.
function mergeVKLocalProgress(target,localProgress){
 if(!target||!localProgress)return;
 target.history=target.history||{};
 for(const [id,value] of Object.entries(localProgress.history||{}))if(movie(+id)&&!target.history[id])target.history[id]=value;
 for(const field of ['finished','albumCards','cards','albumClaimed','unlockedFrames','unlockedAchievements','unlockedAvatars','gifts','toys'])if(Array.isArray(localProgress[field]))target[field]=[...new Set([...(Array.isArray(target[field])?target[field]:[]),...localProgress[field]])];
 if(target.date===localProgress.date&&Array.isArray(localProgress.daily)){target.daily=[...new Set([...(target.daily||[]),...localProgress.daily])];target.spun=!!(target.spun||localProgress.spun)}
 if(typeof mergeRewardNotifications==='function')target.rewardNotifications=mergeRewardNotifications(target.rewardNotifications,localProgress.rewardNotifications);
 if(typeof mergeNoticeActions==='function')target.notificationActions=mergeNoticeActions(target.notificationActions,localProgress.notificationActions);
 if(localProgress.albumQuestDate&&(!target.albumQuestDate||localProgress.albumQuestDate>target.albumQuestDate)){target.albumQuestDate=localProgress.albumQuestDate;target.albumQuestKey=localProgress.albumQuestKey}
 if(localProgress.albumGift?.date&&(!target.albumGift?.date||localProgress.albumGift.date>target.albumGift.date||localProgress.albumGift.date===target.albumGift.date&&target.albumGift.pending&&!localProgress.albumGift.pending))target.albumGift=copyData(localProgress.albumGift);
 const a=target.collectionCenter,b=localProgress.collectionCenter;
 if(b&&typeof b==='object'&&!Array.isArray(b)){
  if(!a||typeof a!=='object'||Array.isArray(a))target.collectionCenter=copyData(b);
  else{a.claims={...(b.claims||{}),...(a.claims||{})};a.days=[...new Set([...(a.days||[]),...(b.days||[])])].sort().slice(-366);a.crossSolved=!!(a.crossSolved||b.crossSolved);
   a.games=a.games||{};for(const [mode,g] of Object.entries(b.games||{}))if(!a.games[mode]||g.day>a.games[mode].day||g.day===a.games[mode].day&&(g.round>a.games[mode].round||g.solved&&!a.games[mode].solved))a.games[mode]=copyData(g);
   if(b.daily&&(!a.daily||b.daily.day>a.daily.day))a.daily=copyData(b.daily);a.fragments=Math.max(Number(a.fragments)||0,Number(b.fragments)||0);
  }
 }
}
function vkPairDialog(pair=''){
 if(!vkViewer||!trustedVKFrame())return message('Открой Wiki Dorama внутри ВК.');
 if(account)return accountDialog('Привязать ВК',`<p>У ВК уже есть облачный профиль. Чтобы не перезаписать данные, привязка другого профиля заблокирована. Открой настройки связанного профиля.</p><button class="secondary" data-member="connections">К аккаунтам</button>`);
 accountDialog('Привязать ВКонтакте',`<form class="form authFlow" id="vkPairForm"><p class="authLead">Вставь одноразовый код, полученный в настройках профиля на wikidorama.online.</p><label>Код привязки<input name="pair" autocomplete="off" spellcheck="false" maxlength="64" value="${esc(pair)}" required></label><p class="authNote">После подтверждения ВК откроет тот же облачный профиль. Избранное, история, карточки и достижения будут объединены. Баланс общего профиля сохранится.</p><button class="primary">Привязать аккаунт</button></form>`);
 $('#vkPairForm').onsubmit=e=>{e.preventDefault();const p=String(new FormData(e.target).get('pair')||'').trim();guarded(async()=>{
  if(!pairPattern.test(p))throw Error('Проверь одноразовый код.');
  const owner=vkViewer, check=()=>{if(vkViewer!==owner||account)throw Error('Профиль изменился. Открой привязку заново.')};
  const stored=await readVKProfileSlot();check();
  if(stored)throw Error('В ВК уже есть связанный профиль. Восстанови его, чтобы не потерять коллекцию.');
  const localLikes=[...saved],localProgress=copyData(me);
  const result=await socialRequest('auth.vk',{pair:p});check();const acc=await accountKeys(result.code),record=await openProfile(acc,result.payload);check();
  // Read-back avoids saying VK is linked if its own persistent storage failed.
  await confirmedVKStorage(result.code);check();acc.linked=true;acc.socialLinks=result.links;installProfile(acc,record,result.version);
  for(const id of localLikes)if(movie(id))saved.add(id);
  mergeVKLocalProgress(me,localProgress);queueProfile();
  try{const r=await socialRequest('auth.vkconfirm',{code:account.code});account.socialLinks=r.links}catch{}
  pairingCode='';try{await flushProfile()}catch{}if(typeof finishCloudGate==='function')finishCloudGate();else{modal.close();navigate('profile')}message('ВКонтакте подключён к общему профилю.');
 })};
}
let vkSetupPromptShown=false;
function handlePairAfterBoot(){
 if(pairingCode){if(vkViewer)vkPairDialog(pairingCode);else if(googleOrigin())googlePairDialog(pairingCode);return}
 // Only prompt after VK actually confirmed an empty slot. Never create a
 // profile on a timeout and never silently replace an existing binding.
 if(vkViewer&&!account&&vkViewer.profileSlotStatus==='empty'&&!modal.open&&!vkSetupPromptShown&&!loginBusy){vkSetupPromptShown=true;cloudGateReturn={route:routeKey()};vkCloudDialog()}
}
const retrySocialSession=()=>{if(!account&&!connection()&&(socialSession()||vkWebSession())&&googleOrigin()&&!loginBusy&&!modal.open)connectProfile().catch(()=>{})};
window.addEventListener('online',retrySocialSession);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)retrySocialSession()});
document.addEventListener('click',e=>{
 const a=e.target.closest('[data-member]')?.dataset.member;
 if(a==='connections')return showConnections();
 if(a==='connections-back')return viewerSettings();
 if(a==='confirm-google-pair')return signGoogle(pairingCode);
 if(a==='pair-google'||a==='pair-vk')return guarded(()=>startPair(a==='pair-google'?'google':'vk'));
 if(a==='vk-code')return vkPairDialog();
 if(a==='google-code')return googleCodeDialog();
 if(a==='vk-cloud')return vkCloudDialog();
 if(a==='vk-cloud-existing')return vkExistingDialog();
 if(a==='vk-cloud-restore'||a==='vk-cloud-new'||a==='vk-cloud-continue')return guarded(async()=>{await ensureVKCloud(a!=='vk-cloud-restore');if(typeof finishCloudGate==='function')finishCloudGate();else{modal.close();navigate('profile')}message('Профиль подключён и синхронизирован')});
});

// Browser-only VK ID login returns to Wiki Dorama, never to the Mini App.
const vkWebSessionSlot='wiki_dorama_vk_web_session_v1',vkWebAttemptSlot='wiki_dorama_vk_web_attempt_v1',vkWebCallbackSlot='wiki_dorama_vk_web_callback_v1';
const vkWebEnabled=()=>location.hostname==='wikidorama.online'&&!vk&&window.self===window.top;
const vkWebSession=()=>{try{return localStorage.getItem(vkWebSessionSlot)||''}catch{return ''}};
function clearVKWebSession(){
 const session=vkWebSession();try{localStorage.removeItem(vkWebSessionSlot)}catch{};if(pairPattern.test(session))socialRequest('auth.vkweb.logout',{session}).catch(()=>{});
}
async function signVKWeb(link=false){
 if(!vkWebEnabled())return message('Вход VK ID доступен на wikidorama.online. В этом приложении используй личный код.');
 try{
  if(account&&!link)return message('Сначала выйди из текущего профиля.');
  if(link&&(!account||!confirm('Привязать этот аккаунт ВК к текущему профилю Wiki Dorama?')))return;
  const r=await socialRequest('auth.vkweb.begin',{linkCode:link?account.code:undefined});
  const u=new URL(r.url);if(u.origin!=='https://id.vk.ru'||u.pathname!=='/authorize'||!pairPattern.test(r.state)||!pairPattern.test(r.client)||u.searchParams.get('state')!==r.state)throw Error('Не удалось начать вход VK ID.');
  sessionStorage.setItem(vkWebAttemptSlot,JSON.stringify({state:r.state,client:r.client}));
  location.assign(u.href);
 }catch(e){message(e.message||'Вход ВК недоступен.')}
}
async function resumeVKWeb(){
 if(!vkWebEnabled())return false;
 let callback=null,attempt=null;try{callback=JSON.parse(sessionStorage.getItem(vkWebCallbackSlot)||'null');attempt=JSON.parse(sessionStorage.getItem(vkWebAttemptSlot)||'null');sessionStorage.removeItem(vkWebCallbackSlot)}catch{}
 const previous=localKey;
 try{
  if(callback){
   sessionStorage.removeItem(vkWebAttemptSlot);
   if(callback.error||!attempt||callback.state!==attempt.state||!pairPattern.test(attempt.client))throw Error('Вход ВК отменён или не подтверждён.');
   const code=newProfileCode(),keys=await accountKeys(code),payload=await sealProfile(keys,googleLocalCandidate({id:'vk-web-'+attempt.state,first_name:'Зритель'}));
   const data=await socialRequest('auth.vkweb.complete',{state:attempt.state,client:attempt.client,credential:callback.code,device:callback.device_id,code,payload});
   if(!pairPattern.test(data.session))throw Error('Сервер не подтвердил сессию VK ID.');
   localStorage.setItem(vkWebSessionSlot,data.session);if(vkWebSession()!==data.session)throw Error('Браузер запрещает хранение входа.');
   const restored=await socialRequest('auth.vkweb.resume',{session:data.session});if(restored.code!==data.code)throw Error('Вход VK ID не восстановлен.');
   const user=restored.viewer;if(!user||!pairPattern.test(user.id)||!viewerName(user.first_name))throw Error('Некорректный профиль VK ID.');
   activateViewer('vk-web',{id:user.id,first_name:viewerName(user.first_name),photo_100:providerPhoto(user.photo_100,false)});
   await socialLoad(restored,'vk-web');
   if(data.created&&account?.name==='Зритель'){account.name=viewerName(user.first_name)||'Зритель';queueProfile();updateViewer()}
   sessionMessage='Вход ВК сохранён и проверен.';return true;
  }
  const session=vkWebSession();if(!pairPattern.test(session))return false;
  const r=await socialRequest('auth.vkweb.resume',{session}),u=r.viewer;
  if(!u||!pairPattern.test(u.id)||!viewerName(u.first_name))throw Error('Некорректный профиль VK ID.');
  activateViewer('vk-web',{id:u.id,first_name:viewerName(u.first_name),photo_100:providerPhoto(u.photo_100,false)});await socialLoad(r,'vk-web');
  sessionMessage='Автовход VK ID восстановлен.';return true;
 }catch(e){if(!account&&vkWebViewer){vkWebViewer=null;switchStorage(previous)}if(e.status===401||e.status===404||callback)clearVKWebSession();sessionMessage=e.message||'Не удалось восстановить вход ВК.';return false}
}
