'use strict';
// A single retry for read operations only. Never replay a mutation or send user credentials elsewhere.
function requestTimeout(ms){
 if(AbortSignal.timeout)return AbortSignal.timeout(ms);
 const controller=new AbortController();
 setTimeout(()=>controller.abort(),ms);return controller.signal;
}
const retryReads=new Set(['load','reviews','myPosts','myCard','showcase','panel','profile.read','kodik']);
async function serviceRequest(op,body){
 const read=retryReads.has(op);
 const send=ms=>fetch(service+'/api',{method:'POST',credentials:'omit',referrerPolicy:'strict-origin',body,redirect:'error',signal:requestTimeout(ms)});
 if(!read)return send(op==='upload'?45000:14000);
 try{
  const result=await send(op==='kodik'?14000:6500);
  if(![502,503,504].includes(result.status)||navigator.onLine===false)return result;
 }catch(error){if(navigator.onLine===false)throw error}
 await new Promise(resolve=>setTimeout(resolve,450+Math.random()*450));
 return send(10500);
}
let reconnectTimer,reconnectFailures=0;
function watchCatalog(ok){
 clearTimeout(reconnectTimer);
 if(ok){reconnectFailures=0;return}
 if(document.hidden||navigator.onLine===false)return;
 const ms=Math.min(120000,5000*2**Math.min(reconnectFailures++,5));
 reconnectTimer=setTimeout(()=>{
  if(document.hidden||navigator.onLine===false||online)return;
  loadCatalog(true);
 },ms+Math.random()*1000);
}
function monitorArt(){
 if(!('IntersectionObserver'in window))return;
 const waits=new WeakMap();
 function cancel(el){clearTimeout(waits.get(el));waits.delete(el)}
 function arm(el){
  cancel(el);
  const src=el.src;
  if(!el.isConnected||el.complete||!src||src.startsWith('data:'))return;
  const ms=src.startsWith(service+'/')?10500:4400;
  waits.set(el,setTimeout(()=>{
   if(!el.isConnected||el.complete||el.src!==src)return;
   imageFallback({target:el});if(el.src!==src)arm(el);
  },ms));
 }
 const observer=new IntersectionObserver(items=>{
  for(const entry of items)if(entry.isIntersecting)arm(entry.target);else cancel(entry.target);
 },{rootMargin:'140px'});
 const selector='.poster img,.rail img,.still img,.suggestion img,img[data-actor],.activity [data-open] img,.fan img';
 function inspect(node,added){
  if(node.nodeType!==1)return;
  const apply=el=>{if(added)observer.observe(el);else{observer.unobserve(el);cancel(el)}};
  if(node.matches(selector))apply(node);
  node.querySelectorAll(selector).forEach(apply);
 }
 new MutationObserver(records=>{for(const r of records){
  r.addedNodes.forEach(n=>inspect(n,true));r.removedNodes.forEach(n=>inspect(n,false));
 }}).observe(document.body,{childList:true,subtree:true});
 document.addEventListener('load',e=>{if(e.target.tagName==='IMG')cancel(e.target)},true);
 document.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&e.target.matches(selector))arm(e.target)},true);
 inspect(document.body,true);
}
async function guideBackup(path,source){
 try{
  const r=await fetch(service+'/guide/'+path,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:requestTimeout(5200)});
  if(r.ok)return await r.json();
 }catch{}
 return source();
}
