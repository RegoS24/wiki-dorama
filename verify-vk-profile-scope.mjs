import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
const profile=read('public/profile.js','utf8'),social=read('public/social-auth.js','utf8'),editor=read('public/editor.js','utf8');
const src=profile.slice(0,profile.indexOf('const portraits='))+'\n'+social.slice(social.indexOf('async function confirmedVKStorage'),social.indexOf('async function socialLoad'))+'\n'+editor.slice(0,editor.indexOf('const ownerSite='));
const oldKey='wiki_dorama_profile_v1',newKey='wiki_dorama_profile_online_v1',a='a'.repeat(32),b='b'.repeat(32),c='c'.repeat(32);
const saved=new Map([[oldKey,a]]),requests=[];
const bridgeRequest=async(method,fields)=>{requests.push([method,fields]);if(method==='VKWebAppStorageGet')return {keys:fields.keys.map(key=>({key,value:saved.get(key)||''}))};if(method==='VKWebAppStorageSet'){saved.set(fields.key,fields.value);return {result:true}}throw Error(method)};
function make(hostname){return runInNewContext('const vkViewer={id:"123"},trustedVKFrame=()=>true;'+src+'\n;({profileSlot,newVKProfileScope,service,confirmedVKStorage})',{location:{hostname},structuredClone,bridgeRequest,document:{querySelector:()=>null}})}
for(const hostname of ['prod-app54996619-7e050601c968.pages-ac.vk-apps.ru','stage-app54996619-example.pages.vk-apps.com']){const x=make(hostname);assert.equal(x.profileSlot,newKey);assert.equal(x.service,'https://wikidorama.online')}
for(const hostname of ['regos24.github.io','wiki-dorama-cinema.buddingpanel17.chatgpt.site','prod-app54999557-example.pages.vk-apps.com','prod-app54996619-example.pages.vk-apps.com.invalid']){const x=make(hostname);assert.equal(x.profileSlot,oldKey);assert.equal(x.service,'https://wiki-dorama-cinema.buddingpanel17.chatgpt.site')}
assert.equal(make('wikidorama.online').service,'https://wikidorama.online');
const app=make('prod-app54996619-7e050601c968.pages-ac.vk-apps.ru');await app.confirmedVKStorage(b);assert.equal(saved.get(oldKey),a);assert.equal(saved.get(newKey),b);assert(requests.every(([m,p])=>m==='VKWebAppStorageSet'?p.key===newKey:p.keys.every(x=>x===newKey)));
await assert.rejects(app.confirmedVKStorage(c),/Другой профиль/);assert.equal(saved.get(newKey),b);assert.equal(saved.get(oldKey),a);
const appSource=read('public/app.js','utf8');assert.match(appSource,/const key=newVKProfileScope\?'wiki_dorama_online_likes_v1':'wiki_dorama_likes_v1'/);assert.match(profile,/newVKProfileScope\?'wiki_dorama_online_pending_v1:'/);assert.match(appSource,/appId==='54996619'&&window\.vkBridge\?\.isEmbedded/);
console.log('OK: exact VK mini-app host uses new API and isolated profile storage; legacy host unchanged; old VK slot untouched and existing new slot cannot be overwritten; bridge remains app 54996619.');
