import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';import assert from 'node:assert/strict';
const src=readFileSync('public/club.js','utf8'),part=src.slice(src.indexOf('function previewBounds('),src.indexOf('function showPreview('));const f=runInNewContext(part+'\n;({previewBounds,previewText})',{castOf:d=>d.cast.split(', ')});
const image={left:30,right:257,top:55,bottom:400,width:227,height:345};const a=f.previewBounds(image,null,765,491);assert.equal(a.x,38);assert.equal(a.width,211);assert.equal(a.bottom,392);assert(a.maxHeight<=256);assert(a.x+a.width<image.right);assert(a.top>=image.top);
assert.equal(f.previewBounds({...image,left:-50,right:90,width:140},null,765,491),null);
assert.equal(f.previewBounds(image,{left:200,right:700,top:0,bottom:500},765,491),null);
const meta=f.previewText({plot:'Оригинальное название — «단». Режиссура — Lee Jeong Seop. Премьера на KBS2',original:'단',cast:'Ким, Шин'});assert.equal(meta.kind,'О дораме');assert.equal(meta.body,'Режиссура — Lee Jeong Seop. Премьера на KBS2');assert.equal(meta.cast,'Ким · Шин');
assert.equal(f.previewText({plot:'Адвокат и наследница вспоминают отношения.',cast:'Ким'}).kind,'Сюжет');
console.log('OK: preview stays inside its card, clipped rail cards skipped, metadata distinguished from plot');

const draw=readFileSync('public/discover.js','utf8');const drawPart=draw.slice(draw.indexOf('let lookupTimer=null;'),draw.indexOf('function toolsRow(){'));let cleared=0,cancelled=0;runInNewContext(drawPart+'\n;lookupTimer=1;drawList()',{$:()=>null,clearTimeout(){cancelled++},resetListLoader(){},clearPreview(){cleared++}});assert.equal(cancelled,1,'stale lookup is cancelled');assert.equal(cleared,1,'redrawing the list dismisses any preview of a removed card');
console.log('OK: no orphaned preview after catalogue search or redraw');

assert.equal(f.previewText({plotAvailable:false,plot:'Оригинальное название — тест',cast:'Актёр'}).body,'Описание сюжета пока отсутствует.');
