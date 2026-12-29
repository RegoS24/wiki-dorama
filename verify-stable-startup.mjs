import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const editor=fs.readFileSync('public/editor.js','utf8');
const fixture={items:{1:{cover:'manual.webp',rev:2}},prefs:null,hits:[],votes:[]};
function setup({local=false,remembered=false}={}){
 const timeline=[],timers=new Map(),storage=new Map();let sequence=0;
 if(remembered)storage.set('guest_access','1234567890abcdef1234567890abcdef');
 const ctx={
  URL,location:{hash:'#home',hostname:'regos24.github.io'},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
  document:{querySelector:s=>s.includes('local-edition')&&local?{}:null,addEventListener(){},getElementById(){return null},documentElement:{classList:{remove(){}}}},
  window:{addEventListener(){},wikiOpened(){timeline.push('reveal')}},
  crypto,Uint8Array,console,scrollY:97,setTimeout:(fn,ms)=>{const n=++sequence;timers.set(n,{fn,ms});return n},clearTimeout:n=>timers.delete(n),
  fixture,timeline,timers,structuredClone
 };
 const source=editor+`
  let account=null,page='home',activeSet=null,localKey='guest',saved=new Set(),earned=new Set(),dirty=false;
  const vk=null,modal={open:false},pairingCode='';
  function $(s){return{insertAdjacentHTML(){}}}
  function monitorArt(){}function imageFallback(){}function retryPosters(){}function watchAppearance(){}
  function decode(){return new Set()}function season(){return 'test'}function loadDevicePerson(){}function startProfile(){}
  function updateViewer(){if(page==='profile'&&!deferStartupRender())drawList()}
  function refreshHearts(){}function watchCatalog(){}function message(){}function scrollTo(x,y){timeline.push('scroll:'+y)}
  function routeKey(){return page}function navigate(where){page=where;timeline.push('navigate:'+where)}
  function drawList(){timeline.push('draw:'+page)}function rememberKey(){return localKey+'_access'}
  function socialSession(){return ''}function handlePairAfterBoot(){timeline.push('pair-check')}
  function deepLink(){timeline.push('deep')}
  let resume,result;
  const restorePromise=new Promise(r=>resume=r);
  function connectProfile(){timeline.push('restore');return restorePromise}
  let nextData=fixture,fail=false;
  rpc=async()=>{timeline.push('load:'+localKey);if(fail)throw Error('offline');return {person:'test',editor:false,...structuredClone(nextData)}};
  applyData=d=>{timeline.push('apply:'+(d.items?.['1']?.cover||'baseline'))};
  ;({boot,loadCatalog,deferStartupRender,applyCatalogSnapshot,restore:(signed)=>{if(signed){localKey='authenticated';account={key:'owner'};setIdentity();deferStartupRender(true);deferStartupRender(true)}resume()},setData:d=>nextData=d,setFail:v=>fail=v,route:p=>page=p,flags:()=>({startupHydrating,startupPainted,online,catalogChecked})})
 `;
 return {app:vm.runInNewContext(source,ctx),timeline,timers};
}
const settle=async()=>{for(let i=0;i<5;i++)await new Promise(r=>setImmediate(r))};
const count=(f,prefix)=>f.timeline.filter(x=>x.startsWith(prefix)).length;
{
 const f=setup({remembered:true});f.app.boot();await settle();
 assert.equal(count(f,'navigate:'),0,'never expose guest cards during account restoration');
 assert.equal(count(f,'load:'),0,'defer catalogue read until confirmed identity');
 f.app.restore(true);await settle();
 assert.equal(count(f,'load:'),1);assert(f.timeline.includes('load:authenticated'));
 assert.equal(count(f,'navigate:'),1);assert.equal(count(f,'reveal'),1);
 assert.equal(count(f,'draw:'),0);assert.equal(f.app.flags().startupHydrating,false);
 const n=count(f,'navigate:')+count(f,'draw:');await f.app.loadCatalog(true);
 assert.equal(count(f,'navigate:')+count(f,'draw:'),n,'identical cloud refresh does not redraw');
 f.app.route('catalog');f.app.setData({...fixture,items:{1:{cover:'new-manual.webp',rev:3}}});await f.app.loadCatalog(true);
 assert.equal(count(f,'draw:catalog'),1,'real changed metadata is still refreshed');
}
{
 const f=setup({remembered:true});f.app.boot();await settle();
 const deadline=[...f.timers.values()].find(x=>x.ms===2800);assert(deadline);
 deadline.fn();assert.equal(count(f,'reveal'),1);assert.equal(count(f,'navigate:'),1);
 // The user can navigate before the delayed auth reply; final reconciliation
 // retains that route instead of sending them back to the home page.
 f.app.route('catalog');f.app.restore(true);await settle();
 assert.equal(count(f,'reveal'),1);assert.equal(count(f,'navigate:'),1);
 assert.equal(count(f,'draw:catalog'),1);assert.equal(count(f,'load:'),1);
}
{
 const f=setup({local:true});f.app.boot();assert.equal(count(f,'navigate:'),1);assert.equal(count(f,'reveal'),1);
 f.app.restore(false);await settle();assert.equal(count(f,'load:'),0);
}
{
 const f=setup();f.app.setFail(true);f.app.boot();f.app.restore(false);await settle();
 assert.equal(count(f,'navigate:'),1);assert.equal(count(f,'reveal'),1);assert.equal(f.app.flags().online,false);
}
const discover=fs.readFileSync('public/discover.js','utf8');
assert.match(discover,/listMarkupSnapshots\.get\(area\)===markup/);
assert.match(discover,/fresh\.replaceWith\(old\)/);
assert.match(discover,/el\.dataset\.renderSrc===desired&&el\.complete&&el\.naturalWidth>0/);
console.log('OK: confirmed auth first, one startup draw, bounded offline splash, same snapshot no redraw, late sync preserves route, decoded poster nodes reused.');
// Minimal DOM-shaped fixture: retained image must be the same object, not just
// an identical URL. A changed editor cover must create a genuinely new node.
const oldPrimary='https://example.test/official.webp',manual='https://example.test/manual.webp';
const makeImg=(src,desired=null)=>({src,complete:true,naturalWidth:320,classList:['ready'],dataset:{posterId:'1',...(desired?{renderSrc:desired}:{})},getAttribute:k=>k==='src'?src:'',hasAttribute:k=>k==='alt',alt:'',replaceWith(node){this.replacedBy=node}});
let current=makeImg('https://example.test/fallback.webp',oldPrimary),fresh,commits=0;
const area={childNodes:[{}],querySelectorAll:s=>s.startsWith('img')?[current]:[],replaceChildren(fragment){commits++;current=fragment.img.replacedBy||fragment.img}};
const fakeDocument={baseURI:'https://example.test/',createElement(){
 const template={content:{querySelectorAll(){return [this.img]}}};
 Object.defineProperty(template,'innerHTML',{set(markup){template.content.img=makeImg(markup,markup);fresh=template.content.img}});
 return template;
}};
const helper=vm.runInNewContext(discover.slice(discover.indexOf('const listMarkupSnapshots='),discover.indexOf('function drawList(){'))+'\n;replaceListMarkup',{document:fakeDocument,URL,WeakMap,Map});
const retained=current;
assert.equal(helper(area,oldPrimary),true);assert.equal(current,retained);assert.equal(current.src,'https://example.test/fallback.webp');
assert.equal(helper(area,oldPrimary),false);assert.equal(commits,1);
assert.equal(helper(area,manual),true);assert.equal(current,fresh);assert.notEqual(current,retained);assert.equal(current.src,manual);
console.log('OK: reused decoded fallback identity, identical markup untouched, manual replacement remains authoritative.');
