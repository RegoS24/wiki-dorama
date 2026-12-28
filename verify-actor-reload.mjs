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
 return vm.runInNewContext(all+'\n;({actorSources,photoFor,actorCandidates,actorWikiPhotos,rememberWikiActor,actorPhotoLoaded,imageFallback,recoverActorPortrait,actorPage,actorIndex,actorChip,wikiPhoto})',{
 URL,URLSearchParams,AbortSignal,Response,location:{hostname:'regos24.github.io',origin:'https://regos24.github.io'},window:{addEventListener(){}},navigator:{},setTimeout,clearTimeout,matchMedia:()=>({matches:false}),document:{addEventListener(){},querySelector(){},querySelectorAll:()=>elements,baseURI:service},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},fetch:async()=>{requests++;return new Response(JSON.stringify({query:{pages:{1:{pageid:1,title:'Kim Won-hae',terms:{description:['South Korean actor']},thumbnail:{source:example+'?utm_source=en.wikipedia.org'},extract:'Kim Won-hae is a South Korean actor. He appeared in Signal and Strong Woman Do Bong Soon.'}}}}))}});
}
let current=load();
for(const [name,id] of [['Yoo In Na',633],['Yook Sung Jae',5451]]){
 assert.equal(current.photoFor(name),service+'assets/actor-'+id+'.webp');assert.match(current.actorChip(name),new RegExp('actor-'+id+'\\.webp'));
 assert.equal(fs.readFileSync('public/assets/actor-'+id+'.webp').toString('ascii',8,12),'WEBP');
}
const actor='Kim Won Hae';assert.ok(!current.actorWikiPhotos.has(actor));
const el={tagName:'IMG',isConnected:true,dataset:{actor},src:current.photoFor(actor),closest:()=>null,naturalWidth:0};elements.push(el);
current.imageFallback({target:el});assert.ok(el.src.endsWith('/cast/4553'));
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
