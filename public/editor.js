'use strict';
const staticCatalog=!!document.querySelector('meta[name="catalog-mode"]')||location.hostname.endsWith('.github.io');
let editor=false, draft=false;
function escapeText(v){return String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))}

const esc=escapeText,service='https://wiki-dorama-cinema.buddingpanel17.chatgpt.site';
const ownerSite=location.hostname==='wiki-dorama-snow.buddingpanel17.chatgpt.site';
const mediaURL=name=>service+'/media/'+name;
const art=d=>d.cover?mediaURL(d.cover):'assets/'+(d.id<=160?d.id:'winter')+'.webp';
const available=d=>!!d&&!d.hidden,visible=()=>dramas.filter(available);
const movie=id=>dramas[id-1];
let identity,ticket,viewer={},prefs={},report={},auth={},ratings=[],popular=[],online=false,oldDrafts={};
function local(name,def){
 try{return JSON.parse(localStorage.getItem(localKey+name))??def}catch{return def}
}
function persist(name,value){
 try{localStorage.setItem(localKey+name,JSON.stringify(value))}catch{message('Память недоступна. Прогресс сохранится до закрытия страницы.')}
}
async function rpc(op,fields={}){
 if(ownerSite&&(!ticket||ticket.exp<Date.now()+30000)){
  const r=await fetch('/api/permit',{method:'POST',headers:{'Content-Type':'application/json','X-Wiki-Editor':'1'},referrerPolicy:'strict-origin',body:JSON.stringify({key:identity})});
  if(!r.ok)throw Error('Открой панель под аккаунтом владельца');
  ticket=await r.json();
 }
 const r=await fetch(service+'/api',{method:'POST',credentials:'omit',referrerPolicy:'strict-origin',body:JSON.stringify({op,key:identity,ticket,...fields}),signal:AbortSignal.timeout(op==='upload'?45000:14000)});
 const result=await r.json();
 if(!r.ok||result.error)throw Error(result.error||'Нет подключения к каталогу');
 return result;
}
const defaultBanners=[130,74,111],coverHero=d=>defaultBanners.includes(d.id)?'assets/feature-'+defaultBanners.indexOf(d.id)+'.webp':art(d);
let basicSets,stock;
function applyData(data){
 if(!stock){stock=structuredClone(dramas);basicSets=structuredClone(collections)}
 dramas.splice(0,dramas.length,...structuredClone(stock));
 for(const [k,d] of Object.entries(data.items)){
  dramas[k-1]={profile:'0121',alias:'',...movie(+k),...d,id:+k};
 }
 prefs=data.prefs||{heroes:[],sets:[],hiddenSets:[],event:true,name:'',greeting:''};
 popular=data.hits;ratings=data.votes;
 const setDefs=prefs.sets.map((c,i)=>({...c,key:'custom'+i,color:['#714980','#835460','#236770'][i%3]}));
 collections.splice(0,collections.length,...[...setDefs,...basicSets.filter(c=>!prefs.hiddenSets.includes(c.key))].map(c=>({...c,ids:c.ids.filter(id=>available(movie(id)))})).filter(c=>c.ids.length));
 countries.splice(0,countries.length,...new Set(visible().map(d=>d.country)));
 genres.splice(0,genres.length,...[...new Set(visible().flatMap(d=>d.genre.split(', ')))].sort());
 const list=(prefs.heroes.length?prefs.heroes:defaultBanners.map(id=>({id}))).filter(h=>available(movie(h.id)));
 cards.splice(0,cards.length,...list.map(({id,image})=>{
   const d=movie(id);
   return [image?mediaURL(image):coverHero(d),esc(d.title),'',esc([d.year,d.country,d.genre].join(' · ')),d.videos?.length?'Смотреть':'О дораме','data-open="'+id+'"'];
 }),['assets/winter.webp','Дорамометр','','Четыре вопроса для идеального вечера','Пройти тест','data-quiz']);
 current%=cards.length;
 document.body.classList.toggle('no-event',!prefs.event);
}
async function loadCatalog(quiet=false){
 try{
  const data=await rpc('load');
  if(!data.person)throw Error();
  auth=data;editor=data.editor;online=true;
  const {items,prefs,hits,votes}=data;
  persist('_catalog',{items,prefs,hits,votes});
  applyData(data);
  if(ownerSite)fetch('/api/catalog').then(r=>r.json()).then(r=>oldDrafts=r.items||{}).catch(()=>{});
 }catch{
  online=false;
  if(!quiet)message('Нет связи с общей базой. Открыта сохранённая версия.');
 }
 const top=scrollY;
 if(page==='home'||page==='profile'||activeSet||location.hash.startsWith('#custom'))navigate(location.hash.startsWith('#custom')?location.hash.slice(1):routeKey(),true);else drawList();
 scrollTo(0,top);
 if(!modal.open&&location.hash.startsWith('#dorama-')&&!quiet)deepLink();
}
function boot(){
 identity=local('_identity',null)||Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
 persist('_identity',identity);
 applyData(local('_catalog',{items:{},prefs:null,hits:[],votes:[]}));
 saved=decode(JSON.stringify([...saved]));try{saved=decode(localStorage.getItem(localKey))}catch{}
 startProfile();navigate(location.hash.slice(1)||'home',true);loadSaved();loadCatalog();
 if(vk)init.then(async ok=>{
  if(!ok)return;
  try{viewer=await vk.send('VKWebAppGetUserInfo');if(page==='profile')drawList()}catch{}
 });
 else $('footer').insertAdjacentHTML('beforeend','<a href="https://vk.ru/app54996619">Открыть в ВК</a>');
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!modal.open)loadCatalog(true)});
}

