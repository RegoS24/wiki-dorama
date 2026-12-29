import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const js=name=>readFileSync('public/'+name+'.js','utf8');
const slice=(name,a,b)=>js(name).split(a)[1].split(b)[0];
const clicks=[],messages=[];
const context={
 document:{addEventListener:(event,fn)=>{if(event==='click')clicks.push(fn)},querySelectorAll:()=>[]},
 window:{addEventListener(){}},queueMicrotask,message:t=>messages.push(t),structuredClone
};
const app=runInNewContext([
 js('cinema'),js('album'),js('games'),js('frames'),js('club'),
 'function cache(){'+slice('app','function cache(){','async function loadSaved('),
 'function installProfile('+slice('profile','function installProfile(','async function reloadProfile('),
 `let account=null,stored=null,queued=0,output='',ratings=[],dirty=false,snow,paused;
 const savedStorage={},localStorage={setItem:(k,v)=>savedStorage[k]=v},localKey='guest',page='profile';
 const modal={dataset:{},close(){}},loginBusy=false,vk=false,portraits=['fox'],season=()=>2027;
 let saved=new Set();const earned=new Set();
 const personKey=n=>n;const esc=s=>s,icon=s=>s,festival=()=>true,signedIn=()=>false;
 const local=(k,fallback)=>structuredClone(stored||fallback),persist=(k,obj)=>stored=structuredClone(obj);
 function show(t){output=t}function yearRecord(){return {done:[]}}
 function applyLook(){}function emotion(){}function paintMember(){}function queueProfile(){queued++}
 function updateViewer(){}function refreshHearts(){}function loadCatalog(){}
 ;({startProfile,installProfile,mark,saveMe,quest,cache,wearFrame,wornFrame,frameGallery,framedAvatar,
 frameDialog,output:()=>output,me:()=>me,saved:()=>saved,queued:()=>queued,
 guest(data,likes=[]){account=null;stored=data;saved=new Set(likes);earned.clear();startProfile()}})`
].join('\n'),context);
const click=dataset=>Promise.all(clicks.map(fn=>fn({target:{closest:()=>({dataset})}})));
app.guest({});
assert.equal(app.wornFrame(),0);
const allFrames=app.frameGallery();
assert.equal((allFrames.match(/class="frameGrid frameUnifiedGrid"/g)||[]).length,3);
assert.deepEqual([...allFrames.matchAll(/data-try-frame="(\d+)"/g)].map(m=>Number(m[1])),Array.from({length:12},(_,i)=>i));
assert.equal((allFrames.match(/class="frameUnifiedArt"/g)||[]).length,12);
assert.equal((allFrames.match(/data-frame-tier="base"/g)||[]).length,2);
assert.equal((allFrames.match(/data-frame-tier="level"/g)||[]).length,2);
assert.equal((allFrames.match(/data-frame-tier="quest"/g)||[]).length,4);
assert.equal((allFrames.match(/data-frame-tier="gold"/g)||[]).length,4);
assert.doesNotMatch(allFrames,/baseFrameGrid|premiumFrameSection/);
const groups=[...allFrames.matchAll(/<section class="avatarTier frameCollectionTier" data-avatar-tier="(base|quest|gold)">([\s\S]*?)<\/section>/g)];
assert.deepEqual(groups.map(g=>g[1]),['base','quest','gold']);
assert.deepEqual(groups.map(g=>[...g[2].matchAll(/data-try-frame="(\d+)"/g)].map(m=>Number(m[1]))),[[0,1,2,3],[4,5,6,7],[8,9,10,11]]);

assert.match(allFrames,/max="2" value="1"/);
assert.match(allFrames,/max="4" value="1"/);
app.frameDialog(2);assert.match(app.output(),/max="2" value="1"/);assert.doesNotMatch(app.output(),/data-wear-frame/);
assert.equal((app.output().match(/class="frameChoiceArt"/g)||[]).length,12);
assert.equal((app.output().match(/class="frameChoiceSection"/g)||[]).length,3);

