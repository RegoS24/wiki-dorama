import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const m=JSON.parse(fs.readFileSync('catalog-expansion.json','utf8'));
const js=fs.readdirSync('public').filter(n=>/^atlas\d+\.js$/.test(n)).sort().map(n=>fs.readFileSync('public/'+n,'utf8')).join('\n');
const {atlas,actors}=vm.runInNewContext(js+'\n;({atlas,actors:[...actorIndex]})');
const known=new Map(actors);
const ids=new Set(),keys=new Set(),art=new Set(),actorArt=new Set();
function checkPhoto(p){const data=fs.readFileSync('public/'+p);assert.equal(data.toString('ascii',8,12),'WEBP');assert.ok(data.length>1000&&data.length<1100000);return createHash('sha256').update(data).digest('hex')}
for(const t of m.titles){
 assert.equal(t.id,1895+ids.size);assert.ok(!ids.has(t.id)&&!keys.has(t.sourceKey));ids.add(t.id);keys.add(t.sourceKey);
 assert.ok(t.plot.length>=35&&t.count>0&&/^https:\/\//.test(t.source)&&/^https:\/\//.test(t.posterOriginal)&&/^https:\/\//.test(t.posterSource));assert.equal(t.poster,'assets/posters/'+t.id+'.webp');const hash=checkPhoto(t.poster);assert.ok(!art.has(hash));if(t.posterEvidence?.sha256)assert.equal(hash,t.posterEvidence.sha256);art.add(hash);
 const row=atlas.find(x=>x[0]===t.id);assert.ok(row);assert.equal(row[8],t.title);assert.equal(row[17].sourceKey,t.sourceKey);assert.equal(row[4],t.count);
 for(const a of t.cast)assert.ok(known.has(a),a);
}
for(const a of m.actors){assert.ok(known.has(a.name)&&m.titles.some(t=>t.cast.includes(a.name)));assert.ok(a.author&&(a.license.startsWith('CC BY')&&/^https:\/\/creativecommons\.org\/licenses\/by(?:-sa)?\/(?:2\.0|2\.5|3\.0|4\.0)(?:\/(?:kr\/deed\.en)?)?$/.test(a.licenseUrl)||a.license==='CC0 1.0'&&/^https:\/\/creativecommons\.org\/publicdomain\/zero\/1\.0\/?$/.test(a.licenseUrl))&&a.photoSource.startsWith('https://commons.wikimedia.org/'));const hash=checkPhoto(a.image);assert.ok(!actorArt.has(hash));if(a.photoEvidence?.sha256)assert.equal(hash,a.photoEvidence.sha256);actorArt.add(hash)}
assert.equal(atlas.length,1894+m.titles.length);assert.equal(actors.length,4298+JSON.parse(fs.readFileSync('catalog-v100-data-evidence.json','utf8')).actorCorrections.length+m.actors.length);
console.log('OK: '+m.titles.length+' expansion cards, '+m.actors.length+' licensed portraits, stable IDs, verified metadata, distinct images and no orphan actor records');
