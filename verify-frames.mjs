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
 js('cinema'),js('games'),js('frames'),js('club'),
 'function cache(){'+slice('app','function cache(){','async function loadSaved('),
 'function installProfile('+slice('profile','function installProfile(','async function reloadProfile('),
 `let account=null,stored=null,queued=0,output='',ratings=[],dirty=false,snow,paused;
 const savedStorage={},localStorage={setItem:(k,v)=>savedStorage[k]=v},localKey='guest',page='profile';
 const modal={dataset:{},close(){}},loginBusy=false,vk=false,portraits=['fox'],season=()=>2027;
 let saved=new Set();const earned=new Set();
 const esc=s=>s,icon=s=>s,festival=()=>true,signedIn=()=>false;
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
for(const id of [-1,1.2,2,3,4,5,6,7,8,NaN])assert.equal(app.wearFrame(id),false);
assert.ok(app.wearFrame(1));
app.me().xp=50;assert.ok(app.wearFrame(2));assert.equal(app.wearFrame(3),false);
app.me().xp=150;assert.ok(app.wearFrame(3));
assert.equal((app.frameGallery().match(/<progress/g)||[]).length,4);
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
