import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const rows=[
 {id:1,title:'Хороший партнёр',original:'Good Partner',alias:'',imdb:'tt100001',country:'Южная Корея',year:2024,count:16,schedule:[{date:'2027-01-01',key:'1:4'}]},
 {id:2,title:'Дорама А',original:'Drama A',alias:'',imdb:'tt100002',country:'Китай',year:2026,count:12,schedule:[{date:'2026-12-29',key:'1:1'}]},
 {id:3,title:'Дорама Б',original:'Drama B',alias:'',imdb:'tt100003',country:'Япония',year:2026,count:10,schedule:[{date:'2026-12-29',key:'1:3'}]}
];
let fetched=[{season:1,number:1,show:{name:'Drama A',type:'Scripted',externals:{imdb:'tt100002'},id:123}},{season:1,number:2,show:{name:'Unknown title',type:'Scripted',id:321}},{season:1,number:8,show:{name:'The Second Signal',type:'Scripted',id:1234}}];
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const base={document:{addEventListener(){}},window:{addEventListener(){}},dramas:rows,available:d=>!!d&&!d.hidden,visible:()=>rows,movie:id=>rows[id-1],saved:new Set([2]),me:{history:{}},progress:d=>({state:0}),today:()=> '2026-12-29',norm:s=>s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,''),art:d=>'assets/posters/'+d.id+'.webp',esc,icon:n=>'<svg></svg>',datesOf:d=>d.schedule,guideBackup:async()=>fetched,URL,AbortSignal};
const app=vm.runInNewContext(fs.readFileSync('public/club.js','utf8')+'\n;({calendarGuide,weekly,calendarRows,calendarWeek,calendarAddDays,findCalendarDrama,guideRow,calendarCard,calendarFilterRows,calendarFetch,calendarExtras,agenda})',base);
assert.equal(app.calendarWeek('2027-01-01'),'2026-12-28');
assert.equal(app.calendarAddDays('2026-12-31',1),'2027-01-01');
assert.equal(app.findCalendarDrama(['Good Partner Season 2']),null,'do not link season 2 to season 1');
assert.equal(app.findCalendarDrama(['Drama A']).id,2);
assert.equal(app.findCalendarDrama([], 'tt100003').id,3);
assert.ok(app.weekly.some(x=>x.guide==='signal'&&x.date==='2026-12-28'&&x.number===8));
assert.ok(!app.weekly.some(x=>x.guide==='signal'&&x.date==='2026-12-29'));
assert.ok(app.weekly.some(x=>x.guide==='mom'&&x.date==='2026-12-29'&&x.number===67&&x.confirmed));
assert.ok(app.weekly.some(x=>x.guide==='mom'&&x.date==='2026-12-30'&&x.number===68&&!x.confirmed));
assert.ok(!app.weekly.some(x=>x.guide==='nine'&&x.date==='2026-12-30'));
assert.ok(app.weekly.some(x=>x.guide==='nine'&&x.date==='2027-01-06'));
assert.ok(app.weekly.some(x=>x.guide==='tempt'&&x.date==='2027-01-25'));
assert.ok(app.weekly.some(x=>x.guide==='love'&&x.date==='2027-01-02'&&x.number===44&&x.confirmed));
assert.ok(app.weekly.some(x=>x.guide==='love'&&x.date==='2027-01-03'&&x.number===45&&!x.confirmed));
assert.ok(!app.weekly.some(x=>x.guide==='love'&&[47,48].includes(x.number)));
const scheduleManifest=JSON.parse(fs.readFileSync('catalog-expansion.json','utf8'));
for(const t of scheduleManifest.titles.filter(t=>t.guide&&app.calendarGuide[t.guide])){
 const guideDates=app.calendarGuide[t.guide].dates.map(([date,number,confirmed])=>({date,number,key:'1:'+number,confirmed:!!confirmed}));
 assert.equal(JSON.stringify(t.schedule),JSON.stringify(guideDates),t.title+' guide/catalog must agree');
}

for(const [key,title] of Object.entries(app.calendarGuide)){
 const p=fs.readFileSync('public/assets/calendar-'+key+'.webp');
 assert.equal(p.toString('ascii',8,12),'WEBP');assert.ok(p.length<100000);
 const r=app.guideRow(app.weekly.find(row=>row.guide===key));
 const card=app.calendarCard(r,{home:true});
 assert.match(card,new RegExp('data-guide-title="'+key+'"'));assert.match(card,new RegExp('calendar-'+key+'\\.webp'));
 assert.ok(title.posterSource.startsWith('https://'));
}
const week={start:'2026-12-28',day:'2026-12-29',country:'Китай',mine:true,premiere:true};
assert.equal(app.calendarFilterRows(app.calendarRows(),week).length,1);
assert.match(app.calendarCard(app.calendarRows().find(r=>r.id===2)),/data-calendar-open="2"/);
const guide=await app.calendarFetch('2026-12-29','CN');
assert.equal(guide.length,2,'stale external signal date rejected');
assert.equal(guide[0].id,2);
assert.equal(guide[1].link,'https://www.tvmaze.com/shows/321');
assert.ok(app.calendarExtras.has(guide[1].extraKey));
assert.match(app.calendarCard(guide[1]),/data-live-calendar=/);
assert.equal(app.calendarRows().filter(r=>r.id===2&&r.date==='2026-12-29').length,1,'deduplicate same catalogue episode and guide');
assert.match(app.agenda(app.calendarRows().filter(r=>r.date==='2026-12-29')),/calDayGroup/);
fetched=[{season:1,number:47,show:{name:'Love on the Menu',type:'Scripted',id:93245}},{season:1,number:44,show:{name:'Love on the Menu',type:'Scripted',id:93245}},{season:1,number:15,show:{name:'Sword & Silence',type:'Scripted',id:89763}}];
const corrected=await app.calendarFetch('2027-01-02','KR');
assert.equal(corrected.length,1,'known domestic schedule wins over conflicting episode number on same date');
assert.equal(corrected[0].number,44);
console.log('OK: real release date corrections, exact title matching, clickable calendar and home covers, no duplicate rows, weekly/daily filters, guide fallback and source URLs');
