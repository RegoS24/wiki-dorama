import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
const js=read('public/games.js','utf8');
const clip=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b));
const good='data:image/jpeg;base64,/9j/AAAA';
const messages=[],revoked=[];
let fail=false;
const context={
 document:{createElement:()=>({getContext:()=>({fillRect(){},drawImage(){}}),toDataURL:()=>good})},
 URL:{createObjectURL:()=> 'blob:test',revokeObjectURL:id=>revoked.push(id)},
 Image:class{naturalWidth=1200;naturalHeight=800;async decode(){}},
 TextEncoder,
};
const code=[
 `let me={history:{},finished:[],seconds:0,xp:0,coins:0,daily:[],cards:[],toys:[],gifts:[]};
 let account=null,loginBusy=false,ratings=[],stored=null,flushes=0,renders=0,saveAllowed=true,oversize=false;
 const level=()=>1+Math.floor(me.xp/50),local=()=>({}),festival=()=>true,covers=['a','b','c','winter'];
 const icon=x=>x,coverView=x=>'<preset>'+x.cover+'</preset>',profileEncoder=new TextEncoder();
 const message=x=>messages.push(x),saveMe=()=>{if(!saveAllowed)return false;unlockAchievements();stored=structuredClone(me);return true},
 drawList=()=>renders++,snapshotProfile=()=>oversize?{pad:'x'.repeat(180001)}:{me},flushProfile=async()=>flushes++;
 const profileRoute=x=>x,sectionHead=x=>x;
 `,
 clip('const milestones=','const profileNav='),
 clip('const maxCoverLength=','const profileTitles='),
 `({rows:achievementRows,awardHtml:awards,unlockAchievements,privateCoverData,personalCoverView,encodeCover,applyCustomCover,choosePresetCover,
 profile:()=>me,stored:()=>stored,save:()=>saveMe(),reload:()=>me=structuredClone(stored),renderCount:()=>renders,flushCount:()=>flushes,
 switchAccount:()=>account={name:'Test',portrait:1},setSaveAllowed:v=>saveAllowed=v,oversize:v=>oversize=v})`
].join('\n');
context.messages=messages;context.structuredClone=structuredClone;
const api=runInNewContext(code,context);
const selected=()=>api.personalCoverView(api.profile());
assert.match(selected(),/<preset>3<\/preset>/);
for(const value of ['javascript:evil','data:image/svg+xml;base64,abc','data:image/jpeg;base64,x',good+'\")',good+'A'.repeat(36000)])assert.equal(api.privateCoverData({customCover:value}),'');
const file={type:'image/png',size:1024};
await assert.rejects(api.encodeCover({type:'image/svg+xml',size:1}));
await assert.rejects(api.encodeCover({type:'image/png',size:13*1024*1024}));
assert.equal(await api.encodeCover(file),good);
assert.equal(revoked.length,1);
await api.applyCustomCover(file);
assert.equal(api.stored().customCover,good);assert.match(selected(),/data:image\/jpeg;base64/);
api.reload();assert.match(selected(),/data:image\/jpeg;base64/);
api.setSaveAllowed(false);assert.equal(api.choosePresetCover(1),false);assert.equal(api.profile().customCover,good);
api.setSaveAllowed(true);assert.equal(api.choosePresetCover(1),true);assert.equal(api.stored().customCover,'');assert.match(selected(),/<preset>1<\/preset>/);
api.switchAccount();await api.applyCustomCover(file);assert.equal(api.flushCount(),1);assert.equal(api.stored().customCover,good);
api.oversize(true);await api.applyCustomCover(file);assert.equal(api.flushCount(),1);assert.match(messages.at(-1),/почти заполнен/);
api.profile().finished=Array.from({length:25},(_,i)=>'1/1/'+i);api.profile().xp=100;api.save();
assert.ok(api.profile().unlockedAchievements.includes('marathon'));assert.ok(api.profile().unlockedAchievements.includes('viki'));assert.match(api.awardHtml(),/Марафон/);
api.profile().finished=[];api.profile().xp=0;api.save();api.reload();
assert.ok(api.rows().find(x=>x.id==='marathon').won);assert.ok(api.rows().find(x=>x.id==='viki').won);
assert.equal(api.rows().find(x=>x.id==='time').won,false);
const viewer=read('public/viewer.js','utf8'),club=read('public/club.js','utf8');
assert.match(viewer,/personalCoverView\(cover\)/);assert.match(viewer,/data.get\('cover'\)!=='custom'/);
assert.match(club,/publishCard[^\n]*cover:me.cover/);assert.doesNotMatch(club,/publishCard[^\n]*customCover/);
console.log('OK: bounded safe cover uploads, guest storage, account sync budget, private cover, preset restore, permanent achievements');
