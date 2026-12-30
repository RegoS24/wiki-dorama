import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {audit,normalized,groupDuplicates,load} from './scripts/audit-catalog.mjs';
assert.equal(normalized('The Heirs!'),'theheirs');
assert.deepEqual(groupDuplicates([{id:1,n:'a'},{id:1,n:'b'},{id:2,n:'c'},{id:0,n:'d'}],x=>x.id,x=>x.n),[{key:1,rows:['a','b']}]);
const r=audit(),d=load({URL,document:{baseURI:'https://example.test/'},service:'https://media.example.test',fileEdition:false,localEdition:false,storedArt:id=>id===7?'assets/posters/7.webp':'',mediaURL:id=>'https://edited.example.test/'+id});
assert.equal(r.totals.atlasRows,r.totals.titles);
assert.equal(r.totals.plots,r.totals.titles);
for(const k of ['atlasIds','titleIds','imdb','kp','slug','sourceKey','viki','originalYear','plot'])assert.equal(r.duplicates[k].length,0,k);
for(const k of ['missingTitleMetadata','invalidYear','missingPlot','noCyrillicPlot','missingPlotSource','invalidPlotSource','plotSourceIdsNotInCatalogue','emptyActorName','unknownEpisodeCount','manualCastOutsideIndex'])assert.equal(r.fields[k].length,0,k);
for(const [k,v] of Object.entries(r.media.localIntegrity))assert.equal(v.length,0,k);
for(const k of ['actors','posters'])assert.equal(r.media[k].noKnownSource.length,0,k);
const angel=d.dramas.find(x=>x.id===191);
assert.equal(angel.plotSource.url,'https://www.viki.com/tv/36575c-angels-last-mission-love');
assert.equal(angel.plotSource.manual,true);
const firstLove=d.dramas.find(x=>x.id===7);
assert.equal(firstLove.imdb,'tt15289042');
assert.equal(firstLove.count,9);
assert.equal(d.posterSources(firstLove)[0],'https://example.test/assets/posters/7.webp');
assert.equal(d.posterSources(firstLove)[1],'https://static.tvmaze.com/uploads/images/original_untouched/431/1078810.jpg');
assert.ok(d.posterSources(firstLove).every(u=>!u.includes('media.example.test')));
assert.equal(d.posterSources({...firstLove,cover:'owner-cover'})[0],'https://edited.example.test/owner-cover');
assert.deepEqual(r.media.posterManifestIssues,[]);

// Keep existing public actor keys, manual overrides, media fallbacks and filmographies.
const evidence=JSON.parse(fs.readFileSync('catalog-v100-data-evidence.json','utf8'));
assert.equal(evidence.episodeCorrections.length,40);
assert.equal(evidence.actorCorrections.length,58);
for(const x of evidence.episodeCorrections){const row=d.dramas.find(y=>y.id===x.id);assert.equal(row.count,x.countAfter);assert.equal(row.year,x.year);assert.equal(row.imdb,x.imdb);assert.equal(x.season,1);assert.match(x.sourceUrl,/^https:\/\//);}
const scripts=['catalog.js',...fs.readdirSync('public').filter(n=>/^atlas\d+\.js$/.test(n)).sort(),'plot-data.js','library.js'];
const source=scripts.map(n=>fs.readFileSync('public/'+n,'utf8')).join('\n');
// Recreate the prior *actor indexing* state from the precisely recorded additions.
const prior=source.replace(/\n\/\/ Verified legacy cast metadata:[^\n]*\n(?:actorIndex\.set\([^\n]*\n){58}/,'\n');
assert.notEqual(prior,source);
function snapshot(code){const ctx={URL,document:{baseURI:'https://example.test/'},service:'https://media.example.test',fileEdition:false,localEdition:false,available:()=>true,mediaURL:id=>'https://edited.example.test/'+id};
 return vm.runInNewContext(code+'\n;({dramas,actorIndex,personKey,actorAliases,actorSources,actorEditFor,setActorRecords})',ctx);}
const old=snapshot(prior),now=snapshot(source);
for(const a of evidence.actorCorrections){
 assert.ok(!old.actorIndex.has(a.name));assert.ok(now.actorIndex.has(a.name));
 assert.equal(now.personKey(a.name),old.personKey(a.name));assert.equal(now.personKey(a.name),a.personKey);
 assert.equal(now.actorIndex.get(a.name)[2],'');assert.equal(now.actorIndex.get(a.name)[1],'');
 assert.ok(now.actorAliases(a.name).includes(a.row[0]));
 assert.deepEqual([...now.actorSources(a.name)],[...old.actorSources(a.name)],a.name+' portrait fallback');
 const currentCredits=[...now.dramas.filter(t=>t.cast.split(', ').includes(a.name)).map(t=>t.id)];
 // The v100 evidence covers titles through ID 1993. Preserve every old
 // credit exactly, while requiring later filmography additions to come
 // from a separately verified expansion record with the same actor name.
 assert.deepEqual(currentCredits.filter(id=>id<=1993),a.credits);
 const newCredits=JSON.parse(fs.readFileSync('catalog-expansion.json','utf8')).titles.filter(t=>t.id>1993&&t.cast.includes(a.name)).map(t=>t.id);
 assert.deepEqual(currentCredits.filter(id=>id>1993),newCredits);
 const owner={photo:'a'.repeat(64)+'.webp',name:'Owner edit',birth:'2000-01-01'};
 old.setActorRecords({[a.personKey]:owner});now.setActorRecords({[a.personKey]:owner});
 assert.equal(now.actorEditFor(a.name),old.actorEditFor(a.name));assert.equal(now.actorSources(a.name)[0],old.actorSources(a.name)[0]);
 old.setActorRecords({});now.setActorRecords({});
 assert.ok(a.sources.length&&a.sources.every(x=>x.startsWith('https://')));
}
console.log('OK: static catalogue audit, complete episode counts and actor index, preserved public keys, filmographies, owner overrides and credited photo fallbacks.');
