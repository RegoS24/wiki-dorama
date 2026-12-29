import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const desk=fs.readFileSync('public/desk.js','utf8'),studio=fs.readFileSync('public/studio.js','utf8');
const read=source=>source;
const coverage=vm.runInNewContext(desk.slice(desk.indexOf('function auditCatalogContext'),desk.indexOf('function testPicture'))+';({auditCatalogContext,inspectTitle})',{
 norm:s=>s.toLowerCase(),personKey:n=>'key:'+n,actorLocalPhotos:new Map([['A',{}]]),actorWikiPhotos:new Map([['B',{}]]),actorOtherPhotos:new Map(),actorAgencyPhoto:new Map(),
 privateMediaCredits:{'key:C':{}},actorIndex:new Map([['A',[0,'photo',0,'date']],['B',[0,'',0,'date']],['C',[0,'',0,'date']]]),
 privatePosterCredits:{2:{}},publisherPosters:{},storedArt:id=>id===3?'local':'',castOf:d=>d.cast.split(', '),uniq:v=>[...new Set(v)],epKey:v=>v.episode,videoSource(){},episodeLabel:()=>'',available:()=>true
});
const entries=[
 {id:1,title:'One',year:2025,imdb:'same',cast:'A, B, C, D',photos:{},plot:'Confirmed',plotAvailable:true,poster:'https://source.example/a',count:3,videos:[{episode:1}]},
 {id:2,title:'Two',year:2025,imdb:'same',cast:'D',photos:{D:'hash'},plot:'',plotAvailable:false,count:0},
 {id:3,title:'Three',year:2026,cast:'A',plot:'Confirmed',plotAvailable:true,count:1,videos:[{episode:1}]}
];
const context=coverage.auditCatalogContext(entries);
const first=coverage.inspectTitle(entries[0],context);assert(first.some(x=>x.includes('дубликат')&&x.includes('2')));assert(!first.some(x=>x.includes('источника фото')));assert(first.some(x=>x.includes('серий · 1 из 3')));
const second=coverage.inspectTitle(entries[1],context);assert(second.some(x=>x.includes('описания')));assert(second.some(x=>x.includes('число серий')));assert(!second.some(x=>x.includes('постера')));
assert.equal(coverage.inspectTitle(entries[2],context).length,0);
const missing=coverage.inspectTitle({id:4,title:'Missing',cast:'E',count:0,plotAvailable:false},context);assert(missing.some(x=>x.includes('источника постера')));assert(missing.some(x=>x.includes('источника фото · E')));
let markup='',confirmed='',restored=null,loaded=0;
const button={dataset:{revision:'0'},disabled:false};
const box={isConnected:true,innerHTML:'',querySelectorAll:()=>[button]};
const log={id:1,current:2,canRestore:true,revisions:[{rev:2,stamp:Date.now(),title:'One',cover:'a'.repeat(64)+'.webp'},{rev:1,stamp:0,title:'Old'},{rev:0,base:true}]};
const {titleHistory}=vm.runInNewContext(studio.slice(studio.indexOf('async function titleHistory'),studio.indexOf('function settingsForm'))+';({titleHistory})',{
 editor:true,movie:()=>entries[0],show:v=>markup=v,titleBar:s=>s,esc:v=>String(v),cancelBtn:'Cancel',mediaURL:v=>'https://test.example/media/'+v,$:()=>box,
 rpc:async(op,fields)=>{if(op==='catalog.history')return log;assert.equal(op,'catalog.restore');restored=fields},loadCatalog:async()=>loaded++,
 askFirst:async s=>{confirmed=s;return true},message(){},Date
});
await titleHistory(1);assert.match(markup,/История изменений/);assert.match(box.innerHTML,/Версия 2 · текущая/);assert.match(box.innerHTML,/Сохранённая обложка/);assert.match(box.innerHTML,/data-revision="0"/);
await button.onclick();assert.match(confirmed,/для всех зрителей/);assert.equal(restored.id,1);assert.equal(restored.rev,2);assert.equal(restored.target,0);assert.equal(loaded,1);
log.canRestore=false;await titleHistory(1);assert.doesNotMatch(box.innerHTML,/data-revision=/);
assert.match(studio,/data-title-history/);assert.match(studio,/if\(a\.titleHistory\)titleHistory/);
console.log('OK: source-aware catalogue audit, duplicate detection, shared cast photos, missing metadata, protected history controls and confirmed forward revision restore');
