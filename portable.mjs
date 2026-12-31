// Static entrance and a standalone file from the exact same public client.
import {readFileSync as read,writeFileSync as write,mkdirSync,readdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {Script} from 'node:vm';
const html=read('public/index.html','utf8');
const src=name=>read('public/'+name,'utf8');
const scriptNames=[...html.matchAll(/<script defer src="([\w./-]+\.js)"[^>]*><\/script>/g)].map(m=>m[1]);
const styleNames=[...html.matchAll(/<link rel="stylesheet" [^>]*href="([\w.-]+\.css)">/g)].map(m=>m[1]);
if(scriptNames.at(-1)!=='app.js'||!scriptNames.includes('assets/vk-bridge.js')||styleNames.length<5)throw Error('Missing client files');
function inline(source){
 new Script(source);
 if(/<\/script/i.test(source))throw Error('Unexpected closing script tag');
 return '<script>\n'+source+'\n</script>';
}
function asData(path){
 const type={webp:'image/webp',woff2:'font/woff2',mp3:'audio/mpeg',svg:'image/svg+xml'}[path.split('.').at(-1)];
 if(!type)throw Error(path);
 return 'data:'+type+';base64,'+read('public/'+path).toString('base64');
}
function assets(){
 const files={};
 for(const name of readdirSync('public/assets',{recursive:true})){
  if(/\.(webp|mp3|woff2)$/.test(name)&&!/^\d+\.webp$/.test(name)&&!/^thumbs\//.test(name))files[name]=asData('assets/'+name);
 }
 if(!files['posters/191.webp']||!files['posters/1894.webp'])throw Error('Missing offline images');
 return inline('const offlineAssets='+JSON.stringify(files)+';\n'+String.raw`
 function fileCover(d){
  const image=offlineAssets['posters/'+d.id+'.webp'];
  if(image)return image;
  const lines=(d.title.match(/.{1,14}(?:\s|$)|.{1,14}/gu)||[]).slice(0,5);
  const title=lines.map((word,i)=>'<text x="150" y="'+(206-14*lines.length+i*31)+'" font-size="21">'+esc(word)+'</text>').join('');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450"><defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="'+tone(d)+'"/><stop offset="1" stop-color="#15192e"/></linearGradient></defs><rect width="300" height="450" fill="url(#a)"/><g text-anchor="middle" fill="#fff" font-family="sans-serif"><text x="150" y="78" font-size="28">✦</text>'+title+'<text x="150" y="388" font-size="18">'+d.year+'</text><text x="150" y="415" font-size="13">Постер недоступен без сети</text></g></svg>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg).replaceAll('(','%28').replaceAll(')','%29');
 }
 `);
}
function packedStrings(js){
 return js.replace(/assets\/([^"\n]{1,130}?\.webp)(?=["\)])/g,(m,name)=>{
   if(name.includes("'"))return m;
   return '$'+'{offlineAssets[`'+name+'`]}';
  }).replace(/'assets\/([\w-]+\.(?:webp|mp3))'/g,"offlineAssets['$1']")
  .replace("'assets/season-'+i+'.webp'","offlineAssets['season-'+i+'.webp']")
  .replace("'assets/feature-'+defaultBanners.indexOf(d.id)+'.webp'","offlineAssets['feature-'+defaultBanners.indexOf(d.id)+'.webp']");
}
function render(file){
 const options='<meta name="local-edition" content="1"><meta name="catalog-mode" content="pages">'+
  (file?'<meta name="file-edition" content="1"><meta http-equiv="Content-Security-Policy" content="default-src \u0027none\u0027; script-src \u0027unsafe-inline\u0027; style-src \u0027unsafe-inline\u0027; img-src data:; font-src data:; media-src data:; form-action \u0027none\u0027; base-uri \u0027none\u0027">':'<base href="../public/">');
 let shell=html.replace('<meta charset="utf-8">','<meta charset="utf-8">'+options)
  .replace(/<script defer src="[\w./-]+\.js"[^>]*><\/script>/g,'')
  .replace(/<link rel="stylesheet" [^>]+>/g,'')
  .replace(/<div class="rescue">.*?<\/div>/,'<div class="rescue"><a href="https://regos24.github.io/wiki-dorama/">Основной сайт</a></div>')
  .replace(/<title>.*?<\/title>/,'<title>Wiki Dorama — '+(file?'Каталог без сети':'Версия для России')+'</title>');
 let style=styleNames.map(src).join('\n');
 if(file){
  style=style.replace(/url\((assets\/[\w.-]+)\)/g,(_,name)=>'url('+asData(name)+')');
  shell=shell.replaceAll('="winter-icon.svg"','="'+asData('winter-icon.svg')+'"').replace('="assets/viki-0.webp"','="'+asData('assets/viki-0.webp')+'"');
 }
 const bridge=file?'':inline(src('assets/vk-bridge.js')+'\n;window.wikiStartVK()');
 const scripts=scriptNames.filter(n=>!n.startsWith('assets/')).map(name=>inline(file?packedStrings(src(name)):src(name))).join('\n');
 const boot=file?assets():'';
 shell=shell.replace('</head>',()=>bridge+'<style>'+style+'</style></head>');
 return shell.replace('</body>',()=>boot+'\n'+scripts+'\n</body>');
}
const target=process.argv[2]||'ru/index.html';
const file=process.argv[3]==='--offline';
mkdirSync(dirname(target),{recursive:true});
const result=render(file);
write(target,result);
console.log(target,Buffer.byteLength(result),'bytes');

