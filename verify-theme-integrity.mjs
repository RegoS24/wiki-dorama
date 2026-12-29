import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync('public/index.html','utf8');
const sheets=[...html.matchAll(/<link rel="stylesheet"[^>]+href="([^"]+\.css)"/g)].map(m=>m[1]);
const css=fs.readFileSync('public/winter-theme.css','utf8');
const blue=hex=>{
 let x=hex.slice(1);
 if(x.length===3||x.length===4)x=[...x].map(c=>c+c).join('');
 if(x.length!==6&&x.length!==8)return false;
 const [r,g,b]=[0,2,4].map(i=>parseInt(x.slice(i,i+2),16)/255);
 const max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
 if(max===0||delta/max<=.045)return false;
 let h=(max===r?(g-b)/delta:max===g?(b-r)/delta+2:(r-g)/delta+4)*60;
 if(h<0)h+=360;
 return h>187.2&&h<316.8;
};
const rules=s=>[...s.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{([^{}]*)\}/g)];
const allowed=(selector,file)=>(
 /(?:\bprovider\.(?:vkLogin|google)\b|(?:^|\s)\.vkLogin(?:\b|:))/.test(selector)||
 (file==='frames.css'&&(/\[data-(?:ring|try-frame)/.test(selector)||/\.avatarCollectCard\[data-try-avatar="(?:14|15|16|17)"\]/.test(selector)))
);
let count=0;
for(const file of sheets){
 for(const [,selector,body] of rules(fs.readFileSync('public/'+file,'utf8'))){
  for(const hex of body.match(/#[\da-fA-F]{3,8}\b/g)||[]){
   count++;
   assert.ok(!blue(hex)||allowed(selector,file),`${file}: ${selector.trim()} has an old blue/purple color ${hex}`);
  }  for(const [,r,g,b] of body.matchAll(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/g)){
   count++;
   const hex='#'+[r,g,b].map(n=>Number(n).toString(16).padStart(2,'0')).join('');
   assert.ok(!blue(hex)||allowed(selector,file),`${file}: ${selector.trim()} has an old RGB color ${hex}`);
  }
 }
}
for(const file of ['discover.js','editor.js','club.js','library.js']){
 const source=fs.readFileSync('public/'+file,'utf8');
 for(const hex of source.match(/#[\da-fA-F]{6}\b/g)||[])
  assert.ok(!blue(hex),`${file} has old UI color ${hex}`);
}
assert.ok(sheets.indexOf('winter-theme.css')>sheets.indexOf('theatre.css'));
assert.match(html,/<link rel="stylesheet" href="winter-theme\.css">/);
assert.match(css,/:is\(\.hero \.bar,\.identityHero \.actionLine\) button\.glass\{background:var\(--media-wash\);color:var\(--media-ink\)/);
assert.match(css,/:is\(\.hero \.bar,\.identityHero \.actionLine\) button\.glass:is\(:hover,:active\)\{background:#245B47;/);
assert.match(css,/\.identityHero \.profileSync\{color:var\(--media-muted\)/);
const d=fs.readFileSync('public/discussion.css','utf8');
assert.match(d,/\.actorScoreMark\{[^}]*color:var\(--gold\)/);
assert.match(d,/\.actorScoreStars button\.selected[^}]*color:var\(--gold\)/);
const rgb=h=>[0,2,4].map(o=>parseInt(h.slice(o,o+2),16)/255);
const lum=h=>rgb(h).reduce((a,v,i)=>a+(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)*[.2126,.7152,.0722][i],0);
const ratio=(a,b)=>{const [l,h]=[lum(a),lum(b)].sort((x,y)=>x-y);return (h+.05)/(l+.05)};
const tokens=block=>Object.fromEntries([...block.matchAll(/--([\w-]+):#([\da-fA-F]{6})\b/g)].map(([,name,hex])=>[name,hex]));
for(const mode of ['dark','light']){
 const t={...tokens(css.match(/html\[data-theme\]\{([^}]+)\}/)[1]),...tokens(css.match(new RegExp('html\\[data-theme='+mode+'\\][^{]*\\{([^}]+)\\}'))[1])};
 for(const [a,b] of [['media-ink','media-wash'],['gold','wash'],['gold','panel'],['lilac','wash']])
  assert.ok(ratio(t[a],t[b])>=4.5,`${mode} ${a}/${b}`);
 assert.ok(ratio(t['media-gold'],'245B47')>=4.5);
}
console.log(`OK: ${sheets.length} loaded stylesheets, ${count} color literals audited; no obsolete blue/purple interface colors outside brand and chosen avatar frames; profile settings and actor rating contrast in both themes.`);
