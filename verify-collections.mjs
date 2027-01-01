import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const scripts=Array.from(fs.readFileSync('public/index.html','utf8').matchAll(/<script defer src="([\w-]+\.js)"/g),x=>x[1]);
const source=scripts.slice(0,scripts.indexOf('editor.js')).concat('discover.js').map(n=>fs.readFileSync('public/'+n,'utf8')).join('\n');
const a=vm.runInNewContext(source+'\n;({dramas,collections,newTitles,collectionSeeds,buildCollectionIndex,refreshRecentCollection,collectionRules,additionalCollections})',{URL,document:{addEventListener(){}}});
assert.equal(a.collectionSeeds.length,18);
assert.equal(a.collections.length,a.collectionSeeds.length+a.additionalCollections.filter(([, , , , ,match])=>a.dramas.some(d=>!d.hidden&&match(d))).length);
assert.equal(a.newTitles.ids.length,100);
assert.deepEqual([...a.newTitles.ids],Array.from({length:100},(_,i)=>a.dramas.length-i));
const ids=new Map(a.dramas.map(d=>[d.id,d]));
for(const c of a.collections){assert.equal(c.ids.length,new Set(c.ids).size);assert.ok(c.ids.every(id=>ids.has(id)));assert.ok(c.coverIds.every(id=>c.ids.includes(id)));assert.ok(c.coverIds.length<=3);}
for(const c of a.collectionSeeds){const result=a.collections.find(s=>s.key===c.key);assert.ok(c.ids.every(id=>result.ids.includes(id)));assert.ok(result.ids.length>c.ids.length,c.title)}
for(const [key,,,,,match] of a.additionalCollections){const c=a.collections.find(x=>x.key===key);if(!a.dramas.some(d=>!d.hidden&&match(d))){assert.equal(c,undefined);continue}assert.ok(c.ids.every(id=>match(ids.get(id))),key)}
// Simulate next hourly import and a hidden card without a code change.
const id=a.dramas.length+1,extra={id,title:'Новая врачебная история',year:2026,country:'Южная Корея',genre:'Медицина, Романтика',count:6,air:'',plot:'Врач открывает клинику'};
const pool=[...a.dramas,extra];const idx=a.buildCollectionIndex(pool);a.refreshRecentCollection(pool);
assert.equal(a.newTitles.ids[0],id);assert.ok(idx.find(c=>c.key==='medicine').ids.includes(id));assert.ok(idx.find(c=>c.key==='shortwatch').ids.includes(id));assert.ok(idx.find(c=>c.key==='korean').ids.includes(id));
extra.hidden=true;a.refreshRecentCollection(pool);assert.ok(!a.newTitles.ids.includes(id));assert.ok(a.buildCollectionIndex(pool).every(c=>!c.ids.includes(id)));
assert.match(fs.readFileSync('public/editor.js','utf8'),/basicSets=buildCollectionIndex\(dramas\);refreshRecentCollection\(dramas\)/);
console.log('OK: 18 renewed + 18 new collections, latest 100 from actual catalog, verified thematic membership, unique IDs, stable paths, fresh additions and hidden-title exclusion');
