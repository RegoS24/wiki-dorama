import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const html=fs.readFileSync('public/index.html','utf8');
const scripts=[...html.matchAll(/<script defer src="([\w./-]+\.js)"[^>]*><\/script>/g)].map(x=>x[1]).filter(x=>!x.startsWith('assets/')&&x!=='app.js');
const all=scripts.slice(0,scripts.indexOf('editor.js')).concat(['editor.js','discover.js','cinema.js']).map(n=>fs.readFileSync('public/'+n,'utf8')).join('\n');
const storage=new Map(),elements=[];
const example='https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Example-Actor.png/300px-Example-Actor.png';
const service='https://regos24.github.io/wiki-dorama/public/';
let requests=0;
function load(){
 return vm.runInNewContext(all+'\n;({actorSources,photoFor,actorCandidates,actorWikiPhotos,rememberWikiActor,actorPhotoLoaded,imageFallback,recoverActorPortrait,actorPage,actorIndex,actorChip,wikiPhoto,preferredPoster,posterPhotoLoaded,posterSources,flushPosterHistory,posterHistory,storedArt,movie,dramas,privatePosterCredits,rebuildManualActorPhotos,setActorRecords,actorEditFor,actorDisplayName,personKey,actorAliases})',{
 URL,URLSearchParams,AbortSignal,Response,location:{hostname:'regos24.github.io',origin:'https://regos24.github.io'},window:{addEventListener(){}},navigator:{},setTimeout,clearTimeout,matchMedia:()=>({matches:false}),document:{addEventListener(){},querySelector(){},querySelectorAll:()=>elements,baseURI:service},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},fetch:async()=>{requests++;return new Response(JSON.stringify({query:{pages:{1:{pageid:1,title:'Kim Won-hae',terms:{description:['South Korean actor']},thumbnail:{source:example+'?utm_source=en.wikipedia.org'},extract:'Kim Won-hae is a South Korean actor. He appeared in Signal and Strong Woman Do Bong Soon.'}}}}))}});
}
let current=load();
for(const [name,id] of [['Yoo In Na',633],['Yook Sung Jae',5451]]){
 assert.equal(current.photoFor(name),service+'assets/actor-'+id+'.webp');assert.match(current.actorChip(name),new RegExp('actor-'+id+'\\.webp'));
 assert.equal(fs.readFileSync('public/assets/actor-'+id+'.webp').toString('ascii',8,12),'WEBP');
}
const actor='Kim Won Hae';assert.ok(!current.actorWikiPhotos.has(actor));
const el={tagName:'IMG',isConnected:true,dataset:{actor},src:current.photoFor(actor),closest:()=>null,naturalWidth:0};elements.push(el);
assert.match(el.src,/media\/actor\/4553-/);current.imageFallback({target:el});assert.match(el.src,/mydramalist.com/);current.imageFallback({target:el});assert.ok(el.src.endsWith('/cast/4553'));
current.imageFallback({target:el});assert.ok(el.src.startsWith('data:'));
await current.recoverActorPortrait(actor,el);
for(let i=0;i<10&&!el.src.startsWith(example);i++)await new Promise(r=>setTimeout(r,10));
assert.equal(el.src,example,'the cast image recovers without opening actor profile');
assert.equal(requests,1,'deduplicate shared lookup');
el.naturalWidth=101;current.actorPhotoLoaded(el);
current=load();
assert.equal(current.photoFor(actor),example,'verified discovery must survive full reload');
assert.ok(current.actorWikiPhotos.has(actor));assert.match(current.actorChip(actor),/Example-Actor/);
assert.equal(current.wikiPhoto(example+'?utm_source=en.wikipedia.org').url,example);
console.log('OK: both Goblin portraits are local, cast failure automatically discovers a verified photo, reload reuses it without actor page or network lookup');

// Preserve a decoded, official-source alternative on reload, never custom URLs.
const target=current.dramas.find(d=>!current.storedArt(d.id)&&!d.cover&&!current.privatePosterCredits[d.id]&&current.posterSources(d).length>=2);
assert.ok(target);
const candidates=current.posterSources(target),good=candidates[1],initial=candidates[0];
assert.equal(current.preferredPoster(target,initial),initial);
const poster={dataset:{posterId:String(target.id)},naturalWidth:320,src:good,tagName:'IMG',closest:()=>null};
current.posterPhotoLoaded(poster);current.flushPosterHistory();
current=load();
assert.equal(current.preferredPoster(current.movie(target.id),initial),good,'decoded alternate poster survives reload');
poster.src='https://evil.example/invalid.png';current.posterPhotoLoaded(poster);current.flushPosterHistory();
assert.equal(current.preferredPoster(current.movie(target.id),initial),good,'untrusted image cannot enter poster history');
poster.src=good;poster.naturalWidth=0;current.imageFallback({target:poster});
assert.notEqual(poster.src,good,'failed remembered source retries another verified candidate');
assert.equal(current.preferredPoster(current.movie(target.id),initial),initial);
console.log('OK: successful poster fallback persists and failed or unknown sources are not trusted');

