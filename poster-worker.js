// Static Wiki Dorama assets only. No sessions, account requests, VK launch URLs or players.
const release='bc68d6d2a486';
const scope=new URL(self.registration.scope);
const shell='wiki-dorama-shell-'+scope.pathname+'-'+release;
const artCache='wiki-dorama-art-v2';
const serviceOrigin='https://wiki-dorama-cinema.buddingpanel17.chatgpt.site';
const root=new URL('./',scope).href;
const file=name=>new URL('public/'+name,scope).href;
const hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
const clean={credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'};
const backup=scope.origin===serviceOrigin?'https://regos24.github.io/wiki-dorama/':serviceOrigin+'/app/';
function networkTimeout(ms){
 if(AbortSignal.timeout)return AbortSignal.timeout(ms);
 const controller=new AbortController();
 setTimeout(()=>controller.abort(),ms);return controller.signal;
}
async function scriptOrStyle(url,version){
 for(const target of [url,backup+url.slice(root.length)]){
  try{
   const r=await fetch(target,{...clean,signal:networkTimeout(9500)});
   if(r.ok&&hex(await crypto.subtle.digest('SHA-256',await r.clone().arrayBuffer())).slice(0,12)===version)return r;
  }catch{}
 }
 throw Error('Unavailable release file');
}
async function saveRelease(){
 const bucket=await caches.open(shell);
 if(await bucket.match(root))return;
 const page=await fetch(root,{...clean,cache:'reload'});
 if(!page.ok||!page.headers.get('Content-Type')?.includes('text/html'))throw Error('Missing release');
 const html=await page.clone().text();
 if(hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(html))).slice(0,12)!==release)throw Error('Release in progress');
 const files=Array.from(html.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css))\?v=([a-f0-9]{12})"/g));
 if(files.length<30||files.some(([,name])=>name.includes('..')))throw Error('Incomplete release');
 try{
  async function next(){
   while(files.length){
    const [,path,v]=files.pop(),url=file(path)+'?v='+v;
    const r=await scriptOrStyle(url,v);
    await bucket.put(url,r);
   }
  }
  await Promise.all([next(),next(),next(),next()]);
  await bucket.put(root,page);
 }catch(e){await caches.delete(shell);throw e}
}
self.addEventListener('install',e=>e.waitUntil(saveRelease()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key!==shell&&(key.startsWith('wiki-dorama-shell-'+scope.pathname+'-')||key==='wiki-dorama-art-v1'))await caches.delete(key);
 await self.clients.claim();
})()));
async function openPage(req){
 let response;
 try{
  response=await fetch(req,{signal:networkTimeout(6000)});
  if(response.status<500)return response;
 }catch{}
 const cached=await (await caches.open(shell)).match(root);
 return cached||response||Response.error();
}
async function publicImage(req,remote){
 let bucket;
 try{
  bucket=await caches.open(artCache);
  const old=await bucket.match(req);
  if(old)return old;
 }catch{}
 let result;
 if(remote)result=await fetch(req.url,{...clean,mode:'cors'});
 else{
  try{result=await fetch(req,{signal:networkTimeout(5000)})}catch{}
  if(!result?.ok)result=await fetch(backup+req.url.slice(root.length),{...clean,signal:networkTimeout(6000)});
 }
 if(bucket&&result.ok&&/^(image\/|font\/woff2)/i.test(result.headers.get('Content-Type')||'')){
  try{
   await bucket.put(req,result.clone());
   const keys=await bucket.keys();
   if(keys.length>160)await Promise.all(keys.slice(0,keys.length-140).map(k=>bucket.delete(k)));
  }catch{}
 }
 return result;
}
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||req.headers.has('Authorization')||req.headers.has('Range'))return;
 const own=u.origin===scope.origin&&u.pathname.startsWith(scope.pathname);
 const relative=own&&u.pathname.slice(scope.pathname.length);
 if(own&&req.mode==='navigate'&&['','index.html'].includes(relative)){
  event.respondWith(openPage(req));return;
 }
 if(own&&/^public\/[\w./-]+\.(?:css|js)$/.test(relative)&&/^\?v=[0-9a-f]{12}$/.test(u.search)){
  event.respondWith(caches.open(shell).then(c=>c.match(req)).catch(()=>null).then(hit=>hit||scriptOrStyle(req.url,u.search.slice(3))));return;
 }
 if(u.search)return;
 const remote=u.origin===serviceOrigin&&/^\/(?:poster|cast)\/\d+$/.test(u.pathname);
 const local=own&&/^public\/(?:icon\.svg|assets\/[\w/-]+\.(?:webp|woff2))$/.test(relative);
 if(remote&&req.destination==='image'||local&&['image','font'].includes(req.destination))event.respondWith(publicImage(req,remote));
});

self.addEventListener('message',e=>{
 if(e.data!=='wiki-dorama:offline-status'||!e.ports?.[0])return;
 e.waitUntil((async()=>{
  let ready=false;
  try{
   const bucket=await caches.open(shell);
   const page=await bucket.match(root);
   if(page){
    const files=Array.from((await page.text()).matchAll(/(?:src|href)="([\w./-]+\.(?:js|css)\?v=[a-f0-9]{12})"/g));
    const saved=new Set((await bucket.keys()).map(k=>k.url));
    ready=files.length>=30&&files.every(([,path])=>saved.has(file(path)));
   }
  }catch{}
  e.ports[0].postMessage(ready);
 })());
});
