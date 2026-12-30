// Public static release only. This command never publishes or requests credentials.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const conf=JSON.parse(fs.readFileSync('vk-hosting-config.json','utf8'));
if(conf.static_path!=='vk-dist'||conf.app_id!=='54996619')throw Error('Unexpected application');
const root='vk-dist';
if(fs.existsSync(root)&&!fs.existsSync(root+'/.wikidorama-build'))throw Error('Choose a clean build directory.');
if(fs.existsSync(root))fs.rmSync(root,{recursive:true});
fs.mkdirSync(root+'/public',{recursive:true});
fs.writeFileSync(root+'/.wikidorama-build','Wiki Dorama\n');
const temp=root+'/index.html';
execFileSync(process.execPath,['portable.mjs',temp]);
// The portable RU/offline document intentionally disables the common catalogue.
// A real VK Hosting release must not inherit that forced-local mode: it can
// synchronize the public catalogue and owner-approved art, with the client's
// existing safe fallback if the service is unreachable. Leave portable.mjs and
// the separate /ru and offline editions unchanged.
const raw=fs.readFileSync(temp,'utf8');
const marker='<meta name="local-edition" content="1">';
if(raw.split(marker).length!==2)throw Error('Missing/ambiguous portable edition marker');
let revision='source-build';
try{const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();if(/^[a-f0-9]{40}$/.test(head))revision=head;}catch{}
const html=raw.replace('<base href="../public/">','<base href="./public/">')
 .replace(marker,'<meta name="wiki-dorama-release" content="'+revision+'">')
 .replace('<title>Wiki Dorama — Версия для России</title>','<title>Wiki Dorama — Твой кинотеатр</title>');
if(html.includes(marker)||!html.includes('<base href="./public/">'))throw Error('Invalid VK production shell');
fs.writeFileSync(temp,html);
fs.copyFileSync('public/icon.svg',root+'/public/icon.svg');
fs.copyFileSync('public/winter-icon.svg',root+'/public/winter-icon.svg');
fs.cpSync('public/assets',root+'/public/assets',{recursive:true,filter:f=>fs.statSync(f).isDirectory()||/\.(webp|woff2|mp3|txt)$/.test(f)&&!/^public\/assets\/\d+\.webp$/.test(f)});
console.log('VK Mini Apps 54996619 · '+fs.readdirSync(root,{recursive:true}).length+' public build entries');
