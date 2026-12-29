import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
const games=read('public/games.js','utf8'),album=read('public/album.js','utf8'),holiday=read('public/holiday.js','utf8');
const clip=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+1));
let now=Date.parse('2026-12-29T20:59:50Z'),saves=[],timers=new Map(),seq=0,button,disc,result,html;
class TestDate extends Date{static now(){return now}}
const today=()=>new Date(now+10800000).toISOString().slice(0,10);
const ctx={Date:TestDate,Math:Object.create(Math),today,me:{date:today(),coins:0,xp:0,daily:[],gifts:[],cards:[]},modal:{open:true},motion:{matches:true},document:{baseURI:'https://example.test/public/',addEventListener(){},querySelectorAll(){return[]}},
 saveMe:()=>saves.push(JSON.parse(JSON.stringify(ctx.me))),message:()=>{},esc:String,icon:k=>k,titleBar:k=>k,
 visible:()=>[],castOf:()=>[],uniq:a=>[...new Set(a)],movie:()=>undefined,actorIndex:new Map(),actorLocalPhotos:new Map(),actorWikiPhotos:new Map(),actorOtherPhotos:new Map(),actorAgencyPhoto:new Map(),storedArt:()=>'',publisherPosters:{},personKey:n=>n,available:()=>false,achievementRows:()=>[],
 show(markup){if(button)button.isConnected=false;html=markup;button={isConnected:true,disabled:/id="album-spin"[^>]*\bdisabled\b/.test(html)};disc={style:{}};result={textContent:''}},
 $:k=>k==='#album-spin'?button:k==='.albumWheelDisc'?disc:k==='.wheelResult'?result:{textContent:''},
 setTimeout(fn,delay){const id=++seq;timers.set(id,{fn,delay});return id},clearTimeout:id=>timers.delete(id)
};
ctx.Math.random=()=>0;
const api=runInNewContext([clip(games,'const tasks=','const looks='),clip(games,'function resetDay','function foxIndex'),album,
 '({quest,resetDay,albumQuestCount,albumQuestReward,albumGiftCanOpen,albumDailyGift,albumWheel})'].join('\n'),ctx);
// One persistent grant, including partial legacy state recovery.
api.quest('gift');assert.equal(ctx.me.coins,15);assert.equal(ctx.me.xp,15);
assert.deepEqual([...ctx.me.gifts],[today()]);assert.deepEqual([...ctx.me.daily],['gift']);
assert.ok(saves.some(s=>s.coins===15&&s.gifts.includes(today())&&s.daily.includes('gift')));
api.quest('gift');assert.equal(ctx.me.coins,15);
ctx.me.daily=[];api.quest('gift');assert.equal(ctx.me.coins,15);assert.deepEqual([...ctx.me.daily],['gift']);
ctx.me.gifts=[];api.quest('gift');assert.equal(ctx.me.coins,15);assert.deepEqual([...ctx.me.gifts],[today()]);
api.quest('open');api.quest('open');assert.equal(ctx.me.coins,20);assert.equal(api.albumQuestCount(),1);
assert.ok(api.albumGiftCanOpen());ctx.me.albumGift={date:today(),key:null,pending:true};assert.ok(api.albumGiftCanOpen());
ctx.me.albumGift.pending=false;assert.ok(!api.albumGiftCanOpen());
ctx.me.albumGift={date:'2026-12-28',key:null,pending:false};assert.ok(api.albumGiftCanOpen());
ctx.me.daily=['open','like','quiz','gift'];assert.equal(api.albumQuestCount(),3);
// A mounted old-day button is not usable to claim yesterday's task count.
now+=20000;assert.equal(api.albumQuestCount(),0);assert.equal(await api.albumQuestReward(),null);
assert.equal(await api.albumDailyGift(),null);assert.ok(api.albumGiftCanOpen());
api.quest('gift');assert.equal(ctx.me.coins,35);assert.ok(ctx.me.gifts.includes(today()));
api.quest('gift');assert.equal(ctx.me.coins,35);
// Lucky wheel: midnight timer revives a used wheel and stale unused controls cannot consume tomorrow's chance twice.
api.albumWheel('luck');const old=button;const prevDay=today();assert.equal(old.disabled,false);
assert.doesNotMatch(html,/>Карточка<b>12,5%/,'full album substitutes the actual 25-snowflake fallback');
const rollover=[...timers.values()].find(t=>t.delay>1000);assert.ok(rollover&&rollover.delay<=86400150);
now=Date.parse(prevDay+'T21:00:00Z')+300;await old.onclick();assert.notEqual(button,old);
const before=ctx.me.coins;await button.onclick();assert.equal(ctx.me.coins,before+5);assert.equal(ctx.me.spun,true);
await button.onclick();assert.equal(ctx.me.coins,before+5);
api.albumWheel('luck');assert.equal(button.disabled,true);
const disabledButton=button,dailyTimer=[...timers.values()].find(t=>t.delay>1000);assert.ok(dailyTimer);
now=Date.parse(today()+'T21:00:00Z')+300;dailyTimer.fn();
assert.notEqual(button,disabledButton);assert.equal(button.disabled,false);assert.equal(ctx.me.spun,false);
assert.equal(ctx.me.coins,before+5);assert.equal(ctx.me.xp,before+5);
assert.match(games,/day!==today\(\)\|\|!albumGiftCanOpen\(\)/);
assert.doesNotMatch(clip(holiday,'function present','const forecasts='),/me\.gifts\.push/);
console.log('OK: Moscow-day rollover, no repeated gift grant (including half-saved state), real same-day quest count, failed gift retry, full-album fallback, free-wheel expiry and single-spin enforcement');
