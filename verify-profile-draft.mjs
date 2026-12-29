import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
const src=read('public/profile.js','utf8'),code='a'.repeat(32),other='b'.repeat(32);
const storage=new Map(),cloud=new Map();let offline=false,committedButLost=false,delayWrite=null;
const ctx={crypto:globalThis.crypto,TextEncoder,TextDecoder,Uint8Array,btoa,atob,structuredClone,console,Date,JSON,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},window:{addEventListener(){}},document:{addEventListener(){},querySelectorAll:()=>[]},setTimeout:()=>1,clearTimeout(){},serviceRequest:async(op,raw)=>{
 const {key,payload,version}=JSON.parse(raw),entry=cloud.get(key);
 if(offline)throw Error('offline');
 if(op==='profile.read')return Response.json(entry);
 if(op==='profile.write'){
  if(delayWrite)await delayWrite;
  if(version!==entry.version)return Response.json({error:'conflict'},{status:409});
  cloud.set(key,{payload,version:version+1});
  if(committedButLost)throw Error('response lost');
  return Response.json({version:version+1});
 }
 throw Error(op);
}};
const fixture=`let me={},saved=new Set(),snow=false,paused=false,earned=new Set(),ratings=[],tabState=1,dirty=false,playing=false,localKey='fixture',page='profile',viewer;const motion={matches:false},season=()=>2027,local=(k,fallback)=>fallback,$=()=>null,portraitAvailable=()=>true,restoreFrames=()=>{},applyLook=()=>{},resetDay=()=>{},paintMember=()=>{},drawList=()=>{},refreshHearts=()=>{},loadCatalog=()=>{},modal={open:false};`;
const create=()=>runInNewContext(fixture+src+`\n({accountKeys,sealProfile,openProfile,installRecoveredProfile,installProfile,profileDraftKey,readProfileDraft,queueProfile,flushProfile,reloadProfile,account:()=>account,me:()=>me,modify(){me.albumCards.push('d:7');me.unlockedFrames.push('dragon');me.coins=18;queueProfile();return account.draftFlight},modifyAgain(){me.albumCards.push('d:8');queueProfile();return account.draftFlight}})`,{...ctx});
let app=create(),acc=await app.accountKeys(code);const initial={name:'Fixture',portrait:0,me:{albumCards:[],unlockedFrames:[],coins:30},likes:[],holiday:{year:2027,earned:[]}};
const payload=await app.sealProfile(acc,initial);cloud.set(acc.key,{payload,version:4});
await app.installRecoveredProfile(acc,structuredClone(initial),4,payload);await app.modify();const journal=app.readProfileDraft(acc);assert.equal(journal.version,4);assert(!storage.get(app.profileDraftKey(acc)).includes('dragon'),'journal is encrypted');assert.notEqual(acc.draftId,acc.key);for(const [k,v] of storage){assert(!k.includes(acc.key)&&!k.includes(code),'journal key must not contain profile credentials');assert(!v.includes(acc.key)&&!v.includes(code),'journal body must not expose profile credentials')}
// Simulate full reload before the delayed write. Opening a different account must not see the draft.
app=create();let wrong=await app.accountKeys(other);await app.installRecoveredProfile(wrong,structuredClone(initial),4,payload);assert.equal(app.me().albumCards.length,0);
app=create();acc=await app.accountKeys(code);await app.installRecoveredProfile(acc,structuredClone(initial),4,payload);assert.equal(app.me().albumCards[0],'d:7');assert.equal(app.me().unlockedFrames[0],'dragon');assert.equal(app.me().coins,18);assert.equal(app.account().pending,true);
offline=true;await assert.rejects(app.flushProfile());assert(app.readProfileDraft(acc));offline=false;
// A second update during a write receives its own subsequent write; no double balance adjustment.
let release;delayWrite=new Promise(r=>release=r);const writing=app.flushProfile();await new Promise(r=>setImmediate(r));await app.modifyAgain();delayWrite=null;release();await writing;
const remote=cloud.get(acc.key),result=await app.openProfile(acc,remote.payload);assert.deepEqual([...result.me.albumCards],['d:7','d:8']);assert.equal(result.me.coins,18);assert.equal(app.readProfileDraft(acc),null);
// An acknowledged-on-server but disconnected client restores the server snapshot without false conflict.
await app.modifyAgain();committedButLost=true;await assert.rejects(app.flushProfile());committedButLost=false;
app=create();acc=await app.accountKeys(code);let r=await app.reloadProfile(acc);await app.installRecoveredProfile(acc,r.data,r.version,r.payload);assert.equal(app.account().pending,false);assert.equal(app.readProfileDraft(acc),null);
// Different revision (another device) must prompt conflict instead of replacing its state.
await app.modifyAgain();const remoteOther={...r.data,me:{...r.data.me,coins:99}};cloud.set(acc.key,{payload:await app.sealProfile(acc,remoteOther),version:r.version+1});
app=create();acc=await app.accountKeys(code);r=await app.reloadProfile(acc);await app.installRecoveredProfile(acc,r.data,r.version,r.payload);assert.equal(app.account().conflict,true);await assert.rejects(app.flushProfile());assert.equal((await app.openProfile(acc,cloud.get(acc.key).payload)).me.coins,99);
console.log('OK: encrypted pending profile journal survives reload and offline; account isolation, in-flight updates, lost acknowledgment, cross-device conflict protection');
// Exercise the real connectProfile and ensureVKCloud entry points with a synthetic VK Bridge.
let vkStorageFails=true,vkReads=0,vkWrites=0,registered=0;
const bridge={send:async(method,args)=>{
 if(method==='VKWebAppGetUserInfo')return{id:123,first_name:'Fixture VK'};
 if(method==='VKWebAppStorageGet'){vkReads++;if(vkStorageFails)throw Error('offline');return{keys:[{key:'wiki_dorama_profile_v1',value:code}]}}
 if(method==='VKWebAppStorageSet'){vkWrites++;return{result:true}}
 throw Error(method);
}};
const vkContext={...ctx,location:{hash:'',hostname:'fixture.test'},bridge,serviceRequest:async(op,raw)=>{
 if(op==='auth.vkconfirm')return Response.json({links:{vk:true,google:true}});
 if(op==='profile.register'){registered++;throw Error('must not create another profile')}
 return ctx.serviceRequest(op,raw);
}};
const vkFixture=`const key='likes',vk=bridge,init=Promise.resolve(true),trustedVKFrame=()=>true,readVKViewer=x=>x,activateViewer=(p,u)=>{vkViewer=u;localKey=key+'_'+u.id},loadSaved=()=>{},refreshHearts=()=>{},viewerName=x=>x;`;
const vkApp=runInNewContext(fixture+vkFixture.replace('refreshHearts=()=>{},','')+src+'\n'+read('public/social-auth.js','utf8')+`\n({connectProfile,ensureVKCloud,account:()=>account,viewer:()=>vkViewer,clear(){account=null},message:()=>sessionMessage})`,vkContext);
await vkApp.connectProfile();assert(vkApp.viewer(),'VK viewer remains authenticated after storage outage');assert.equal(vkApp.account(),null);
// With a bridge timeout, linking Google must not silently register a replacement account.
await assert.rejects(vkApp.ensureVKCloud());assert.equal(registered,0);assert.equal(vkWrites,0);
vkStorageFails=false;await vkApp.connectProfile();assert.equal(vkApp.account().code,code);assert.equal(vkApp.account().socialLinks.google,true);assert(vkReads>=3);
// A direct linking action also restores the existing account instead of creating one.
vkApp.clear();await vkApp.ensureVKCloud();assert.equal(vkApp.account().code,code);assert.equal(registered,0);assert.equal(vkWrites,0);
console.log('OK: VK transient storage outage preserves viewer, retries cloud profile, linking restores existing account without replacement');