const approved=current.movie(334),approvedSources=current.posterSources(approved);
const fresh=approvedSources.find(s=>/\/media\/poster\/334\?v=[a-f0-9]{12}$/.test(s));
assert.ok(fresh,'versioned verified poster route');
current.posterHistory.p334=approvedSources.find(s=>s!==fresh)||fresh;
assert.equal(current.preferredPoster(approved,fresh),fresh,'approved durable source supersedes old remembered sources');

// An editor-selected photo stored in the shared media service remains authoritative
// even when a different external source was remembered on the user's device.
const fixture=current.dramas.find(d=>d.cast.includes(actor));assert.ok(fixture);
const manual='a'.repeat(64)+'.webp';fixture.photos={[actor]:manual};current.rebuildManualActorPhotos();
assert.match(current.photoFor(actor),new RegExp('/media/'+manual));assert.ok(current.actorSources(actor).some(x=>x===example));
current.actorPhotoLoaded({dataset:{actor},naturalWidth:320,src:example});
assert.match(current.photoFor(actor),new RegExp('/media/'+manual),'manual editor media beats stale fallback');
fixture.photos={[actor]:'b'.repeat(64)+'.webp'};current.rebuildManualActorPhotos();
assert.match(current.photoFor(actor),/\/media\/b{64}\.webp$/);
delete fixture.photos;current.rebuildManualActorPhotos();assert.equal(current.photoFor(actor),example);
console.log('OK: editor-selected actor portrait takes precedence, index refreshes after change or rollback');

const actorId=current.personKey(actor),newPhoto='c'.repeat(64)+'.webp';
current.setActorRecords({[actorId]:{name:'Исправленное имя',bio:'Биография',photo:newPhoto,rev:1}});
assert.match(current.photoFor(actor),/\/media\/c{64}\.webp$/);assert.match(current.actorChip(actor),/Исправленное имя/);assert.match(current.actorAliases(actor),/Исправленное имя/);assert.equal(current.personKey(actor),actorId);
const alias=[...current.actorIndex.keys()].find(n=>n!==actor&&current.personKey(n)===actorId);if(alias)assert.equal(current.photoFor(alias),current.photoFor(actor));
current.setActorRecords({});assert.equal(current.photoFor(actor),example);
console.log('OK: independent actor profile override takes precedence for all aliases; canonical identity remains stable');
for(const name of ['Сон Дон-иль','Масаки Суда','Путтичай Касетсин']){
 assert.match(current.photoFor(name),/^https:\/\/static\.tvmaze\.com\/uploads\/images\//);
 assert.match(current.actorChip(name),/data-actor=/);
}
assert.equal(current.personKey('Gong Yoo'),current.personKey('Кон Ю'));
assert.equal(current.photoFor('Gong Yoo'),current.photoFor('Кон Ю'));
assert.equal(current.personKey('Ю Ин-на'),current.personKey('Yoo In Na'));assert.equal(current.photoFor('Ю Ин-на'),current.photoFor('Yoo In Na'));
current.setActorRecords({'Сон Дон-иль':{name:'Сон Дон-иль',photo:'d'.repeat(64)+'.webp',rev:1}});
assert.match(current.photoFor('Сон Дон-иль'),/\/media\/d{64}\.webp$/);
current.setActorRecords({});
assert.match(current.photoFor("Томохиса Ямасита"),/^https:\/\/static\.tvmaze\.com\/uploads\/images\//);
assert.match(current.photoFor('Чхве Джон-у'),/^https:\/\/(thumb|upload)\.wikimedia\.org\/wikipedia\/commons\//);
assert.match(current.photoFor('Ким Гап-су'),/^https:\/\/(thumb|upload)\.wikimedia\.org\/wikipedia\/commons\//);
assert.match(current.actorChip('Ким Гап-су'),/data-actor=/);
console.log('OK: imported exact actor photos, verified aliases, and manual-photo precedence.');


for(const id of [1989,1990,1991,1992,1993]){
 const credit=current.privatePosterCredits[id];assert.equal(credit.localized,true);assert.match(credit.rev,/^[a-f0-9]{12}$/);
 const d=current.movie(id),sources=current.posterSources(d),local=current.storedArt(id);
 assert.equal(local,'assets/posters/'+id+'.webp?v='+credit.rev);
 assert.equal(sources[0],service+local);assert(sources.every(url=>url.includes('?v='+credit.rev)));
 assert.match(current.posterSources({...d,cover:'d'.repeat(64)+'.webp'})[0],/\/media\/d{64}\.webp$/);
}
console.log('OK: five Russian poster versions bypass stale foreign-language caches; manual cover still takes precedence');
