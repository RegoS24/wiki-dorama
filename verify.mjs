import {strict as assert} from 'node:assert';
import {createHmac,randomBytes} from 'node:crypto';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {dramas,cleanTitle} from './api.mjs';
const DATA_DIR=mkdtempSync(join(tmpdir(),'wiki-'));
Object.assign(process.env,{VK_APP_ID:'123',VK_OWNER_ID:'456',VK_APP_SECRET:randomBytes(32).toString('hex'),DATA_DIR});
const fixture={...dramas[20],videos:[]};
const {writeFileSync}=await import("node:fs");
writeFileSync(join(DATA_DIR,"catalog-import.json"),JSON.stringify({21:fixture}));
const {server}=await import('./server.mjs');
function launch(user='456',now=Math.floor(Date.now()/1000)){
 const params='vk_app_id=123&vk_platform=desktop_web&vk_ts='+now+'&vk_user_id='+user;
 return params+'&sign='+createHmac('sha256',process.env.VK_APP_SECRET).update(params).digest('base64url');
}
const item={...dramas[0],rev:0,videos:[{name:'Первая серия',url:'https://vk.ru/video-100_120'},{name:'Вторая серия',url:'<iframe src="https://vkvideo.ru/video_ext.php?oid=-100&amp;id=121&amp;hash=abcdef"></iframe>'}]};
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port;
 const request=(sign,data)=>fetch(url+'/api/catalog',{method:data?'PUT':'GET',headers:{'X-VK-Launch':sign,'X-Wiki-Editor':'1','Content-Type':'application/json'},body:JSON.stringify(data)});
 assert.equal((await request('')).status,200);
 assert.equal((await (await request('')).json()).editor,false);
 assert.equal((await (await request(launch())).json()).editor,true);
 for(const sign of ['',launch('457'),launch('456',1623331234)])assert.equal((await request(sign,item)).status,403);
 assert.equal((await request(launch(),{...item,videos:[{name:'Нет',url:'https://example.org'}]})).status,400);
 assert.equal((await request(launch(),item)).status,200);
 assert.equal((await request(launch(),item)).status,409);
 const get=await (await request('')).json();
 assert.equal(get.items[21].title,dramas[20].title);
 assert.equal(get.items[1].videos[1].url,'https://vkvideo.ru/video_ext.php?oid=-100&id=121&hash=abcdef');
 assert.deepEqual(get.items,JSON.parse(readFileSync(join(DATA_DIR,'catalog.json'))));
 assert.throws(()=>cleanTitle({...item,videos:[item.videos[0],item.videos[0]]}));
 assert.equal((await fetch(url+'/server.mjs')).status,404);
 for(const d of dramas)assert.equal((await fetch(url+'/assets/'+d.id+'.webp')).status,200);
 console.log('OK: owner, viewer, expired session, link and embed, duplicate, revision, JSON persistence, 21 posters');
}finally{server.close();rmSync(DATA_DIR,{force:true,recursive:true})}
