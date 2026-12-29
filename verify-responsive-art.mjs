import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import vm from 'node:vm';
const source=read('public/holiday.js','utf8');
// Exercise the real carousel markup and selection without starting app/account services.
const code=source.slice(source.indexOf('const cards='),source.indexOf('function playButton'));
const timers=[],controls=new Map();let slides=[];
const context={matchMedia:()=>({matches:false}),account:null,page:'home',modal:{open:false},localStorage:{getItem:()=>null},localKey:'test',movie:id=>null,festival:()=>true,icon:()=>'',esc:s=>String(s),clearTimeout:()=>{},clearInterval:()=>{},setTimeout:(fn,delay)=>{timers.push({fn,delay});return timers.length},document:{hidden:false,querySelectorAll:()=>slides},$:selector=>selector==='.hero'?{querySelectorAll:()=>slides,getBoundingClientRect:()=>({bottom:600})}:controls.get(selector)};
const app=vm.runInNewContext(code+`\n;({render:holidayHome,step:changeCard,art:loadHeroArt,schedule,get current(){return current},set current(i){current=i}})`,context);
const hero=()=>Array.from(app.render().matchAll(/<img class="keyArt"[^>]+>/g),m=>m[0]);
app.current=2;const imgs=hero();assert.equal(imgs.length,4);assert.equal(imgs.filter(x=>/ fetchpriority="high" src=/.test(x)).length,1);assert.match(imgs[2],/fetchpriority="high" src=/);assert.ok(imgs.every((x,i)=>i===2?!x.includes('data-hero-src'):x.includes('data-hero-src')&&!/ src=/.test(x)));assert.match(app.render(),/<picture><source media="\(min-width:691px\)" srcset=/);
slides=imgs.map((x,i)=>({img:{dataset:i===2?{}:{heroSrc:'asset'+i},src:i===2?'asset2':'',fetchPriority:i===2?'high':'low'},querySelector:()=>null,setAttribute(k,v){this.hidden=v}}));for(let i=0;i<slides.length;i++){slides[i].querySelector=()=>slides[i].img;controls.set('[data-index="'+i+'"]',{setAttribute(k,v){this.pressed=v}})}
app.schedule();timers.findLast(t=>t.delay===1500).fn();assert.equal(slides[3].img.src,'asset3');assert.equal(slides[3].img.fetchPriority,'low');assert.equal(slides[0].img.src,'');app.step(0);assert.equal(slides[0].img.src,'asset0');assert.equal(slides[0].img.fetchPriority,'high');assert.equal(slides[2].img.fetchPriority,'low');assert.equal(slides[0].inert,false);assert.equal(slides[2].inert,true);assert.equal(app.current,0);assert.equal(controls.get('[data-index="0"]').pressed,true);
const css=read('public/holiday.css','utf8');assert.match(css,/@supports \(height:1cqh\)/);assert.match(css,/animation-name:driftComposited/);assert.match(css,/@keyframes driftComposited\{[^\n]*translate3d\(0,110cqh,0\)/);assert.match(css,/\(max-width:690px\)\{\.hero \.controls \[data-index\] picture\{display:none\}\}/);assert.match(css,/@keyframes drift\{/);
console.log('OK: active slide priority, zero inactive image src on first render, desktop-only thumbnail sources, next slide warmup, manual navigation, composited snowfall with fallback.');
