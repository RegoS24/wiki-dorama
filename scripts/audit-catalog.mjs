import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const readJSON=f=>JSON.parse(read(f));
const publicDir=path.join(root,'public');
export const normalized=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
export const groupDuplicates=(rows,key,value)=>{const m=new Map();for(const row of rows){const k=key(row);if(k){if(!m.has(k))m.set(k,[]);m.get(k).push(value(row));}}return [...m].filter(([,v])=>v.length>1).map(([key,rows])=>({key,rows}));};
export function load(context={}){
 const files=['catalog.js',...fs.readdirSync(publicDir).filter(n=>/^atlas\d+\.js$/.test(n)).sort(),'plot-data.js','library.js'];
 const source=files.map(n=>read('public/'+n)).join('\n');
 return vm.runInNewContext(source+'\n;({dramas,atlas,actors:[...actorIndex],credits:privateMediaCredits,local:[...actorLocalPhotos],wiki:[...actorWikiPhotos],other:[...actorOtherPhotos],agency:[...actorAgencyPhoto],posters:publisherPosters,pcredits:privatePosterCredits,plots:licensedPlots,posterSources,correctedLocalPosters})',context);
}
function artInfo(rel){
 if(typeof rel!=='string'||!/^assets\/(?:posters\/\d+\.webp|actor-[\w-]+\.webp)$/.test(rel))return {exists:false,reason:'invalid_path'};
 const file=path.join(publicDir,rel);if(!fs.existsSync(file))return {exists:false,reason:'missing_file'};
 const b=fs.readFileSync(file);
 return {exists:true,webp:b.length>12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP',size:b.length,sha256:createHash('sha256').update(b).digest('hex')};
}
export function audit(){
 const data=load(),{dramas,atlas,actors}=data, actorMap=new Map(actors);
 const ids=new Set(dramas.map(d=>d.id)), people=new Set(actors.map(([n,v])=>v[2]||n));
 const castNames=[...new Set(dramas.flatMap(d=>d.cast.split(', ').filter(Boolean)))].sort();
 const now=new Date().getUTCFullYear()+3;
 const title=d=>({id:d.id,title:d.title,original:d.original,year:d.year});
 const duplicates={atlasIds:groupDuplicates(atlas,x=>x[0],x=>x.slice(0,8)),titleIds:groupDuplicates(dramas,d=>d.id,title),...Object.fromEntries(['imdb','kp','slug','sourceKey','viki'].map(k=>[k,groupDuplicates(dramas,d=>d[k],title)])),originalYear:groupDuplicates(dramas,d=>d.original&&normalized(d.original)+':'+d.year,title),plot:groupDuplicates(dramas,d=>normalized(d.plot),title),actorAliasKeys:groupDuplicates(actors,x=>x[1][2],x=>x[0]),actorEnglishNames:groupDuplicates(actors,x=>normalized(x[1][0]),x=>({name:x[0],id:x[1][2]}))};
 const fields={missingTitleMetadata:dramas.filter(d=>!d.title||!d.original||!d.country||!d.genre||!d.cast).map(title),invalidYear:dramas.filter(d=>!Number.isInteger(d.year)||d.year<1900||d.year>now).map(title),unknownEpisodeCount:dramas.filter(d=>!Number.isInteger(d.count)||d.count<1).map(d=>({...title(d),imdb:d.imdb,count:d.count})),missingPlot:dramas.filter(d=>!d.plotAvailable||!d.plot||d.plot.length<35).map(title),noCyrillicPlot:dramas.filter(d=>!/[а-яё]/i.test(d.plot||'')).map(title),missingPlotSource:dramas.filter(d=>d.plotAvailable&&d.id>160&&!d.plotSource).map(title),invalidPlotSource:dramas.filter(d=>d.plotSource&&(!d.plotSource.name||!/^https:\/\//.test(d.plotSource.url||''))).map(title),plotSourceIdsNotInCatalogue:Object.keys(data.plots).map(Number).filter(x=>!ids.has(x)),manualCastOutsideIndex:castNames.filter(n=>!actorMap.has(n)),emptyActorName:actors.filter(([n,v])=>!n||!v[0]).map(([n])=>n)};
 const localActorMap=new Map(data.local),wikiMap=new Map(data.wiki),otherMap=new Map(data.other),agencyMap=new Map(data.agency);
 const assets=fs.readdirSync(path.join(publicDir,'assets','posters')).filter(f=>/^\d+\.webp$/.test(f));
 const localPosters=assets.map(f=>({id:+f.split('.')[0],file:'assets/posters/'+f,...artInfo('assets/posters/'+f)}));
 const localActors=data.local.map(([name,v])=>({name,file:v.url,...artInfo(v.url),license:v.license||null,link:v.link||null}));
 const actorSource=n=>{const key=actorMap.get(n)?.[2]||n;return {bundled:!!localActorMap.get(n)&&artInfo(localActorMap.get(n).url).webp===true,privateCredited:!!data.credits[key],commons:!!wikiMap.get(n),officialExternal:!!otherMap.get(n)||!!agencyMap.get(n),mdl:!!actorMap.get(n)?.[1]};};
 const actorCoverage=castNames.map(n=>({name:n,key:actorMap.get(n)?.[2]||n,...actorSource(n)}));
 const sourceCounts=(rows,keys)=>Object.fromEntries(keys.map(k=>[k,rows.filter(x=>x[k]).length]));
 const posterSourceRows=dramas.map(d=>({id:d.id,bundled:localPosters.some(p=>p.id===d.id&&p.webp),privateCredited:!!data.pcredits[d.id],publisher:!!data.posters[d.id],mdl:/^https:\/\/i\.mydramalist\.com\//.test(d.poster||''),imdb:/^tt\d+$/.test(d.imdb||'')}));
 const sourceManifest=readJSON('poster-sources.json');
 const posterManifestIssues=Object.entries(sourceManifest).flatMap(([key,v])=>{const id=+key,d=dramas.find(d=>d.id===id),file=artInfo('assets/posters/'+id+'.webp'),issues=[];if(!d||!file.webp||v.sha256!==file.sha256)issues.push('missing-or-changed-hash');const imdb=String(v.source||'').match(/metahub\.space\/poster\/medium\/(tt\d+)\//)?.[1];if(imdb&&d&&d.imdb&&imdb!==d.imdb)issues.push('source-imdb-mismatch');return issues.length?[{id,title:d?.title,issues,source:v.source,canonicalImdb:d?.imdb}]:[]});
 const localIntegrity={invalidPosters:localPosters.filter(x=>!x.exists||!x.webp||!ids.has(x.id)),invalidActorImages:localActors.filter(x=>!x.exists||!x.webp),unlicensedLocalActors:localActors.filter(x=>!x.license||!x.link),duplicatePosterFiles:groupDuplicates(localPosters,x=>x.sha256,x=>({id:x.id,file:x.file})),duplicateActorFiles:groupDuplicates(localActors,x=>x.sha256,x=>({name:x.name,file:x.file})),unknownPrivateActorKeys:Object.keys(data.credits).filter(k=>!people.has(k)&&!castNames.includes(k)),unknownPrivatePosterIds:Object.keys(data.pcredits).map(Number).filter(id=>!ids.has(id))};
 return {scope:'Static repository inventory, not live HTTP or private R2 validation. Sources overlap; credited does not prove availability. A 0 episode count means unverified, not zero aired episodes.',totals:{titles:dramas.length,atlasRows:atlas.length,actorIndexRows:actors.length,canonicalActorKeys:people.size,distinctCastNames:castNames.length,plots:dramas.filter(d=>d.plotAvailable).length},duplicates,fields,media:{posters:{...sourceCounts(posterSourceRows,['bundled','privateCredited','publisher','mdl','imdb']),noKnownSource:posterSourceRows.filter(r=>!r.bundled&&!r.privateCredited&&!r.publisher&&!r.mdl&&!r.imdb).map(r=>r.id)},actors:{...sourceCounts(actorCoverage,['bundled','privateCredited','commons','officialExternal','mdl']),noKnownSource:actorCoverage.filter(r=>!r.bundled&&!r.privateCredited&&!r.commons&&!r.officialExternal&&!r.mdl).map(r=>({name:r.name,key:r.key}))},localIntegrity,posterManifestIssues}};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(audit(),null,2));
