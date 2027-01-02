import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
const src=read('public/cinema.js','utf8'),css=read('public/discovery-refresh.css','utf8');
const start=src.indexOf('function kodikSeriesSource('),end=src.indexOf('async function playVideo(',start);
const context={URL,videoSource:v=>({kodik:true,url:v}),resumeAt:()=>42,clock:s=>'0:'+s,esc:v=>String(v).replaceAll('<','&lt;').replaceAll('>','&gt;'),icon:()=>'<svg></svg>'};
const render=runInNewContext(src.slice(start,end)+';cinemaReadyMarkup',context);
const html=render({title:'<Фильм>'},{name:'Серия 1',voice:'<Русский>',episode:1,url:'https://kodikplayer.com/seria/1/fixture123'});
assert.match(html,/data-cinema-play/);assert.match(html,/Продолжить с 0:42/);assert.match(html,/&lt;Фильм&gt;/);assert.match(html,/&lt;Русский&gt;/);assert.doesNotMatch(html,/<iframe|<video/);
const whole=render({title:'Тест'},{name:'Серия 1',voice:'Выбор в плеере',episode:1,url:'https://kodikplayer.com/serial/1/fixture123'});
assert.match(whole,/Плеер Kodik/);assert.doesNotMatch(whole,/Серия 1|0:42/);
const studio=read('public/studio.js','utf8');
const row=runInNewContext(studio.slice(studio.indexOf('function kodikRow('),studio.indexOf('function episodeForm('))+';kodikRow',{...context,kodikSeriesSource:v=>v.url.includes('/serial/'),field:(key,title,value)=>'<input name="'+key+'" value="'+value+'">',removeRow:'<button data-cut>Удалить</button>'});
const rowHtml=row({url:'https://kodikplayer.com/serial/1/fixture123',season:1,episode:1});
assert.match(rowHtml,/Плеер Kodik/);assert.doesNotMatch(rowHtml,/Подпись|Серия 1/);assert.match(rowHtml,/type="hidden" name="episode"/);
assert.match(studio,/Добавить плеер/);assert.match(studio,/Подтянуть серии и озвучки из API/);assert.match(studio,/if\(kodikInput\(\).value.trim\(\)\)addKodik\(\)/);

assert.match(src,/host\.querySelector\('\[data-cinema-play\]'\)\.onclick=play/);
assert.match(src,/class="cinemaLive"/);assert.match(src,/id="wikiPlayerFull"/);assert.match(src,/setupPlayerTools\(d,v,src,session,start\)/);
assert.match(css,/cinemaReadyStage[^}]*aspect-ratio:16\/9/);assert.match(css,/cinemaLive #screen iframe[^}]*aspect-ratio:16\/9/);
assert.doesNotMatch(css,/cinemaLive #screen iframe[^}]*pointer-events:none/);
console.log('OK: real available player keeps one themed shell, safe source and actual resume state, functioning start and fullscreen, native iframe controls exposed.');
// A full-title source or single episode uses only the framed provider iframe.
const beginDirect=src.indexOf('function renderKodikSeries('),endDirect=src.indexOf('function renderEpisodes(',beginDirect);
let observedPlain=false;const frame={title:'',src:''},host={dataset:{},innerHTML:'',querySelector:()=>frame};
const direct=runInNewContext(src.slice(beginDirect,endDirect)+';renderKodikSeries',{URL,videoSource:url=>({kodik:true,embed:url}),stopVideo(){},playing:null,setupPlayerTools(d,v,s,session,start,plain){observedPlain=plain;assert.equal(start,0);assert.equal(session.frame,frame)}});
const fixture={url:'https://kodikplayer.com/serial/123/fixture123',season:1,episode:1};direct({title:'Fixture'},[fixture],null,host);assert.match(host.innerHTML,/class="kodikFrame"/);assert.match(host.innerHTML,/<iframe/);assert.doesNotMatch(host.innerHTML,/<button|<select|autoplay|data-cinema-play/);assert.equal(frame.src,fixture.url);assert.equal(observedPlain,true);assert.match(css,/kodikFrame\{[^}]*border:1px solid var\(--stroke\)/);
console.log('OK: full-title Kodik iframe has only a gold frame, no external controls or autoplay, safe tracking in background.');

const drama2019='https://kodikplayer.com/serial/24058/f1c8e07c4632f9302be450514767a0fb/720p';
const incorrectAnime='https://kodikplayer.com/serial/74740/a254a197a57ca98584c72eec34a12ee5/720p';
for(const url of [drama2019,incorrectAnime]){
 const v={url,season:1,episode:1};direct({id:3515,title:'Левша Эрэн'},[v],null,host);
 assert.equal(frame.src,drama2019+'?only_translations=993,869');
 direct({id:999,title:'Other drama'},[v],null,host);assert.equal(frame.src,url);
}
console.log('OK: only verified 2019 Eren translations, stale wrong player replaced, other title and normal controls untouched.');


// The provider owns fullscreen; ordinary gold framing must not limit the fullscreen viewport.
assert.match(src, /<iframe[^>]+allowfullscreen[^>]+fullscreen; picture-in-picture/);
assert.match(css, /kodikFrame iframe:is\(:fullscreen, :-webkit-full-screen\)/);
const fullRule=css.match(/kodikFrame iframe:is\(:fullscreen, :-webkit-full-screen\),\s*html[^\{]+\{([^}]+)\}/)?.[1];
assert.ok(fullRule);
for(const declaration of ['width:100%!important','height:100%!important','aspect-ratio:auto!important','max-width:none!important','max-height:none!important','border-radius:0!important'])assert.ok(fullRule.includes(declaration));
assert.match(css,/kodikFrame iframe\{[^}]*aspect-ratio:16\/9/);
console.log('OK: native fullscreen expands the iframe to the available viewport; the normal 16:9 frame remains unchanged.');
