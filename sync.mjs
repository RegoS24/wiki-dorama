import {readFileSync,writeFileSync} from 'node:fs';
// GitHub Pages serves the root. Node serves the same files from public/.
const page=readFileSync('public/index.html','utf8');
writeFileSync('index.html',page.replace('<head>','<head>\n<base href="./public/">\n<meta name="catalog-mode" content="pages">'));
