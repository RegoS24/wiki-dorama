import {strict as assert} from 'node:assert';
import {createHmac,randomBytes,createHash} from 'node:crypto';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {dramas,cleanTitle} from './api.mjs';
const DATA_DIR=mkdtempSync(join(tmpdir(),'wiki-'));
Object.assign(process.env,{VK_APP_ID:'123',VK_OWNER_ID:'456',VK_APP_SECRET:randomBytes(32).toString('hex'),DATA_DIR});
const fixture={...dramas[59],videos:[]};
const {writeFileSync}=await import("node:fs");
writeFileSync(join(DATA_DIR,"catalog-import.json"),JSON.stringify({60:fixture}));
const {server}=await import('./server.mjs');
function launch(user='456',now=Math.floor(Date.now()/1000)){
 const params='vk_app_id=123&vk_platform=desktop_web&vk_ts='+now+'&vk_user_id='+user;
 return params+'&sign='+createHmac('sha256',process.env.VK_APP_SECRET).update(params).digest('base64url');
}
const item={...dramas[0],rev:0,videos:[{name:'Первая серия',url:'https://vk.ru/video-100_120'},{name:'Вторая серия',url:'<iframe src="https://vkvideo.ru/video_ext.php?oid=-100&amp;id=121&amp;hash=abcdef"></iframe>'}]};
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port;
 const request=(sign,data)=>fetch(url+'/api/catalog',{method:data?'PUT':'GET',headers:{'X-VK-Launch':sign,'X-Wiki-Editor':'1','Content-Type':'application/json'},body:JSON.stringify(data)});
 assert.equal((await request('')).status,200);
 assert.equal((await (await request('')).json()).editor,false);
 assert.equal((await (await request(launch())).json()).editor,true);
 for(const sign of ['',launch('457'),launch('456',1623331234)])assert.equal((await request(sign,item)).status,403);
 assert.equal((await request(launch(),{...item,videos:[{name:'Нет',url:'https://example.org'}]})).status,400);
 assert.equal((await request(launch(),item)).status,200);
 assert.equal((await request(launch(),item)).status,409);
 const last={...dramas[159],rev:0,videos:item.videos};
 assert.equal((await request(launch(),last)).status,200);
 assert.equal((await request(launch(),{...last,id:161})).status,400);
 const get=await (await request('')).json();
 assert.equal(get.items[160].videos.length,2);
 assert.equal(get.items[60].title,dramas[59].title);
 assert.equal(get.items[1].videos[1].url,'https://vkvideo.ru/video_ext.php?oid=-100&id=121&hash=abcdef');
 assert.deepEqual(get.items,JSON.parse(readFileSync(join(DATA_DIR,'catalog.json'))));
 assert.throws(()=>cleanTitle({...item,videos:[item.videos[0],item.videos[0]]}));
 assert.equal((await fetch(url+'/server.mjs')).status,404);
 for(const d of dramas)assert.equal((await fetch(url+'/assets/'+d.id+'.webp')).status,200);
 console.log('OK: owner, viewer, expired session, link and embed, duplicate, revision, JSON persistence, 160 posters');
}finally{server.close();rmSync(DATA_DIR,{force:true,recursive:true})}
const {runInNewContext}=await import('node:vm');
const src=readFileSync('public/catalog.js','utf8')+'\n'+readFileSync('public/discover.js','utf8');
const lib=runInNewContext(src+'\n;({collections,newTitles,filterTitles,baseState,rankDramas,countries,genres})',{document:{addEventListener(){}}});
assert.equal(dramas.length,160);
assert.equal(lib.countries.length,5);
assert.ok(lib.collections.length>=18);
const ids=new Set(dramas.map(d=>d.id));
assert.deepEqual(new Set(lib.collections.flatMap(c=>c.ids)),ids);
for(const c of lib.collections)assert.equal(c.ids.length,new Set(c.ids).size);
const search=f=>lib.filterTitles({...lib.baseState(),...f},dramas,new Set([5,12,59]));
assert.equal(search({q:'  Ли Мин Хо '}).length,3);
assert.equal(search({q:'автобус'})[0].id,45);
assert.equal(search({q:'Queen of tears'})[0].id,22);
assert.equal(search({q:'Королева слез'})[0].id,22);
assert.equal(search({countries:['Китай'],genres:['Фантастика','Триллер'],from:2022,to:2022})[0].id,45);
assert.equal(search({countries:['Таиланд','Тайвань']}).length,16);
assert.equal(search({liked:true,sort:'new'})[0].id,59);
assert.equal(search({genres:['Фэнтези','Спорт']})[0].id,136);
const wins=new Set();
for(let i=0;i<256;i++)wins.add(lib.rankDramas(i.toString(4).padStart(4,'0').split('').map(Number))[0].id);
assert.deepEqual(wins,ids);
console.log('OK: filters, search, dynamic collections, 256 quiz paths, 160 distinct recommendations');
const holiday=runInNewContext(src+'\n'+readFileSync('public/holiday.js','utf8')+'\n;({countdown,recommend,reply,winterPicks,cards})',{document:{addEventListener(){}},matchMedia:()=>({matches:false}),saved:new Set()});
assert.equal(holiday.countdown(new Date(2026,11,31,23,59,59)),'0 д 00:00:01');
assert.equal(holiday.countdown(new Date(2027,0,1,0,0,0)),'С Новым годом!');
assert.equal(holiday.cards.length,4);
assert.ok(holiday.winterPicks().every(d=>lib.collections[0].ids.includes(d.id)));
const korean=holiday.recommend('Хочу комедию из Кореи');
assert.ok(korean.length>3&&korean.every(d=>d.country==='Южная Корея'&&d.genre.includes('Комедия')));
assert.equal(holiday.recommend('Что посмотреть с Ли Мин Хо?').length,3);
assert.equal(holiday.recommend('Китай 2022 фантастика')[0].id,45);
assert.equal(holiday.recommend('зимнее').length,12);
assert.equal(holiday.recommend('абвгдежз').length,0);
for(const d of dramas)assert.ok(holiday.recommend(d.title).some(t=>t.id===d.id),d.title);
const first=holiday.reply('Хочу комедию').ids, second=holiday.reply('Ещё').ids;
assert.equal(new Set([...first,...second]).size,6);
assert.equal(holiday.reply('Как искать?').action[0],'search');
assert.equal(holiday.reply('Моя ёлка').action[0],'tree');
console.log('OK: New Year rollover, carousel, Viki title matching, discovery and continuation');

