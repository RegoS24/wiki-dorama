'use strict';
const collectionSeeds=[
 ['winter','Первый снег','Снежные улицы, книжные лавки и тёплые встречи',[1,6,50,5,11,7,2,130,61,86,129,148],'#3A6860'],
 ['magic','Миры фэнтези','Магия, древние кланы и путешествия между мирами',[42,9,3,43,15,39,1,30,61,62,66,68,71,72,73,74,75,111,112,113,114,136],'#654D43'],
 ['twists','До последней улики','Детективы, в которых у каждого есть секрет',[33,35,12,34,60,36,17,18,64,65,67,81,91,92,100,134,135,138,139,140,146,147,148,150,159],'#28594F'],
 ['summer','Наше лето','Море, каникулы и первые признания',[24,25,27,26,58,41,40,62,110,127,131,144,155],'#78583D'],
 ['romcom','Служебный роман','От случайного свидания до офисных сплетен',[8,28,14,30,51,74,85,106,121,123,145,158],'#734A50'],
 ['time','Сквозь время','Герои, которым выпал шанс всё изменить',[23,59,45,12,15,67,76,77,101,102,103,113,148,149],'#456854'],
 ['danger','Игра на выживание','Время на исходе, а доверять почти некому',[49,13,38,45,56,37,92,94,95,96,97,98,99,150,154],'#754655'],
 ['family','Как дома','Семейные ужины, старые друзья и добрые соседи',[44,10,52,25,24,6,54,70,71,82,86,88,89,90,110,131,132,149,156],'#735844'],
 ['school','После звонка','От школьных коридоров до встреч выпускников',[4,41,55,16,53,21,57,26,40,46,68,69,90,94,97,99,108,109,124,125,126,127,128,141,143,144,151,153,154,156,157],'#346B52'],
 ['history','За стенами дворца','Борьба за власть и тайные союзы',[48,47,19,20,43,9,76,77,78,79,80,96,115,116,117,118,119,120],'#724E48'],
 ['revenge','Время расплаты','Когда герои берут правосудие в свои руки',[32,31,37,48,18,56,91,95,101,102,103,107,116,117],'#35625B'],
 ['tears','До слёз','Чувства, ради которых стоит запастись платками',[22,7,29,54,24,5,50,58,63,75,76,78,86,89,93,112,113,130,155],'#71674C'],
 ["medicine", "На дежурстве", "Истории врачей, пациентов и тех, кто ждёт их дома", [82, 83, 85, 84, 145, 121, 63, 80, 146], "#386766"],
 ["arena", "На пути к победе", "От ледовой арены до финала киберспортивного турнира", [69, 129, 123, 70, 122, 136, 137, 26, 46, 124, 95], "#31594B"],
 ["action", "На пределе", "Тайные агенты, курьеры и мастера боевых искусств", [64, 92, 99, 63, 71, 91, 93, 94, 95, 119, 120, 138, 152], "#735344"],
 ["dark", "После полуночи", "Мрачные тайны, монстры и встречи с необъяснимым", [96, 97, 98, 150, 56, 38, 49, 134, 135, 154], "#27483E"],
 ["city", "Большие амбиции", "Карьера, конкуренция и цена успеха в большом городе", [133, 106, 160, 81, 86, 87, 100, 104, 105, 107, 115, 125, 158, 159, 52, 10], "#67564A"],
 ["music", "Музыка между нами", "Классика, рок-группы и первые концерты", [142, 144, 151, 82, 90, 104, 122, 23], "#3D6356"]
].map(([key,title,desc,ids,color])=>({key,title,desc,ids,color}));
// Collections are rebuilt from the complete catalogue, including editor additions.
// Keep stable route keys and the original editorial picks, then append relevant discoveries.
// Catalogue rows are replaced on a synced update. Cache immutable derived fields
// by object identity, and stop scanning once a shelf's fixed limit is filled.
const collectionFieldCache=new WeakMap();
function collectionFields(d){
 let fields=collectionFieldCache.get(d);
 if(!fields){fields={genres:new Set(String(d.genre||'').split(', ')),text:null};collectionFieldCache.set(d,fields)}
 return fields;
}
const collectionGenre=(d,...tags)=>tags.some(g=>collectionFields(d).genres.has(g));
const collectionWords=(d,re)=>{const f=collectionFields(d);return re.test(f.text??=[d.title,d.original,d.alias,d.plot].filter(Boolean).join(' '));};
function firstMatches(rows,match,limit){
 const list=[];for(const row of rows){if(match(row)){list.push(row);if(list.length>=limit)break}}return list;
}
const collectionRules={
 winter:d=>collectionWords(d,/зим[ауыоен]|снег|снежн|мороз|рождеств|новогод|winter|snow|christmas/i),
 magic:d=>collectionGenre(d,'Фэнтези','Уся','Фантастика'),
 twists:d=>collectionGenre(d,'Детектив','Криминал'),
 summer:d=>collectionWords(d,/\bлето\b|летни[йее]|каникул|пляж|морско|побережь|summer|beach|seaside/i),
 romcom:d=>collectionGenre(d,'Романтика')&&(collectionGenre(d,'Бизнес')||collectionWords(d,/офис|начальник|сотрудниц|служебн|компани|office/i)),
 time:d=>collectionWords(d,/путешеств\S* во времени|прошлое и будущ|переносит\S* в прошл|возвращает\S* в прошл|попадает в прошл|временн\S* петл|time travel|time loop/i),
 danger:d=>collectionGenre(d,'Триллер','Боевик')&&collectionWords(d,/выжива|выжить|смертельн\S* игр|апокалипсис|зомби|surviv|death game/i),
 family:d=>collectionGenre(d,'Семейная','Семейный','Повседневность'),
 school:d=>collectionGenre(d,'Молодёжный')||collectionWords(d,/школьниц|школьник|старшекласс|однокласс|школьны|студенческ|университет/i),
 history:d=>collectionGenre(d,'Исторический')&&collectionWords(d,/дворец|дворц|император|король|королев|престол|династи|дворян|royal|palace/i),
 revenge:d=>collectionGenre(d,'Месть')||collectionWords(d,/отомстить|месть|мстит|возмезд|revenge/i),
 tears:d=>collectionGenre(d,'Мелодрама'),
 medicine:d=>collectionGenre(d,'Медицина'),
 arena:d=>collectionGenre(d,'Спорт'),
 action:d=>collectionGenre(d,'Боевик','Боевые искусства'),
 dark:d=>collectionGenre(d,'Ужасы','Мистика'),
 city:d=>collectionGenre(d,'Бизнес','Политика'),
 music:d=>collectionGenre(d,'Музыка'),
};
const additionalCollections=[
 ['freshyear','Новинки года','Свежие премьеры по году выпуска','recent','#406353',d=>d.year===new Date().getFullYear(),60],
 ['ongoing','Сейчас в эфире','Онгоинги с новыми сериями','recent','#4D6653',d=>d.air==='live',60],
 ['shortwatch','За один вечер','Мини-дорамы от одной до восьми серий','recent','#6B5543',d=>d.count>0&&d.count<=8,48],
 ['longwatch','Большой марафон','Сериалы от 40 серий для долгих вечеров','recent','#735844',d=>d.count>=40,48],
 ['classics','Золотая классика','Дорамы, вышедшие до 2011 года','recent','#706246',d=>d.year<=2010,48],
 ['korean','Сеульские истории','Дорамы из Южной Кореи','country','#3F6658',d=>d.country==='Южная Корея',60],
 ['chinese','Китайские истории','Дорамы из Китая','country','#85533F',d=>d.country==='Китай',60],
 ['japanese','Японские истории','Дорамы из Японии','country','#5A6D57',d=>d.country==='Япония',60],
 ['thai','Тайские истории','Дорамы из Таиланда','country','#6B6047',d=>d.country==='Таиланд',60],
 ['taiwan','Тайваньские истории','Дорамы из Тайваня','country','#3A685B',d=>d.country==='Тайвань',60],
 ['wuxia','Легенды уся','Боевые искусства, кланы и приключения','genre','#69543E',d=>collectionGenre(d,'Уся'),48],
 ['courtroom','В зале суда','Адвокаты, законы и сложные дела','genre','#31594B',d=>collectionGenre(d,'Право','Юридический'),48],
 ['foodie','Вкусные истории','Кулинария, рестораны и любимые блюда','genre','#7A573A',d=>collectionGenre(d,'Кулинария'),48],
 ['comedy','Побольше улыбок','Комедии для хорошего настроения','genre','#7D5B42',d=>collectionGenre(d,'Комедия')&&!collectionGenre(d,'Ужасы','Триллер'),48],
 ['calm','Тихий вечер','Повседневные истории без тяжёлого триллера','genre','#3F6553',d=>collectionGenre(d,'Повседневность')&&!collectionGenre(d,'Ужасы','Триллер'),48],
 ['adventure','Навстречу приключениям','Путешествия и неожиданные открытия','genre','#53664B',d=>collectionGenre(d,'Приключения'),48],
 ['scifi','За гранью реальности','Научная фантастика и необычные миры','genre','#37584C',d=>collectionGenre(d,'Фантастика'),48],
 ['investigate','Психологические истории','Дорамы о мотивах, выборе и внутренних конфликтах','genre','#63564B',d=>collectionGenre(d,'Психология'),48],
];
function latestCollectionIds(pool,limit=100){return pool.filter(d=>d&&!d.hidden&&Number.isSafeInteger(d.id)).sort((a,b)=>b.id-a.id).slice(0,limit).map(d=>d.id)}
function buildCollectionIndex(pool){
 const valid=pool.filter(d=>d&&!d.hidden&&Number.isSafeInteger(d.id)),byId=new Map(valid.map(d=>[d.id,d]));
 // ID order records when a card was added. Mix recent imports with already-curated favourites.
 const recent=[...valid].sort((a,b)=>b.id-a.id);
 const fresh=collectionSeeds.map(s=>{
  const seed=s.ids.filter(id=>byId.has(id)),seedSet=new Set(seed),matches=firstMatches(recent,d=>!seedSet.has(d.id)&&collectionRules[s.key]?.(d),30).map(d=>d.id);
  return {...s,group:'editorial',ids:[...matches.slice(0,6),...seed,...matches.slice(6)]};
 }).filter(c=>c.ids.length);
 const extra=additionalCollections.map(([key,title,desc,group,color,match,limit])=>({key,title,desc,group,color,ids:firstMatches(recent,match,limit).map(d=>d.id)})).filter(c=>c.ids.length);
 const all=[...fresh,...extra],used=new Set(recent.slice(0,3).map(d=>d.id));
 // Keep the three-cover previews diverse across shelves, without changing membership.
 for(const c of all){const candidates=c.ids.filter(id=>!used.has(id));c.coverIds=[...candidates,...c.ids.filter(id=>!candidates.includes(id))].slice(0,3);c.coverIds.forEach(id=>used.add(id))}
 return all;
}
const collections=buildCollectionIndex(dramas);
// A new year or hidden collection must not leave the featured home row sparse.
function homeCollectionPicks(source=collections,limit=3){
 const preferred=['winter','freshyear','shortwatch','ongoing','magic','comedy'];
 const index=new Map(source.filter(c=>c?.ids?.length).map(c=>[c.key,c]));
 return [...new Set([...preferred,...index.keys()])].map(key=>index.get(key)).filter(Boolean).slice(0,limit);
}
const newTitles={key:'new100',title:'100 новых дорам',desc:'Последние 100 карточек, добавленных в каталог. Не только недавние премьеры: здесь и новые для нас классические сериалы.',color:'#456858',group:'recent',ids:latestCollectionIds(dramas)};
function refreshRecentCollection(pool){newTitles.ids=latestCollectionIds(pool);newTitles.title=newTitles.ids.length+' новых дорам';}
function collectionsOverview(){
 const groups=[['recent','Свежие и по формату','Новинки, короткие и длинные истории'],['genre','По настроению и жанру','Подборки для разных вечеров'],['country','Путешествие по Азии','Выбирай страну и открывай её истории'],['editorial','Любимые подборки','Знакомые подборки с новыми дорамами']];
 const list=collections;
 const group=(key,title,desc)=>{const entries=list.filter(c=>c.group===key);return entries.length?'<section class="collectionGroup"><div class="collectionHeading"><div><h2>'+esc(title)+'</h2><p>'+esc(desc)+'</p></div><small>'+entries.length+' подборок</small></div>'+shelves(entries)+'</section>':''};
 const custom=list.filter(c=>!c.group);
 const covers=newTitles.ids.slice(0,3).map(id=>{const d=movie(id);return d&&available(d)?'<img alt="" data-poster-id="'+id+'" decoding="async" loading="eager" src="'+esc(art(d))+'">':''}).join('');
 return '<section class="collectionFeature"><div><span class="collectionEyebrow">ОБНОВЛЯЕТСЯ ВМЕСТЕ С КАТАЛОГОМ</span><h2>'+esc(newTitles.title)+'</h2><p>Все последние пополнения в одном месте, от новых премьер до классики.</p><button class="primary" data-nav="new100">Смотреть подборку ›</button></div><div class="collectionArt" aria-hidden="true">'+covers+'</div></section>'+groups.map(g=>group(...g)).join('')+(custom.length?'<section class="collectionGroup"><div class="collectionHeading"><h2>Подборки редактора</h2></div>'+shelves(custom)+'</section>':'');
}

