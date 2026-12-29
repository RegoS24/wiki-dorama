import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
const js=n=>read('public/'+n+'.js','utf8');
const profile=js('profile').slice(js('profile').indexOf('const portraits='),js('profile').indexOf('const profileEncoder='));
const output=[],toasts=[];
const app=runInNewContext([js('frames'),profile,`
let account=null,devicePerson=null,loginBusy=false,me={history:{},finished:[],xp:0,stars:[],seconds:0},saved=new Set(),stored=null,edited=null,out='';
const esc=x=>String(x),icon=x=>x,level=()=>1+Math.floor(me.xp/50),earned=new Set(),modal={close(){}};
function profileName(){return account?.name||devicePerson?.name||'Гость'}
function connection(){return null}
function message(x){toasts.push(x)}
function persist(k,v){stored=structuredClone(v);return true}
function saveMe(){unlockAvatars(false);return true}
function viewerSettings(part,id){edited=id}
function updateViewer(){}
function titleBar(x){return x}
function show(x){out=x}
;({portraitAvailable,availablePortraitChoices,unlockAvatars,avatarGallery,avatarDialog,wearPortrait,framedAvatar,portraits,avatarCollection,
 me:()=>me,saved:()=>saved,chosen:()=>chosenPortrait(),stored:()=>stored,edited:()=>edited,out:()=>out,
 localProfile(){devicePerson={name:'Тест',portrait:1}},
 cloud(){account={name:'Облако',portrait:1};devicePerson=null;me={history:{},finished:[],xp:0,stars:[],seconds:0};saved.clear()},
 restore(snapshot,portrait){me=structuredClone(snapshot);account={name:'Облако',portrait}},
 account:()=>account})
`].join('\n'),{document:{addEventListener(){}},window:{addEventListener(){}},queueMicrotask,structuredClone,toasts});
assert.equal(app.portraits.length,18);
assert.equal(app.avatarCollection.length,12);
assert.equal(app.availablePortraitChoices().length,10);
for(let id=0;id<18;id++)assert.equal(app.portraitAvailable(id),id<10);
assert.equal((app.avatarGallery().match(/data-try-avatar="/g)||[]).length,12);
assert.equal((app.avatarGallery().match(/class="avatarCollectionGrid frameUnifiedGrid"/g)||[]).length,3);
assert.equal((app.avatarGallery().match(/class="avatarCollectCard frameCard frameUnifiedCard"/g)||[]).length,12);
assert.equal((app.avatarGallery().match(/class="frameUnifiedArt"/g)||[]).length,12);
assert.equal(app.wearPortrait(14),false);assert.equal(app.wearPortrait(6),false);assert.equal(app.edited(),6);
app.localProfile();assert.ok(app.wearPortrait(6));assert.equal(app.stored().portrait,6);
app.avatarDialog(14);assert.doesNotMatch(app.out(),/data-wear-avatar/);assert.match(app.out(),/60/);
for(let i=1;i<=4;i++)app.saved().add(i);
assert.equal(app.unlockAvatars(false),false);
app.saved().add(5);assert.ok(app.unlockAvatars(false));assert.ok(app.wearPortrait(10));
app.me().finished=Array.from({length:14},(_,i)=>'1/1/'+i);app.me().finished.push('1/1/1');app.unlockAvatars(false);assert.equal(app.portraitAvailable(11),false);
app.me().finished.push('2/1/1');app.unlockAvatars(false);assert.ok(app.portraitAvailable(11));
app.me().stars=['a','b','c','d','e'];app.me().xp=350;app.unlockAvatars(false);assert.ok(app.portraitAvailable(12));assert.ok(app.portraitAvailable(13));
app.me().history=Object.fromEntries(Array.from({length:59},(_,i)=>[i+1,{state:3}]));app.unlockAvatars(false);assert.equal(app.portraitAvailable(14),false);
app.me().history[60]={state:3};app.unlockAvatars(false);assert.ok(app.wearPortrait(14));
app.me().finished=Array.from({length:599},(_,i)=>'1/1/'+i);app.me().finished.push('1/1/1');app.unlockAvatars(false);assert.equal(app.portraitAvailable(15),false);
app.me().finished.push('2/1/1');app.unlockAvatars(false);assert.ok(app.portraitAvailable(15));
app.me().xp=1449;app.unlockAvatars(false);assert.equal(app.portraitAvailable(16),false);app.me().xp=1450;app.unlockAvatars(false);assert.ok(app.portraitAvailable(16));
app.me().seconds=647999;app.unlockAvatars(false);assert.equal(app.portraitAvailable(17),false);app.me().seconds=648000;app.unlockAvatars(false);assert.ok(app.portraitAvailable(17));
app.me().history={};app.me().finished=[];app.me().stars=[];app.me().xp=0;app.me().seconds=0;app.saved().clear();assert.ok(app.portraitAvailable(17));
const snapshot=structuredClone(app.me());app.cloud();assert.equal(app.portraitAvailable(17),false);app.restore(snapshot,14);assert.ok(app.wearPortrait(17));assert.equal(app.account().portrait,17);
const html=app.framedAvatar('<img src="'+app.portraits[17]+'">',11);
assert.match(html,/data-avatar-motion="17"/);assert.match(html,/premiumMotion/);assert.doesNotMatch(html,/<canvas/);
for(let id=0;id<14;id++)assert.doesNotMatch(app.framedAvatar('<img src="'+app.portraits[id]+'">',0),/avatarMotion/);
for(const a of app.avatarCollection){
 const buf=read('public/'+app.portraits[a.id]);assert.equal(buf.toString('ascii',8,12),'WEBP');assert.ok(buf.length<130000);
}
for(const name of ['dragon','phoenix','dynasty','cinema']){
 const buf=read('public/assets/avatar-motion-'+name+'-refined.webp');assert.ok(buf.includes(Buffer.from('ANIM'))&&buf.includes(Buffer.from('ANMF'))&&buf.includes(Buffer.from('ALPH')));assert.ok(buf.length<2200000);
}
console.log('OK: 12 new portraits, exact unlock boundaries, duplicate-safe progress, earned permanence, local selection, cloud isolation and combined animation layers');
