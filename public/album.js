'use strict';
// Album identities are fixed; catalogue expansion never changes the rank of an existing card.
const albumRanks=[
 {name:'Обычная',plural:'Обычные',color:'#a9bac5',weight:55,art:'card-frame-common.webp',mark:'I'},
 {name:'Эпическая',plural:'Эпические',color:'#b88fee',weight:25,art:'card-frame-epic.webp',mark:'II'},
 {name:'Легендарная',plural:'Легендарные',color:'#feb85e',weight:12,art:'card-frame-legendary.webp',mark:'III'},
 {name:'Мифическая',plural:'Мифические',color:'#62d9e8',weight:6,art:'card-frame-mythic.webp',mark:'IV'},
 {name:'Золотая · GOLD',plural:'Золотые · GOLD',color:'#ffe2a2',weight:2,art:'card-frame-gold.webp',mark:'V'}
];
const albumHash=s=>{let h=2166136261;for(const ch of s){h^=ch.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0};
const albumIdentity=key=>key.startsWith('a:')?'a:'+personKey(key.slice(2)):key;
function albumDistinct(keys){const seen=new Set();return keys.filter(k=>{const id=albumIdentity(k);if(seen.has(id))return false;seen.add(id);return true})}
function albumRank(key){const v=albumHash('wiki-card-v1:'+albumIdentity(key))%100;return v<55?0:v<80?1:v<92?2:v<98?3:4}
function albumKeys(){return albumDistinct([...new Set([...(Array.isArray(me.albumCards)?me.albumCards:[]).filter(k=>typeof k==='string'&&/^[ad]:.+/.test(k)),...(Array.isArray(me.cards)?me.cards:[]).filter(n=>typeof n==='string'&&n).map(n=>'a:'+n)])])}
const albumName=key=>key.startsWith('a:')?key.slice(2):movie(+key.slice(2))?.title||'Дорама #'+key.slice(2);
function albumCard(key){
 const actor=key.startsWith('a:'),id=key.slice(2),d=actor?null:movie(+id),name=actor?id:d?.title||'Дорама #'+id;
 return {key,actor,id,name,rank:albumRank(key),image:actor?photoFor(id):d?art(d):'',detail:actor?'Актёр':d?d.year+' · '+d.country:'Дорама',available:actor||available(d)};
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
function takeAlbumCard(rank=-1,pool=albumPool(),random=Math.random){
 const owned=new Set(albumKeys().map(albumIdentity));const remaining=albumDistinct(pool).filter(k=>!owned.has(albumIdentity(k)));if(!remaining.length)return null;
 if(rank<0)rank=chooseRank(availableRanks(pool),random);
 const candidates=remaining.filter(k=>albumRank(k)===rank);if(!candidates.length)return null;
 const key=candidates[Math.floor(random()*candidates.length)];
 // Keep existing actor cards as the canonical storage; only drama IDs need new storage.
 if(key.startsWith('a:'))me.cards=[...new Set([...(Array.isArray(me.cards)?me.cards:[]),key.slice(2)])];
 else me.albumCards=[...new Set([...(Array.isArray(me.albumCards)?me.albumCards:[]),key])];return key;
}
function albumClaimable(){return achievementRows().filter(x=>x.won&&!(me.albumClaimed||[]).includes(x.id))}
function albumClaimAchievement(id){if(!albumClaimable().some(x=>x.id===id))return null;const key=takeAlbumCard();if(!key)return null;me.albumClaimed=[...new Set([...(me.albumClaimed||[]),id])];saveMe();return key}
function albumQuestReward(){
 if(me.albumQuestDate===today()||new Set((me.daily||[]).filter(k=>k!=='gift')).size<3)return null;
 const key=takeAlbumCard();if(key){me.albumQuestDate=today();me.albumQuestKey=key}return key;
}
function albumDailyGift(){
 if(me.albumGift?.date===today())return me.albumGift.key||null;
 const key=Math.random()<.35?takeAlbumCard():null;me.albumGift={date:today(),key};return key;
}
function albumArt(file){return typeof fileEdition!=='undefined'&&fileEdition?offlineAssets[file]:'assets/'+file}
function albumTile(key,owned=true,compact=false){
 const c=albumCard(key),r=albumRanks[c.rank];
 const photo=c.image?`<img class="albumPhoto" ${c.actor?'data-actor="'+esc(c.id)+'"':'data-poster-id="'+esc(c.id)+'"'} src="${esc(c.image)}" alt="" decoding="async" loading="lazy" referrerpolicy="no-referrer">`:`<span class="albumFallback">${icon(c.actor?'user':'play')}</span>`;
 return `<button type="button" class="albumTile rarity-${c.rank} ${owned?'is-owned':'is-locked'}${compact?' albumCompact':''}" data-album-key="${esc(key)}" style="--rank:${r.color}" aria-label="${esc(c.name)} · ${r.name}${owned?'':' · не получена'}"><span class="albumImage">${photo}<img class="albumFrame" src="${esc(albumArt(r.art))}" alt="" loading="lazy" decoding="async"><span class="albumRankMark">${r.mark}</span>${owned?'':'<span class="albumLock">'+icon('lock')+'</span>'}</span><span class="albumCaption"><small>${r.name}</small><b>${esc(c.name)}</b><span>${esc(c.detail)}</span></span></button>`;
}
let albumType='all',albumRarity='all',albumStatus='owned',albumPage=1,albumSearch='';
function albumSelectRows(pool,owned){const own=new Set(owned.map(albumIdentity)),q=albumSearch.trim().toLocaleLowerCase('ru');return albumDistinct([...owned,...pool]).filter(k=>(albumStatus==='all'||(albumStatus==='owned'?own.has(albumIdentity(k)):!own.has(albumIdentity(k))))&&(albumType==='all'||k.startsWith(albumType+':'))&&(albumRarity==='all'||albumRank(k)===+albumRarity)&&(!q||albumName(k).toLocaleLowerCase('ru').includes(q))).sort((a,b)=>Number(own.has(albumIdentity(b)))-Number(own.has(albumIdentity(a)))||albumRank(b)-albumRank(a)||albumName(a).localeCompare(albumName(b),'ru'))}
function albumOverview(){
 const owned=albumKeys(),pool=albumPool(),all=albumDistinct([...owned,...pool]),ownedSet=new Set(owned.map(albumIdentity)),byRank=albumRanks.map((r,i)=>({r,i,own:owned.filter(k=>albumRank(k)===i).length,total:all.filter(k=>albumRank(k)===i).length}));
 const rows=albumSelectRows(pool,owned),limit=24,max=Math.max(1,Math.ceil(rows.length/limit));albumPage=Math.min(albumPage,max);const pageRows=rows.slice((albumPage-1)*limit,albumPage*limit);const claim=albumClaimable();
 const filters=(field,items,selected)=>items.map(([id,label])=>`<button data-album-${field}="${esc(String(id))}" aria-pressed="${String(id)===String(selected)}">${esc(label)}</button>`).join('');
 return `<section class="rewardPanel albumPanel"><div class="albumHeader"><div><small>WIKI DORAMA · КОЛЛЕКЦИЯ</small><h2>Альбом карточек</h2><p>Собирай настоящих актёров и дорамы. Пять редкостей, одна карточка каждого героя или дорамы, без повторов.</p><div class="albumMainProgress"><b>${owned.length}<span> / ${all.length}</span></b><small>карточек собрано</small><progress max="${Math.max(all.length,1)}" value="${owned.length}"></progress></div><div class="albumActions"><button class="primary" data-card ${me.coins<20||!rankWeights(pool).some(Boolean)?'disabled':''}>Колесо карточек · 20 ${icon('snow')}</button><button class="secondary" data-wheel>Колесо удачи</button></div></div><div class="albumHeaderArt" aria-hidden="true">${[2,3,4].map(i=>`<img src="${esc(albumArt(albumRanks[i].art))}" alt="">`).join('')}</div></div>
 <div class="albumTierStats">${byRank.map(({r,i,own,total})=>`<button data-album-rarity="${i}" style="--rank:${r.color}" aria-pressed="${albumRarity===String(i)}"><span>${r.mark}</span><b>${r.plural}</b><small>${own} / ${total}</small><progress max="${Math.max(1,total)}" value="${own}"></progress></button>`).join('')}</div>
 <div class="albumSources"><div><b>Задания</b><small>${me.albumQuestDate===today()?'Карточка за день получена':'Выполни 3 задания сегодня · '+Math.min(3,new Set((me.daily||[]).filter(k=>k!=='gift')).size)+'/3'}</small><button class="link" data-tree>К заданиям ›</button></div><div><b>Достижения</b><small>${claim.length?'Доступно карточек: '+claim.length:'По одной карточке за каждое достижение'}</small></div><div><b>Подарок дня</b><small>${me.gifts?.includes(today())?'Подарок на сегодня открыт':'35% шанс получить карточку'}</small><button class="link" data-present ${me.gifts?.includes(today())?'disabled':''}>Открыть подарок ›</button></div></div>${claim.length?`<div class="albumClaims">${claim.map(x=>`<button class="secondary" data-album-claim="${esc(x.id)}">${icon('star')} ${esc(x.name)} · забрать карточку</button>`).join('')}</div>`:''}
 <div class="albumTools"><div class="albumFilters" role="group" aria-label="Тип карточки">${filters('type',[['all','Все'],['a','Актёры'],['d','Дорамы']],albumType)}</div><div class="albumFilters" role="group" aria-label="Состояние коллекции">${filters('status',[['owned','Полученные'],['all','Весь альбом'],['locked','Не получены']],albumStatus)}</div><div class="albumFilters" role="group" aria-label="Редкость">${filters('rarity',[['all','Все уровни'],...albumRanks.map((r,i)=>[i,r.plural])],albumRarity)}</div><form class="albumSearch" data-album-search><input name="q" placeholder="Поиск по альбому" aria-label="Поиск карточек" value="${esc(albumSearch)}"><button class="secondary" type="submit">Найти</button></form></div>
 <div class="albumGrid">${pageRows.map(k=>albumTile(k,ownedSet.has(albumIdentity(k)))).join('')||'<div class="albumEmpty"><b>Здесь пока нет карточек</b><p>Открой колесо или выбери весь альбом.</p></div>'}</div><div class="albumPages"><button class="secondary" data-album-page="${albumPage-1}" ${albumPage<=1?'disabled':''}>Назад</button><small>${albumPage} из ${max} · карточек: ${rows.length}</small><button class="secondary" data-album-page="${albumPage+1}" ${albumPage>=max?'disabled':''}>Далее</button></div></section>`;
}
function albumSummary(){const collection=albumKeys();return `<div class="albumTeaser"><div><h3>Коллекционный альбом</h3><small>Карточек: ${collection.length} · 5 уровней редкости</small></div><button class="secondary" data-album-open>Открыть альбом ›</button>${collection.length?'<div class="albumMiniGrid">'+collection.slice(-3).map(k=>albumTile(k,true,true)).join('')+'</div>':''}</div>`}
function albumDetail(key){const c=albumCard(key),owned=albumKeys().some(k=>albumIdentity(k)===albumIdentity(key)),r=albumRanks[c.rank];show(titleBar(owned?'Карточка коллекции':'Карточка ещё не получена')+`<div class="albumDetail" style="--rank:${r.color}">${albumTile(key,owned)}<h3>${esc(c.name)}</h3><p>${r.name} · ${owned?'В твоём альбоме':'Можно получить за задания, достижения, подарок дня или в колесе'}</p><div class="albumActions">${c.actor?`<button class="primary" data-cast="${esc(c.id)}">Открыть актёра</button>`:c.available?`<button class="primary" data-open="${esc(c.id)}">Открыть дораму</button>`:''}<button class="secondary" data-album-open>К альбому</button></div></div>`)}
function albumReveal(key,heading='Новая карточка!'){const c=albumCard(key),r=albumRanks[c.rank];show(titleBar(heading)+`<div class="albumDetail albumReveal" style="--rank:${r.color}"><span class="albumRevealMark">✦ ${r.name} ✦</span>${albumTile(key,true)}<h3>${esc(c.name)}</h3><p>Карточка сохранена в твоём альбоме.</p><div class="albumActions"><button class="primary" data-album-open>В альбом</button><button class="secondary" data-card>Колесо карточек</button></div></div>`)}
function albumOpen(){if(modal.open)modal.close();rewardTab='cards';albumPage=1;navigate('profile-rewards');if(page==='profile'&&profileSection==='rewards')drawList()}
function albumRefresh(){if(page==='profile'&&profileSection==='rewards'&&rewardTab==='cards'&&!modal.open)drawList()}
const fortuneSegments=[{label:'5 ❄',coin:5,color:'#245d55'},{label:'Карта',card:true,color:'#645087'},{label:'10 ❄',coin:10,color:'#34796c'},{label:'15 ❄',coin:15,color:'#8b525c'},{label:'Карта',card:true,color:'#645087'},{label:'25 ❄',coin:25,color:'#39726d'},{label:'30 ❄',coin:30,color:'#9b6946'},{label:'50 ❄',coin:50,color:'#856633'}];
function albumWheelSvg(segments){
 const total=segments.reduce((n,x)=>n+x.weight,0),point=(a,r)=>[150+Math.sin(a*Math.PI/180)*r,150-Math.cos(a*Math.PI/180)*r];let angle=0;
 return `<svg class="albumWheelDisc" viewBox="0 0 300 300" aria-hidden="true"><defs><radialGradient id="wheelSheen"><stop stop-color="#ffffff" stop-opacity=".19"/><stop offset="1" stop-color="#000000" stop-opacity=".24"/></radialGradient></defs><circle cx="150" cy="150" r="145" fill="#27342e" stroke="#e1bb73" stroke-width="3"/>${segments.map(s=>{const width=s.weight/total*360,start=angle,end=angle+width;angle=end;const a=point(start,133),b=point(end,133),m=point(start+width/2,93);const path=width>=359.999?`M150 17 A133 133 0 1 1 150 283 A133 133 0 1 1 150 17 Z`:`M150 150 L${a.join(' ')} A133 133 0 ${width>180?1:0} 1 ${b.join(' ')} Z`;return `<path d="${path}" fill="${s.color}" stroke="#f9e2b3" stroke-opacity=".55" stroke-width="1"/>${width>17?`<text x="${m[0]}" y="${m[1]}" text-anchor="middle" dominant-baseline="central" fill="#fff" font-size="${width>65?15:11}" font-weight="700">${s.label}</text>`:''}`}).join('')}<circle cx="150" cy="150" r="133" fill="url(#wheelSheen)" pointer-events="none"/><circle cx="150" cy="150" r="137" fill="none" stroke="#f1d29a" stroke-width="2"/>${Array.from({length:36},(_,i)=>{const a=point(i*10,141);return `<circle cx="${a[0]}" cy="${a[1]}" r="1.7" fill="#f2d9a3"/>`}).join('')}</svg>`;
}
function albumWheel(mode='luck'){
 resetDay();const cardMode=mode==='card',pool=albumPool(),weights=availableRanks(pool),sum=weights.reduce((a,b)=>a+b,0),segments=cardMode?albumRanks.map((r,i)=>({label:r.mark,color:['#637681','#70519a','#94662f','#257d8b','#b48d37'][i],weight:weights[i],rank:i})).filter(s=>s.weight>0):fortuneSegments.map(x=>({...x,weight:1}));
 const disabled=cardMode?(me.coins<20||!sum):me.spun,title=cardMode?'Колесо карточек':'Колесо удачи',intro=cardMode?'Новая карточка без повторов за 20 снежинок. Выигрыш гарантирован, редкость случайна.':'Одна бесплатная попытка каждый день. Снежинки или новая карточка.';
 show(`<div class="games albumWheelView">${titleBar(title)}<p>${intro}</p><div class="wheelWallet">${icon('snow')} <b>${me.coins}</b> снежинок</div><div class="albumWheelStage"><div class="albumWheelPointer"></div>${segments.length?albumWheelSvg(segments):'<div class="albumWheelEmpty">Альбом собран!</div>'}<span class="albumWheelHub">✦</span></div><div class="wheelLegend">${cardMode?albumRanks.map((r,i)=>`<span style="--rank:${r.color}"><i></i>${r.name}<b>${sum?(100*weights[i]/sum).toLocaleString('ru-RU',{maximumFractionDigits:1}):0}%</b></span>`).join(''):segments.map(s=>`<span style="--rank:${s.color}"><i></i>${s.card?'Карточка':s.label}<b>12,5%</b></span>`).join('')}</div><button id="album-spin" class="primary wheelSpin" ${disabled?'disabled':''}>${cardMode?(sum?me.coins<20?'Не хватает снежинок':'Крутить · 20 снежинок':'Все карточки получены'):me.spun?esc(me.prize||'Попытка использована'):'Крутить бесплатно'}</button><p class="wheelResult" role="status" aria-live="polite"></p><div class="albumActions"><button class="secondary" data-album-open>Альбом</button><button class="secondary" ${cardMode?'data-wheel':'data-card'}>${cardMode?'Колесо удачи':'Колесо карточек'}</button><button class="link" data-tree>К заданиям</button></div></div>`);
 const button=$('#album-spin'),disc=$('.albumWheelDisc'),result=$('.wheelResult');if(disabled||!disc)return;
 button.onclick=()=>{
  if(button.disabled||cardMode&&me.coins<20||!cardMode&&me.spun)return;button.disabled=true;
  const chosen=chooseRank(segments.map(s=>s.weight)),s=segments[chosen];if(!s){button.disabled=false;return}
  let key=null,prize='';if(cardMode){key=takeAlbumCard(s.rank,pool);if(!key){albumWheel(mode);return}me.coins-=20;prize='Новая карточка · '+albumCard(key).name}
  else{me.spun=true;if(s.card){key=takeAlbumCard();if(key)prize='Новая карточка · '+albumCard(key).name;else{s.coin=25;me.coins+=25;me.xp+=25;prize='+25 снежинок'}}else{me.coins+=s.coin;me.xp+=s.coin;prize='+'+s.coin+' снежинок'}me.prize=prize}
  saveMe();const total=segments.reduce((n,x)=>n+x.weight,0),center=(segments.slice(0,chosen).reduce((n,x)=>n+x.weight,0)+s.weight/2)/total*360;disc.style.transform='rotate('+(1800-center)+'deg)';button.textContent='Колесо вращается…';
  setTimeout(()=>{if(!button.isConnected)return;if(key){albumReveal(key);return}button.textContent=prize;result.textContent=prize;$('.wheelWallet b').textContent=me.coins},motion.matches?0:3400);
 };
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset;
 if(a.albumOpen!==undefined)albumOpen();
 if(a.albumKey)albumDetail(a.albumKey);
 if(a.albumClaim){const key=albumClaimAchievement(a.albumClaim);if(key)albumReveal(key,'Карточка за достижение!');else message('Награда уже получена или альбом собран')}
 if(['all','a','d'].includes(a.albumType)){albumType=a.albumType;albumPage=1;albumRefresh()}
 if(['all','owned','locked'].includes(a.albumStatus)){albumStatus=a.albumStatus;albumPage=1;albumRefresh()}
 if(['all','0','1','2','3','4'].includes(a.albumRarity)){albumRarity=a.albumRarity;albumPage=1;albumRefresh()}
 if(a.albumPage&&+a.albumPage>=1){albumPage=+a.albumPage;albumRefresh();document.querySelector('.albumTools')?.scrollIntoView({block:'nearest'})}
});
document.addEventListener('submit',e=>{if(!e.target.matches('[data-album-search]'))return;e.preventDefault();albumSearch=String(new FormData(e.target).get('q')||'');albumPage=1;albumRefresh()});
