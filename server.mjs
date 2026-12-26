import http from 'node:http';
import fs from 'node:fs';
import {createHmac,timingSafeEqual} from 'node:crypto';
import {stringify} from 'node:querystring';
import {cleanTitle,dramas} from './api.mjs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('./public/',import.meta.url));
const dir=path.resolve(process.env.DATA_DIR||'data'),db=path.join(dir,'catalog.json');
const {VK_APP_ID,VK_OWNER_ID,VK_APP_SECRET}=process.env;
if(![VK_APP_ID,VK_OWNER_ID].every(x=>/^[1-9]\d+$/.test(x))||!VK_APP_SECRET)throw Error('Задай VK_APP_ID, VK_OWNER_ID и VK_APP_SECRET на сервере.');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain','.webp':'image/webp'};
const files=new Map();
for(const f of fs.readdirSync(root,{recursive:true})){
 const type=types[path.extname(f)];if(type)files.set('/'+f.split(path.sep).join('/'),{type,buffer:fs.readFileSync(path.join(root,f))});
}
fs.mkdirSync(dir,{recursive:true});
function validId(i){return Number.isInteger(i)&&i>=1&&i<=dramas.length}
function readCatalog(src,importing=false){
 const data=JSON.parse(fs.readFileSync(src,'utf8').replace(/^\uFEFF/,'')),result={};
 for(const [k,v] of Object.entries(data)){
  if(!validId(Number(k))||String(Number(k))!==k)throw Error('Неизвестный тайтл '+k);
  result[k]={...cleanTitle(v),rev:importing?1:v.rev};
 }
 return result;
}
function save(items){
 fs.writeFileSync(db+'.tmp',JSON.stringify(items),{mode:0o600});
 fs.renameSync(db+'.tmp',db);
}
const seed=path.join(dir,'catalog-import.json');
if(!fs.existsSync(db)&&fs.existsSync(seed))save(readCatalog(seed,true));
let items=fs.existsSync(db)?readCatalog(db):{};
function creator(raw){
 if(!raw||raw.length>12000)return false;
 const p=new URLSearchParams(raw);
 if(p.get('vk_user_id')!==VK_OWNER_ID||p.get('vk_app_id')!==VK_APP_ID||!/^\d{10}$/.test(p.get('vk_ts')))return false;
 const dt=Date.now()/1000-Number(p.get('vk_ts'));
 if(dt>3600||dt< -60)return false;
 const sign=p.get('sign');
 if(!sign||!(/^[a-zA-Z0-9_-]{43}$/).test(sign)||new Set(p.keys()).size!==[...p.keys()].length)return false;
 const data=Object.fromEntries([...p.keys()].filter(k=>k.startsWith('vk_')).sort().map(k=>[k,p.get(k)]));
 const expected=createHmac('sha256',VK_APP_SECRET).update(stringify(data)).digest('base64url');
 return timingSafeEqual(Buffer.from(expected),Buffer.from(sign));
}
export const server=http.createServer(async(req,res)=>{
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Cache-Control','no-store');
 const json=(obj,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj))};
 try{
  const pathname=req.url.split('?')[0];
  if(pathname!=='/api/catalog'){
   const f=files.get(pathname==='/'?'/index.html':pathname);
   if(!f||!['GET','HEAD'].includes(req.method))return json({},404);
   res.writeHead(200,{'Content-Type':f.type});return res.end(f.buffer);
  }
  const editor=creator(req.headers['x-vk-launch']);
  if(req.method==='GET')return json({editor,items});
  if(req.method!=='PUT')return json({},405);
  if(!editor||req.headers['x-wiki-editor']!=='1'||req.headers['content-type']!=='application/json')return json({error:'Править может только создатель. Открой приложение заново в ВК.'},403);
  const chunks=[];let size=0;
  for await(const b of req){size+=b.length;if(size>200000)return json({error:'Слишком большой объём данных.'},413);chunks.push(b)}
  let d,next;
  try{
   d=JSON.parse(Buffer.concat(chunks).toString());
   if(!validId(d.id))throw Error('Неверный номер тайтла.');
   next=cleanTitle(d);
  }catch(e){return json({error:e.message},400)}
  if((items[d.id]?.rev||0)!==d.rev)return json({error:'Карточка изменилась. Обнови страницу.'},409);
  const update={...items,[d.id]:{...next,rev:d.rev+1}};
  save(update);items=update;return json(items[d.id]);
 }catch{return json({error:'Ошибка сервера. Изменения не сохранены.'},500)}
});
if(process.argv[1]===fileURLToPath(import.meta.url))server.listen(Number(process.env.PORT||3000),'0.0.0.0');
