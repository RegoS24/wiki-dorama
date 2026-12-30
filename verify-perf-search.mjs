import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source=fs.readFileSync('public/discover.js','utf8'),club=fs.readFileSync('public/club.js','utf8');
const dramas=[{id:1,title:'Первая дорама',original:'First drama',alias:'',year:2024,country:'Корея',genre:'Романтика',cast:'Актёр',plot:'История любви'},{id:2,title:'Другая',original:'Other',alias:'',year:2023,country:'Китай',genre:'Драма',cast:'Другой',plot:'Детектив'}];
const ids=x=>Array.from(x,d=>d.id);
const c={document:{addEventListener(){}},window:{addEventListener(){}},dramas,saved:new Set(),available:d=>!!d&&!d.hidden,art:d=>'assets/posters/'+d.id+'.webp',esc:String,escapeText:String,icon:()=>'',ratingIndex:()=>new Map(),actorIndex:new Map(),castOf:d=>d.cast.split(', ').filter(Boolean)};
const r=vm.runInNewContext(source+'\n'+club.slice(club.indexOf('function nearWord('),club.indexOf('function positionFox()'))+`
 let actorRecords={Актёр:{name:'ПервыйПсевдоним'}};
 function actorAliases(n){return actorRecords[n]?.name||n}
 function actorDisplayName(n){return actorRecords[n]?.name||n}
 ;({filterTitles,baseState,posters,closeTitle,norm,rename:name=>actorRecords={Актёр:{name}}})
 `,c);
const query=q=>ids(r.filterTitles({...r.baseState(),q},dramas,new Set()));
assert.deepEqual(query('ПервыйПсевдоним'),[1]);
assert(r.closeTitle(dramas[0],r.norm('ПервыйПсевдони')));
r.rename('НовыйПсевдоним');
assert.deepEqual(query('НовыйПсевдоним'),[1]);assert.deepEqual(query('ПервыйПсевдоним'),[]);
assert(r.closeTitle(dramas[0],r.norm('НовыйПсевдони')));assert(!r.closeTitle(dramas[0],r.norm('ПервыйПсевдони')));
const first=r.posters(dramas),appended=r.posters(dramas,{initial:false});
assert.equal((first.match(/loading="eager"/g)||[]).length,2);
assert.equal((first.match(/fetchpriority="high"/g)||[]).length,2);
assert.equal((appended.match(/loading="lazy"/g)||[]).length,2);assert.doesNotMatch(appended,/fetchpriority="high"/);
let timer=0,draws=0,state={q:''};const pending=new Map(),input={value:'А',isConnected:true};
const ctx={setTimeout:f=>{pending.set(++timer,f);return timer},clearTimeout:id=>pending.delete(id),searchState:()=>state,drawList:()=>{draws++}};
const q=vm.runInNewContext(source.slice(source.indexOf('let lookupTimer=null;'),source.indexOf('function drawList(){'))+';({queueLookupDraw,cancelLookupDraw})',ctx);
q.queueLookupDraw(input);input.value='Акт';q.queueLookupDraw(input);assert.equal(pending.size,1);assert.equal(state.q,'Акт');assert.equal(draws,0);
const run=()=>{const f=[...pending.values()][0];pending.clear();f?.()};run();assert.equal(draws,1);
q.queueLookupDraw(input);state={q:''};run();assert.equal(draws,1,'stale route cannot redraw');
q.queueLookupDraw(input);input.isConnected=false;run();assert.equal(draws,1,'detached search cannot redraw');
input.isConnected=true;q.queueLookupDraw(input,true);assert.equal(draws,2,'Enter flushes current query');
q.queueLookupDraw(input);q.cancelLookupDraw();run();assert.equal(draws,2,'navigation cancels timer');
console.log('OK: actor rename exact/fuzzy search invalidates cache, initial eager cards and lazy append, latest input coalesces, Enter/navigation/detached input safe');
