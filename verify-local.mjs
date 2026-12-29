import fs from 'node:fs';
import {runInNewContext,Script} from 'node:vm';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'wiki-local-'));
try{
 const make=(file,...args)=>{
  const out=path.join(temp,file);
  execFileSync(process.execPath,['portable.mjs',out,...args]);
  return fs.readFileSync(out,'utf8');
 };
 const staticApp=make('check.html'),standalone=make('standalone.html','--offline');
 assert.equal(staticApp,fs.readFileSync('ru/index.html','utf8'),'rebuild with npm run build');
 for(const html of [staticApp,standalone]){
  assert.match(html,/name="local-edition"/);
  assert.doesNotMatch(html,/<script[^>]+src=|<link rel="stylesheet"/);
  const scripts=[...html.matchAll(/<script>([\s\S]+?)<\/script>/g)].map(m=>m[1]);
  scripts.forEach(js=>new Script(js));
  const data=scripts.filter(js=>/^(?:\s*)(?:\/\/ Последняя колонка|const actorIndex=|const licensedPlots=|actorIndex\.set|atlas\.push)|const expansionTitleCount=|const expansionActors=|const licensedPlots=\{|const posterMap=new Map\(\)/.test(js));
  const totals=runInNewContext(data.join('\n')+'\n;[dramas.length,actorIndex.size,new Set(dramas.map(d=>d.id)).size,dramas.filter(d=>d.plotAvailable===true).length]');
  const expansion=JSON.parse(fs.readFileSync('catalog-expansion.json','utf8'));const n=1894+expansion.titles.length;assert.deepEqual([...totals],[n,4298+JSON.parse(fs.readFileSync('catalog-v100-data-evidence.json','utf8')).actorCorrections.length+expansion.actors.length,n,n]);
 }
 assert.match(standalone,/default-src 'none'/);
 assert.doesNotMatch(standalone,/<img [^>]+src="assets\//);
 assert(!standalone.includes('window.vkBridge.send("VKWebAppInit")'));
 const early=fs.readFileSync('public/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
 let calls=[];
 const fake={addEventListener(){},vkBridge:{async send(method){calls.push(method)}}};
 runInNewContext(early,{window:fake,URLSearchParams,location:{search:'?vk_app_id=54996619'},setTimeout(){}});
 fake.wikiStartVK();fake.wikiStartVK();assert.equal(await fake.wikiVKReady,true);assert.deepEqual(calls,['VKWebAppInit']);
 for(const outage of ['local','403','timeout','available']){
  let sent=0,mode=false;
  const store=new Map();
  const context={URL,document:{querySelector:s=>s.includes('local-edition')&&outage==='local'?{}:null,addEventListener(){}},location:{hostname:'regos24.github.io',hash:''},
   localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},AbortSignal,navigator:{onLine:true},setTimeout:f=>f(),fetch:async(url,params)=>{
    sent++;assert.equal(url,'https://wiki-dorama-cinema.buddingpanel17.chatgpt.site/api');
    if(outage==='timeout')throw Error('offline');
    return Response.json(outage==='403'?{error:'unavailable'}:{person:'test',editor:false,items:{},prefs:null,hits:[],votes:[]},{status:outage==='403'?403:200});
   }};
  const part=f=>fs.readFileSync('public/'+f+'.js','utf8');
  const app=runInNewContext(part('recovery')+'\n'+part('editor')+`
  const localKey='offlineTest',account=null,modal={open:false},scrollY=0,page='catalog',activeSet=null;
  applyData=()=>{};watchCatalog=()=>{};function message(){} function scrollTo(){} function drawList(){}
  ;({loadCatalog,personalMode,persist,local,rpc})`,context);
  await app.loadCatalog();
  mode=app.personalMode();
  assert.equal(mode,outage!=='available');
  assert.equal(sent,outage==='local'?0:outage==='timeout'?2:1);
  if(mode){
   const before=sent;
   for(const action of ['feedback','rate','visit','myPosts'])await assert.rejects(app.rpc(action));
   assert.equal(sent,before);
   assert(app.persist('_notes',{1:'Личная заметка'}));
   assert.equal(app.local('_notes',{})[1],'Личная заметка');
  }
 }
 console.log('OK: complete catalogue and indexed cast records, VK initialisation, no public writes in local mode, 403, timeout, normal access');
}finally{fs.rmSync(temp,{recursive:true,force:true})}
