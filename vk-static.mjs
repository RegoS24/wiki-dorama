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
const html=fs.readFileSync(temp,'utf8').replace('<base href="../public/">','<base href="./public/">');
fs.writeFileSync(temp,html);
fs.copyFileSync('public/icon.svg',root+'/public/icon.svg');
fs.copyFileSync('public/winter-icon.svg',root+'/public/winter-icon.svg');
fs.cpSync('public/assets',root+'/public/assets',{recursive:true,filter:f=>fs.statSync(f).isDirectory()||/\.(webp|woff2|mp3|txt)$/.test(f)&&!/^public\/assets\/\d+\.webp$/.test(f)});
console.log('VK Mini Apps 54996619 · '+fs.readdirSync(root,{recursive:true}).length+' public build entries');
