function videoSource(input){
 let raw=String(input).trim();
 if(/^<iframe\s/i.test(raw))raw=raw.match(/\ssrc\s*=\s*["']([^"']+)["']/i)?.[1]||'';
 raw=raw.replace(/&amp;/g,'&');
 if(/^\/\//.test(raw))raw='https:'+raw;
 if(!/^https?:\/\//i.test(raw))raw='https://'+raw;
 let u;
 try{u=new URL(raw)}catch{}
 const bad=()=>{throw Error('Нужна ссылка или код плеера VK Видео или Kodik.')};
 if(u&&u.protocol==='https:'&&['kodikplayer.com','kodikonline.com','kodik.info'].includes(u.hostname)&&!u.port&&!u.username&&!u.password&&/^\/(serial|seria|video|movie)\/[0-9]+\/[a-zA-Z0-9_-]{6,128}(?:\/\d{2,4}p)?\/?$/.test(u.pathname)){
  const embed=u.origin+u.pathname;
  return {link:embed,embed,url:embed,kodik:true};
 }
 if(!u||! /^(?:(?:m|www)\.)?(vk\.com|vk\.ru|vkvideo\.ru)$/.test(u.hostname)||u.username||u.password||u.port)bad();
 let owner,id,hash='';
 if(u.pathname==='/video_ext.php'){
  owner=u.searchParams.get('oid');id=u.searchParams.get('id');hash=u.searchParams.get('hash')||'';
 }else{
  const path=u.searchParams.get('z')||u.pathname;
  const m=path.match(/^\/?(?:video|clip)(-?\d+)_(\d+)(?:\/|$|\?)/);
  if(!m)bad();[,owner,id]=m;
 }
 if(!/^-?[1-9]\d{0,14}$/.test(owner)||!(/^[1-9]\d{0,14}$/).test(id)||!(/^[a-zA-Z0-9_-]{0,160}$/).test(hash))bad();
 const link='https://vkvideo.ru/video'+owner+'_'+id;
 const embed='https://vkvideo.ru/video_ext.php?oid='+owner+'&id='+id+(hash?'&hash='+hash:'');
 return {link,embed,url:hash?embed:link};
}
function cleanTitle(data){
 function field(v,max,desc){
  if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw Error('Проверь поле «'+desc+'».');
  return v.trim();
 }
 const year=Number(data.year);
 if(!Number.isInteger(year)||year<1900||year>2100)throw Error('Проверь год выпуска.');
 const title=field(data.title,120,'Название'),plot=field(data.plot,1400,'Описание'),why=field(data.why,600,'Почему стоит посмотреть');
 if(!Array.isArray(data.videos)||data.videos.length>600)throw Error('Можно добавить до 600 видео.');
 const seen=new Set();
 const videos=data.videos.map((v,i)=>{
  const name=field(v.name,100,'Подпись видео '+(i+1));
  const parsed=videoSource(v.url);
  if(seen.has(parsed.link))throw Error('Это видео уже добавлено. Проверь строку '+(i+1)+'.');
  seen.add(parsed.link);
  const season=Number(v.season||1),episode=Number(v.episode||i+1),voice=field(v.voice||'Оригинал',60,'Озвучка');
  if(![season,episode].every(x=>Number.isInteger(x)&&x>0&&x<=9999))throw Error('Проверь сезон и номер серии.');
  const track=['dub','sub','original'].includes(v.track)?v.track:/субтит|subs?/i.test(voice)?'sub':voice==='Оригинал'?'original':'dub';
  const intro=Number(v.intro||0);
  if(!Number.isInteger(intro)||intro<0||intro>3600)throw Error('Проверь окончание заставки.');
  return {...(intro?{intro}:{}),name,url:parsed.url,season,episode,voice,track};
 });
 return {title,plot,year,why,videos};
}
