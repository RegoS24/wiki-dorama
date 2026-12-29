import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
const baseCommit=process.argv[2]||'72a83a04d80269ddb871c43e15c2519bcacc1c03';
const read=n=>fs.readFileSync('public/'+n,'utf8');
const old=n=>execFileSync('git',['show',baseCommit+':public/'+n],{encoding:'utf8',maxBuffer:10_000_000});
const common=[read('catalog.js'),...fs.readdirSync('public').filter(n=>/^atlas\d+\.js$/.test(n)).sort().map(read),read('plot-data.js'),read('library.js')].join('\n');
const getCode=(which)=>{const s=which==='before'?old:read,club=s('club.js');return common+'\n'+s('discover.js').replace('const collections=buildCollectionIndex(dramas);','const collectionStart=performance.now();const collections=buildCollectionIndex(dramas);const collectionMs=performance.now()-collectionStart;')+'\n'+club.slice(club.indexOf('function nearWord('),club.indexOf('let trackMusic;'))+'\n;({dramas,baseState,filterTitles,buildCollectionIndex,collections,collectionMs,actorIndex,sourceTitles})'};
const code={before:getCode('before'),after:getCode('after')};
const context=()=>({URL,performance,document:{addEventListener(){}},window:{addEventListener(){}},ratings:[{title:1,average:4.7,n:12},{title:2,average:4.5,n:4}],castOf:d=>d.cast.split(', ').filter(Boolean),airState:d=>d.air||'done',moods:{}});
const load=which=>vm.runInNewContext(code[which],context());
const ms=(fn)=>{const t=performance.now(),data=fn();return {ms:performance.now()-t,data}};
const resultIds=d=>({ids:Array.from(d,v=>v.id),approx:!!d.approx});
const query=(f,a)=>a.filterTitles({...a.baseState(),...f},a.dramas,new Set([1,5,12,59]));
const queries=[{q:'Ли Мин Хо'},{q:'Аварийная посадка'},{q:'Goblin Guardian'},{q:'Демон'},{q:'Ким Со Хён'},{q:'사랑'},{q:'любовь'},{q:'романтческий'},{q:'zzzzzzzzzzzzzz'},{q:'л',sort:'az'},{q:'любовь',countries:['Китай'],genres:['Романтика'],exclude:['Боевик']},{q:'',sort:'rating',rating:'4'},{q:'',sort:'new',from:'2025'},{q:'',liked:true}];
const before=load('before'),after=load('after');
for(const f of queries)assert.deepEqual(resultIds(query(f,before)),resultIds(query(f,after)),JSON.stringify(f));
const collectionShape=a=>JSON.parse(JSON.stringify(a));
assert.deepEqual(collectionShape(before.collections),collectionShape(after.collections),'initial shelf membership/order/previews changed');
const edits=a=>a.dramas.map((d,i)=>i===0?{...d,hidden:true}:i===1?{...d,title:'Зимняя новинка',genre:'Исторический, Фэнтези',plot:'дворец и снег'}:{...d});
assert.deepEqual(collectionShape(before.buildCollectionIndex(edits(before))),collectionShape(after.buildCollectionIndex(edits(after))),'updated title shelves changed');
const oldTitle=after.dramas[1];after.dramas[1]={...oldTitle,title:'Добавленная актёрская дорама',cast:'Новое Имя',plot:'Уникальный новый сюжет'};
assert.ok(query({q:'Новое Имя'},after).some(d=>d.id===oldTitle.id),'replaced actor identity must be searchable');
assert.ok(query({q:'Уникальный новый сюжет'},after).some(d=>d.id===oldTitle.id),'new plot must be searchable');
const typed=['Л','Ли','Ли ','Ли М','Ли Ми','Ли Мин','Ли Мин ','Ли Мин Х','Ли Мин Хо'];
const samples={before:[],after:[]}, rounds=5;
for(let i=0;i<rounds;i++)for(const which of i%2?['after','before']:['before','after']){
 const a=load(which),coldActor=ms(()=>query({q:'Ли Мин Хо'},a)).ms,warmActor=ms(()=>{for(let n=0;n<12;n++)query({q:'Ли Мин Хо'},a)}).ms/12;
 const b=load(which),typing=ms(()=>{for(const q of typed)query({q},b)}).ms;
 const c=load(which),coldTitle=ms(()=>query({q:'Аварийная посадка'},c)).ms;
 const collection=ms(()=>c.buildCollectionIndex(edits(c))).ms;
 const missing=ms(()=>query({q:'zzzzzzzzzzzzzz'},c)).ms;
 samples[which].push({coldActor,warmActor,typing,coldTitle,initialCollection:a.collectionMs,collection,missing});
}
const median=x=>x.slice().sort((a,b)=>a-b)[Math.floor(x.length/2)];const metrics={};
for(const key of Object.keys(samples.before[0])){const b=median(samples.before.map(x=>x[key])),a=median(samples.after.map(x=>x[key]));metrics[key]={before_ms:+b.toFixed(2),after_ms:+a.toFixed(2),change_pct:+((a-b)/b*100).toFixed(1)}}
console.log(JSON.stringify({baseCommit,titles:before.dramas.length,rounds,semantics:'14 full-catalog filter/ordering cases, initial and updated shelf equivalence, replaced title/cast/plot search',scope:'Node/V8 VM: actual catalogue/client functions, no DOM or network, not mobile Web Vitals.',metrics,samples},null,2));
