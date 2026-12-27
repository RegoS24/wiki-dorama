import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
// Keep the Pages entry point and the exact client revision together in caches.
const page=readFileSync('public/index.html','utf8').replace(/(src|href)="([\w./-]+\.(?:js|css))"/g,(_,attribute,file)=>{
 const rev=createHash('sha256').update(readFileSync('public/'+file)).digest('hex').slice(0,12);
 return attribute+'="'+file+'?v='+rev+'"';
});
writeFileSync('index.html',page.replace('<head>','<head>\n<base href="./public/">\n<meta name="catalog-mode" content="pages">'));

const digest=createHash('sha256').update(readFileSync('index.html')).digest('hex').slice(0,12);
const worker=readFileSync('poster-worker.js','utf8');
const snapshot=JSON.stringify(readFileSync('index.html','utf8'));
writeFileSync('poster-worker.js',worker.replace(/const release='[a-f0-9]{12}';/,"const release='"+digest+"';")
 .replace(/^const offlineDocument=.*;$/m,()=> 'const offlineDocument='+snapshot+';'));
