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

for(const entry of [{"id":3608,"cover":"9cdf5f11b4c05439aed0e531592c60869536315548c676a792b714062527436f.webp","link":"https://mydramalist.com/772773-ladys-yu"},{"id":3609,"cover":"dff49d29e8844427a395c7aa4f79a6a7c93dad53b5922b2efd2b0575d0b0bf0e.webp","link":"https://mydramalist.com/813614-hell-barrister"},{"id":3610,"cover":"a15193da549e8cb5dcc09753e770fec7bd6b892a6839459bc901e7d197705288.webp","link":"https://mydramalist.com/757865-mei-ying-shen-bu"},{"id":3611,"cover":"015903400d0f2f1c84554f024b36e0f8d8c39d26153ccb27116d823c5b6e5407.webp","link":"https://mydramalist.com/731727-personal-taxi"},{"id":3612,"cover":"a6379747415f8a473c6fe45d689d5c5b114e022380cae67713943310654eed3b.webp","link":"https://mydramalist.com/811994-the-fixers"},{"id":3613,"cover":"59a356b1a7bc387d72fceec302c6a06d434bd8adf8a84a48e1c18ab55e5b06c9.webp","link":"https://mydramalist.com/683273-main-character"},{"id":3614,"cover":"f8b3cc76d488417104950fa5b6b2c589d06a0658f2b3e6d9d62c7bd154e7ef66.webp","link":"https://mydramalist.com/768867-di-zhi-shang-fan-zui"},{"id":3615,"cover":"785542ef5adcb7ae9164d4fffbd78e503b7b4318ef902a3a741b25723c6ad1a3.webp","link":"https://mydramalist.com/806666-akogare-no-sakka-wa-ningen-ja-arimasen-deshita"},{"id":3616,"cover":"1c634f3ea878d341cc4b477c134371b7e111c5bde00b5b5daec8e8b52794d429.webp","link":"https://mydramalist.com/750265-sky-mirage"},{"id":3617,"cover":"ca2941edec8c651f45c9c10637fbe468e6f89e06bf2d2c7ab6846f9cec84fe88.webp","link":"https://mydramalist.com/754411-chao-gan-mi-gong"},{"id":3618,"cover":"e7a42f6c67af78adeea632b6159dbdd1a3fedbcb789d642a9e86a1eb3637a547.webp","link":"https://mydramalist.com/750367-tian-shu-li-ming"},{"id":3619,"cover":"f8ebcc6d4b34362840c2474f8452a32ffd4ba3d8c8769ce23518e2cb25c30b71.webp","link":"https://mydramalist.com/754329-ling-ren-xin-dong-de-offer"},{"id":3620,"cover":"e19d2bbfc11e9826ff85d589ef527c76cd4a56f641a675c04d95f3b6cf0872c2.webp","link":"https://mydramalist.com/63963-the-tycoon"},{"id":3621,"cover":"e9e18b9f83f46cf1a732f31f2e425c6aa42b31065ffc541c816513dce5f0cff1.webp","link":"https://mydramalist.com/744975-zong-yan-zhi-mi"},{"id":3622,"cover":"570449afa4739b2aa72af1626a610b9b3c3cf3269b72c8090622503b0d8a9824.webp","link":"https://mydramalist.com/798778-bokutachinchi"}]){ const v=credit(entry);assert.equal(v.label,"Постер · MyDramaList");assert.equal(v.link,entry.link);assert.equal(credit({id:entry.id,cover:"manual-replacement.webp"}),null);}
console.log("OK: fifteen additional exact verified cover credits and manual replacement guards.");
