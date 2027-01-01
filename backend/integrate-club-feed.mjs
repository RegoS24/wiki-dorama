// Build a staging copy of the EXISTING service source, not a replacement server.
// This helper refuses unfamiliar auth / routing layouts and does not touch the live file.
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {resolve} from 'node:path';
const [, ,input,output]=process.argv;
if(!input||!output||resolve(input)===resolve(output))throw Error('Provide separate source and staging output paths.');
let service=read(input,'utf8');
if(service.includes('function clubFeedAPI('))throw Error('Already integrated; stop and inspect.');
const route="if(['showcase','myCard','publishCard','react','problem','resolved','probe','community.list','community.feed','community.state','community.follow'].includes(op))return clubAPI({data,viewerId,editor,all,q,json,error});";
const auth="viewerId='p:'+token;";
if(!service.includes(route)||!service.includes(auth)||service.indexOf(auth)>service.indexOf(route)||!service.includes("SELECT 1 FROM profiles WHERE token_hash=?")||!service.includes('const vkPublicOps=['))throw Error('Unknown server routing or authentication; no changes made.');
const additional=['club.feed','club.post','club.publish','club.comments','club.comment','club.react','club.vote','club.image','club.report','club.moderate','club.leaders','club.awards','club.claim'];
service=service.replace('const vkPublicOps=[',`const vkPublicOps=[${additional.map(s=>JSON.stringify(s)).join(',')},`);
service=service.replace(route,`if(clubOps.includes(op))return clubFeedAPI({data,viewerId,editor,all,q,json,error,env,baseCatalogLimit:typeof baseCatalogLimit==='number'?baseCatalogLimit:1894});\n ${route}`);
const extension=read(new URL('./club-feed.mjs',import.meta.url),'utf8').replace('export async function clubFeedAPI(', 'async function clubFeedAPI(').replace(/\nexport \{clubOps,clubWeek,clubCardRank\};\s*$/,'\n');
write(output,extension+'\n'+service);
console.log('CLUB_STAGING_INTEGRATED');
