import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const source=fs.readFileSync('public/editor.js','utf8');
const code=source.slice(source.indexOf('const cardThumbs='),source.indexOf('const art=d=>'));
const context={URL,document:{baseURI:'https://wikidorama.online/public/'},fileEdition:false,esc:String};
const {cardThumbs,cardThumbUrl,cardThumbAttrs}=vm.runInNewContext(code+'\n;({cardThumbs,cardThumbUrl,cardThumbAttrs})',context);
const keys=Object.keys(cardThumbs);assert.ok(keys.length>=150);
for(const [key,[name,rev]] of Object.entries(cardThumbs)){
 const raw=fs.readFileSync('public/assets/thumbs/'+name);
 assert.ok(raw.toString('ascii',8,12)==='WEBP');
 assert.equal(createHash('sha256').update(raw).digest('hex')+'-480.webp',name);
 if(key.startsWith('assets/')){
  const original=fs.readFileSync('public/'+key);
  assert.equal(createHash('sha256').update(original).digest('hex').slice(0,12),rev);
  assert.ok(raw.length<original.length*.75);
 }
 const url=key.startsWith('/media/')?'https://wikidorama.online'+key:key;
 assert.equal(cardThumbUrl(url),'assets/thumbs/'+name);
 assert.match(cardThumbAttrs(url),/data-card-thumb="1"/);
 assert.equal(cardThumbUrl(url+'?v=wrong'),'');
}
assert.equal(cardThumbUrl('https://not-wiki.example'+keys.find(x=>x.startsWith('/media/'))),'');
assert.equal(cardThumbUrl('assets/posters/999999.webp'),'');
context.fileEdition=true;assert.equal(cardThumbUrl(keys[0]),'');
const lib=fs.readFileSync('public/library.js','utf8');
const fallback=lib.slice(lib.indexOf('function imageFallback'),lib.indexOf('const trackNames='));
const f=vm.runInNewContext(fallback+'\n;imageFallback',{});
const el={dataset:{cardThumb:'1'},src:'original.webp',removeAttribute(k){assert.equal(k,'srcset');this.removed=true}};
f({target:el});assert.equal(el.src,'original.webp');assert.equal(el.removed,true);assert.equal(el.dataset.cardThumb,undefined);
// Preserve the full-resolution image on each detail page.
assert.match(fs.readFileSync('public/cinema.js','utf8'),/class="detailPoster"[^>]+src="\$\{esc\(art\(d\)\)\}"/);
assert.doesNotMatch(fs.readFileSync('public/cinema.js','utf8').match(/class="detailPoster"[^>]+>/)[0],/cardThumbAttrs/);
assert.match(fs.readFileSync('public/discover.js','utf8'),/cardThumbAttrs\(art\(d\)\)/);
console.log('OK: '+keys.length+' hash-addressed thumbnails, exact original fallback, validated sources and full detail art preserved.');
