import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
// Keep the Pages entry point and the exact client revision together in caches.
const page=readFileSync('public/index.html','utf8').replace(/(src|href)="([\w./-]+\.(?:js|css))"/g,(_,attribute,file)=>{
 const rev=createHash('sha256').update(readFileSync('public/'+file)).digest('hex').slice(0,12);
 return attribute+'="'+file+'?v='+rev+'"';
});
writeFileSync('index.html',page.replace('<head>','<head>\n<base href="./public/">\n<meta name="catalog-mode" content="pages">'));
