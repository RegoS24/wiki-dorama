import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
const html=read('public/index.html','utf8');
const sheets=[...html.matchAll(/<link rel="stylesheet"[^>]+href="([^"]+\.css)"/g)].map(m=>m[1]);
let count=0;
for(const file of sheets){
 const clean=read('public/'+file,'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
 for(const [,selector,body] of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)){
  if(!/(?:\.saveBar\b|\.bottom\b|#editForm\s+\.actions\b|\.vikiBottom\b|\.dmFooter\b|\.discussionComposeFoot\b)/.test(selector))continue;
  for(const [,shadow] of body.matchAll(/(?:^|;)\s*box-shadow\s*:\s*([^;}]+)/g)){
   assert.match(shadow.trim(),/^none(?:\s*!important)?$/,`${file} ${selector.trim()}: action footer has shadow`);count++;
  }
 }
}
assert.ok(count>=3);
for(const file of ['screen.css','winter-theme.css']){
 const css=read('public/'+file,'utf8');
 assert.doesNotMatch(css,/box-shadow:0 -8px 26px var\(--shadow\)/);
 assert.match(css,/nav\{[^}]*box-shadow:none\}/);
}
const theme=read('public/winter-theme.css','utf8');
assert.match(theme,/:is\(\.bottom,\.saveBar,#editForm \.actions\)\{[^}]*box-shadow:none\}/);
assert.ok(sheets.indexOf('winter-theme.css')>sheets.indexOf('theatre.css'),'theme must be checked after base styles');
assert.match(read('public/theatre.css','utf8'),/#memberForm \.saveBar\{box-shadow:none/);
console.log('OK: all dialog action-footer rules across loaded stylesheets are shadow-free, including mobile bottom nav and the later theme override.');
