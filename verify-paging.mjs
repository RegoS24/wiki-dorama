import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';import assert from 'node:assert/strict';
const src=readFileSync('public/discover.js','utf8'),part=src.slice(src.indexOf('const listBatch=36;'),src.indexOf('function drawList(){'));
let focused=null,refresh=0,observers=[];let pos=1000;let items=Array.from({length:79},(_,i)=>i+1);
const makeCard=id=>({id,querySelector:()=>({focus:()=>{focused=id}})});
const grid={isConnected:true,children:items.slice(0,36).map(makeCard),append(...cs){this.children.push(...cs)}};
const button={isConnected:true,textContent:'',getBoundingClientRect:()=>({top:pos,bottom:pos+50}),remove(){this.isConnected=false}};
const status={textContent:''},area={querySelector:s=>s==='#more'?button:s==='.grid'?grid:status};
class IO{constructor(fn,options){this.fn=fn;this.options=options;observers.push(this)}observe(){this.connected=true}disconnect(){this.connected=false}trigger(){this.fn([{target:button,isIntersecting:true}])}}
const doc={activeElement:null,documentElement:{clientHeight:900},createElement(){const t={content:{querySelector(){return {children:t.ids.map(makeCard)}}}};Object.defineProperty(t,'innerHTML',{set:s=>{t.ids=JSON.parse(s)}});return t}};
const ctx={document:doc,window:{innerHeight:900},IntersectionObserver:IO,posters:a=>JSON.stringify(a),refreshHearts:()=>refresh++};const f=runInNewContext(part+'\n;({resetListLoader,bindListLoader,size:()=>listSize})',ctx);
f.bindListLoader(area,items);assert.equal(grid.children.length,36);observers[0].trigger();assert.equal(grid.children.length,72);pos=2000;observers[0].trigger();assert.equal(grid.children.length,72);pos=1000;doc.activeElement=button;button.onclick();assert.equal(grid.children.length,79);assert.equal(focused,73);assert.equal(new Set(grid.children.map(x=>x.id)).size,79);assert.equal(status.textContent,'Показано 79 из 79');assert.equal(button.isConnected,false);f.resetListLoader();observers[0].trigger();assert.equal(grid.children.length,79);assert.equal(refresh,2);
console.log('OK: automatic 36-card batch append, stale geometry ignored, manual fallback, final partial batch, preserved focus, no duplicates');
