'use strict';
// Album identities are fixed; catalogue expansion never changes the rank of an existing card.
const albumRanks=[
 {name:'Обычная',plural:'Обычные',color:'#b8bfc7',weight:55,art:'card-regalia-common.webp',mark:'I'},
 {name:'Эпическая',plural:'Эпические',color:'#65c8ff',weight:25,art:'card-regalia-epic.webp',mark:'II'},
 {name:'Легендарная',plural:'Легендарные',color:'#bd8bff',weight:12,art:'card-regalia-legendary.webp',mark:'III'},
 {name:'Мифическая',plural:'Мифические',color:'#ff6c70',weight:6,art:'card-regalia-mythic.webp',mark:'IV'},
 {name:'Золотая · GOLD',plural:'Золотые · GOLD',color:'#ffe0a0',weight:2,art:'card-regalia-gold.webp',mark:'V'}
];
const albumHash=s=>{let h=2166136261;for(const ch of s){h^=ch.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0};
const albumIdentity=key=>key.startsWith('a:')?'a:'+personKey(key.slice(2)):key;
function albumDistinct(keys){const seen=new Set();return keys.filter(k=>{const id=albumIdentity(k);if(seen.has(id))return false;seen.add(id);return true})}
function albumRank(key){const v=albumHash('wiki-card-v1:'+albumIdentity(key))%100;return v<55?0:v<80?1:v<92?2:v<98?3:4}
function albumKeys(){return albumDistinct([...new Set([...(Array.isArray(me.albumCards)?me.albumCards:[]).filter(k=>typeof k==='string'&&/^[ad]:.+/.test(k)),...(Array.isArray(me.cards)?me.cards:[]).filter(n=>typeof n==='string'&&n).map(n=>'a:'+n)])])}
const albumName=key=>key.startsWith('a:')?key.slice(2):movie(+key.slice(2))?.title||'Дорама #'+key.slice(2);
// A card is rendered and awarded only after a real source decodes. Never accept the catalogue's generated text placeholder.
const albumConfirmed=new Map(),albumProbes=new Map(),albumFailed=new Map(),albumAwardLocks=new Set(),albumBlobUrls=new Map(),albumCacheJobs=new Map();
const albumCacheName='wiki-dorama-collection-media-v1';
const albumRealImage=u=>typeof u==='string'&&u.length>0&&!/\b(?:icon\.svg|winter-icon\.svg)($|[?#])/i.test(u)&&(!u.startsWith('data:')||/^data:image\/(?:webp|jpeg|png);base64,/i.test(u));
function albumBundledImage(key){const actor=key.startsWith('a:'),d=actor?null:movie(+key.slice(2)),p=actor?actorLocalPhotos.get(key.slice(2))?.url:d&&storedArt(d.id);return typeof p==='string'&&/^assets\/(?:posters\/\d+\.webp|actor-[\w-]+\.webp)$/.test(p)?p:null}
function albumImageCandidates(key){
 const id=key.slice(2),actor=key.startsWith('a:'),d=actor?null:movie(+id),confirmed=albumConfirmed.get(albumIdentity(key)),local=albumBundledImage(key);
 if(typeof fileEdition!=='undefined'&&fileEdition)return [confirmed,d&&art(d)].filter(albumRealImage);
 const source=actor?actorSources(id):d?posterSources(d):[];const official=actor&&id==='Yang Xi Zi'&&typeof service!=='undefined'?service+'/cast/15338':null;const alternate=local&&typeof service!=='undefined'?service+'/app/public/'+local:null;
 // Local official artwork is stable; otherwise keep the catalogue's preferred source and its alternatives.
 return [...new Set([confirmed,local,alternate,official,...source].filter(albumRealImage))];
}
function albumProbe(url,ms=8500){return new Promise(resolve=>{if(!albumRealImage(url))return resolve(null);const img=new Image();let done=false;const finish=ok=>{if(done)return;done=true;clearTimeout(timer);img.onload=img.onerror=null;resolve(ok?url:null)};const timer=setTimeout(()=>finish(false),ms);img.referrerPolicy='no-referrer';img.onload=()=>finish(img.naturalWidth>=60&&img.naturalHeight>=60);img.onerror=()=>finish(false);img.src=url;if(img.complete&&img.naturalWidth>=60&&img.naturalHeight>=60)finish(true)})}
function albumAny(promises){return new Promise(resolve=>{if(!promises.length)return resolve(null);let n=promises.length,done=false;for(const p of promises)Promise.resolve(p).then(v=>{if(done)return;if(v){done=true;resolve(v)}else if(!--n){done=true;resolve(null)}},()=>{if(!done&&!--n){done=true;resolve(null)}})})}
function albumCacheKey(key){return new URL('__collection_image_v1__/'+encodeURIComponent(albumIdentity(key)),document.baseURI).href}
async function albumReadCached(key){
 if(typeof caches==='undefined'||typeof URL==='undefined'||!URL.createObjectURL)return null;
 const id=albumIdentity(key),previous=albumBlobUrls.get(id);if(previous)return previous;
 try{const bucket=await caches.open(albumCacheName),r=await bucket.match(albumCacheKey(key));if(!r||!/^image\/(?:jpeg|png|webp)$/i.test(r.headers.get('Content-Type')||''))return null;
  const b=await r.blob();if(!b.size||b.size>1800000)return null;const u=URL.createObjectURL(b);
  if(await albumProbe(u,2000)){albumBlobUrls.set(id,u);albumConfirmed.set(id,u);return u}URL.revokeObjectURL(u);await bucket.delete(albumCacheKey(key));
 }catch{}return null;
}
function albumIsBundled(key,url){const local=albumBundledImage(key);if(!url)return false;try{const exact=new URL(url,document.baseURI).href;const stored=typeof privateMediaImage==='function'?privateMediaImage(key.startsWith('a:')?'actor':'poster',key.startsWith('a:')?personKey(key.slice(2)):key.slice(2)):'';return !!(stored&&exact===stored||local&&(exact===new URL(local,document.baseURI).href||typeof service!=='undefined'&&exact===service+'/app/public/'+local))}catch{return false}}
async function albumStorePhoto(key,url){
 if(!albumRealImage(url))return false;if(albumIsBundled(key,url)||url.startsWith('data:image/'))return true;
 if(url.startsWith('blob:'))return albumBlobUrls.get(albumIdentity(key))===url;
 if(typeof caches==='undefined'||typeof fetch==='undefined'||typeof URL==='undefined'||!URL.createObjectURL)return false;
 const id=albumIdentity(key);if(albumCacheJobs.has(id))return albumCacheJobs.get(id);
 const job=(async()=>{try{const bucket=await caches.open(albumCacheName),cacheKey=albumCacheKey(key),exists=await bucket.match(cacheKey);if(exists&&/^image\//i.test(exists.headers.get('Content-Type')||''))return true;
  // Reuse a browser-cached public response or a normal CORS image fetch. No private requests or arbitrary URLs.
  const absolute=new URL(url,document.baseURI).href;if(!albumImageCandidates(key).includes(url)&&!albumImageCandidates(key).includes(absolute))return false;
  let r=await caches.match(absolute);if(!r||r.type==='opaque'||!r.ok)r=await fetch(absolute,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});
  const type=(r.headers.get('Content-Type')||'').split(';')[0];if(!r.ok||!/^image\/(?:jpeg|png|webp)$/i.test(type)||Number(r.headers.get('Content-Length')||0)>1800000)return false;
  const body=await r.blob();if(!body.size||body.size>1800000)return false;const object=URL.createObjectURL(body);const real=await albumProbe(object,2500);URL.revokeObjectURL(object);if(!real)return false;
  await bucket.put(cacheKey,new Response(body,{headers:{'Content-Type':type}}));return true;
 }catch{return false}})();albumCacheJobs.set(id,job);try{return await job}finally{albumCacheJobs.delete(id)}
}
async function albumResolveImage(key,force=false,exclude=''){
 const id=albumIdentity(key),cached=await albumReadCached(key),previous=albumConfirmed.get(id);if(cached&&cached!==exclude)return cached;if(previous&&!force)return previous;
 if(!force&&Date.now()-(albumFailed.get(id)||0)<15000)return null;
 if(albumProbes.has(id))return albumProbes.get(id);
 const task=(async()=>{const sources=albumImageCandidates(key).filter(u=>u!==exclude);let found=null;
  // Race only a small group of known sources. Allow slower connections and never remove the owned card.
  for(let i=0;i<sources.length&&!found;i+=2)found=await albumAny(sources.slice(i,i+2).map(u=>albumProbe(u,10000)));
  if(found){albumConfirmed.set(id,found);albumFailed.delete(id);return found}albumConfirmed.delete(id);albumFailed.set(id,Date.now());return null;
 })();albumProbes.set(id,task);try{return await task}finally{albumProbes.delete(id)}
}
function albumSetFailure(tile){if(!tile)return;tile.classList.remove('albumPhotoReady');tile.classList.add('albumPhotoFailed');tile.querySelector('.albumPhotoStatus')?.removeAttribute('hidden')}
function albumImageFailure(el){
 const tile=el.closest?.('.albumTile'),key=tile?.dataset.albumKey;if(!key||el.dataset.albumResolving)return;
 el.dataset.albumResolving='1';const tries=+(el.dataset.albumTries||0);el.dataset.albumTries=String(tries+1);tile.classList.remove('albumPhotoReady','albumPhotoFailed');albumConfirmed.delete(albumIdentity(key));
 // Do not remove the identity, its button, caption, rarity or ownership on an image failure.
 (tries<3?albumResolveImage(key,true,el.currentSrc||el.src):Promise.resolve(null)).then(url=>{if(!el.isConnected)return;delete el.dataset.albumResolving;if(url){el.src=url;el.loading='eager'}else albumSetFailure(tile)}).catch(()=>{delete el.dataset.albumResolving;albumSetFailure(tile)});
}
function albumImageLoaded(el){const tile=el.closest?.('.albumTile'),key=tile?.dataset.albumKey;if(!key)return;if(!albumRealImage(el.currentSrc||el.src)||el.naturalWidth<60||el.naturalHeight<60){albumImageFailure(el);return}const url=el.currentSrc||el.src;albumConfirmed.set(albumIdentity(key),url);tile.classList.add('albumPhotoReady');tile.classList.remove('albumPhotoFailed');delete el.dataset.albumTries;delete el.dataset.albumResolving;if(tile.classList.contains('is-owned')&&!tile.dataset.albumDemo)albumStorePhoto(key,url).catch(()=>{})}
async function albumRetry(tile){const key=tile?.dataset.albumKey;if(!key)return;const el=tile.querySelector('.albumPhoto');if(!el)return;tile.classList.remove('albumPhotoFailed','albumPhotoReady');delete el.dataset.albumTries;delete el.dataset.albumResolving;albumFailed.delete(albumIdentity(key));const src=await albumResolveImage(key,true);if(!tile.isConnected)return;if(src){el.src=src;el.loading='eager';if(el.complete&&el.naturalWidth)albumImageLoaded(el)}else albumSetFailure(tile)}
document.addEventListener('load',e=>{if(e.target.classList?.contains('albumPhoto'))albumImageLoaded(e.target)},true);
function albumCard(key){
 const actor=key.startsWith('a:'),id=key.slice(2),d=actor?null:movie(+id),name=actor?id:d?.title||'Дорама #'+id;
 return {key,actor,id,name,rank:albumRank(key),image:albumImageCandidates(key)[0]||'',detail:actor?'Актёр':d?d.year+' · '+d.country:'Дорама',available:actor||available(d)};
}
function albumPool(){
 const titles=visible(),names=uniq(titles.flatMap(castOf));
 // Only real catalogue assets: no fictional likeness or substitute poster.
 const hasPhoto=n=>{const row=actorIndex.get(n)||[];return !!(row[1]||actorLocalPhotos.has(n)||actorWikiPhotos.has(n)||actorOtherPhotos.has(n)||actorAgencyPhoto.has(n))};
 return albumDistinct([...titles.filter(d=>d.poster||storedArt(d.id)||publisherPosters[d.id]||d.cover).map(d=>'d:'+d.id),...names.filter(hasPhoto).map(n=>'a:'+n)]);
}
function rankWeights(pool){const have=new Set(albumKeys().map(albumIdentity)),counts=albumRanks.map(()=>0);for(const k of pool)if(!have.has(albumIdentity(k)))counts[albumRank(k)]++;return counts}
function availableRanks(pool,weights=albumRanks.map(x=>x.weight)){const counts=rankWeights(pool);return weights.map((w,i)=>counts[i]?w:0)}
function chooseRank(weights,random=Math.random){const total=weights.reduce((a,b)=>a+b,0);if(!total)return -1;let r=random()*total;for(let i=0;i<weights.length;i++){r-=weights[i];if(r<0)return i}return weights.findLastIndex(w=>w>0)}
async function takeAlbumCard(rank=-1,pool=albumPool(),random=Math.random,valid=()=>true){
 const profile=me,owned=new Set(albumKeys().map(albumIdentity)),remaining=albumDistinct(pool).filter(k=>!owned.has(albumIdentity(k))&&!albumAwardLocks.has(albumIdentity(k)));
 if(!remaining.length)return null;if(rank<0)rank=chooseRank(availableRanks(remaining),random);
 const candidates=remaining.filter(k=>albumRank(k)===rank);if(!candidates.length)return null;
 // Try a randomly chosen candidate first; reserve the random ID across other award paths.
 const sample=[];for(let i=0;i<Math.min(4,candidates.length);i++){const k=candidates.splice(Math.floor(random()*candidates.length),1)[0];sample.push(k)}
 const local=candidates.filter(k=>k.startsWith('d:')?storedArt(+k.slice(2)):actorLocalPhotos.has(k.slice(2)));
 if(local.length)sample.push(local[Math.floor(random()*local.length)]);
 const keys=sample.map(albumIdentity);keys.forEach(k=>albumAwardLocks.add(k));let key=null;
 try{
  // First group is random; packaged media is a safe fallback at the exact same rank.
  const verify=async k=>{const url=await albumResolveImage(k);if(!url)return null;return await albumStorePhoto(k,url)?k:null};
  // Prefer a decoded, persistable real photo; bundled artwork is immediately durable.
  key=await albumAny(sample.map(verify));
  if(!key||me!==profile||!valid()||albumKeys().some(k=>albumIdentity(k)===albumIdentity(key)))return null;
  if(key.startsWith('a:'))me.cards=[...new Set([...(Array.isArray(me.cards)?me.cards:[]),key.slice(2)])];else me.albumCards=[...new Set([...(Array.isArray(me.albumCards)?me.albumCards:[]),key])];return key;
 }finally{keys.forEach(k=>albumAwardLocks.delete(k))}
}
const albumPendingRewards=new WeakMap();
function albumBusy(profile,key){let set=albumPendingRewards.get(profile);if(!set){set=new Set();albumPendingRewards.set(profile,set)}if(set.has(key))return null;set.add(key);return ()=>set.delete(key)}
function albumClaimable(){return achievementRows().filter(x=>x.won&&!(me.albumClaimed||[]).includes(x.id))}
async function albumClaimAchievement(id){if(!albumClaimable().some(x=>x.id===id))return null;const p=me,release=albumBusy(p,'achievement:'+id);if(!release)return null;try{const key=await takeAlbumCard(-1,albumPool(),Math.random,()=>me===p&&!(p.albumClaimed||[]).includes(id));if(!key)return null;p.albumClaimed=[...new Set([...(p.albumClaimed||[]),id])];saveMe();return key}finally{release()}}
async function albumQuestReward(){
 const p=me,day=today();if(p.albumQuestDate===day||new Set((p.daily||[]).filter(k=>k!=='gift')).size<3)return null;const release=albumBusy(p,'quest:'+day);if(!release)return null;
 try{const key=await takeAlbumCard(-1,albumPool(),Math.random,()=>me===p&&today()===day&&p.albumQuestDate!==day);if(key){p.albumQuestDate=day;p.albumQuestKey=key;saveMe()}return key}finally{release()}
}
async function albumDailyGift(){
 const p=me,day=today();if(p.albumGift?.date===day&&!p.albumGift.pending)return p.albumGift.key||null;
 const release=albumBusy(p,'gift:'+day);if(!release)return null;
 try{if(p.albumGift?.date!==day){p.albumGift={date:day,key:null,pending:Math.random()<.35};saveMe()}
 if(!p.albumGift.pending)return null;
 const key=await takeAlbumCard(-1,albumPool(),Math.random,()=>me===p&&today()===day&&p.albumGift?.pending);if(me===p&&p.albumGift?.date===day){if(key)p.albumGift={date:day,key,pending:false};saveMe()}return key
 }finally{release()}
}
function albumArt(file){return typeof fileEdition!=='undefined'&&fileEdition?offlineAssets[file]:'assets/'+file}
// The five rarity stones use individually rendered transparent jewelry assets.
const albumRankGems=['common','epic','legendary','mythic','gold'];
function albumRankEmblem(rank){
 const file='card-gem-'+(albumRankGems[rank]||albumRankGems[0])+'.webp';
 return `<span class="albumRankEmblem rankGem-${rank}" aria-hidden="true"><img src="${esc(albumArt(file))}" alt="" decoding="async" draggable="false"></span>`;
}
function albumLockedSeal(){
 return `<span class="albumLock" aria-label="Не получена"><img src="${esc(albumArt('card-gem-lock.webp'))}" alt="" decoding="async" draggable="false"></span>`;
}
function albumTile(key,owned=true,compact=false,demo=false){
 const c=albumCard(key),r=albumRanks[c.rank],tag=demo?'article':'button';
 const photo=c.image?`<img class="albumPhoto" ${c.actor?'data-actor="'+esc(c.id)+'"':'data-poster-id="'+esc(c.id)+'"'} src="${esc(c.image)}" alt="" decoding="async" loading="${owned?'eager':'lazy'}" referrerpolicy="no-referrer">`:'<img class="albumPhoto" alt="" decoding="async">';
 return `<${tag} ${demo?'data-album-demo="true"':'type="button"'} class="albumTile ${!c.image?'albumPhotoFailed ':''}rarity-${c.rank} ${owned?'is-owned':'is-locked'}${compact?' albumCompact':''}" data-album-key="${esc(key)}" style="--rank:${r.color}" aria-label="${esc(c.name)} · ${r.name}${owned?'':' · не получена'}"><span class="albumImage">${photo}<span class="albumPhotoStatus" aria-hidden="true"><i></i><b>Фото загружается</b><small>Нажми для просмотра</small></span><img class="albumFrame" src="${esc(albumArt(r.art))}" alt="" loading="lazy" decoding="async">${owned&&c.rank>=3?`<span class="albumFrameMotion" style="--album-motion:url('${esc(albumArt(c.rank===4?'card-motion-gold-white.webp':'card-motion-mythic.webp'))}')" aria-hidden="true"></span>`:''}${owned&&c.rank===4?`<span class="albumShimmer" style="--album-foil:url('${esc(albumArt('card-motion-foil.webp'))}')" aria-hidden="true"></span>`:''}${owned?'':albumLockedSeal()}</span><span class="albumCaption"><small class="albumCaptionRank">${albumRankEmblem(c.rank)}<span>${r.name}</span></small><b>${esc(c.name)}</b><span>${esc(c.detail)}</span></span></${tag}>`;
}
// Image loads are observed even if completed before mutation delivery.
if(typeof MutationObserver!=='undefined')new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes){if(n.nodeType!==1)continue;const imgs=[...(n.matches?.('.albumPhoto')?[n]:[]),...(n.querySelectorAll?.('.albumPhoto')||[])];for(const img of imgs){const tile=img.closest('.albumTile'),key=tile?.dataset.albumKey;if(!key)continue;if(img.complete&&img.naturalWidth)albumImageLoaded(img);if(tile.classList.contains('is-owned')&&!tile.dataset.albumDemo)albumReadCached(key).then(url=>{if(url&&img.isConnected&&!tile.classList.contains('albumPhotoReady'))img.src=url});if(!img.getAttribute('src'))albumImageFailure(img)}}}).observe(document.documentElement,{subtree:true,childList:true});
let albumType='all',albumRarity='all',albumStatus='owned',albumPage=1,albumSearch='';
function albumSelectRows(pool,owned){const own=new Set(owned.map(albumIdentity)),q=albumSearch.trim().toLocaleLowerCase('ru');return albumDistinct([...owned,...pool]).filter(k=>(albumStatus==='all'||(albumStatus==='owned'?own.has(albumIdentity(k)):!own.has(albumIdentity(k))))&&(albumType==='all'||k.startsWith(albumType+':'))&&(albumRarity==='all'||albumRank(k)===+albumRarity)&&(!q||albumName(k).toLocaleLowerCase('ru').includes(q))).sort((a,b)=>Number(own.has(albumIdentity(b)))-Number(own.has(albumIdentity(a)))||albumRank(b)-albumRank(a)||albumName(a).localeCompare(albumName(b),'ru'))}
function albumOverview(){
 const owned=albumKeys(),pool=albumPool(),all=albumDistinct([...owned,...pool]),ownedSet=new Set(owned.map(albumIdentity)),byRank=albumRanks.map((r,i)=>({r,i,own:owned.filter(k=>albumRank(k)===i).length,total:all.filter(k=>albumRank(k)===i).length}));
 const rows=albumSelectRows(pool,owned),limit=24,max=Math.max(1,Math.ceil(rows.length/limit));albumPage=Math.min(albumPage,max);const pageRows=rows.slice((albumPage-1)*limit,albumPage*limit);const claim=albumClaimable();
 const filters=(field,items,selected)=>items.map(([id,label])=>`<button data-album-${field}="${esc(String(id))}" aria-pressed="${String(id)===String(selected)}">${esc(label)}</button>`).join('');
 return `<section class="rewardPanel albumPanel"><div class="albumHeader"><div><small>WIKI DORAMA · КОЛЛЕКЦИЯ</small><h2>Альбом карточек</h2><p>Собирай настоящих актёров и дорамы. Пять редкостей, одна карточка каждого героя или дорамы, без повторов.</p><div class="albumMainProgress"><b>${owned.length}<span> / ${all.length}</span></b><small>карточек собрано</small><progress max="${Math.max(all.length,1)}" value="${owned.length}"></progress></div><div class="albumActions"><button class="primary" data-card ${me.coins<20||!rankWeights(pool).some(Boolean)?'disabled':''}>Колесо карточек · 20 ${icon('snow')}</button><button class="secondary" data-wheel>Колесо удачи</button><button class="secondary" data-album-preview>Предпросмотр редкостей</button></div></div><div class="albumHeaderArt" aria-hidden="true">${[2,3,4].map(i=>`<img src="${esc(albumArt(albumRanks[i].art))}" alt="">`).join('')}</div></div>
 <div class="albumTierStats">${byRank.map(({r,i,own,total})=>`<button data-album-rarity="${i}" style="--rank:${r.color}" aria-pressed="${albumRarity===String(i)}">${albumRankEmblem(i)}<b>${r.plural}</b><small>${own} / ${total}</small><progress max="${Math.max(1,total)}" value="${own}"></progress></button>`).join('')}</div>
 <div class="albumSources"><div><b>Задания</b><small>${me.albumQuestDate===today()?'Карточка за день получена':'Выполни 3 задания сегодня · '+Math.min(3,new Set((me.daily||[]).filter(k=>k!=='gift')).size)+'/3'}</small>${me.albumQuestDate!==today()&&new Set((me.daily||[]).filter(k=>k!=='gift')).size>=3?'<button class="link" data-album-quest>Забрать карточку ›</button>':'<button class="link" data-tree>К заданиям ›</button>'}</div><div><b>Достижения</b><small>${claim.length?'Доступно карточек: '+claim.length:'По одной карточке за каждое достижение'}</small></div><div><b>Подарок дня</b><small>${me.gifts?.includes(today())?'Подарок на сегодня открыт':'35% шанс получить карточку'}</small><button class="link" data-present ${me.gifts?.includes(today())&&!me.albumGift?.pending?'disabled':''}>Открыть подарок ›</button></div></div>${claim.length?`<div class="albumClaims">${claim.map(x=>`<button class="secondary" data-album-claim="${esc(x.id)}">${icon('star')} ${esc(x.name)} · забрать карточку</button>`).join('')}</div>`:''}
 <div class="albumTools"><button class="albumRetryButton secondary" data-album-retry-all type="button">Обновить фотографии</button><div class="albumFilters" role="group" aria-label="Тип карточки">${filters('type',[['all','Все'],['a','Актёры'],['d','Дорамы']],albumType)}</div><div class="albumFilters" role="group" aria-label="Состояние коллекции">${filters('status',[['owned','Полученные'],['all','Весь альбом'],['locked','Не получены']],albumStatus)}</div><div class="albumFilters" role="group" aria-label="Редкость">${filters('rarity',[['all','Все уровни'],...albumRanks.map((r,i)=>[i,r.plural])],albumRarity)}</div><form class="albumSearch" data-album-search><input name="q" placeholder="Поиск по альбому" aria-label="Поиск карточек" value="${esc(albumSearch)}"><button class="secondary" type="submit">Найти</button></form></div>
 <div class="albumGrid">${pageRows.map(k=>albumTile(k,ownedSet.has(albumIdentity(k)))).join('')||'<div class="albumEmpty"><b>Здесь пока нет карточек</b><p>Открой колесо или выбери весь альбом.</p></div>'}</div><div class="albumPages"><button class="secondary" data-album-page="${albumPage-1}" ${albumPage<=1?'disabled':''}>Назад</button><small>${albumPage} из ${max} · карточек: ${rows.length}</small><button class="secondary" data-album-page="${albumPage+1}" ${albumPage>=max?'disabled':''}>Далее</button></div></section>`;
}
// Demonstration only: five fixed, real locally packaged poster examples with
// their actual deterministic rarity. Rendered as non-interactive articles.
const albumDemoIds=[997,972,96,813,74];
function albumPreviewKeys(){
 const pool=albumPool();
 return albumDemoIds.map((id,rank)=>{
  const key='d:'+id;
  return available(movie(id))&&albumRank(key)===rank?key:pool.find(k=>albumRank(k)===rank&&albumCard(k).image);
 }).filter(Boolean);
}
function albumPreviewCards(owned=true){return albumPreviewKeys().map(key=>albumTile(key,owned,false,true)).join('')}
function albumPreviewMarkup(owned=true){
 return `<section class="albumDemo"><p class="albumDemoIntro">Посмотри, как выглядят все пять редкостей и их анимации. Это примеры: они не добавляются в коллекцию, снежинки не списываются.</p><div class="albumDemoControls" role="group" aria-label="Вид карточек"><button class="secondary" data-album-preview-mode="owned" aria-pressed="${owned}">Открытые</button><button class="secondary" data-album-preview-mode="locked" aria-pressed="${!owned}">Закрытые</button><button class="secondary" data-album-preview-replay ${owned?'':'hidden'}>Повторить сияние</button></div><div class="albumGrid albumDemoGrid" data-album-preview-grid>${albumPreviewCards(owned)}</div><p class="albumDemoHint">У закрытых карточек нет цвета и анимаций. После получения открывается оригинальное оформление.</p></section>`;
}
function albumPreview(){show(titleBar('Предпросмотр редкостей')+albumPreviewMarkup(true))}
function albumPreviewMode(owned){const root=modal.querySelector('.albumDemo'),grid=root?.querySelector('[data-album-preview-grid]');if(!grid)return;for(const b of root.querySelectorAll('[data-album-preview-mode]'))b.setAttribute('aria-pressed',String((b.dataset.albumPreviewMode==='owned')===owned));root.querySelector('[data-album-preview-replay]').hidden=!owned;grid.innerHTML=albumPreviewCards(owned)}
function albumSummary(){const collection=albumKeys();return `<div class="albumTeaser"><div><h3>Коллекционный альбом</h3><small>Карточек: ${collection.length} · 5 уровней редкости</small></div><div class="albumTeaserActions"><button class="secondary" data-album-open>Открыть альбом ›</button><button class="secondary" data-album-preview>Предпросмотр редкостей</button></div>${collection.length?'<div class="albumMiniGrid">'+collection.slice(-3).map(k=>albumTile(k,true,true)).join('')+'</div>':''}</div>`}
function albumDetail(key){const c=albumCard(key),owned=albumKeys().some(k=>albumIdentity(k)===albumIdentity(key)),r=albumRanks[c.rank];show(titleBar(owned?'Карточка коллекции':'Карточка ещё не получена')+`<div class="albumDetail" style="--rank:${r.color}">${albumTile(key,owned)}<h3>${esc(c.name)}</h3><p>${r.name} · ${owned?'В твоём альбоме':'Можно получить за задания, достижения, подарок дня или в колесе'}</p><div class="albumActions">${c.actor?`<button class="primary" data-cast="${esc(c.id)}">Открыть актёра</button>`:c.available?`<button class="primary" data-open="${esc(c.id)}">Открыть дораму</button>`:''}<button class="secondary albumRetryDetail" data-album-retry="${esc(key)}">Обновить фото</button><button class="secondary" data-album-open>К альбому</button></div></div>`)}
function albumReveal(key,heading='Новая карточка!'){const c=albumCard(key),r=albumRanks[c.rank];show(titleBar(heading)+`<div class="albumDetail albumReveal" style="--rank:${r.color}"><span class="albumRevealMark">${albumRankEmblem(c.rank)} ${r.name}</span>${albumTile(key,true)}<h3>${esc(c.name)}</h3><p>Карточка сохранена в твоём альбоме.</p><div class="albumActions"><button class="primary" data-album-open>В альбом</button><button class="secondary" data-card>Колесо карточек</button></div></div>`)}
function albumOpen(){if(modal.open)modal.close();rewardTab='cards';albumPage=1;navigate('profile-rewards');if(page==='profile'&&profileSection==='rewards')drawList()}
function albumRefresh(){if(page==='profile'&&profileSection==='rewards'&&rewardTab==='cards'&&!modal.open)drawList()}
const fortuneSegments=[{label:'5 ❄',coin:5,color:'#245d55'},{label:'Карта',card:true,color:'#645087'},{label:'10 ❄',coin:10,color:'#34796c'},{label:'15 ❄',coin:15,color:'#8b525c'},{label:'Карта',card:true,color:'#645087'},{label:'25 ❄',coin:25,color:'#39726d'},{label:'30 ❄',coin:30,color:'#9b6946'},{label:'50 ❄',coin:50,color:'#856633'}];
function albumWheelSvg(segments){
 const total=segments.reduce((n,x)=>n+x.weight,0),point=(a,r)=>[150+Math.sin(a*Math.PI/180)*r,150-Math.cos(a*Math.PI/180)*r];let angle=0;
 return `<svg class="albumWheelDisc" viewBox="0 0 300 300" aria-hidden="true"><defs><radialGradient id="wheelSheen"><stop stop-color="#ffffff" stop-opacity=".19"/><stop offset="1" stop-color="#000000" stop-opacity=".24"/></radialGradient></defs><circle cx="150" cy="150" r="145" fill="#27342e" stroke="#e1bb73" stroke-width="3"/>${segments.map(s=>{const width=s.weight/total*360,start=angle,end=angle+width;angle=end;const a=point(start,133),b=point(end,133),m=point(start+width/2,93);const path=width>=359.999?`M150 17 A133 133 0 1 1 150 283 A133 133 0 1 1 150 17 Z`:`M150 150 L${a.join(' ')} A133 133 0 ${width>180?1:0} 1 ${b.join(' ')} Z`;return `<path d="${path}" fill="${s.color}" stroke="#f9e2b3" stroke-opacity=".55" stroke-width="1"/>${width>17?`<text x="${m[0]}" y="${m[1]}" text-anchor="middle" dominant-baseline="central" fill="#fff" font-size="${width>65?15:11}" font-weight="700">${s.label}</text>`:''}`}).join('')}<circle cx="150" cy="150" r="133" fill="url(#wheelSheen)" pointer-events="none"/><circle cx="150" cy="150" r="137" fill="none" stroke="#f1d29a" stroke-width="2"/>${Array.from({length:36},(_,i)=>{const a=point(i*10,141);return `<circle cx="${a[0]}" cy="${a[1]}" r="1.7" fill="#f2d9a3"/>`}).join('')}</svg>`;
}
function albumWheel(mode='luck'){
 resetDay();const cardMode=mode==='card',pool=albumPool(),weights=availableRanks(pool),sum=weights.reduce((a,b)=>a+b,0),segments=cardMode?albumRanks.map((r,i)=>({label:r.mark,color:['#717b85','#287caf','#8253ac','#a13b46','#b48d37'][i],weight:weights[i],rank:i})).filter(s=>s.weight>0):fortuneSegments.map(x=>({...x,weight:1}));
 const disabled=cardMode?(me.coins<20||!sum):me.spun,title=cardMode?'Колесо карточек':'Колесо удачи',intro=cardMode?'Новая карточка без повторов за 20 снежинок. Редкость случайна. Снежинки списываются только после проверки фото.':'Одна бесплатная попытка каждый день. Снежинки или новая карточка.';
 show(`<div class="games albumWheelView">${titleBar(title)}<p>${intro}</p><div class="wheelWallet">${icon('snow')} <b>${me.coins}</b> снежинок</div><div class="albumWheelStage"><div class="albumWheelPointer"></div>${segments.length?albumWheelSvg(segments):'<div class="albumWheelEmpty">Альбом собран!</div>'}<span class="albumWheelHub">✦</span></div><div class="wheelLegend">${cardMode?albumRanks.map((r,i)=>`<span style="--rank:${r.color}">${albumRankEmblem(i)}${r.name}<b>${sum?(100*weights[i]/sum).toLocaleString('ru-RU',{maximumFractionDigits:1}):0}%</b></span>`).join(''):segments.map(s=>`<span style="--rank:${s.color}"><i></i>${s.card?'Карточка':s.label}<b>12,5%</b></span>`).join('')}</div><button id="album-spin" class="primary wheelSpin" ${disabled?'disabled':''}>${cardMode?(sum?me.coins<20?'Не хватает снежинок':'Крутить · 20 снежинок':'Все карточки получены'):me.spun?esc(me.prize||'Попытка использована'):'Крутить бесплатно'}</button><p class="wheelResult" role="status" aria-live="polite"></p><div class="albumActions"><button class="secondary" data-album-open>Альбом</button><button class="secondary" ${cardMode?'data-wheel':'data-card'}>${cardMode?'Колесо удачи':'Колесо карточек'}</button><button class="link" data-tree>К заданиям</button></div></div>`);
 const button=$('#album-spin'),disc=$('.albumWheelDisc'),result=$('.wheelResult');if(disabled||!disc)return;
 button.onclick=async()=>{
  if(button.disabled||cardMode&&me.coins<20||!cardMode&&me.spun)return;const profile=me,attemptDay=today(),release=albumBusy(profile,cardMode?'card-wheel':'luck-wheel');if(!release){result.textContent='Предыдущее колесо ещё проверяет фотографию.';return}button.disabled=true;try{button.textContent='Готовим карточку…';
  const chosen=chooseRank(segments.map(s=>s.weight)),s=segments[chosen];if(!s){button.disabled=false;return}
  let key=null,prize='';if(cardMode){key=await takeAlbumCard(s.rank,pool,Math.random,()=>me===profile&&me.coins>=20);if(!key){if(button.isConnected){button.disabled=false;button.textContent='Крутить · 20 снежинок';result.textContent='Фото не загрузилось. Снежинки не списаны, попробуй снова.'}return}me.coins-=20;prize='Новая карточка · '+albumCard(key).name}
  else{if(s.card){key=await takeAlbumCard(-1,pool,Math.random,()=>me===profile&&today()===attemptDay&&!me.spun);if(me!==profile||today()!==attemptDay||me.spun)return;if(key)prize='Новая карточка · '+albumCard(key).name;else{s.coin=25;me.coins+=25;me.xp+=25;prize='+25 снежинок'}}else{me.coins+=s.coin;me.xp+=s.coin;prize='+'+s.coin+' снежинок'}me.spun=true;me.prize=prize}
  saveMe();const total=segments.reduce((n,x)=>n+x.weight,0),center=(segments.slice(0,chosen).reduce((n,x)=>n+x.weight,0)+s.weight/2)/total*360;disc.style.transform='rotate('+(1800-center)+'deg)';button.textContent='Колесо вращается…';
  setTimeout(()=>{if(!button.isConnected)return;if(key){albumReveal(key);return}button.textContent=prize;result.textContent=prize;$('.wheelWallet b').textContent=me.coins},motion.matches?0:3400);
  }finally{release()}
 };
}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset;
 if(a.albumOpen!==undefined)albumOpen();
 if(a.albumPreview!==undefined)albumPreview();
 if(a.albumPreviewMode==='owned'||a.albumPreviewMode==='locked')albumPreviewMode(a.albumPreviewMode==='owned');
 if(a.albumPreviewReplay!==undefined)albumPreviewMode(true);
 if(a.albumKey)albumDetail(a.albumKey);
 if(a.albumRetry!==undefined){const tile=b.closest('.albumDetail')?.querySelector('.albumTile');b.disabled=true;await albumRetry(tile);b.disabled=false}
 if(a.albumRetryAll!==undefined){b.disabled=true;const tiles=[...document.querySelectorAll('.albumGrid .albumTile:not(.albumPhotoReady)')];for(let i=0;i<tiles.length;i+=3)await Promise.all(tiles.slice(i,i+3).map(albumRetry));b.disabled=false}
 if(a.albumClaim||a.albumQuest!==undefined){b.disabled=true;const key=a.albumClaim?await albumClaimAchievement(a.albumClaim):await albumQuestReward();if(key)albumReveal(key,a.albumClaim?'Карточка за достижение!':'Карточка за задания!');else{b.disabled=false;message('Фото пока не загрузилось или награда уже получена.')}}
 if(['all','a','d'].includes(a.albumType)){albumType=a.albumType;albumPage=1;albumRefresh()}
 if(['all','owned','locked'].includes(a.albumStatus)){albumStatus=a.albumStatus;albumPage=1;albumRefresh()}
 if(['all','0','1','2','3','4'].includes(a.albumRarity)){albumRarity=a.albumRarity;albumPage=1;albumRefresh()}
 if(a.albumPage&&+a.albumPage>=1){albumPage=+a.albumPage;albumRefresh();document.querySelector('.albumTools')?.scrollIntoView({block:'nearest'})}
});
document.addEventListener('submit',e=>{if(!e.target.matches('[data-album-search]'))return;e.preventDefault();albumSearch=String(new FormData(e.target).get('q')||'');albumPage=1;albumRefresh()});
