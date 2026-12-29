import assert from 'node:assert/strict';import fs from 'node:fs';
const read=n=>fs.readFileSync('public/'+n,'utf8');
assert.doesNotMatch(read('cinema.js'),/Календарь серий ›/);
assert.match(read('cinema.js'),/trackingCard\(d\)/);assert.match(read('app.js'),/airState\(d\)!=='live'/);
assert.match(read('index.html'),/data-track-inbox/);assert.match(read('games.js'),/Мои подписки/);
assert.match(read('app.js'),/track\.status/);assert.match(read('app.js'),/track\.set/);assert.match(read('app.js'),/track\.read/);
assert.match(read('app.js'),/Эфир по расписанию/);assert.match(read('app.js'),/Серия добавлена в каталог/);
assert.match(read('app.js'),/Не подключён сервис отправки/);assert.match(read('app.js'),/Не подключена отправка сообщений/);
console.log('OK: removed redundant movie calendar button, ongoing-only release tracking, inbox, profile settings, distinct statuses and honest external-channel state');

// Regression: a status request already in flight must not mask a completed mutation.
import vm from 'node:vm';
const src=read('app.js'),refresh=src.slice(src.indexOf('async function refreshTracking('),src.indexOf('function renderTrackingInbox('));
const controls=[];const ctx=vm.createContext({account:{key:'fixture-account'},fileEdition:false,trackingOwner:'fixture-account',trackingCache:null,trackingFlight:null,trackingLast:0,trackingSerial:0,trackCall:()=>new Promise(resolve=>controls.push(resolve)),updateTrackingUI(){},resetTracking(){throw Error('unexpected reset')}});
vm.runInContext(refresh,ctx);
const stale=vm.runInContext('refreshTracking(true)',ctx);assert.equal(controls.length,1);
const definitive=vm.runInContext('refreshTracking(true)',ctx);assert.equal(controls.length,1);
controls[0]({channels:{gmail:{enabled:true}}});await stale;await new Promise(r=>setImmediate(r));assert.equal(controls.length,2);
controls[1]({channels:{gmail:{enabled:false}}});await definitive;assert.equal(ctx.trackingCache.channels.gmail.enabled,false);
assert.match(src,/trackCall\('track.channel.vk.begin',\{launch,consent:true\}\)/);
assert.match(src,/trackCall\('track.channel.vk.confirm',\{launch,nonce,consent:true\}\)/);
console.log('OK: forced refresh waits for stale request and loads definitive state; VK consent confirmation uses nonce');
