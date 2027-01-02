import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const src=fs.readFileSync('public/cinema.js','utf8'),css=fs.readFileSync('public/discovery-refresh.css','utf8'),discover=fs.readFileSync('public/discover.js','utf8');
const d={id:7,title:'Первая любовь',original:'First Love',year:2022,country:'Япония',count:9,genre:'Романтика',cast:'Хикари, Такэру',plot:'Два человека встречаются спустя много лет и снова узнают друг друга. Их пути пересеклись неожиданно, и каждый должен ответить себе на вопрос о прошлом.',plotAvailable:true};
const other={...d,id:8,title:'Вторая работа',year:2023};
const prefs={heroes:[]},esc=v=>String(v).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;'),stub=(name)=>'<b>'+name+'</b>';
const context={
 document:{addEventListener(){}},window:{addEventListener(){}},prefs,mediaURL:n=>'https://media.example.test/media/'+n,
 art:d=>'assets/posters/'+d.id+'.webp',coverHero:d=>'assets/posters/'+d.id+'.webp',ratingIndex:()=>new Map([[7,{count:3,average:4.7}]]),
 ratingText:r=>r.average+'/5',airState:()=> 'done',airLabels:{done:'Завершённые'},seriesNoun:()=> 'серий',tone:()=> '#34564b',me:{history:{}},
 editor:true,saved:new Set(),esc,icon:n=>stub(n),officialLinks:()=>'<a>Источник</a>',trackingCard:()=>'<div data-track>Подписка</div>',
 actorEditFor:()=>null,actorDisplayName:n=>n,actorSources:n=>['https://media.example.test/actor/'+encodeURIComponent(n)],personKey:n=>n,actorArticles:new Map(),actorLike:()=> 'В любимые актёры',
 portraitCredit:()=>({link:'https://commons.wikimedia.org/wiki/File:Actor.jpg',label:'Фото автора',license:'https://creativecommons.org/licenses/by/4.0/'}),
 dramaCard:(d)=>'<article class="dramaCard"><button data-open="'+d.id+'">'+esc(d.title)+'</button><button data-like="'+d.id+'"></button></article>'
};
const snippet=src.slice(src.indexOf('function filmBackdrop'),src.indexOf('function openMovie'))+'\n'+src.slice(src.indexOf('function actorDetailMarkup'),src.indexOf('async function actorPage'))+'\n'+src.slice(src.indexOf('function photoFor'),src.indexOf('async function actorRating'));
const api=vm.runInNewContext(`const titleBar=t=>'<h2 id="modal-title">'+esc(t)+'</h2>',castOf=d=>d.cast.split(', '),uniq=a=>[...new Set(a)],progress=d=>({}),suggest=d=>[],statusPicker=()=>'<button id="myState">Статус</button>',plotView=d=>'<section class="plotSection">'+esc(d.plot)+'</section>',rail=()=>'';\n`+snippet+';({filmBackdrop,movieDetailMarkup,actorDetailMarkup})',context);
let markup=api.movieDetailMarkup(d);
assert.match(markup,/hasPosterAtmosphere/);
assert.match(markup,/data-poster-id="7".*src="assets\/posters\/7.webp"/);
assert.match(markup,/alt="Постер · Первая любовь"/);
assert.match(markup,/9 серий/);
assert.match(markup,/detailTeaser" aria-hidden="true"/);
assert.match(markup,/id="stars"/);
assert.match(markup,/id="myState"/);
assert.match(markup,/data-list-add="7"/);
assert.match(markup,/data-like="7"/);
assert.match(markup,/data-edit="7"/);
assert.match(markup,/data-share="7"/);
assert.match(markup,/data-track/);
assert.match(markup,/id="series"/);
assert.match(markup,/id="reviews"/);
assert.equal((markup.match(/id="modal-title"/g)||[]).length,1);
assert.doesNotMatch(markup,/<(?:header|nav)\b/,'avoid global header/nav mobile styles');
prefs.heroes=[{id:7,image:'a'.repeat(64)+'.webp'}];markup=api.movieDetailMarkup(d);assert.match(markup,/hasWideArt/);assert.match(markup,/media\/a{64}\.webp/);
prefs.heroes=[{id:7,image:'bad" poster'}];assert.match(api.movieDetailMarkup(d),/hasPosterAtmosphere/);
const actor=api.actorDetailMarkup('Хикари',[d,other],'https://media.example.test/actor/7','1985-11-30','満島','Япония','Hikari','hikari');
assert.match(actor,/actorHero/);assert.match(actor,/actorOriginal/);assert.match(actor,/1985/);assert.match(actor,/2022–2023/);
assert.match(actor,/actorPortraitCredits/);assert.match(actor,/data-wiki-photo-credit/);assert.match(actor,/class="bio"/);
assert.match(actor,/id="actorRating"/);assert.match(actor,/id="actorComments"/);assert.match(actor,/data-fav-actor="Хикари"/);
assert.match(actor,/actorFilmGrid[\s\S]*data-open="8"[\s\S]*data-open="7"/);
assert.match(css,/hasWideArt::before\{[^}]*filter:saturate/);
assert.match(css,/prefers-reduced-motion:reduce[\s\S]*premiumDetail\{animation:none\}/);
assert.match(css,/actorFilmGrid\{--drama-cols:2\}/);
assert.match(css,/#modal \.premiumDetail \.movieTools \.secondary\{min-width:0;max-width:100%/);
assert.match(css,/grid-template-areas:'portrait copy' 'facts facts' 'favorite favorite'/);
assert.match(discover,/old!==routeKey\(\)&&!startupHydrating&&!motion\.matches/);
assert.match(fs.readFileSync('public/experience-polish.css','utf8'),/#main>section\{animation:none\}/);
console.log('OK: real poster and optional verified banner, protected film controls, true cast metadata and newest-first shared filmography, single route fade, reduced motion');

assert.match(actor,/data-edit-actor="Хикари"/);context.actorEditFor=()=>({name:'Новая подпись',birth:'1990-01-02',original:'原名',place:'Токио',bio:'Новая биография'});context.actorDisplayName=()=> 'Новая подпись';
const changed=api.actorDetailMarkup('Хикари',[d,other],'https://media.example.test/actor/7','1985-11-30','満島','Япония','Hikari','hikari');assert.match(changed,/Новая подпись/);assert.match(changed,/Новая биография/);assert.match(changed,/1990/);assert.match(changed,/Токио/);assert.match(changed,/data-fav-actor="Хикари"/);
context.editor=false;assert.doesNotMatch(api.actorDetailMarkup('Хикари',[d,other],'','1985-11-30','満島','Япония','Hikari','hikari'),/data-edit-actor/);

assert.doesNotMatch(actor,/Профиль на MyDramaList|mydramalist\.com\/people/);
const links=fs.readFileSync('public/library.js','utf8').match(/const officialLinks=d=>\[[\s\S]*?\].filter\(Boolean\)/)[0];assert.doesNotMatch(links,/\['(?:Viki|Кинопоиск|MyDramaList|IMDb|Источник дорамы)'/);assert.doesNotMatch(fs.readFileSync('public/library.js','utf8'),/Биография · Википедия/);assert.match(markup,/Авторство материалов/);
console.log('OK: no outbound catalogue/profile navigation, attribution and licensing credits retained.');

const attributionSource=fs.readFileSync('public/library.js','utf8');
const creditStart=attributionSource.indexOf('const sharedPosterCredits='); const creditEnd=attributionSource.indexOf('// Only provenance',creditStart);
const credit=vm.runInNewContext(attributionSource.slice(creditStart,creditEnd)+'\n;sharedPosterCredit');
const addedCredit=credit({"id": 3571, "cover": "d7c651008196af9c808426dd41603e86b289f36ccf4655050199371e9c7415ac.webp"});
assert.equal(addedCredit.label,'Постер · MyDramaList');assert.equal(addedCredit.link,"https://mydramalist.com/809794-park-hanhoo-s-manager");
assert.equal(credit({id:3571,cover:'new-user-cover.webp'}),null,'replacement suppresses stale poster attribution');
console.log('OK: new poster attribution is tied to exact uploaded cover, manual replacement suppresses old source.');
