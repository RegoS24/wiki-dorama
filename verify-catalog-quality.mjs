import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const desk=fs.readFileSync('public/desk.js','utf8');
const read=desk.slice(desk.indexOf('function auditCatalogContext'),desk.indexOf('async function catalogQualityDashboard'));
const globals={
 norm:s=>String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,''),personKey:n=>({'Alias A':'A'}[n]||n),actorLocalPhotos:new Map([['A',{}]]),actorWikiPhotos:new Map([['B',{}]]),actorOtherPhotos:new Map(),actorAgencyPhoto:new Map(),
 privateMediaCredits:{C:{}},actorIndex:new Map([['A',['A','',null,'1990-01-02','A','Town']],['Alias A',['A','',null,'1990-01-02','A','Town']],['B',['B','',null,'1990-01-02','A','Town']],['C',['C','',null,'','',null]],['D',['D','',null,'','',null]]]),
 privatePosterCredits:{2:{}},publisherPosters:{3:'https://test.example'},storedArt:id=>id===1?'assets/posters/1.webp':'',castOf:d=>d.cast?d.cast.split(', '):[],actorEditFor:n=>n==='D'?{name:'D',original:'D',birth:'1990-04-04',place:'Town',bio:'Text',photo:'hash'}:null,
 actorDisplayName:n=>n,expansionActors:[{name:'A',biography:'Biography'}],uniq:a=>[...new Set(a)],Date,editor:true,auth:{owner:true},ownerSite:true
};
const {qualityCatalogSnapshot,qualityAllowed}=vm.runInNewContext(read+';({qualityCatalogSnapshot,qualityAllowed})',globals);
assert(qualityAllowed());globals.auth.owner=false;assert(!qualityAllowed());globals.auth.owner=true;globals.ownerSite=false;assert(!qualityAllowed());globals.ownerSite=true;globals.editor=false;assert(!qualityAllowed());globals.editor=true;
const base={year:2025,country:'Южная Корея',genre:'Драма',plot:'Text',plotAvailable:true,count:1,cast:'A, B',original:'Original'};
const rows=[
 {id:1,title:'One',...base,imdb:'tt1',photos:{}},
 {id:2,title:'Two',...base,imdb:'tt1',original:'Different',cast:'Alias A, C'},
 {id:3,title:'Three',...base,original:'Another',cast:'D, E',count:0},
 {id:4,title:'Four',...base,original:'Fourth',cast:'E',plotAvailable:false},
 {id:5,title:'Five',...base,original:'Fifth',cast:'B',poster:'https://test.example/five'},
];
const media={posters:{complete:true,items:[{id:'2',state:'approved'},{id:'4',state:'legacy'},{id:'5',state:'uncertain'}]},actors:{complete:true,items:[{id:'C',state:'approved'}]}};
const r=qualityCatalogSnapshot(rows,media);
assert.equal(r.titles[0].kind,'bundled');assert.equal(r.titles[0].r2,'absent');
assert.equal(r.titles[1].kind,'approved');assert.equal(r.titles[2].kind,'external');assert.equal(r.titles[3].kind,'legacy');assert.equal(r.titles[4].kind,'uncertain');
assert(r.titles[0].related.includes(2));assert(r.titles[1].related.includes(1));assert(r.titles[1].related.length===1);
assert(r.titles[2].fields.includes('Подтверждённое число серий'));assert(r.titles[3].fields.includes('Подтверждённое описание'));
const actors=new Map(r.actors.map(x=>[x.id,x]));
assert.equal(actors.size,5);assert(!actors.has('Alias A'));assert.equal(actors.get('A').kind,'bundled');assert.equal(actors.get('B').kind,'external');assert.equal(actors.get('C').kind,'approved');assert.equal(actors.get('D').kind,'manual');assert.equal(actors.get('E').kind,'none');
assert(actors.get('A').related.includes('B'));assert(actors.get('B').related.includes('A'));
assert.equal(actors.get('D').fields.length,0);assert(actors.get('E').fields.includes('Биография'));
assert.equal(r.counts.titles.r2,3);assert.equal(r.counts.titles.approved,1);assert.equal(r.counts.titles.legacy,1);assert.equal(r.counts.titles.uncertain,1);
assert.equal(r.counts.actors.noSource,1);
const incomplete=qualityCatalogSnapshot(rows,{posters:{complete:false,items:[]},actors:{complete:false,items:[]}});
assert.equal(incomplete.titles[0].r2,'unknown');assert.equal(incomplete.titles[1].kind,'external');assert.equal(incomplete.actors.find(x=>x.id==='C').r2,'unknown');
assert.match(desk,/auth\.owner&&ownerSite\?/);assert.match(desk,/if\(!qualityAllowed\(\)\)return/);assert.match(desk,/rpc\('catalog\.quality'\)/);
console.log('OK: creator-only quality UI model, real R2 evidence versus known URLs, stable actor keys, duplicate candidates, field gaps and unknown incomplete inventory');
