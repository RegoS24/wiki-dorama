import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const src=fs.readFileSync('public/dorameter.js','utf8');
const x=vm.runInNewContext(src+'\n;({dorometerBank,makeDorometerSession,rankDorometer,dmPhotoPath,preloadDorometerScenes,dorometerQuestionMarkup,dorometerResultsMarkup})',{esc:v=>String(v),art:d=>'assets/posters/'+d.id+'.webp'});
assert.equal(x.dorometerBank.length,15);
assert.equal(x.dorometerBank.flatMap(q=>q.prompts).length,60);
assert.equal(new Set(x.dorometerBank.flatMap(q=>q.prompts)).size,60);
let previous=[];
for(let n=0;n<40;n++){
 const q=x.makeDorometerSession(previous);
 assert.equal(q.length,15);assert.equal(new Set(q.map(v=>v.id)).size,15);
 assert.ok(q.every(v=>!previous.includes(v.id)), 'consecutive sessions must not repeat questions');
 assert.equal(new Set(q.map(v=>v.id.split('-')[0])).size,15);
 for(let i=0;i<q.length;i++){
  const item=q[i],photo=x.dmPhotoPath(item.id.split('-')[0],item.variant);
  assert.ok(fs.existsSync('public/'+photo));assert.equal(item.options.length,4);
  const old=previous.find(v=>v.startsWith(item.id.split('-')[0]+'-'));
  if(old)assert.notEqual(x.dmPhotoPath(old.split('-')[0],+old.split('-')[1]),photo,'consecutive scenes should rotate');
  const html=x.dorometerQuestionMarkup(q,i,[]);assert.ok(html.includes('data-dm-answer')&&html.includes('data-dm-skip')&&html.includes('data-dm-back')&&html.includes(photo)&&html.includes('modal-title'));
 }
 previous=q.map(v=>v.id);
}
const q=x.makeDorometerSession([],()=>0.1);
const country=q.findIndex(v=>v.id.startsWith('country-'));
const romance=q.findIndex(v=>v.id.startsWith('mood-'));
const answers=Array(15).fill(-1);
answers[country]=q[country].options.findIndex(o=>o.label==='Япония');
answers[romance]=q[romance].options.findIndex(o=>o.label==='Романтика');
const data=[{id:1,title:'Japan Romance',country:'Япония',genre:'Романтика',year:2020,count:12},{id:2,title:'Korea Action',country:'Корея',genre:'Боевик'},{id:3,title:'Hidden',country:'Япония',genre:'Романтика',hidden:true},{id:4,title:'Japan Crime',country:'Япония',genre:'Детектив'}];
const results=x.rankDorometer(data,q,answers,{},()=>0.1);
assert.equal(results[0].d.id,1);assert.equal(results[0].score,1);
assert.ok(results[0].matches.some(m=>m.label==='Япония'));
assert.ok(!results.some(r=>r.d.hidden));assert.equal(x.rankDorometer([],q,answers).length,0);
assert.ok(x.dorometerResultsMarkup(results,2,15).includes('Japan Romance'));
assert.ok(x.dorometerResultsMarkup([],0,15).includes('Каталог пока недоступен'));
assert.equal(x.rankDorometer(data,q,Array(15).fill(-1)).length,3);
const files=fs.readdirSync('public/assets').filter(x=>/^dm-.*\.webp$/.test(x));
assert.equal(files.length,45);
assert.notEqual(x.dmPhotoPath('novel',1),'assets/dm-novel-2.webp');assert.notEqual(x.dmPhotoPath('watch',1),'assets/dm-watch-2.webp');
assert.match(fs.readFileSync('public/editor.js','utf8'),/festival\(\)\?'assets\/winter\.webp':'assets\/feature-1\.webp','Дорама-метр'/);
assert.doesNotMatch(fs.readFileSync('public/dorameter.js','utf8'),/ДОРАМОМЕТР 2\.0|Дорамометр 2\.0/);
for(const file of files){const b=fs.readFileSync('public/assets/'+file);assert.equal(b.toString('ascii',8,12),'WEBP');assert.ok(b.includes(Buffer.from('ALPH'))||b.includes(Buffer.from('VP8L')),file+' transparency');}
const css=fs.readFileSync('public/dorameter.css','utf8');
assert.match(css,/body:not\(\.no-event\) #modal:has\(\.dmShell\)/);
assert.match(css,/html\[data-theme=light\] body:not\(\.no-event\) #modal:has\(\.dmShell\)/);
assert.match(css,/winter-fir-photo\.webp/);
assert.match(css,/body:not\(\.no-event\) \.dmTitle,body:not\(\.no-event\) \.dmQuestion h2\{font-family:Georgia/);
assert.match(css,/\.dmHint\{display:none\}/);
assert.match(css,/body:not\(\.no-event\) \.dmHint\{display:block/);
assert.match(css,/width:min\(calc\(100vw - 48px\),1000px\)/);
const ideal={...x.dorometerBank[0],id:'mood-1',variant:1,prompt:x.dorometerBank[0].prompts[1]};
assert.match(x.dorometerQuestionMarkup([ideal],0,[]),/dmHint/);
assert.match(css,/#modal:has\(\.dmShell:not\(\.dmResults\)\)\{\s*box-sizing:border-box;height:min\(850px,calc\(100dvh - 40px\)\)/);
assert.match(css,/\.dmShell:not\(\.dmResults\) \.dmIllustration \.dmPhoto\{\s*position:absolute;bottom:0;left:50%;width:100%;height:100%/);
assert.match(css,/flex:0 0 clamp\(180px,53vw,250px\)/);
assert.match(css,/scrollbar-gutter:stable;overflow-anchor:none/);
assert.match(fs.readFileSync('public/app.js','utf8'),/preloadDorometerScenes\(dmQuestions,n\);\s*show\(dorometerQuestionMarkup/);
assert.match(css,/\.dmQuestion:after\{\s*content:"";position:absolute;z-index:2;pointer-events:none;\s*left:0;right:0;bottom:0;height:1px;\s*background:linear-gradient\(90deg,transparent 0%,[^;]+transparent 100%\)/);
assert.match(css,/transform:translateX\(-50%\);filter:none;mask-image:none/);
assert.match(css,/\.dmIllustration:after\{\s*content:"";position:absolute;z-index:2;pointer-events:none/);
const loaded=[];
class MockImage{set src(s){loaded.push(s)}}
const preload=vm.runInNewContext(src+'\n;({preloadDorometerScenes,makeDorometerSession})',{Image:MockImage,esc:v=>String(v)});
const session=preload.makeDorometerSession([],()=>0.1);
preload.preloadDorometerScenes(session,0);assert.equal(loaded.length,3);
preload.preloadDorometerScenes(session,1);assert.equal(loaded.length,4);
preload.preloadDorometerScenes(session,14);assert.equal(loaded.length,5);
console.log('OK: 60 question bank, 15 per session, no immediate repetitions of questions or photos, 45 real transparent cutouts, meaningful result ranking, skip/back, empty catalogue handling.');
