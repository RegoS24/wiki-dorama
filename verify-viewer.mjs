// Local integration tests. No production tokens, signing keys or network.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const js=name=>readFileSync('public/'+name+'.js','utf8');
const encoder=new TextEncoder(),alg={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'};
const keys=await crypto.subtle.generateKey({...alg,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},true,['sign','verify']);
const publicKey={...await crypto.subtle.exportKey('jwk',keys.publicKey),use:'sig',kid:'local-test'};
const encode=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
const client='123456789-test.apps.googleusercontent.com',nonce='random-test-challenge';
const now=Math.floor(Date.now()/1000);
const claims={iss:'https://accounts.google.com',aud:client,sub:'119111',iat:now,exp:now+3600,nonce,name:'Сора',picture:'https://lh3.googleusercontent.com/picture'};
async function fixture(changes={},head={}){
 const input=encode({alg:'RS256',kid:publicKey.kid,...head})+'.'+encode({...claims,...changes});
 return input+'.'+Buffer.from(await crypto.subtle.sign(alg,keys.privateKey,encoder.encode(input))).toString('base64url');
}
const store=new Map([['likes_browser','[88]'],['likes_browser_cinema',JSON.stringify({history:{88:{state:1}}})],['likes_931','[5]']]);
const bridgeCalls=[];let mockBridgeInfo, mockBridgeProfile;
const ctx={
 crypto,TextEncoder,TextDecoder,URL,URLSearchParams,atob,btoa,AbortController,setTimeout,clearTimeout,
 document:{referrer:'https://vk.ru/app54996619',addEventListener(){}},window:{addEventListener(){}},
 mockBridgeSend:async(method,params)=>{bridgeCalls.push({method,params});if(method==='VKWebAppGetUserInfo')return mockBridgeInfo;if(method==='VKWebAppGetAuthToken'){assert.equal(params.scope,'');assert.equal(params.app_id,54996619);return {access_token:'test-ephemeral'}}if(method==='VKWebAppCallAPIMethod'){assert.equal(params.method,'users.get');assert.equal(params.params.user_ids,'931');assert.equal(params.params.access_token,'test-ephemeral');return {response:[mockBridgeProfile]}}throw Error('unexpected bridge')},
 location:{hostname:'regos24.github.io'},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
 fetch:async(url,opts)=>{
  assert.equal(url,'https://www.googleapis.com/oauth2/v3/certs');assert.equal(opts.credentials,'omit');
  assert.equal(opts.body,undefined);
  return Response.json({keys:[publicKey]});
 }
};
const part=(s,start,end)=>s.slice(s.indexOf(start),s.indexOf(end,s.indexOf(start)+1));
const app=runInNewContext([js('provider-config'),js('frames'),js('profile'),js('viewer'),part(js('editor'),'function local(','async function rpc('),
 part(js('app'),'function decode(','async function loadSaved('),
 `const key='likes',guestKey='likes_browser',vk={isEmbedded:()=>true,isWebView:()=>false,send:mockBridgeSend},params=new URLSearchParams('vk_user_id=931');
 const motion={matches:false},earned=new Set(),season=()=>2027,page='profile',modal={open:false,close(){}};
 const dramas=Array.from({length:100},(_,i)=>({id:i+1})),movie=id=>dramas[id-1];
 let localKey=guestKey,me={},snow,paused,conversation=[],pointer=0,matches=[],ratings=[],tabState=1;
 function $(){return null}
 function stopVideo(){}function setIdentity(){}function message(){}function refreshHearts(){}
 function loadCatalog(){}function drawList(){}function writeVKLiked(){}function startProfile(){me={history:{},...local('_cinema',{})}}
 function saveMe(){persist('_cinema',me)}
 ;({checkGoogleToken,readVKViewer,activateViewer,logoutProfile,profileName,guestLibrary,copyGuestLibrary,
   profileAvatarSources,nextProfileAvatar,requestVKPhoto,vkPhotoStatus,
   state:()=>({name:profileName(),likes:[...saved].join(),scope:localKey,history:Object.keys(me.history).join()}),
   setNick(name){devicePerson={name,portrait:1};persist('_person',devicePerson)}})`].join('\n'),ctx);
const check=t=>app.checkGoogleToken(t,nonce,client);
const google=await check(await fixture());
assert.equal(google.first_name,'Сора');assert.equal(google.photo_100,claims.picture);assert.equal(google.id.length,64);
for(const invalid of [{aud:'other'},{nonce:'wrong'},{iss:'https://invalid.example'},{exp:now-1},{iat:now+400},{azp:'other'},{sub:''}]){
 await assert.rejects(check(await fixture(invalid)));
}
await assert.rejects(check(await fixture({},{alg:'none'})));
await assert.rejects(check(await fixture({},{kid:'unknown'})));
await assert.rejects(check('bad response'));
assert.equal((await check(await fixture({picture:'https://example.com/avatar'}))).photo_100,'');
const info={id:931,first_name:'Аня',photo_100:'https://sun.userapi.com/test'};
const vk=app.readVKViewer(info);
assert.equal(vk.photo_100,info.photo_100);
const bigger='https://sun9-12.userapi.com/test200',smaller='https://sun9-12.userapi.com/test50';
const fallback=app.readVKViewer({...info,photo_200:'https://invalid.example/photo',photo_50:smaller});
assert.equal(fallback.photo_100,info.photo_100);assert.deepEqual([...fallback.photo_candidates],[info.photo_100,smaller]);
const both=app.readVKViewer({...info,photo_200:bigger,photo_50:smaller});assert.deepEqual([...both.photo_candidates],[bigger,info.photo_100,smaller]);
assert.throws(()=>app.readVKViewer({...info,id:932}));
ctx.document.referrer='https://example.com/';assert.throws(()=>app.readVKViewer(info));
app.activateViewer('vk',both);assert.equal(app.state().scope,'likes_931');
assert.deepEqual([...app.profileAvatarSources()],[bigger,info.photo_100,smaller,'assets/season-0.webp']);
const img={tagName:'IMG',dataset:{wikiAvatar:JSON.stringify([...app.profileAvatarSources()]),avatarIndex:'0'},src:bigger};
assert(app.nextProfileAvatar(img));assert.equal(img.src,info.photo_100);
assert(app.nextProfileAvatar(img));assert.equal(img.src,smaller);
assert(app.nextProfileAvatar(img));assert.equal(img.src,'assets/season-0.webp');
assert.equal(app.nextProfileAvatar(img),false);
assert.equal(app.state().likes,'5');
assert.throws(()=>app.activateViewer('google',google));app.setNick('Вика');
app.logoutProfile();assert.equal(app.state().likes,'88');assert.equal(app.profileName(),'Гость');
app.activateViewer('google',google);assert.equal(app.state().likes,'');assert.equal(app.state().history,'');
app.copyGuestLibrary();assert.equal(app.state().likes,'88');assert.equal(app.state().history,'88');
assert.equal(app.guestLibrary(),null);app.logoutProfile();assert.equal(app.state().likes,'88');
app.activateViewer('vk',vk);assert.equal(app.profileName(),'Вика');assert.equal(app.state().likes,'5');
app.logoutProfile();ctx.document.referrer='https://vk.ru/app54996619';mockBridgeInfo={id:931,first_name:'Аня'};mockBridgeProfile={...mockBridgeInfo,photo_200:bigger};
const missing=app.readVKViewer(mockBridgeInfo);assert.equal(missing.photo_status.received,0);assert.equal(missing.photo_100,'');
app.activateViewer('vk',missing);assert.match(app.vkPhotoStatus(),/не передал/);await Promise.resolve();
assert(!bridgeCalls.some(call=>call.method==='VKWebAppGetAuthToken'));
assert(await app.requestVKPhoto());assert.equal(missing.photo_100,bigger);assert.match(app.vkPhotoStatus(),/получено/);
assert(bridgeCalls.some(call=>call.method==='VKWebAppCallAPIMethod'));
assert(![...store.values()].some(s=>s.includes('test-ephemeral')));
assert(![...store.values()].some(s=>s.includes(nonce)||s.includes('eyJ')));
console.log('OK: VK context, ID match, Google audience, nonce, issuer, expiry, signature verification, isolated storage, guest transfer and sign-out');

