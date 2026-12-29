import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import assert from 'node:assert/strict';
const args=process.argv.slice(2),filename=args[0],max=Number(args[1]);
if(!filename||!Number.isSafeInteger(max)||max<1894)throw Error('Usage: node scripts/import-catalog.mjs SEED_JSON CURRENT_LIVE_MAX_ID');
const data=JSON.parse(fs.readFileSync(filename,'utf8')),manifest=fs.existsSync('catalog-expansion.json')?JSON.parse(fs.readFileSync('catalog-expansion.json','utf8')):{schema:1,titles:[],actors:[],runs:[]};
const base=fs.readdirSync('public').filter(n=>/^atlas(?:0\d|1[0-3])\.js$/.test(n)).sort();
const legacy=vm.runInNewContext(base.map(n=>fs.readFileSync('public/'+n,'utf8')).join('\n')+'\n'+fs.readFileSync('public/catalog.js','utf8')+'\n;({atlas,actors:[...actorIndex],dramas})');
const actorNames=new Set(legacy.actors.map(x=>x[0]).concat(manifest.actors.map(x=>x.name)));
const ids=new Set(manifest.titles.map(t=>t.sourceKey));
const externalIds=new Set([...legacy.atlas.flatMap(t=>[t[1]&&'mdl:'+t[1],t[2]&&'imdb:'+t[2]].filter(Boolean)),...manifest.titles.flatMap(t=>[t.mdl&&'mdl:'+t.mdl,t.imdb&&'imdb:'+t.imdb].filter(Boolean))]);
const norm=s=>String(s||'').toLowerCase().replace(/ё/g,'е').normalize('NFKD').replace(/[^\p{L}\p{N}]/gu,'');
const names=t=>[t.title,t.original,t.alias,t.native,t.aka,...t.altTitles||[]].filter(Boolean);
const aliases=new Set([...legacy.dramas.flatMap(t=>names(t).map(s=>norm(s)+'|'+t.year)),...legacy.atlas.flatMap(t=>[t[8],t[9],t[10]].filter(Boolean).map(s=>norm(s)+'|'+t[11])),...manifest.titles.flatMap(t=>names(t).map(s=>norm(s)+'|'+t.year))]);
const last=manifest.titles.at(-1)?.id||legacy.atlas.at(-1)[0];
const displayTitles=new Set([...legacy.dramas.map(d=>d.title),...legacy.atlas.map(a=>a[8]),...manifest.titles.map(t=>t.title)].filter(Boolean));
if(max>last)throw Error('Live editor IDs extend past the static collection. Reconcile them first; never overwrite existing records.');
const https=s=>{const u=new URL(s);assert.equal(u.protocol,'https:');assert.ok(!u.username&&!u.password&&!u.port);return s};
const webp=p=>{const b=fs.readFileSync(p);assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.length<1_100_000)};
let added=[],newActors=[],skipped=[...(data.skipped||[])];
const duplicate=t=>ids.has(t.sourceKey||'guide:'+t.guide)||[t.mdl&&'mdl:'+t.mdl,t.imdb&&'imdb:'+t.imdb].filter(Boolean).some(x=>externalIds.has(x))||names(t).some(s=>aliases.has(norm(s)+'|'+t.year));
for(const a of data.actors||[]){
 if(actorNames.has(a.name))continue;
 if(!(data.titles||[]).some(t=>t.cast?.includes(a.name)&&!duplicate(t)))continue;
 const same=legacy.actors.find(([name,row])=>a.birth&&row[3]===a.birth&&[name,row[0],row[4]].some(n=>n&&[a.name,a.english,a.native].some(v=>norm(v)===norm(n))));
 if(same)throw Error('Possible duplicate actor: '+a.name+' = '+same[0]+'; map to existing identity before import.');
 assert.ok(a.name&&a.english&&a.native&&a.biography&&a.photoSource&&a.author&&a.licenseUrl);
 https(a.photoSource);https(a.licenseUrl);for(const s of a.sources||[])https(s);
 webp(a.photoPath);const image='assets/actor-'+norm(a.english)+'-expansion.webp';fs.copyFileSync(a.photoPath,'public/'+image);
 const {photoPath,targetPhoto,...meta}=a;manifest.actors.push({...meta,image});actorNames.add(a.name);newActors.push(a.name)
}
for(const t of data.titles||[]){
 const sourceKey=t.sourceKey||'guide:'+t.guide;
 if(duplicate(t)){skipped.push(t.title);continue}
 assert.ok(t.title&&t.original&&t.country&&Number.isInteger(t.year)&&Number.isInteger(t.count)&&t.genres?.length&&t.plot?.length>35&&t.cast?.length&&t.cast.every(n=>actorNames.has(n)));
 for(const s of [t.source,t.posterSource,t.posterOriginal,...t.sources||[]])https(s);
 if(!t.posterPath)assert.match(t.poster,/^assets\/[\w./-]+\.webp$/);
 const input=t.posterPath||'public/'+t.poster;webp(input);
 const id=last+added.length+1;
 const pinned='assets/posters/'+id+'.webp';fs.copyFileSync(input,'public/'+pinned);
 const {posterPath,...metadata}=t;
 if(displayTitles.has(metadata.title)){
  const name=metadata.title;metadata.altTitles=[...new Set([name,...metadata.altTitles||[]])];
  metadata.title=name+' ('+metadata.year+')';
  if(displayTitles.has(metadata.title))metadata.title=name+' ('+metadata.country+', '+metadata.year+')';
  assert.ok(!displayTitles.has(metadata.title),'Ambiguous display title '+metadata.title);
 }
 displayTitles.add(metadata.title);const record={...metadata,id,sourceKey,poster:pinned};manifest.titles.push(record);ids.add(sourceKey);[t.mdl&&'mdl:'+t.mdl,t.imdb&&'imdb:'+t.imdb].filter(Boolean).forEach(id=>externalIds.add(id));names(t).forEach(s=>aliases.add(norm(s)+'|'+t.year));added.push(id);
}
for(const a of newActors)assert.ok(added.some(id=>manifest.titles.find(t=>t.id===id)?.cast.includes(a)), 'Orphan actor: '+a);
const distinct=values=>[...new Map(values.map(v=>[JSON.stringify(v),v])).values()];
manifest.runs.push({date:new Date().toISOString(),newTitleIds:added,newActors,skipped:distinct(skipped),pending:distinct(data.pending||[]),source:data.source||'Verified publisher / broadcaster title metadata and licensed portraits',cursor:data.cursor||null});
fs.writeFileSync('catalog-expansion.json',JSON.stringify(manifest,null,2)+'\n');
const actorLines=manifest.actors.map(a=>'actorIndex.set('+JSON.stringify(a.name)+','+JSON.stringify([a.english,'','',a.birth,a.native,a.birthplace])+');');
const titleLines=manifest.titles.map(t=>'atlas.push('+JSON.stringify([t.id,t.mdl||'',t.imdb||'',t.kp||'',t.count,'',t.viki||'',t.slug||'',t.title,t.original,t.alias||'',t.year,t.country==='Южная Корея',t.genres,t.cast,t.networks||[],[],{sourceKey:t.sourceKey,country:t.country,plot:{text:t.plot,name:'Публикация о дораме',url:t.source,manual:true},posterSource:t.posterSource,posterCredit:t.posterCredit,sourceUrl:t.source,schedule:t.schedule||[],air:t.status==='Завершён'?'done':['В эфире','Выходит'].includes(t.status)?'live':'',guide:t.guide||''}])+');');
fs.writeFileSync('public/atlas14.js','// Generated by scripts/import-catalog.mjs; do not reassign existing IDs.\nconst expansionTitleCount='+manifest.titles.length+',expansionActorCount='+manifest.actors.length+';\nconst expansionActors='+JSON.stringify(manifest.actors)+';\n'+actorLines.join('\n')+'\n'+titleLines.join('\n')+'\n');
console.log(JSON.stringify({added,newActors,skipped:distinct(skipped),pending:distinct(data.pending||[]),total:last+added.length}));
