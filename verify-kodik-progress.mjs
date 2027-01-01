import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const js=fs.readFileSync('public/play.js','utf8'),begin=js.indexOf(' let last=null,stamp=0,'),end=js.indexOf('\n}',js.indexOf('session.off=',begin));assert.ok(begin>0&&end>begin);
const origin='https://kodikplayer.com',source={},session={frame:{contentWindow:source}},v={url:origin+'/seria/1/test123/720p',season:1,episode:1,voice:'Test'},v2={...v,url:origin+'/seria/2/test456/720p',episode:2};
let receive,now=0,finished=0,marks=[],state={time:0,url:v.url},actualVisits=0;
const ctx={URL,Number,Math,performance:{now:()=>now},window:{addEventListener(k,f){assert.equal(k,'message');receive=f},removeEventListener(k,f){assert.equal(f,receive);receive=null}},playing:session,session,frame:session.frame,src:{embed:v.url,kodik:true},d:{id:5,videos:[v,v2]},v,me:{marks:{}},episodes:d=>d.videos,videoSource:()=>({kodik:true}),resumeAt:()=>0,mark:(d,s,vid,t)=>{marks.push([vid.episode,t]);state={time:t,url:vid.url}},progress:()=>state,rpc:()=>{actualVisits++;return Promise.resolve()},preferVoice:()=>{},watchSeconds:()=>{},epKey:v=>v.season+':'+v.episode,finish:()=>finished++,$:()=>({textContent:''}),clock:String};
vm.runInNewContext(js.slice(begin,end),ctx);
const msg=(key,value,o=origin,s=source)=>{now+=1000;receive({origin:o,source:s,data:{key,value}})};
msg('kodik_player_video_ended');assert.equal(finished,0);
msg('kodik_player_time_update',5,'https://not-kodik.example');assert.equal(marks.length,0);
msg('kodik_player_time_update',5,origin,{});assert.equal(marks.length,0);
msg('kodik_player_video_started');msg('kodik_player_duration_update',120);msg('kodik_player_time_update',21);assert.deepEqual(marks.at(-1),[1,21]);msg('kodik_player_seek',{time:78});assert.deepEqual(marks.at(-1),[1,78]);
msg('kodik_player_current_episode',{season:1,episode:99,translation:{title:'Unknown'}});msg('kodik_player_time_update',80);assert.deepEqual(marks.at(-1),[1,78]);msg('kodik_player_video_ended');assert.equal(finished,0);
msg('kodik_player_current_episode',{season:1,episode:2,translation:{title:'Test'}});msg('kodik_player_video_started');msg('kodik_player_time_update',12);assert.deepEqual(marks.at(-1),[2,12]);msg('kodik_player_video_ended');msg('kodik_player_video_ended');assert.equal(finished,1);assert.equal(actualVisits,2);
session.off();assert.equal(receive,null);console.log('OK: official Kodik event contract, strict origin/source, resume updates, safe episode matching, duplicate end ignored, listener removed');

// A full-series iframe has no known episode until a verified provider event.
const full={url:origin+'/serial/1/fixture123',season:1,episode:1,voice:'Выбор в плеере',track:'dub'};
let fullReceive,fullMarks=[],fullFinished=0;const profile={marks:{},finished:[]},fullSession={frame:{contentWindow:source}};
const ctx2={...ctx,session:fullSession,playing:fullSession,frame:fullSession.frame,src:{embed:full.url,kodik:true},d:{id:5,count:16,videos:[full],title:'Fixture'},v:full,me:profile,window:{addEventListener(k,f){fullReceive=f},removeEventListener(){}},mark:(d,s,vid,t)=>fullMarks.push([vid.episode,t]),progress:()=>({time:0,url:full.url}),rememberEpisode:()=>{},uniq:x=>[...new Set(x)],quest:()=>{},finish:()=>fullFinished++};
vm.runInNewContext(js.slice(begin,end),ctx2);
const fullMsg=(key,value)=>fullReceive({origin,source,data:{key,value}});
fullMsg('kodik_player_video_started');fullMsg('kodik_player_time_update',20);assert.equal(fullMarks.length,0);
fullMsg('kodik_player_current_episode',{season:1,episode:5,translation:{title:'Fixture Studio',type:'voice'}});
fullMsg('kodik_player_video_started');fullMsg('kodik_player_duration_update',120);fullMsg('kodik_player_time_update',41);
assert.deepEqual(fullMarks.at(-1),[5,41]);
fullMsg('kodik_player_video_ended');assert.equal(fullFinished,0);assert.ok(profile.finished.includes('5/1/5'));
console.log('OK: whole-series embed tracks only verified actual episode, does not count an invented first episode or restart provider playback.');