const countries=[...new Set(dramas.map(d=>d.country))];
const genres=[...new Set(dramas.flatMap(d=>d.genre.split(', ')))].sort((a,b)=>a.localeCompare(b,'ru'));
const emptyFilters=()=>({countries:[],genres:[],exclude:[],air:'',mood:'',from:'',to:'',rating:'',videos:false,liked:false});
const baseState=()=>({q:'',sort:'default',...emptyFilters()});
let states={catalog:baseState(),favorites:baseState()},activeSet=null;
const searchState=()=>states[activeSet?.key||page]??=baseState();
const norm=s=>s.toLowerCase().replace(/ё/g,'е').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]/gu,'');
const labelCount=n=>n+' '+(n%100>=11&&n%100<=14?'дорам':n%10===1?'дорама':[2,3,4].includes(n%10)?'дорамы':'дорам');
// Split cheap title/cast fields from long descriptions. An exact actor
// search no longer has to normalize every synopsis first. All derived rows
// follow the actual catalogue object so server/editor replacements invalidate
// them automatically, without caching search results or manual images.
const normalizedIndex=new WeakMap(),normalizedTitles=new WeakMap(),normalizedCastNames=new WeakMap(),castNameNorm=new Map();
function normCastName(name){
 if(!castNameNorm.has(name)){if(castNameNorm.size>=8000)castNameNorm.clear();castNameNorm.set(name,norm(name))}
 return castNameNorm.get(name);
}
function castSearchRow(d){
 let row=normalizedCastNames.get(d);
 if(!row||row.cast!==d.cast){row={cast:d.cast,combined:norm(d.cast||''),keys:null};normalizedCastNames.set(d,row)}
 return row;
}
function castNameKeys(d){const row=castSearchRow(d);return row.keys??=new Set(String(d.cast||'').split(', ').map(normCastName))}
const castMatch=(d,q)=>castSearchRow(d).combined.includes(q)&&castNameKeys(d).has(q);
function titleSearchFields(d){
 let f=normalizedTitles.get(d);if(!f){f=[d.title,d.original,d.alias].map(v=>norm(v||''));normalizedTitles.set(d,f)}return f;
}
function searchFields(d){
 let f=normalizedIndex.get(d);
 if(!f){const titles=titleSearchFields(d),base=[castSearchRow(d).combined,...[d.country,d.genre,d.year+''].map(v=>norm(v||''))];f={titles,base,basic:[...titles,...base],plot:null,aliases:null,all:null};normalizedIndex.set(d,f)}
 return f;
}
const actorSearchEpoch=()=>typeof actorRecords==='object'?actorRecords:null;
function searchAliases(d,f=searchFields(d)){
 const epoch=actorSearchEpoch();
 if(f.aliases===null||f.actorEpoch!==epoch){const extra=typeof actorAliases==='function'?String(d.cast||'').split(', ').map(actorAliases).join(' '):'';f.aliases=norm(extra);f.actorEpoch=epoch;f.all=null}
 return f.aliases;
}
function searchPlot(d,f=searchFields(d)){return f.plot??=norm(d.plot||'')}
function indexedFields(d){
 const f=searchFields(d);return [...f.titles,...f.base.slice(0,3),searchPlot(d,f),f.base[3],searchAliases(d,f)];
}
function matchesSearch(d,tokens){
 const f=searchFields(d),epoch=actorSearchEpoch();
 if(f.all&&f.actorEpoch===epoch)return tokens.every(token=>f.all.some(v=>v.includes(token)));
 if(tokens.every(token=>f.basic.some(v=>v.includes(token))))return true;
 const aliases=searchAliases(d,f);
 f.all=[...f.basic,aliases,searchPlot(d,f)];
 return tokens.every(token=>f.all.some(v=>v.includes(token)));
}
// Only actual community votes count as a public rating. Unrated titles are not zero-rated.
function ratingIndex(rows=typeof ratings==='undefined'?[]:ratings){
 const map=new Map();
 for(const r of rows||[]){
  const id=Number(r.title),average=Number(r.average),count=Number(r.n);
  if(Number.isInteger(id)&&id>0&&Number.isFinite(average)&&average>=1&&average<=5&&Number.isInteger(count)&&count>0)map.set(id,{average,count});
 }
 return map;
}
const ratingText=r=>r.average.toLocaleString('ru-RU',{maximumFractionDigits:1})+' / 5';
function filterTitles(f,source,hearts){
 const score=ratingIndex();
 const tokens=f.q.split(/[\s,]+/).map(norm).filter(Boolean);
 const joined=tokens.join('');
 const actorQuery=tokens.length>1&&dramas.some(d=>castMatch(d,joined));
 const result=source.filter(d=>{if(!d||d.hidden)return false;
  if(f.countries.length&&!f.countries.includes(d.country))return false;
  if(f.genres.some(g=>!collectionFields(d).genres.has(g)))return false;
  if(f.exclude?.some(g=>collectionFields(d).genres.has(g)))return false;
  if(f.air&&airState(d)!==f.air||f.mood&&!moods[f.mood].test(d.genre))return false;
  if(f.from&&d.year<+f.from||f.to&&d.year>+f.to)return false;
  if(f.rating&&(!score.has(d.id)||score.get(d.id).average<Number(f.rating)))return false;
  if(f.videos&&!d.videos?.length||f.liked&&!hearts.has(d.id))return false;
  if(actorQuery)return castMatch(d,joined)||tokens.every(t=>titleSearchFields(d).some(v=>v.includes(t)));
  if(!tokens.length)return true;
  return matchesSearch(d,tokens);
 });
 if(!result.length&&tokens.length&&tokens.join('').length>=4&&tokens.join('').length<=60&&typeof closeTitle==='function'){
  const q=tokens.join('');const pool=filterTitles({...f,q:''},source,hearts);
  for(const d of pool)if(closeTitle(d,q))result.push(d);
  result.approx=!!result.length;
 }
 const compare={rating:(a,b)=>(score.get(b.id)?.average||0)-(score.get(a.id)?.average||0)||(score.get(b.id)?.count||0)-(score.get(a.id)?.count||0)||b.year-a.year||a.title.localeCompare(b.title,'ru'),new:(a,b)=>b.year-a.year,old:(a,b)=>a.year-b.year,az:(a,b)=>a.title.localeCompare(b.title,'ru'),za:(a,b)=>b.title.localeCompare(a.title,'ru')};
 if(compare[f.sort])result.sort(compare[f.sort]);
 else if(tokens.length){
  const ranks=new Map();for(const d of result){const titles=titleSearchFields(d);ranks.set(d,titles[0]===joined?-2:titles[1]===joined?-1:tokens.every(t=>titles.some(v=>v.includes(t)))?0:1)}
  result.sort((a,b)=>ranks.get(a)-ranks.get(b));
 }
 return result;
}
function sourceTitles(){
 if(activeSet)return activeSet.ids.map(id=>dramas[id-1]);
 if(page==='favorites')return [...saved].reverse().map(id=>dramas[id-1]);
 return dramas;
}
// A single cover card for catalogue, recommendations, collections and related titles.
function dramaCard(d,{subtitle=d.year+' · '+d.genre,rank=0,eager=false,priority=false,score}={}){
 const rating=score?.get(d.id),liked=saved.has(d.id);
 return `<article class="dramaCard${rank?' hasRank':''}"><button class="poster" data-open="${d.id}"><span class="dramaArt"><img src="${esc(art(d))}"${typeof cardThumbAttrs==='function'?cardThumbAttrs(art(d)): ''} alt="" data-poster-id="${d.id}" decoding="async" referrerpolicy="no-referrer" loading="${eager?'eager':'lazy'}" fetchpriority="${priority?'high':'auto'}">${rank?'<strong class="dramaRank" aria-label="Место '+rank+'">'+rank+'</strong>':''}${d.videos?.length?'<em class="dramaEpisodes">▶ '+d.videos.length+'</em>':''}${rating?'<i class="catalogRating" aria-label="Рейтинг '+ratingText(rating)+'">★ '+rating.average.toLocaleString('ru-RU',{maximumFractionDigits:1})+'</i>':''}</span><b>${escapeText(d.title)}</b><small>${esc(subtitle)}</small></button><button class="like circle dramaFavorite" data-like="${d.id}" aria-pressed="${liked}" aria-label="${esc((liked?'Убрать из избранного. ':'В избранное. ')+d.title)}">${icon('heart')}</button></article>`;
}
function posters(items,{initial=true}={}){
 const score=ratingIndex();
 return '<div class="grid dramaGrid">'+items.filter(available).map((d,i)=>dramaCard(d,{score,eager:initial&&i<6,priority:initial&&i<2})).join('')+'</div>';
}
function shelves(list){
 return '<div class="shelves">'+list.map(c=>{const coverIds=(c.coverIds||c.ids).filter(id=>c.ids.includes(id));return `<button data-set="${c.key}" class="shelf" aria-label="${esc(c.title+' · '+labelCount(c.ids.length)+' · '+c.desc)}" style="--shade:${c.color}"><span class="fan">${[1,2,0].map(i=>{const d=movie(coverIds[i%coverIds.length]);if(!available(d))return '';return '<img data-poster-id="'+d.id+'" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" src="'+esc(art(d))+'"'+(typeof cardThumbAttrs==='function'?cardThumbAttrs(art(d)):'')+'>'}).join('')}</span><span class="shelfTitle"><b>${esc(c.title)}</b><small>${labelCount(c.ids.length)}</small></span></button>`}).join('')+'</div>';
}
function badges(f){
 return [...f.countries,...f.genres,...(f.exclude||[]).map(g=>"Без жанра · "+g),...(f.air?[airLabels[f.air]]:[]),...(f.mood?[f.mood]:[]),...(f.from||f.to?[f.from&&f.to&&f.from===f.to?f.from:(f.from?'от '+f.from:'')+(f.to?' до '+f.to:'')]:[]),...(f.rating?['Рейтинг от '+String(f.rating).replace('.',',')]:[]),...(f.videos?['С видео']:[]),...(f.liked?['В избранном']:[])];
}
const listBatch=36;
let listSize=listBatch,listQuery,listObserver,listRevision=0;
function resetListLoader(){
 listRevision++;
 if(listObserver){listObserver.disconnect();listObserver=null}
}
function bindListLoader(area,items){
 const button=area.querySelector('#more'),grid=area.querySelector('.grid'),status=area.querySelector('#listProgress');
 if(!button||!grid)return;
 const revision=listRevision;
 let shown=Math.min(listSize,items.length),loading=false;
 const load=()=>{
  if(loading||revision!==listRevision||!button.isConnected||!grid.isConnected||shown>=items.length)return;
  loading=true;
  const observer=listObserver;
  if(observer)observer.disconnect();
  try{
   const next=Math.min(items.length,shown+listBatch),template=document.createElement('template');
   template.innerHTML=posters(items.slice(shown,next),{initial:false});
   const cards=Array.from(template.content.querySelector('.grid')?.children||[]);
   const wasFocused=document.activeElement===button;
   grid.append(...cards);
   shown=next;listSize=Math.max(listSize,shown);
   if(wasFocused)cards[0]?.querySelector('button')?.focus({preventScroll:true});
   const remaining=items.length-shown;
   if(status)status.textContent='Показано '+shown+' из '+items.length;
   if(remaining)button.textContent='Загрузить ещё · '+remaining;
   else button.remove();
   refreshHearts();
  }finally{
   loading=false;
   if(observer===listObserver&&revision===listRevision&&button.isConnected&&shown<items.length)observer?.observe(button);
  }
 };
 button.onclick=load;
 if(typeof IntersectionObserver==='function'){
  try{
   listObserver=new IntersectionObserver(entries=>{
    if(revision!==listRevision||!entries.some(entry=>entry.target===button&&entry.isIntersecting))return;
    const rect=button.getBoundingClientRect();
    if(rect.top<=(window.innerHeight||document.documentElement.clientHeight)+500&&rect.bottom>=-500)load();
   },{rootMargin:'500px 0px',threshold:0});
   listObserver.observe(button);
  }catch{listObserver=null}
 }
}
// Keep already decoded covers when a background catalogue refresh changes
// nearby metadata. A changed manual or versioned source still gets a new image.
const listMarkupSnapshots=new WeakMap();
function replaceListMarkup(area,markup){
 if(listMarkupSnapshots.get(area)===markup&&area.childNodes.length)return false;
 listMarkupSnapshots.set(area,markup);
 const template=document.createElement('template');template.innerHTML=markup;
 const selector='img[data-poster-id]:not(.albumPhoto)';
 const absolute=value=>{try{return new URL(value,document.baseURI).href}catch{return String(value||'')}};
 const ident=el=>el.dataset.posterId+'|'+[...el.classList].filter(x=>x!=='ready').join(' ');
 const images=new Map();
 for(const el of area.querySelectorAll(selector)){
  if(el.dataset.posterFailed||el.src.startsWith('data:')&&!(el.complete&&el.naturalWidth))continue;
  const key=ident(el);
  if(!images.has(key))images.set(key,[]);
  images.get(key).push(el);
 }
 const rails=new Map();
 const railKey=el=>el.closest('section')?.querySelector('h2')?.textContent?.trim()||'';
 for(const el of area.querySelectorAll('.shelfRail .rail')){
  const key=railKey(el);if(key)rails.set(key,el.scrollLeft);
 }
 for(const fresh of template.content.querySelectorAll(selector)){
  const desired=absolute(fresh.getAttribute('src'));
  fresh.dataset.renderSrc=desired;
  const pool=images.get(ident(fresh));
  if(!pool)continue;
  const ix=pool.findIndex(el=>absolute(el.getAttribute('src'))===desired||
    el.dataset.renderSrc===desired&&el.complete&&el.naturalWidth>0);
  if(ix<0)continue;
  const old=pool.splice(ix,1)[0];
  old.dataset.renderSrc=desired;
  if(fresh.hasAttribute('alt'))old.alt=fresh.alt;
  fresh.replaceWith(old);
 }
 area.replaceChildren(template.content);
 for(const el of area.querySelectorAll('.shelfRail .rail')){
  const offset=rails.get(railKey(el));if(offset)el.scrollLeft=offset;
 }
 return true;
}
let lookupTimer=null;
function cancelLookupDraw(){if(lookupTimer!==null){clearTimeout(lookupTimer);lookupTimer=null}}
function queueLookupDraw(input,immediate=false){
 const state=searchState();state.q=input.value;cancelLookupDraw();
 const refresh=()=>{lookupTimer=null;if(input.isConnected&&searchState()===state)drawList()};
 if(immediate)refresh();else lookupTimer=setTimeout(refresh,65);
}
function drawList(){
 cancelLookupDraw();
 if(typeof clearPreview==='function')clearPreview();
 resetListLoader();
 const area=$('#list');
 if(!area)return;
 if(page==='home'){
  replaceListMarkup(area,homeRows());
 }else if(page==='community'){mountClubFeedPage(area);
 }else if(page==='collection-center'){replaceListMarkup(area,collectionCenterView());
 }else if(page==="profile"){replaceListMarkup(area,profileView());
 }else if(page==='collections'&&!activeSet){
  replaceListMarkup(area,clubStrip()+personalSets()+collectionsOverview());
 }else{
  const f=searchState(),items=filterTitles(f,sourceTitles(),saved),labels=badges(f);
  if($('.airTabs'))$('.airTabs').innerHTML=airTabs();
  $('#count').textContent=labelCount(items.length);
  $('#filtersButton').innerHTML=icon('tune')+'Фильтры'+(labels.length?'<b>'+labels.length+'</b>':'');
  $('#chosen').innerHTML=labels.map((v,i)=>'<button data-unset="'+i+'" aria-label="Убрать фильтр '+esc(v)+'">'+esc(v)+icon('close')+'</button>').join('')+(labels.length||f.q?'<button class="reset" data-reset>Сбросить всё</button>':'');
  const empty=page==='favorites'&&!saved.size;
  const guideOnly=page==='catalog'&&!activeSet&&!items.length&&['live','soon'].includes(f.air)&&!f.q&&labels.length===1;
  const stamp=JSON.stringify([routeKey(),f]);
  if(stamp!==listQuery){listSize=listBatch;listQuery=stamp}
  let markup=items.length?(items.approx?'<p class="hint">Точного совпадения нет. Похожие названия и имена</p>':'')+posters(items.slice(0,listSize))+(items.length>listSize?'<div class="catalogPagination"><p class="hint" id="listProgress" role="status">Показано '+listSize+' из '+items.length+'</p><button class="secondary more" id="more">Загрузить ещё · '+(items.length-listSize)+'</button></div>':''):`<div class="empty">${icon(empty?'heart':'search')}<h2>${empty?'Пока нет избранных дорам':'Ничего не нашлось'}</h2><p>${empty?'Нажми на сердечко на обложке, чтобы сохранить дораму.':'Попробуй другое название или убери часть фильтров.'}</p><button class="primary" ${empty?'data-nav="catalog"':'data-reset'}>${empty?'В каталог':'Сбросить фильтры'}</button></div>`;
  if(f.air==='done')markup='<p class="airHint">Если редактор не указал статус, учитываем число серий и год выпуска. Статус может быть неточным.</p>'+markup;
  if(guideOnly)markup='<p class="hint">В каталоге пока нет подтверждённых дат для этого раздела.</p>';
  if(['live','soon'].includes(f.air)&&!f.q&&page==='catalog'&&!activeSet&&labels.length===1)markup+=broadcasts(f.air);
  replaceListMarkup(area,markup);
  bindListLoader(area,items);
 }
 refreshHearts();
}
function toolsRow(){
 const f=searchState();
 return `<div class="searchbar"><label class="field">${icon('search')}<input id="lookup" autocomplete="off" type="search" aria-label="Поиск по каталогу" placeholder="Название на русском или оригинале, актёр" maxlength="100" value="${escapeText(f.q)}"></label><button id="filtersButton" data-filter></button></div>
 <div class="bar airTabs">${airTabs()}</div><div id="chosen"></div><div class="resultbar"><strong id="count" role="status"></strong><label class="sort">${icon('sort')}<select id="sort" aria-label="Сортировка">${[['default','По умолчанию'],['new','Сначала новые'],['old','Сначала старые'],['rating','По рейтингу зрителей'],['az','От А до Я'],['za','От Я до А']].map(([k,t])=>'<option value="'+k+'" '+(f.sort===k?'selected':'')+'>'+t+'</option>').join('')}</select></label></div>`;
}
const offsets={};
let routeMotion;
const profileRoutes=['overview','library','rewards','appearance','settings'];
let profileSection='overview';
const profileRoute=section=>section==='overview'?'profile':'profile-'+section;
const parseProfileRoute=value=>value==='profile'?'overview':value.startsWith('profile-')&&profileRoutes.includes(value.slice(8))?value.slice(8):null;
const routeKey=()=>activeSet?.key||(page==='profile'?profileRoute(profileSection):page);
function navigate(where,historyMove=false){
 cancelLookupDraw();
 const profilePart=parseProfileRoute(where);
 const next=where===newTitles.key?newTitles:collections.find(c=>c.key===where);
 if(!profilePart&&!next&&!['home','catalog','collections','favorites','profile','community','collection-center','search','latest'].includes(where))where='home';
 const old=routeKey();offsets[old]=window.scrollY;
 activeSet=next||null;
 if(profilePart)profileSection=where==='profile'&&historyMove&&page==='profile'?profileSection:profilePart;
 page=profilePart?'profile':next?'collections':['search','latest'].includes(where)?'catalog':where;
 if(where==='latest')states.catalog={...baseState(),sort:'new'};
 if(!historyMove&&old!==routeKey()){
  try{history.pushState(null,'',location.pathname+location.search+'#'+routeKey())}catch{}
 }
 document.querySelectorAll('nav button').forEach(el=>{
  if(el.dataset.nav===page)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
 });
 document.body.dataset.view=page;
 clearTimeout(autoTimer);clearInterval(clockTimer);
 if(page==='home'){
 main.innerHTML=holidayHome();mountHoliday();
 }else{
 const title=next?.title||({catalog:'Каталог дорам',collections:'Подборки',favorites:'Избранное',profile:'Мой профиль'})[page];
 main.innerHTML=['profile','community','collection-center'].includes(page)?'':(next?'<button class="link trail" data-nav="collections">'+icon('prev')+'Все подборки</button>':'')+'<div class="row inner"><h1>'+esc(title)+'</h1></div>'+(next?'<p class="subtitle">'+esc(next.desc)+'</p>':'')+(page!=='collections'&&page!=='profile'||next?toolsRow():'');
 }
 main.insertAdjacentHTML('beforeend','<section id="list" aria-label="'+(page==='profile'?'Личный профиль':page==='community'?'Клуб зрителей':page==='collection-center'?'Коллекционный центр':'Дорамы')+'"></section>');
 if($('#lookup')){
  const input=$('#lookup');
  input.oninput=e=>{if(e.isComposing){searchState().q=e.target.value;cancelLookupDraw()}else queueLookupDraw(e.target)};
  input.oncompositionend=e=>queueLookupDraw(e.target);
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)queueLookupDraw(e.target,true)};
  $('#sort').onchange=e=>{searchState().sort=e.target.value;drawList()};
 }
 drawList();
 // Only genuine navigation receives a short compositor-only fade. Catalogue
 // filter/sync updates and the first paint never replay an entrance animation.
 if(old!==routeKey()&&!startupHydrating&&!motion.matches&&typeof main.animate==='function'){
  routeMotion?.cancel();routeMotion=main.animate([{opacity:.94},{opacity:1}],{duration:210,easing:'cubic-bezier(.2,.8,.2,1)'});
 }
 const top=where==='search'||where==='latest'||old===routeKey()?0:offsets[routeKey()]||0;
 window.scrollTo(0,top);
 if(where==='search')$('#lookup').focus();
}
function openFilters(){
 const f=searchState();
 let temp={...f,countries:[...f.countries],genres:[...f.genres],exclude:[...(f.exclude||[])]};
 const years=dramas.map(d=>d.year);
 const min=Math.min(...years),max=Math.max(...years);
 const selectYear=(k,label)=>'<label>'+label+'<select name="'+k+'"><option value="">Любой</option>'+Array.from({length:max-min+1},(_,i)=>'<option>'+ (max-i)+'</option>').join('')+'</select></label>';
 const chips=(arr,key)=>'<div class="filters">'+arr.map(name=>'<button type="button" data-choice="'+key+'" value="'+esc(name)+'">'+esc(name)+'</button>').join('')+'</div>';
 const check=(key,title)=>'<label class="check"><input type="checkbox" name="'+key+'">'+title+'</label>';
 show(`<h2 id="modal-title" tabindex="-1">Фильтры</h2><form id="filters"><h3>Страна</h3>${chips(countries,'countries')}<h3>Жанры</h3><p class="hint">Покажем дорамы со всеми выбранными жанрами.</p>${chips(genres,'genres')}<details><summary>Исключить жанры</summary>${chips(genres,'exclude')}</details><h3>Настроение</h3><select name="mood" aria-label="Настроение">${['',...Object.keys(moods)].map(m=>opt(m,temp.mood,m||'Любое')).join('')}</select><h3>Статус выхода</h3><select name="air" aria-label="Статус выхода">${Object.keys(airLabels).map(k=>opt(k,temp.air,airLabels[k])).join('')}</select><h3>Год выхода</h3><div class="years">${selectYear('from','От')}${selectYear('to','До')}</div><h3>Оценка зрителей</h3><select name="rating" aria-label="Минимальная оценка">${[['','Любая оценка'],['3','От 3 из 5'],['4','От 4 из 5'],['4.5','От 4,5 из 5'],['5','Только 5 из 5']].map(([value,label])=>opt(value,temp.rating,label)).join('')}</select><p class="hint">Только оценки зрителей Wiki Dorama. Дорамы без голосов исключаются при выборе минимальной оценки.</p>${page!=='favorites'?check('liked','Только избранные'):''}${dramas.some(d=>d.videos?.length)?check('videos','С добавленным видео'):''}<div class="bottom"><button type="button" id="clear" class="link">Сбросить</button><button type="submit" class="primary"></button></div></form>`);
 const form=$('#filters'),submit=form.querySelector('[type=submit]');
 function update(){
  form.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(temp[b.dataset.choice].includes(b.value))));
  for(const k of ['from','to','mood','air','rating'])form.elements[k].value=temp[k];
  for(const k of ['liked','videos'])if(form.elements[k])form.elements[k].checked=temp[k];
  const count=filterTitles(temp,sourceTitles(),saved).length;
  submit.textContent='Показать ('+count+')';
 }
 form.onclick=e=>{
  const k=e.target.dataset.choice;
  if(k){const v=e.target.value;if(k==='genres'||k==='exclude'){const other=k==='genres'?'exclude':'genres';temp[other]=temp[other].filter(x=>x!==v)}temp[k]=temp[k].includes(v)?temp[k].filter(x=>x!==v):[...temp[k],v];update()}
 };
 form.onchange=({target:t})=>{
  temp[t.name]=t.type==='checkbox'?t.checked:t.value;
  if(temp.to&&temp.from&&+temp.from>+temp.to)temp[t.name==='from'?'to':'from']=t.value;
  update();
 };
 $('#clear').onclick=()=>{Object.assign(temp,emptyFilters());update()};
 form.onsubmit=e=>{e.preventDefault();Object.assign(f,temp);modal.close();drawList()};
 update();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const a=b.dataset;
 if(a.set)navigate(a.set);
 if('filter' in a)openFilters();
 if('reset' in a){
  Object.assign(searchState(),baseState());$('#lookup').value='';$('#sort').value='default';drawList();
 }
 if('unset' in a){
  const f=searchState(),v=badges(f)[+a.unset];
  if(countries.includes(v))f.countries=f.countries.filter(x=>x!==v);
  else if(genres.includes(v))f.genres=f.genres.filter(x=>x!==v);
  else if(v.startsWith('Без жанра · '))f.exclude=f.exclude.filter(g=>'Без жанра · '+g!==v);
  else if(f.air&&v===airLabels[f.air])f.air='';
  else if(f.mood&&v===f.mood)f.mood='';
  else if(v.startsWith('Рейтинг от '))f.rating='';
  else if(v==='С видео')f.videos=false;
  else if(v==='В избранном')f.liked=false;
  else f.from=f.to='';
  drawList();
 }
 if(a.cast)actorPage(a.cast)
});