assert.deepEqual([...lib.newTitles.ids],Array.from({length:100},(_,i)=>160-i));
assert.equal(new Set(dramas.map(d=>d.original+'|'+d.year)).size,160);
assert.equal(new Set(dramas.map(d=>d.title)).size,160);
assert.equal(new Set(dramas.slice(60).map(d=>readFileSync('public/assets/'+d.id+'.webp','base64'))).size,100);
for(const [i,d] of dramas.entries()){
 assert.equal(d.id,i+1);
 assert.ok(d.cast&&d.original&&d.genre&&d.country);
 assert.ok(search({q:d.title}).some(t=>t.id===d.id),d.title);
 assert.ok(search({q:d.original}).some(t=>t.id===d.id),d.original);
 cleanTitle({...d,videos:[]});
}
assert.equal(holiday.reply('Новинки').action[0],'new100');
assert.equal(search({q:'Первый мороз'})[0].id,130);
assert.equal(search({q:'Wave Makers'})[0].id,160);
assert.deepEqual([...search({q:'Meteor Garden'})].map(d=>d.year),[2018,2001]);
console.log('OK: 100 new cards, distinct art, names, aliases, regional adaptations and editor boundaries');

// Проверяем именно те файлы, которые загружает мини-приложение.
const scripts=Array.from(readFileSync('public/index.html','utf8').matchAll(/<script defer src="([\w-]+\.js)"/g),x=>x[1]);
const librarySource=scripts.slice(0,scripts.indexOf('editor.js')).concat('discover.js').map(n=>readFileSync('public/'+n,'utf8')).join('\n');
const full=runInNewContext(librarySource+'\n;({dramas,isHoliday,filterTitles,baseState,actorIndex,actorArticles,videoSource,cleanTitle,licensedPlots})',{URL,document:{addEventListener(){}}});
const expansion=JSON.parse(readFileSync('catalog-expansion.json','utf8'));
const expectedTitles=1894+expansion.titles.length;
assert.equal(full.dramas.length,expectedTitles);
assert.equal(Object.keys(full.licensedPlots).length,1734);
assert.equal(full.dramas.filter(d=>d.plotAvailable===true).length,expectedTitles);
assert.equal(full.dramas.filter(d=>d.plotAvailable===false).length,0);
for(const [id,p] of Object.entries(full.licensedPlots)){
 const d=full.dramas[+id-1];assert.equal(d.plot,p.text);assert.ok(d.plotAvailable);assert.ok(p.text.length>=35&&p.text.length<=1400);assert.match(p.url,/^https:\/\//);assert.equal(d.plotSource.url,p.url);
 if(!p.manual)assert.equal(p.license,'CC BY-SA 4.0');
}
assert.ok(full.dramas[163].plotAvailable&&full.dramas[163].plotSource.manual);
console.log('OK: legacy 1734 descriptions and all expanded titles have plots');

for(const field of ['title','poster'])assert.equal(new Set(full.dramas.map(x=>x[field])).size,expectedTitles);
for(const [i,d] of full.dramas.entries()){
 assert.equal(d.id,i+1);
 assert.ok(d.original&&d.genre&&d.cast&&d.country&&d.year);
 if(d.sourceKey){assert.equal(d.poster,'assets/posters/'+d.id+'.webp');assert.ok(d.sourceUrl&&d.posterSource)}else{assert.match(d.poster,/^https:\/\/(i\.mydramalist\.com|images\.metahub\.space)\//);assert.ok(d.slug||d.imdb)}
 full.cleanTitle({...d,videos:[]});
 for(const name of d.cast.split(', '))assert.ok(full.actorIndex.get(name)?.[1]||full.actorArticles.has(name),name);
}
for(const [q,id] of [['Красавица кампуса',1894],['贴身校花',1894],['Мерцающий арбуз',161],['Gong Yoo',1]]){
 assert.ok(full.filterTitles({...full.baseState(),q},full.dramas,new Set()).some(d=>d.id===id));
}
assert.ok(full.isHoliday(Date.parse('2027-01-08T20:59:59Z')));
assert.ok(!full.isHoliday(Date.parse('2027-01-08T21:00:00Z')));
const frame=full.videoSource('<iframe src="//kodikplayer.com/seria/1/example/720p"></iframe>');
assert.equal(frame.kodik,true);
assert.throws(()=>full.videoSource('https://kodikplayer.com.example.org/seria/1/example/720p'));
assert.throws(()=>full.videoSource('javascript:alert(1)'));
const translations=full.cleanTitle({...full.dramas.at(-1),videos:['dub','sub'].map((track,i)=>({name:'Серия 1',voice:'Русский',episode:1,track,url:'https://kodikplayer.com/seria/'+(i+1)+'/example/720p'}))});
assert.equal(translations.videos[1].track,'sub');
console.log('OK: catalogue entries, actors, original-language search, holiday cutoff, player URLs and tracks');
assert.equal(full.videoSource('//kodik.info/serial/123/example/720p').kodik,true);

const images=runInNewContext(librarySource+'\n'+readFileSync('public/editor.js','utf8')+'\n'+readFileSync('public/cinema.js','utf8')+'\n;({art,coverHero,movie,dramas,imageFallback,photoFor,posterSources,actorSources,actorWikiPhotos,actorOtherPhotos,wikiPhoto,publisherPosters,actorPhotoLoaded,actorHistory,safePlotSource})',{
 URL,location:{hostname:'regos24.github.io'},window:{addEventListener(){}},document:{addEventListener(){},querySelector(){},baseURI:'https://regos24.github.io/wiki-dorama/public/'}
});
for(const plot of Object.values(full.licensedPlots))assert.ok(images.safePlotSource(plot.url),plot.url);
assert.equal(images.safePlotSource('https://www.viki.com.evil.example/tv/123'),false);
assert.equal(images.safePlotSource('https://www.viki.com@evil.example/tv/123'),false);
for(const d of images.dramas){
 const path=images.art(d);
 assert.ok(!/^assets\/\d+\.webp$/.test(path),d.title);
 assert.equal(images.coverHero(d),path);
 const versioned=path.match(/^assets\/posters\/(\d+)\.webp\?v=([a-f0-9]{12})$/);
 assert.ok(path.startsWith("https://")||/^assets\/posters\/\d+\.webp$/.test(path)||versioned&&Number(versioned[1])===d.id&&createHash('sha256').update(readFileSync('public/assets/posters/'+d.id+'.webp')).digest('hex').startsWith(versioned[2]),d.title);
 for(const name of d.cast.split(', '))assert.ok(images.photoFor(name),name);
}
assert.equal(Object.keys(images.publisherPosters).length,35);
for(const [id,url] of Object.entries(images.publisherPosters))assert.ok(/^https:\/\/1\.vikiplatform\.com\/c\/\d+c\/[a-f0-9]+\.jpg\?x=b&s=320x480&e=t&q=g$/.test(url),id);
for(const id of [191,636,...Array.from({length:10},(_,i)=>1885+i)]){
 const path=images.art(images.movie(id));assert.equal(path,'assets/posters/'+id+'.webp');
 const content=readFileSync('public/'+path);assert.equal(content.toString('ascii',8,12),'WEBP');
}
const originals=JSON.parse(readFileSync('poster-sources.json','utf8'));assert.equal(Object.keys(originals).length,251);
for(const id of Object.keys(originals)){const url=images.art(images.movie(+id));assert.equal(url,'assets/posters/'+id+'.webp'+(id==='7'?'?v=e707a7d4a381':''));assert.equal(readFileSync('public/'+url.split('?')[0]).toString('ascii',8,12),'WEBP');}
const el={tagName:'IMG',dataset:{posterId:'1'},src:images.art(images.movie(1)),closest:()=>null};
assert.equal(el.src,'assets/posters/1.webp');images.imageFallback({target:el});assert.ok(el.src.endsWith('/media/poster/1'));images.imageFallback({target:el});assert.match(el.src,/vikiplatform/);images.imageFallback({target:el});assert.match(el.src,/i\.mydramalist\.com\/JkD8Xc/);
images.imageFallback({target:el});assert.match(el.src,/images\.metahub\.space/);
images.imageFallback({target:el});assert.ok(el.src.endsWith('/poster/1'));
images.imageFallback({target:el});assert.match(decodeURIComponent(el.src),/Постер недоступен/);assert.ok(el.dataset.posterFailed);
const miss={tagName:'IMG',dataset:{posterId:'191'},src:images.art(images.movie(191)),closest:()=>null};
assert.ok(miss.src.endsWith('assets/posters/191.webp'));images.imageFallback({target:miss});assert.ok(miss.src.endsWith('/media/poster/191'));images.imageFallback({target:miss});assert.match(miss.src,/10Y8yc\.jpg\?v=1/);images.imageFallback({target:miss});assert.match(miss.src,/tt10160592/);images.imageFallback({target:miss});assert.ok(miss.src.endsWith('/poster/191'));images.imageFallback({target:miss});assert.ok(miss.src.startsWith('data:'));
const actor={tagName:'IMG',dataset:{actor:'Кон Ю'},src:images.photoFor('Кон Ю'),closest:()=>null};
assert.match(actor.src,/media\/actor\/440-/);images.imageFallback({target:actor});assert.match(actor.src,/thumb.wikimedia.org/);images.imageFallback({target:actor});assert.match(actor.src,/mydramalist.com/);images.imageFallback({target:actor});assert.ok(actor.src.endsWith('/cast/440'));images.imageFallback({target:actor});assert.match(decodeURIComponent(actor.src),/Фото недоступно/);assert.equal(actor.dataset.posterId,undefined);
const alt=images.actorSources('Кон Ю')[1];
images.actorPhotoLoaded({dataset:{actor:'Кон Ю'},naturalWidth:101,src:alt});
assert.equal(images.photoFor('Кон Ю'),alt,'working alternate should be preferred');
images.actorHistory['Кон Ю']='https://evil.invalid/photo.jpg';
assert.match(images.photoFor('Кон Ю'), /media\/actor\/440-/,'stored URL must be a known source');
delete images.actorHistory['Кон Ю'];
assert.ok(images.actorWikiPhotos.size>=740);assert.match(images.actorWikiPhotos.get('Пэ Ён Джун').url,/thumb.wikimedia.org/);assert.match(images.actorWikiPhotos.get('Пэ Ён Джун').link,/commons.wikimedia.org\/wiki\/File:/);assert.equal(images.wikiPhoto('https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Kaho-sign.png/330px-Kaho-sign.png'),null);
assert.ok(images.posterSources(images.movie(8)).some(x=>x.includes('tt14819828')));
for(const host of ['wikidorama.online','prod-app54996619-4fc8a94b9519.pages-ac.vk-apps.ru']){
 const p=runInNewContext(librarySource+'\n'+readFileSync('public/editor.js','utf8')+'\n;({art,movie,posterSources})',{
  URL,location:{hostname:host},window:{addEventListener(){}},document:{addEventListener(){},querySelector(){},baseURI:'https://'+host+'/public/'}
 });
 const proxyTitle=p.movie(161),proxy=p.art(proxyTitle);
 assert.equal(proxy,'https://wikidorama.online/poster/161');
 assert.equal(p.posterSources(proxyTitle)[0],proxy);
 assert.ok(p.posterSources(proxyTitle).some(u=>u.includes('i.mydramalist.com')));
 const custom={...proxyTitle,cover:'a'.repeat(64)+'.webp'};
 assert.match(p.art(custom),/\/media\/a{64}\.webp$/);
 assert.match(p.posterSources(custom)[0],/\/media\/a{64}\.webp$/);
 assert.match(p.art(p.movie(334)),/\/media\/poster\/334\?v=[a-f0-9]{12}$/);
}
console.log('OK: website and VK first use the site poster proxy; uploaded and revisioned artwork retain priority');
console.log('OK: 263 local authentic thumbnails, all 251 provenance records, no old illustrations, verified Business Proposal fallback and every cast name has a photo source');

const clubApi=runInNewContext(librarySource+'\n'+['editor','holiday','cinema','games','club','play','desk'].map(n=>readFileSync('public/'+n+'.js','utf8')).join('\n')+
 `;me={years:{},seconds:0,history:{},finished:[],stars:[],genres:[]};let saved=new Set();({dramas,baseState,filterTitles,nearWord,parseSchedule,following,yearRecord,rememberEpisode,watchSeconds,preferVoice,setupPlayerTools,airState,inspectTitle})`,
 {URL,location:{hostname:'regos24.github.io'},document:{addEventListener(){},querySelector(){}},window:{addEventListener(){}},matchMedia:()=>({matches:false})});
const c=clubApi,find=opts=>c.filterTitles({...c.baseState(),...opts},c.dramas,new Set());
assert.equal(find({q:'Гоблни'})[0].id,1);
assert.ok(find({q:'Гоблен'}).approx);
const cheerful=find({mood:'Хочу смеяться',exclude:['Боевик']});
assert.ok(cheerful.length&&cheerful.every(d=>/Комедия/.test(d.genre)&&!/Боевик/.test(d.genre)));
assert.equal(c.airState({schedule:[{date:'2099-01-01'}]}),'soon');
assert.equal(c.airState({schedule:[{date:'2099-01-01'},{date:'2020-01-01'}]}),'live');
assert.equal(c.airState({schedule:[{date:'2020-01-01'}],count:1}),'done');
assert.throws(()=>c.parseSchedule('2026-02-29 1:1'));
assert.throws(()=>c.parseSchedule('2027-01-01 1:1\n2027-01-02 1:1'));
assert.equal(c.parseSchedule('2027-01-02 1:1')[0].key,'1:1');
const video={season:1,episode:1,voice:'А',track:'dub'},film={id:1,videos:[video,{...video,voice:'Б',episode:2},{...video,episode:2}]};
assert.equal(c.following(film,video).voice,'А');
c.rememberEpisode(film,video);c.rememberEpisode(film,video);c.watchSeconds(8);
assert.equal(c.yearRecord().episodes.length,1);assert.equal(c.yearRecord().seconds,8);
assert.ok(c.dramas.every(d=>Array.isArray(c.inspectTitle(d))));
console.log('OK: typo recovery, exclusion, mood, episode calendar, playback order, yearly stats and 1894 metadata checks');
