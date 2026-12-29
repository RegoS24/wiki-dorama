import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const stores=new Map(),listeners={};
let networks=0,mode='image';
const ctx={URL,Request,Response,AbortSignal,TextEncoder,crypto,setTimeout,
 self:{registration:{scope:'https://regos24.github.io/wiki-dorama/'},addEventListener:(type,fn)=>listeners[type]=fn},
 caches:{open:async id=>{
  if(!stores.has(id))stores.set(id,new Map());
  const m=stores.get(id),key=req=>typeof req==='string'?req:req.url;
  return {match:async req=>m.get(key(req))?.clone(),put:async(req,res)=>m.set(key(req),res.clone()),keys:async()=>[...m.keys()],delete:async req=>m.delete(key(req))};
 }},
 fetch:async(req)=>{networks++;if(mode==='cors-error'&&typeof req==='string')throw Error('CORS');
  return new Response('body',{headers:{'Content-Type':mode==='html'?'text/html':'image/webp'}})
 }
};
vm.runInNewContext(fs.readFileSync('poster-worker.js','utf8'),ctx);
function tryRequest(url,{destination='image',method='GET',headers={}}={}){
 let response;
 listeners.fetch({request:{url,destination,method,headers:new Headers(headers)},respondWith:p=>response=p});
 return response;
}
const official='https://1.vikiplatform.com/c/31706c/38b393c6ca.jpg?x=b&s=320x480&e=t&q=g';
assert.ok(await tryRequest(official));assert.ok(await tryRequest(official));
assert.equal(networks,1,'verified official poster is served by cache the second time');
assert.equal(tryRequest(official+'&token=private'),undefined,'arbitrary query strings are never cached');
assert.equal(tryRequest(official,{headers:{Authorization:'Bearer fake'}}),undefined);
assert.equal(tryRequest(official,{destination:'script'}),undefined);
const direct='https://images.metahub.space/poster/medium/tt12345/img';
mode='html';await tryRequest(direct);await tryRequest(direct);
assert.equal(networks,3,'HTML errors are not mislabeled as image cache hits');
mode='image';await tryRequest(direct);await tryRequest(direct);
assert.equal(networks,4);
const portrait='https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Example.jpg/300px-Example.jpg';
await tryRequest(portrait);await tryRequest(portrait);
assert.equal(networks,5,'direct actor image reused');
assert.equal(tryRequest('https://example.com/photo.jpg'),undefined);
assert.equal(tryRequest('https://wiki-dorama-cinema.buddingpanel17.chatgpt.site/api'),undefined);
const media='https://wiki-dorama-cinema.buddingpanel17.chatgpt.site/media/actor/440-gong-yoo';await tryRequest(media);await tryRequest(media);assert.equal(networks,6);assert.equal(tryRequest(media+'?private=1'),undefined);assert.equal(tryRequest('https://wiki-dorama-cinema.buddingpanel17.chatgpt.site/media-admin/import'),undefined);
const versioned='https://wiki-dorama-cinema.buddingpanel17.chatgpt.site/media/poster/334?v=abcdef123456';
await tryRequest(versioned);await tryRequest(versioned);assert.equal(networks,7);
assert.equal(tryRequest(versioned+'&token=private'),undefined);
assert.equal(tryRequest(media+'?v=abcdef123456'),undefined);
console.log('OK: public art cache reuses decoded media responses while excluding private requests and invalid types');
