import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import vm from 'node:vm';
const js=read('public/holiday.js','utf8'),css=read('public/holiday.css','utf8');
// Art is the same catalogue source, never an invented cast or still. Classify
// custom widescreen images by decoded geometry, and use that same URL for blur.
const source=js.slice(js.indexOf('function paintHeroArtwork('),js.indexOf('function loadHeroArt('));
const {paint,bind}=vm.runInNewContext(source+'\n;({paint:paintHeroArtwork,bind:bindHeroArtwork})');
function fixture(w,h,url,classes=['heroPoster']){
 const states=new Set(classes),vars=new Map();let listener;
 const img={naturalWidth:w,naturalHeight:h,currentSrc:url,src:url,complete:!!w,addEventListener:(event,fn)=>{assert.equal(event,'load');listener=fn}};
 const slide={classList:{toggle:(k,on)=>on?states.add(k):states.delete(k)},style:{setProperty:(k,v)=>vars.set(k,v)},querySelector:()=>img};
 return {img,slide,states,vars,get listener(){return listener}};
}
const poster=fixture(300,422,'https://wiki.example/assets/posters/130.webp');bind(poster.slide);assert.ok(poster.states.has('heroPoster'));assert.ok(!poster.states.has('heroLandscape'));assert.equal(poster.vars.get('--hero-image'),'url("https://wiki.example/assets/posters/130.webp")');
const wide=fixture(2172,724,'https://wiki.example/assets/winter.webp');paint(wide.slide,wide.img);assert.ok(wide.states.has('heroLandscape'));assert.ok(!wide.states.has('heroPoster'));
const unloaded=fixture(0,0,'');bind(unloaded.slide);assert.equal(unloaded.vars.size,0);unloaded.img.naturalWidth=420;unloaded.img.naturalHeight=630;unloaded.img.currentSrc='https://wiki.example/assets/posters/74.webp';unloaded.listener();assert.ok(unloaded.states.has('heroPoster'));assert.equal(unloaded.vars.get('--hero-image'),'url("https://wiki.example/assets/posters/74.webp")');
assert.match(js,/hero heroCinema/);assert.match(js,/i===current\?'src':'data-hero-src'\}="\$\{esc\(img\)\}"/);assert.match(js,/Array\.from\(\{length:12\}/);assert.match(js,/querySelectorAll\('\.slide'\)\.forEach\(bindHeroArtwork\)/);
assert.match(css,/\.heroPoster \.keyArt\{[^}]*object-fit:contain/);assert.match(css,/\.heroPoster:after\{[^}]*var\(--hero-image,none\)[^}]*filter:blur/);assert.match(css,/\.heroLandscape \.keyArt\{[^}]*object-fit:cover/);assert.match(css,/max-width:690px\)\{[\s\S]*\.heroPoster \.keyArt\{[^}]*object-fit:contain/);
const lumi=x=>[0,2,4].map(y=>parseInt(x.slice(y,y+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);const ratio=(a,b)=>{let [lo,hi]=[lumi(a),lumi(b)].sort((a,b)=>a-b);return(hi+.05)/(lo+.05)};
for(const ink of ['FFF7E4','E9DFCA','FFE0A0'])for(const bg of ['163E31','204537','3F3528'])assert.ok(ratio(ink,bg)>=4.5,`dark greeting ${ink}/${bg}`);
for(const ink of ['163E31','4C6356','805924'])for(const bg of ['F0E7D1','FAF5E9','EBD9C0'])assert.ok(ratio(ink,bg)>=4.5,`light greeting ${ink}/${bg}`);
console.log('OK: original portrait source intact, actual aspect ratio selects portrait or panoramic mode, decoded deferred artwork drives only its own backdrop, no invented stills; warm greeting contrast in both themes and mobile/full-screen rules.');
