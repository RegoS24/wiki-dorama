import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const js=readFileSync('public/viewer.js','utf8');
const body=js.slice(js.indexOf('function viewerSettings('),js.indexOf("document.addEventListener('click',e=>{",js.indexOf('function viewerSettings(')));
const mock={html:'',save:0,tab:-1,preview:{outerHTML:''},error:{textContent:''},data:{face:null,frame:'0',nick:'Tester',bio:'',theme:'dark',cover:'0'},me:{frame:0,theme:'dark'},account:{portrait:0},modal:{close(){mock.closed=true}},page:'profile'};
const input={value:'0'};
const tabs=[0,1,2].map((_,i)=>({setAttribute(k,v){if(v==='true')mock.tab=i}}));
const form={querySelectorAll:s=>s==='[data-part]'?tabs:[],querySelector:s=>s.includes('miniBanner')?mock.preview:s.includes('face')?(mock.data.face===null?null:{value:mock.data.face}):s.includes('frame')?{value:mock.data.frame}:null,elements:{nick:{focus(){}}}};
const context={...mock,me:mock.me,account:mock.account,loginBusy:false,devicePerson:null,vk:false,vkViewer:null,images:[['portrait',0]],genres:['Романтика'],covers:['cover'],snow:false,paused:false,
 avatarFrames:Array.from({length:12},(_,i)=>({name:'Frame '+i})),frameAvailable:id=>Number.isInteger(id)&&id>=0&&id<2,wornFrame:()=>mock.me.frame,
 portraits:Array.from({length:18},(_,i)=>'portrait-'+i),avatarCollection:Array.from({length:12},(_,i)=>({id:i+6})),portraitAvailable:id=>Number.isInteger(id)&&id>=0&&id<11,connection:()=>null,signedIn:()=>true,accountDialog:(title,html)=>{mock.html=html},personalCoverView:()=>'',framedAvatar:(content,id=mock.me.frame)=>'<i data-ring="'+id+'">'+content+'</i>',avatarChoiceImg:(i,u,id)=>'<img src="'+u+'">',portraitLabel:()=>'',icon:s=>'<svg></svg>',profileName:()=> 'Tester',esc:s=>s,privateCoverData:()=>null,presetCoverIndex:()=>0,preferences:()=>[],festival:()=>false,viewerName:s=>s,
 $:s=>s==='#memberForm'?form:s==='.memberParts'?{children:[{},{},{}]}:mock.error,
 FormData:class{get(k){return mock.data[k]??null}getAll(){return []}has(){return false}},
 saveMe(){mock.save++},storeHoliday(){},applyLook(){},updateViewer(){},message(){},persist:()=>true};
runInNewContext(body+'\nviewerSettings();',context);
assert.equal((mock.html.match(/name="frame"/g)||[]).length,12);
assert.equal((mock.html.match(/name="frame" value="[2-9][0-9]?"\s+disabled/g)||[]).length>0,true);
assert.match(mock.html,/name="frame" value="0" checked/);
assert.equal((mock.html.match(/name="face"/g)||[]).length,12);
assert.doesNotMatch(mock.html,/name="face" value="[0-5]"/);
assert.equal((mock.html.match(/name="face" value="(?:1[1-7])"\s+disabled/g)||[]).length,7);
assert.match(mock.html,/memberAvatarChoice/);
assert.match(mock.html,/memberFrameLock/);
mock.data.frame='1';form.onchange({target:{name:'frame'}});
assert.match(mock.preview.outerHTML,/data-ring="1"/);
assert.equal(mock.me.frame,0); // draft does not change stored selection
mock.data.frame='8';form.onsubmit({preventDefault(){}});
assert.equal(mock.save,0);assert.equal(mock.me.frame,0);assert.match(mock.error.textContent,/закрыта/);
mock.data.frame='1';mock.data.face='14';form.onsubmit({preventDefault(){}});
assert.equal(mock.save,0);assert.equal(mock.account.portrait,0);assert.match(mock.error.textContent,/аватарка пока закрыта/);
mock.data.face=null;form.onsubmit({preventDefault(){}});
assert.equal(mock.me.frame,1);assert.equal(mock.save,1);assert.equal(mock.account.portrait,0);assert.ok(mock.closed);
mock.data.face='10';form.onsubmit({preventDefault(){}});
assert.equal(mock.account.portrait,10);assert.equal(mock.save,2);
assert.match(readFileSync('public/theatre.css','utf8'),/#memberForm \.saveBar\{box-shadow:none/);
console.log('OK: all 12 non-mascot avatar choices, unlock checks, legacy preservation, selected avatar saved, 12 frame choices, draft preview, locked frame rejection, shared footer shadow override.');
