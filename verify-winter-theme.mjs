import fs from 'node:fs';
import assert from 'node:assert/strict';
const css=fs.readFileSync('public/winter-theme.css','utf8');
const tokens=block=>Object.fromEntries([...block.matchAll(/--([\w-]+):#([\da-fA-F]{6})\b/g)].map(([,name,hex])=>[name,hex]));
const read=mode=>({
 ...tokens(css.match(/html\[data-theme\]\{([^}]+)\}/)[1]),
 ...tokens(css.match(new RegExp('html\\[data-theme='+mode+'\\][^{]*\\{([^}]+)\\}'))[1])
});
const lum=h=>[0,2,4].map(o=>parseInt(h.slice(o,o+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
const ratio=(a,b)=>{const [lo,hi]=[lum(a),lum(b)].sort((x,y)=>x-y);return (hi+.05)/(lo+.05)};
const report={};
for(const mode of ['dark','light']){
 const t=read(mode);report[mode]={};
 for(const [a,b,min] of [['ink','bg',4.5],['ink','panel',4.5],['muted','bg',4.5],['muted','panel',4.5],['muted','wash',4.5],['lilac','panel',4.5],['lilac','chip',4.5],['accent-ink','accent-bg',4.5],['accent-ink','accent-hover',4.5],['gold','holiday-a',4.5],['gold','holiday-b',4.5],['gold-ink','gold-bg',4.5],['danger','danger-bg',4.5],['berry','panel',4.5],['success','wash',4.5],['focus','panel',3],['control-border','panel',3],['control-border','wash',3],['toast-ink','toast-bg',4.5],
  ['ribbon-ink','ribbon',4.5],['ribbon-ink','ribbon-hover',4.5],['nav-accent','bg',4.5],['nav-accent','chip',4.5],
  ['gold-ink','gold-hover',4.5],['media-berry','media-bg',4.5],['media-gold','media-bg',4.5],
  ...['welcome-ink','welcome-muted','welcome-gold'].flatMap(a=>['welcome-a','welcome-b'].map(b=>[a,b,4.5])),
  ...['ink','muted','nav-accent'].flatMap(a=>['holiday-a','holiday-b'].map(b=>[a,b,4.5]))]){
  const n=ratio(t[a],t[b]);assert.ok(n>=min,`${mode} ${a}/${b} ${n.toFixed(2)} < ${min}`);report[mode][a+'/'+b]=+n.toFixed(2);
 }
}
for(const p of ['index.html','public/index.html']){const html=fs.readFileSync(p,'utf8');assert.ok(html.indexOf('winter-theme.css')>html.indexOf('theatre.css'));assert.ok(html.includes('winter-icon.svg'));}
assert.ok(fs.readFileSync('ru/index.html','utf8').includes(css),'portable version uses the complete current theme');
console.log('OK:',Object.values(report).reduce((n,r)=>n+Object.keys(r).length,0),'theme contrast pairs and early/portable theme assets');console.log(JSON.stringify(report,null,2))

const holiday=fs.readFileSync('public/holiday.js','utf8');
assert.match(holiday,/const greeting=festival\(\)\?/);
assert.match(holiday,/class="newYearFestival" data-tree/);
assert.match(css,/body\.no-event \.newYearWelcome\{display:none\}/);
assert.match(css,/prefers-reduced-motion:reduce\)\{html\[data-theme\] body:not\(\.no-event\) \.hero \.flakes\{display:none\}/);
assert.match(css,/header:after\{[^}]*pointer-events:none/);
assert.ok(fs.readFileSync('ru/index.html','utf8').includes('Новогодняя сказка'));
console.log('OK: seasonal greeting, festival button, opt-out, static decoration and reduced-motion behavior');
for(const name of ['winter-fir-photo','winter-lights-photo','winter-crystal-photo','winter-tree-photo']){
 const img=fs.readFileSync('public/assets/'+name+'.webp');
 assert.equal(img.toString('ascii',0,4),'RIFF');
 assert.equal(img.toString('ascii',8,12),'WEBP');
 assert.ok(img.includes(Buffer.from('ALPH'))||img.includes(Buffer.from('VP8L')),name+' requires transparent alpha');
 assert.ok(img.length<150000,name+' optimized for loading');
}
assert.ok(!css.includes('data:image/svg+xml')||!css.includes('--winter-fir:url("data:'),'old vector decoration replaced');
assert.ok(!css.includes('#main{background-image:var(--winter-snow)'),'no repeating snowflake pattern');
assert.match(holiday,/assets\/winter-tree-photo\.webp/);
assert.match(fs.readFileSync('public/games.js','utf8'),/assets\/winter-tree-photo\.webp/);
console.log('OK: four compressed transparent raster decorations, original vector pattern removed');

assert.match(css,/html\[data-theme\] \.hero \.tag\{background:transparent;[^}]*border:0;box-shadow:none/);
