import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const js=fs.readFileSync('public/recovery.js','utf8'),code=js.slice(js.indexOf('function refreshSharedImages'));
const listeners={},root={scrollTop:0},modal={open:false,dataset:{}},body={append(){}},doc={documentElement:{dataset:{}},scrollingElement:root,body,baseURI:'https://wikidorama.online/public/',querySelectorAll:()=>[],addEventListener:(k,fn)=>listeners[k]=fn,createElement:()=>({dataset:{},style:{setProperty(){}},querySelector:()=>({textContent:''}),setAttribute(){},remove(){}})};
let reads=0,photos=0,prevented=0;
const ctx={document:doc,window:{scrollY:0},modal,localEdition:false,fileEdition:false,startupHydrating:false,playing:null,clearTimeout(){},setTimeout(){},getComputedStyle:n=>({overflowY:n.overflowY||'visible'}),loadCatalog:async()=>{reads++;return true},retryPosters:()=>photos++,URL};
const e=vm.runInNewContext(code+'\n;({installPullRefresh,pullRefreshStep,refreshSharedImages})',ctx);
assert.equal(e.pullRefreshStep(0,120,true).ready,true);
assert.equal(e.pullRefreshStep(0,60,true).ready,false);
assert.equal(e.pullRefreshStep(150,90,true).cancel,true);
assert.equal(e.pullRefreshStep(0,120,false).cancel,true);
e.installPullRefresh();assert.equal(doc.documentElement.dataset.pullRefresh,'1');
// The listener must only subscribe to touch input, never mouse/wheel/pointer input.
assert.deepEqual(Object.keys(listeners).sort(),['touchcancel','touchend','touchmove','touchstart']);
const targetFor=(selectors=[],parent=body)=>({closest:s=>selectors.some(x=>s.split(',').includes(x))?{}:null,parentElement:parent});
const target=targetFor(),hero=targetFor(['.hero']),rail=targetFor(['.rail']),form=targetFor(['input']),video=targetFor(['video']);
const touch=(x,y,target=targetFor(),touchCount=1)=>({touches:Array.from({length:touchCount},()=>({clientX:x,clientY:y})),target,cancelable:true,preventDefault(){prevented++}});
const gesture=(endX,endY,startTarget=target)=>{listeners.touchstart(touch(10,30,startTarget));listeners.touchmove(touch(endX,endY,startTarget));listeners.touchend()};
const settled=()=>new Promise(r=>setImmediate(r));
gesture(10,70);assert.equal(reads,0);
ctx.window.scrollY=16;gesture(10,200);assert.equal(reads,0);ctx.window.scrollY=0;
gesture(190,100);assert.equal(reads,0);
gesture(10,190);assert.equal(reads,1);gesture(10,190);assert.equal(reads,1);await settled();assert.equal(photos,1);
// Homepage carousel: a vertical pull refreshes, a horizontal swipe remains available to holiday.js.
let prevPrevented=prevented;gesture(190,65,hero);assert.equal(reads,1);assert.equal(prevented,prevPrevented);
prevPrevented=prevented;gesture(28,190,hero);assert.equal(reads,2);assert.ok(prevented>prevPrevented);await settled();assert.equal(photos,2);
// A horizontal swipe that later moves down must not accidentally refresh.
prevPrevented=prevented;listeners.touchstart(touch(10,30,hero));listeners.touchmove(touch(80,45,hero));listeners.touchmove(touch(85,240,hero));listeners.touchend();assert.equal(reads,2);assert.equal(prevented,prevPrevented);
// Preserve top-only behavior even if scrolling starts after touchstart.
ctx.window.scrollY=8;gesture(10,200,hero);assert.equal(reads,2);ctx.window.scrollY=0;
listeners.touchstart(touch(10,30,hero));ctx.window.scrollY=10;listeners.touchmove(touch(10,200,hero));listeners.touchend();assert.equal(reads,2);ctx.window.scrollY=0;
// Native horizontal rails, form inputs, video, nested scroll containers and active playback are untouched.
const scrollBox={overflowY:'auto',scrollHeight:300,clientHeight:100,parentElement:body};
prevPrevented=prevented;for(const t of [rail,form,video,targetFor([],scrollBox)])gesture(10,190,t);assert.equal(reads,2);assert.equal(prevented,prevPrevented);
ctx.playing={};gesture(10,190,hero);assert.equal(reads,2);ctx.playing=null;
// Cancel and multi-touch do not trigger refresh.
listeners.touchstart(touch(10,30,hero));listeners.touchmove(touch(10,190,hero));listeners.touchcancel();listeners.touchend();assert.equal(reads,2);
listeners.touchstart(touch(10,30,hero));listeners.touchmove(touch(10,190,hero,2));listeners.touchend();assert.equal(reads,2);
console.log('OK: home carousel vertical pull, horizontal swipe preserved, top-only, touch-only, protected form/rail/playback, duplicate suppression, cancellation, no page reload');