for(const id of [-1,1.2,2,3,4,5,6,7,8,NaN])assert.equal(app.wearFrame(id),false);
assert.ok(app.wearFrame(1));
app.me().xp=50;assert.ok(app.wearFrame(2));assert.equal(app.wearFrame(3),false);
app.me().xp=150;assert.ok(app.wearFrame(3));
assert.equal((app.frameGallery().match(/<progress/g)||[]).length,8);
app.frameDialog(4);assert.match(app.output(),/data-quiz/);
assert.doesNotMatch(app.output(),/data-wear-frame/);
app.quest('quiz');assert.ok(app.wearFrame(4));
for(const id of [8,8,9]){app.saved().add(id);app.cache()}
assert.equal(app.wearFrame(5),false);
assert.match(app.frameGallery(),/max="3" value="2"/);
app.saved().add(10);app.cache();assert.ok(app.wearFrame(5));
await click({favActor:'Ли Мин Хо'});assert.equal(app.wearFrame(6),false);
await click({favActor:'Кон Ю'});assert.ok(app.wearFrame(6));
for(const id of [1,2,1,3,4])app.mark({id},3);
app.mark({id:5},1);assert.equal(app.wearFrame(7),false);
app.mark({id:5},3);
app.frameDialog(7);assert.match(app.output(),/data-wear-frame="7"/);
await click({wearFrame:'7'});assert.equal(app.wornFrame(),7);
app.me().stars=[];app.saved().clear();app.me().daily=[];app.mark({id:5},0);
app.startProfile();assert.equal(app.wornFrame(),7);
assert.deepEqual([...app.me().unlockedFrames],[4,5,6,7]);
assert.equal(messages.length,4);
assert.ok(app.wearFrame(0));assert.equal(app.wornFrame(),0);
app.guest({daily:['quiz'],stars:['a','a'],frame:6},[3,4,5]);
assert.deepEqual([...app.me().unlockedFrames],[4,5]);
assert.equal(app.wornFrame(),0);
app.installProfile({key:'new'},{likes:[],me:{xp:0,date:app.me().date,daily:[],history:{}}},1);
assert.equal(app.wearFrame(5),false);
app.installProfile({key:'other'},{likes:[],holiday:{year:2027,earned:['quiz']},me:{xp:0,date:app.me().date,daily:[],history:{}}},2);
assert.ok(app.wearFrame(4));assert.equal(app.queued(),2);
assert.match(app.framedAvatar('xyz',7),/data-ring="7"/);
assert.match(app.framedAvatar('xyz',99),/data-ring="0"/);
assert.doesNotMatch(app.framedAvatar('xyz',7),/data-premium/);
assert.match(app.framedAvatar('xyz',8),/data-ring="8" data-premium/);
assert.match(app.framedAvatar('xyz',8),/premiumMotion" aria-hidden="true"/);
assert.doesNotMatch(app.framedAvatar('xyz',7),/premiumMotion/);
assert.match(app.frameGallery(),/премиум-коллекция/i);
app.guest({});
for(const id of [8,9,10,11,12])assert.equal(app.wearFrame(id),false);
app.frameDialog(8);assert.match(app.output(),/max="50" value="0"/);assert.doesNotMatch(app.output(),/data-wear-frame/);
app.me().history=Object.fromEntries(Array.from({length:49},(_,i)=>[i+1,{state:3}]));
app.cache();assert.equal(app.wearFrame(8),false);
app.mark({id:50},3);assert.ok(app.wearFrame(8));
app.me().finished=Array.from({length:499},(_,i)=>'1/1/'+(i+1));
app.me().finished.push(app.me().finished[0]);app.cache();assert.equal(app.wearFrame(9),false);
app.me().finished.push('2/1/1');app.cache();assert.ok(app.wearFrame(9));
app.me().xp=1199;app.cache();assert.equal(app.wearFrame(10),false);
app.me().xp=1200;app.cache();assert.ok(app.wearFrame(10));
app.me().seconds=539999;app.cache();assert.equal(app.wearFrame(11),false);
app.me().seconds=540000;app.cache();assert.ok(app.wearFrame(11));
app.me().history={};app.me().finished=[];app.me().xp=0;app.me().seconds=0;
app.mark({id:1},0);app.startProfile();assert.equal(app.wornFrame(),11);
assert.ok([8,9,10,11].every(i=>app.me().unlockedFrames.includes(i)));
assert.match(app.frameGallery(),/GOLD/);app.frameDialog(11);assert.match(app.output(),/Снять рамку/);
app.installProfile({key:'new'},{likes:[],me:{xp:0,date:app.me().date,daily:[],history:{}}},1);
assert.equal(app.wearFrame(11),false);
console.log('OK: four individual Gold rewards, boundary checks, unique episode count, permanent unlocks and isolated accounts');
console.log('OK: frame quests, progress, legacy levels, award persistence, guest and cloud isolation, avatar and club previews');
const frameCss=readFileSync('public/frames.css','utf8');
for(const [offset,name] of ['lilac','aurora','gold','fir','ice','sakura','crown'].entries()){
 const id=offset+1;
 assert.ok(frameCss.includes('[data-ring="'+id+'"]{--ring-art:url(assets/frame-art-'+name+'.webp)}'));
 const img=readFileSync('public/assets/frame-art-'+name+'.webp');
 assert.equal(img.toString('ascii',8,12),'WEBP');
 assert.ok(img.includes(Buffer.from('ALPH'))||img.includes(Buffer.from('VP8L')),'Frame alpha missing: '+name);
 assert.ok(img.length<70000,'Frame is too large');
}
assert.doesNotMatch(frameCss,/\.framedAvatar\[data-ring="(?:1|2|3)"\]\{box-shadow/);
assert.match(frameCss,/\.framedAvatar:not\(\[data-ring="0"\]\):after/);
console.log('OK: all seven themed transparent WebP overlays; stable frame IDs and plain avatar without decoration');

for(const [offset,name] of ['dragon','phoenix','celestial','cinema'].entries()){
 const id=offset+8;
 assert.ok(frameCss.includes('[data-ring="'+id+'"]{--ring-art:url(assets/frame-royal-hd-'+name+'.webp)'));
 const img=readFileSync('public/assets/frame-royal-hd-'+name+'.webp');
 assert.equal(img.toString('ascii',8,12),'WEBP');
 assert.ok(img.includes(Buffer.from('ALPH'))||img.includes(Buffer.from('VP8L')));
 assert.ok(img.length<180000);
}
assert.match(frameCss,/\.premiumMotion\{position:absolute/);
assert.match(frameCss,/prefers-reduced-motion:reduce\)\{\.premiumMotion\{display:none!important/);
assert.doesNotMatch(app.framedAvatar('xyz',8),/<canvas/);
for(const [i,name] of ['dragon','phoenix','celestial','cinema'].entries()){
 const file='frame-motion-'+name+'.webp',buf=readFileSync('public/assets/'+file);
 assert.match(frameCss,new RegExp('--premium-motion:url\\(assets/'+file.replace('.','\\.')+'\\)'));
 assert.equal(buf.toString('ascii',8,12),'WEBP');
 assert.ok(buf.includes(Buffer.from('ANIM'))&&buf.includes(Buffer.from('ANMF')),'Missing animation '+name);
 assert.ok(buf.includes(Buffer.from('ALPH'))||buf.includes(Buffer.from('VP8L')),'Missing alpha '+name);
 assert.ok(buf.length<1600000,'Animation too large '+name);
}
assert.match(js('frames'),/IntersectionObserver/);
assert.doesNotMatch(js('frames'),/getContext|desynchronized|requestAnimationFrame/);
console.log('OK: animated WebP alpha overlays, static art always visible, no hardware canvas surface');
// Verify actual visibility logic and reduced-motion behavior without graphics hardware.
const animationSource=js('frames').slice(js('frames').indexOf('// The ornament overlays'));
let intersection,mutation,hidden=false,reduced=false;
const handlers={},motionToggles=[],elements=[];
for(let i=8;i<=11;i++)elements.push({nodeType:1,isConnected:true,active:false,toggleAttribute(k,v){assert.equal(k,'data-motion-visible');this.active=v}});
class Observer{constructor(cb){intersection=cb}observe(){}unobserve(){}}
class Mutation{constructor(cb){mutation=cb}observe(){}}
const doc={body:{nodeType:1,matches:()=>false,querySelectorAll:()=>elements},readyState:'complete',get hidden(){return hidden},addEventListener:(k,fn)=>handlers[k]=fn};
const win={IntersectionObserver:Observer,MutationObserver:Mutation,matchMedia:()=>({get matches(){return reduced},addEventListener:(_,fn)=>motionToggles.push(fn)})};
runInNewContext(animationSource,{window:win,document:doc,IntersectionObserver:Observer,MutationObserver:Mutation});
assert.ok(elements.every(e=>!e.active));intersection(elements.map(target=>({target,isIntersecting:true})));assert.ok(elements.every(e=>e.active));
reduced=true;motionToggles[0]();assert.ok(elements.every(e=>!e.active));reduced=false;motionToggles[0]();assert.ok(elements.every(e=>e.active));
hidden=true;handlers.visibilitychange();assert.ok(elements.every(e=>!e.active));hidden=false;handlers.visibilitychange();assert.ok(elements.every(e=>e.active));
intersection(elements.map(target=>({target,isIntersecting:false})));assert.ok(elements.every(e=>!e.active));
elements[0].isConnected=false;mutation([{addedNodes:[]}]);
console.log('OK: visibility-gated image playback, hidden tab and reduced motion');
