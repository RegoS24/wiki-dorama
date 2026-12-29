// Dedicated scheduled worker. No public endpoints, recipient data, or provider credentials.
export default {
 async fetch(){return new Response('Not found',{status:404})},
 async scheduled(controller,env,ctx){
  ctx.waitUntil((async()=>{
   if(!/^[a-f0-9]{64}$/.test(env.TRACK_SWEEP_KEY||''))throw Error('Notification sweep not configured');
   const r=await fetch('https://wiki-dorama-cinema.buddingpanel17.chatgpt.site/api',{
    method:'POST',redirect:'error',headers:{Authorization:'Bearer '+env.TRACK_SWEEP_KEY,'Content-Type':'application/json'},body:JSON.stringify({op:'track.sweep'}),signal:AbortSignal.timeout(110000)
   });
   if(!r.ok)throw Error('Episode notification check failed: HTTP '+r.status);
   const result=await r.json();if(!result.ok)throw Error('Episode notification check failed');
  })());
 }
};
