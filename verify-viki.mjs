import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const rows=[
{id:1,title:'Гоблин',original:'Goblin',year:2016,country:'Южная Корея',genre:'Фэнтези, Романтика',cast:'Кон Ю, Ким Го Ын',plot:'Бессмертный воин ищет свободу.',count:16},
{id:2,title:'Деловое предложение',original:'Business Proposal',year:2022,country:'Южная Корея',genre:'Комедия, Романтика',cast:'Ан Хё Соп',plot:'Неожиданное знакомство.',count:12},
{id:3,title:'Любовь в меню',original:'Love on the Menu',year:2026,country:'Южная Корея',genre:'Семейная, Романтика',cast:'Ha Seok Jin',plot:'Новое начало для бывших влюблённых.',count:50},
{id:4,title:'Хорошая история',original:'Good Story',year:2020,country:'Китай',genre:'Комедия, Романтика',cast:'Actor',plot:'Новые друзья.',count:18}];
const norm=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[^\p{L}\p{N}]/gu,'');
const context={esc:s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x])),URL,document:{addEventListener(){}},window:{addEventListener(){}},dramas:rows,visible:()=>rows,available:d=>!!d,movie:id=>rows[id-1],saved:new Set([1]),me:{history:{}},progress:d=>({state:0}),norm,uniq:a=>[...new Set(a)],castOf:d=>d.cast.split(', '),ratingIndex:()=>new Map(),airState:d=>'done',today:()=> '2026-12-29',datesOf:()=>[],epKey:v=>v.season+':'+v.episode,episodes:()=>[],labelCount:n=>n+' дорам',suggest:()=>rows.slice(1),reply:()=>({line:'Нет результата'}),actorIndex:new Map([['Кон Ю',['Gong Yoo','','440-gong-yoo']],['Ким Го Ын',['Kim Go Eun','','2599-kim-go-eun']]]),genreTerms:[[/романти|любов/,'Романтика'],[/смешн|комеди/,'Комедия'],[/фэнт|магич/,'Фэнтези']],countryTerms:[[/коре/,'Южная Корея'],[/кита/,'Китай']]};
const a=vm.runInNewContext(fs.readFileSync('public/viki.js','utf8')+'\n;({vikiAnswer,vikiFilters,vikiTitle,vikiActors,vikiFacts,vikiSelect,vikiRichText,vikiAnswerText})',context);const arr=x=>JSON.parse(JSON.stringify(x));
let state={};
assert.deepEqual(arr(a.vikiAnswer('Сколько серий у Гоблин?',state).ids),[1]);
assert.match(a.vikiAnswer('Сколько серий у него?',state).line,/16 серий/);
assert.deepEqual(arr(a.vikiAnswer('Похожее на Гоблин',state).ids),[2,3,4]);
state={};assert.deepEqual(arr(a.vikiAnswer('Корейская романтика без фэнтези',state).ids).sort(),[2,3]);
state={};assert.deepEqual(arr(a.vikiAnswer('Комедия из Кореи после 2021',state).ids),[2]);
assert.deepEqual(arr(a.vikiAnswer('а только Китай',state).ids||[]),[]);
assert.equal(a.vikiAnswer('Где календарь серий?',{}).action[0],'calendar');
assert.deepEqual(arr(a.vikiActors('Gong Yoo')),['Кон Ю']);
assert.equal(a.vikiFacts({ids:[1]})[0].title,'Гоблин');
assert.doesNotMatch(fs.readFileSync('public/viki.js','utf8'),/new Worker|navigator\.gpu|CreateMLCEngine/);
assert.ok(!fs.existsSync('public/brain.js'));
assert.equal(a.vikiRichText('Выбор: 1. **«Деловое предложение»** — романтика. 2. **«Гоблин»** — фэнтези.'),'<p>Выбор:</p><ol><li><strong>«Деловое предложение»</strong> — романтика.</li><li><strong>«Гоблин»</strong> — фэнтези.</li></ol>');
assert.match(a.vikiAnswerText({cloud:true,catalogLine:'Нашла 4 дорамы.',line:'Полный ответ. '.repeat(60),ids:[1,2]}),/<details class="vikiMore">/);
assert.ok(!a.vikiRichText('<img src=x onerror=alert(1)>').includes('<img'));
console.log('OK: title/follow-up, actor aliases, constraints, no-spoiler catalogue answers, no model files');
