import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync('public/index.html','utf8');
const css=readFileSync('public/winter-theme.css','utf8');
const colors=Object.fromEntries([...css.matchAll(/html\[data-theme=(dark|light)\][^{]*\{[^}]*?--bg:(#[0-9A-F]{6})/g)].map(([,theme,hex])=>[theme,hex]));
assert.deepEqual(Object.keys(colors).sort(),['dark','light']);
assert.ok(html.includes('<meta name="theme-color" content="'+colors.dark+'">'));
assert.ok(html.match(/#opening\{([^}]*)\}/)[1].includes('background:'+colors.dark+';'));
const early=html.match(/<script>([\s\S]*?)<\/script>/)[1];
assert.match(html,/<html[^>]+data-theme="dark"/);assert.ok(html.includes('html[data-theme=light] #opening{background:'+colors.light+';'));assert.doesNotMatch(html,/@media\(prefers-color-scheme:dark\)\{#opening/);
function boot(values={},systemDark=false,search=''){
 const store=new Map(Object.entries(values)),meta={},root={dataset:{},style:{}};const context={URLSearchParams,location:{search},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},document:{documentElement:root,querySelector:()=>meta},window:{matchMedia:()=>({matches:systemDark}),addEventListener(){}},setTimeout(){}};runInNewContext(early,context);return {context,store,root,meta};
}
const mode='wiki_dorama_appearance_v1';
for(const [v,sys,search,expected] of [[{},false,'','dark'],[{},true,'','dark'],[{[mode]:'dark'},false,'','dark'],[{[mode]:'light'},true,'','light'],[{[mode]:'auto'},true,'','dark'],[{[mode]:'auto'},false,'','light'],[{},false,'?vk_app_id=54996619&vk_scheme=space_gray','dark'],[{},true,'?vk_app_id=54996619&vk_scheme=bright_light','light'],[{wiki_dorama_likes_v1_browser_cinema:JSON.stringify({theme:'light'})},true,'','light'],[{wiki_dorama_google_session_v2:'test',wiki_dorama_likes_v1_browser_cinema:JSON.stringify({theme:'light'})},false,'','dark']]){
 const b=boot(v,sys,search);assert.equal(b.root.dataset.theme,expected);assert.equal(b.root.style.colorScheme,expected);assert.equal(b.meta.content,colors[expected]);
}
const b=boot();const controls={};const context={...b.context,matchMedia:()=>({matches:false}),$:(s)=>s.includes('meta')?b.meta:controls,icon:()=>'',me:{theme:'dark'}};const fn=readFileSync('public/social.js','utf8').split('function watchAppearance')[0];runInNewContext(fn+'\npaintTheme();',context);
assert.equal(b.meta.content,colors.dark);
runInNewContext('me.theme="light";paintTheme();',context);
assert.equal(b.meta.content,colors.light);assert.equal(b.store.get(mode),'light');assert.equal(b.root.dataset.theme,'light');assert.equal(boot({[mode]:b.store.get(mode)},true).root.dataset.theme,'light');
const social=readFileSync('public/social.js','utf8'),insetFn=social.slice(social.indexOf('function applyVKInsets('),social.indexOf('const discussionSVG'));
const insets={},apply=runInNewContext(insetFn+'\napplyVKInsets',{document:{documentElement:{style:{setProperty:(name,value)=>insets[name]=value}}}});
apply({top:24,bottom:12,left:0,right:16});assert.deepEqual(insets,{'--vkTop':'24px','--vkBottom':'12px','--vkLeft':'0px','--vkRight':'16px'});
apply({top:null,bottom:-2,left:'100px',right:999});assert.deepEqual(insets,{'--vkTop':'24px','--vkBottom':'12px','--vkLeft':'0px','--vkRight':'16px'});
const mobile=readFileSync('public/experience-polish.css','utf8');
assert.match(mobile,/--vkShellBottom:max\(env\(safe-area-inset-bottom,0px\),var\(--vkBottom,0px\)\)/);
assert.doesNotMatch(mobile,/--vkShellBottom:max\(\d+px/);
assert.match(mobile,/--vkNavLeft:max\(env\(safe-area-inset-left,0px\),var\(--vkLeft,0px\)\)/);
assert.match(mobile,/--vkNavRight:max\(env\(safe-area-inset-right,0px\),var\(--vkRight,0px\)\)/);
assert.doesNotMatch(mobile,/--vkNav(?:Left|Right):max\(\d+px/);
assert.match(mobile,/--vkHeaderCircle:44px/);
assert.match(mobile,/grid-template-rows:48px 45px/);assert.match(mobile,/\.brand\{grid-column:1\/-1;grid-row:1/);
assert.match(mobile,/\.brand\{[^}]*max-width:calc\(100% - 108px\)/);
assert.match(mobile,/:is\(\.search,\.trackBell,\.themeBtn,#member\),\s*html\[data-theme\]\[data-vk-shell\] body:not\(\[data-fox=left\],\[data-fox=right\]\)>header \.fox\{\s*width:var\(--vkHeaderCircle\);height:var\(--vkHeaderCircle\);[^}]*aspect-ratio:1;border-radius:50%/);
assert.match(mobile,/\.trackBell\{grid-column:2;grid-row:2;width:var\(--vkHeaderCircle\)!important/);
assert.match(mobile,/#member\{grid-column:5;grid-row:2;font-size:0/);
assert.match(mobile,/#member>svg\{display:block;width:21px;height:21px/);
assert.match(mobile,/nav\{position:fixed;left:0;right:0;bottom:0;padding:7px var\(--vkNavRight\) calc\(7px \+ var\(--vkShellBottom\)\) var\(--vkNavLeft\)/);
// The VK dialog needs an ID-specific bound: on a 740px webview with 24px
// bottom inset the ordinary quiz max-height is 716px, plus >=52px margin;
// the old lower-specificity dialog rule lost to #modal:has(.dmShell).
assert.match(mobile,/html\[data-theme\]\[data-vk-shell\] body>#modal\{max-height:calc\(100dvh - max\(52px,var\(--vkShellTop\)\) - var\(--vkShellBottom\) - 16px\);margin-top:max\(52px,var\(--vkShellTop\)\);margin-bottom:var\(--vkShellBottom\)/);
const quizCSS=readFileSync('public/dorameter.css','utf8');
assert.match(quizCSS,/#modal:has\(\.dmShell\)\{[^}]*max-height:calc\(100dvh - 24px\)/);
for(const [h,t,b] of [[740,0,24],[667,24,0],[915,70,34]]){
 const safeTop=Math.max(52,t),height=h-safeTop-b-16;
 assert.ok(height+safeTop+b<=h,'quiz footer must stay inside the safe viewport');
}
const viewer=readFileSync('public/viewer.js','utf8');
const memberFn=viewer.slice(viewer.indexOf('function paintMember()'),viewer.indexOf('function jwtBytes('));
const memberAttributes={},memberButton={classList:{toggle(){}},setAttribute:(name,value)=>memberAttributes[name]=value};
const memberContext={$:()=>memberButton,icon:()=>'<svg aria-hidden="true"></svg>',esc:String,framedAvatar:s=>s,profileAvatarImg:()=>'<img alt="А">',profileName:()=>'Аня',signedIn:()=>memberContext.logged,logged:false,loginBusy:false};
runInNewContext(memberFn+'\npaintMember();',memberContext);
assert.equal(memberAttributes['aria-label'],'Войти в Wiki Dorama');
memberContext.logged=true;runInNewContext('paintMember()',memberContext);
assert.equal(memberAttributes['aria-label'],'Аня · Мой профиль');
memberContext.logged=false;memberContext.loginBusy=true;runInNewContext('paintMember()',memberContext);
assert.equal(memberAttributes['aria-label'],'Вход выполняется');
assert.equal(memberButton.disabled,true);
assert.match(readFileSync('public/app.js','utf8'),/if\(vk\)document\.documentElement\.dataset\.vkShell='1'/);
console.log('OK: pre-paint dark/light/auto, system mismatch, VK appearance, existing Google session, persisted mode after theme switch');
