import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync('public/index.html','utf8');
const early=html.match(/<script>([\s\S]*?)<\/script>/)[1];
assert.match(html,/<html[^>]+data-theme="dark"/);assert.match(html,/html\[data-theme=light\] #opening\{background:#f5f6fb/);assert.doesNotMatch(html,/@media\(prefers-color-scheme:dark\)\{#opening/);
function boot(values={},systemDark=false,search=''){
 const store=new Map(Object.entries(values)),meta={},root={dataset:{},style:{}};const context={URLSearchParams,location:{search},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},document:{documentElement:root,querySelector:()=>meta},window:{matchMedia:()=>({matches:systemDark}),addEventListener(){}},setTimeout(){}};runInNewContext(early,context);return {context,store,root,meta};
}
const mode='wiki_dorama_appearance_v1';
for(const [v,sys,search,expected] of [[{},false,'','dark'],[{},true,'','dark'],[{[mode]:'dark'},false,'','dark'],[{[mode]:'light'},true,'','light'],[{[mode]:'auto'},true,'','dark'],[{[mode]:'auto'},false,'','light'],[{},false,'?vk_app_id=54996619&vk_scheme=space_gray','dark'],[{},true,'?vk_app_id=54996619&vk_scheme=bright_light','light'],[{wiki_dorama_likes_v1_browser_cinema:JSON.stringify({theme:'light'})},true,'','light'],[{wiki_dorama_google_session_v2:'test',wiki_dorama_likes_v1_browser_cinema:JSON.stringify({theme:'light'})},false,'','dark']]){
 const b=boot(v,sys,search);assert.equal(b.root.dataset.theme,expected);assert.equal(b.root.style.colorScheme,expected);assert.equal(b.meta.content,expected==='dark'?'#0b0c14':'#f5f6fb');
}
const b=boot();const controls={};const context={...b.context,matchMedia:()=>({matches:false}),$:(s)=>s.includes('meta')?b.meta:controls,icon:()=>'',me:{theme:'dark'}};const fn=readFileSync('public/social.js','utf8').split('function watchAppearance')[0];runInNewContext(fn+'\npaintTheme();me.theme="light";paintTheme();',context);assert.equal(b.store.get(mode),'light');assert.equal(b.root.dataset.theme,'light');assert.equal(boot({[mode]:b.store.get(mode)},true).root.dataset.theme,'light');
console.log('OK: pre-paint dark/light/auto, system mismatch, VK appearance, existing Google session, persisted mode after theme switch');
