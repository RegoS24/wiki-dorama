// Only cache public images. Never intercept API calls, HTML, VK or playback.
const bucket='wiki-dorama-art-v1';
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||req.destination!=='image')return;
 const local=u.origin===self.location.origin&&u.pathname.startsWith(new URL('public/assets/',self.registration.scope).pathname)&&u.pathname.endsWith('.webp');
 const backup=u.origin==='https://wiki-dorama-cinema.buddingpanel17.chatgpt.site'&&/^\/poster\/\d+$/.test(u.pathname);
 if(!local&&!backup)return;
 event.respondWith((async()=>{
  let cache,hit;
  try{cache=await caches.open(bucket);hit=await cache.match(req)}catch{}
  const refresh=async()=>{
   const r=await fetch(backup?new Request(u.href,{credentials:'omit',mode:'cors'}):req);
   if(cache&&r.ok&&r.headers.get('Content-Type')?.startsWith('image/')){
    try{
     await cache.put(req,r.clone());
     const keys=await cache.keys();
     for(const k of keys.slice(0,Math.max(0,keys.length-140)))await cache.delete(k);
    }catch{}
   }
   return r;
  };
  if(hit){event.waitUntil(refresh().catch(()=>{}));return hit}
  return refresh();
 })());
});
