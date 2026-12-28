'use strict';
const posterMap=new Map(),mdlImage=file=>'https://i.mydramalist.com/'+file;
const imdbPoster=id=>'https://images.metahub.space/poster/medium/'+id+'/img';
for(const [id,mdl,imdb,kp,count,image,viki,slug,title,original,alias,year,kr,tags,cast,net,dirs] of atlas){
 const poster=image?mdlImage(image):imdbPoster(imdb);
 posterMap.set(poster,id);
 if(imdb)posterMap.set(imdbPoster(imdb),id);
 const data={poster,imdb,kp,count,viki,slug};
 if(!title){
  const d=dramas[id-1],all=[...d.cast.split(', '),...cast||[]];
  const known=new Set();
  d.cast=all.filter(n=>{
   const key=actorIndex.get(n)?.[2]||n;if(known.has(key))return false;
   known.add(key);return true;
  }).join(', ');
  Object.assign(d,data);continue
 }
 const country=kr?'Южная Корея':'Китай',genre=tags.join(', ');
 const mood=/Фэнтези|Мистика|Фантастика/.test(genre)?2:/Комедия/.test(genre)?1:/Романтика/.test(genre)?0:3;
 const plot=[alias&&'Оригинальное название — «'+alias+'»',dirs.length&&'Режиссура — '+dirs.join(', '),net.length&&'Премьера на '+net.join(', ')].filter(Boolean).join('. ')||country+' · '+year;
 dramas.push({...data,id,title,original,alias:alias||'',year,country,genre,cast:cast.join(', '),plot,why:'В твоём вкусе · '+genre,profile:''+mood+(/Истор/.test(genre)?2:1)+mood+mood});
}
function isHoliday(date=Date.now()){
 const msk=new Date(+date+10800000);
 return msk.getUTCMonth()===11||msk.getUTCMonth()===0&&msk.getUTCDate()<=8;
}
const festival=()=>prefs.event&&isHoliday();
const officialLinks=d=>[
 d.viki&&['Viki','https://www.viki.com/tv/'+d.viki],
 d.kp&&['Кинопоиск','https://www.kinopoisk.ru/series/'+d.kp+'/'],
 d.slug&&['MyDramaList','https://mydramalist.com/'+d.slug],
 d.imdb&&['IMDb','https://www.imdb.com/title/'+d.imdb+'/']
].filter(Boolean).map(([label,url])=>`<a class="link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`).join('');
function retryPosters(){
 for(const img of document.querySelectorAll('img[data-poster-failed]')){
  const d=movie(+img.dataset.posterId);
  const source=d?art(d):img.dataset.actor&&photoFor(img.dataset.actor);
  if(!source)continue;
  delete img.dataset.posterFailed;
  img.src=source;
 }
}
function imageFallback({target:el}){
 if(el.tagName!=='IMG'||el.src.startsWith('data:'))return;
 if(el.matches?.('#member img,.identityHero .avatar,.miniBanner img,.faces img')&&el.src.startsWith('https://')&&new URL(el.src).origin!==location.origin){
  el.src=portraits[0];return;
 }
 if(el.dataset.actor){
  const [,file,slug]=actorIndex.get(el.dataset.actor)||[];
  const code=slug?.match(/^(\d+)-/)?.[1];
  if(file&&code){
   const urls=personalMode()?[mdlImage(file)]:[mdlImage(file),service+'/cast/'+code];
   const next=urls[urls.indexOf(el.src)+1];
   if(next){el.referrerPolicy='no-referrer';el.src=next;return}
   el.dataset.posterFailed=Date.now();
  }
 }
 const id=+(el.dataset.posterId||posterMap.get(el.src)||el.closest('[data-open]')?.dataset.open||el.closest('.film .still')?.closest('dialog')?.dataset.titleId||0);
 const d=movie(id);
 if(d){
  el.dataset.posterId=id;
  const sources=[localEdition?storedArt(id):pinnedPoster(id),d.poster,d.imdb&&imdbPoster(d.imdb),!personalMode()&&id<=1894&&service+'/poster/'+id,personalMode()&&!localEdition&&id<=160?'assets/'+id+'.webp':''].filter(Boolean);
  const urls=[...new Set(sources.map(x=>new URL(x,document.baseURI).href))];
  const next=urls[urls.indexOf(el.src)+1];
  if(next){
   el.referrerPolicy='no-referrer';el.src=next;
   if(el.closest('.still')&&!defaultBanners.includes(id))el.closest('.still').style.setProperty('--still','url("'+next+'")');
   return;
  }
  el.dataset.posterFailed=Date.now();
 }
 const text=d?d.title:el.dataset.actor||'Wiki Dorama';
 const words=text.match(/.{1,14}(?:\s|$)|.{1,14}/gu).slice(0,5);
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450"><defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="#685598"/><stop offset="1" stop-color="#152141"/></linearGradient></defs><rect fill="url(#a)" width="300" height="450"/><g text-anchor="middle" fill="#faf6ff" font-family="sans-serif"><text x="150" y="130" font-size="25">✦</text>${words.map((w,i)=>'<text x="150" y="'+(205-words.length*12+i*32)+'" font-size="24">'+esc(w)+'</text>').join('')}<text font-size="14" x="150" y="363">W I K I　D O R A M A</text></g></svg>`;
 el.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
const trackNames={dub:'Озвучка',sub:'Субтитры',original:'Оригинал'};
const typeOfVideo=v=>v.track||(/субтит|subs?/i.test(v.voice)?'sub':v.voice==='Оригинал'?'original':'dub');
const trackSelect=v=>'<select name="track" aria-label="Вариант перевода">'+Object.entries(trackNames).map(([k,t])=>opt(k,typeOfVideo(v),t)).join('')+'</select>';

const actorArticles=new Map([["Пэ Ён Джун", "Bae Yong-joon"], ["Хикари Мицусима", "Hikari Mitsushima"], ["Такэру Сато", "Takeru Satoh"], ["Масатака Кубота", "Masataka Kubota"], ["Кэнто Ямадзаки", "Kento Yamazaki"], ["Тао Цутия", "Tao Tsuchiya"], ["Харуна Кавагути", "Haruna Kawaguchi"], ["Рэн Мэгуро", "Ren Meguro"], ["Юи Арагаки", "Yui Aragaki"], ["Гэн Хосино", "Gen Hoshino"], ["Каору Кобаяси", "Kaoru Kobayashi (actor)"], ["Харука Фукухара", "Haruka Fukuhara"], ["Сюнъя Сираиси", "Shunya Shiraishi"], ["Эрика Савадзири", "Erika Sawajiri"], ["Рё Нисикидо", "Ryo Nishikido"], ["Тонтаван Тантиветчакун", "Tontawan Tantivejakul"], ["Брайт Вачиравит", "Vachirawit Chivaaree"], ["Чича Аматаякул", "Chicha Amatayakul"], ["Ом Пават", "Pawat Chittsawangdee"], ["Нанон Корапат", "Korapat Kirdpan"], ["Биллкин", "Putthipong Assaratanakul"], ["Пи Пи Крит", "Krit Amnuaydechkorn"], ["Элис Кэ", "Alice Ko"], ["Грег Сюй", "Greg Hsu"], ["Джозеф Чан", "Joseph Chang"], ["Тиффани Сюй", "Tiffany Hsu (actress)"], ["Мао Иноуэ", "Mao Inoue"], ["Дзюн Мацумото", "Jun Matsumoto"], ["Дзюри Уэно", "Juri Ueno"], ["Хироси Тамаки", "Hiroshi Tamaki"], ["Сара Минами", "Sara Minami"], ["Одзи Судзука", "Oji Suzuka"], ["Сатоси Цумабуки", "Satoshi Tsumabuki"], ["Ко Сибасаки", "Ko Shibasaki"], ["Монэ Камисираиси", "Mone Kamishiraishi"], ["Сатоми Исихара", "Satomi Ishihara"], ["Арата Иура", "Arata Iura"], ["Го Аяно", "Go Ayano"], ["Юки Фурукава", "Yuki Furukawa"], ["Мио Юки", "Mio Yuki"], ["Сакура Андо", "Sakura Ando"], ["Кахо", "Kaho (actress)"], ["Юя Ягира", "Yuya Yagira"], ["Сё Касамацу", "Show Kasamatsu"], ["Вин Метавин", "Metawin Opas-iamkajorn"], ["Майл Пхакпхум", "Phakphum Romsaithong"], ["Апо Наттавин", "Nattawin Wattanagitiphat"], ["Крист Пирават", "Perawat Sangpotirat"], ["Сингто Прачайя", "Prachaya Ruangroj"], ["Чимон Вачиравит", "Wachirawit Ruangwiwat"], ["Микс Сахапхап", "Sahaphap Wongratch"], ["Эрт Пирапат", "Pirapat Watthanasetsiri"], ["Джо Чэн", "Joseph Cheng (actor)"], ["Барби Сюй", "Barbie Hsu"], ["Джерри Янь", "Jerry Yan"], ["Шерил Ян", "Cheryl Yang"], ["Се Ин Сюань", "Hsieh Ying-xuan"], ["Ван Цзин", "Gingle Wang"]]);
const personKey=n=>actorIndex.get(n)?.[2]||n;
function actorAliases(n){
 const [english,,,,native]=actorIndex.get(n)||[];
 return [english,actorArticles.get(n),native].filter(Boolean).join(' ');
}
async function moreAbout(n,credits,node,photo,birth){
 if(fileEdition)return;
 const canonical=actorArticles.get(n);
 const name=canonical||actorIndex.get(n)?.[0]||n;
 const abbr=name.split(' ');
 const spellings=new Set([name,name+' (actor)',name+' (actress)']);
 if(abbr.length===3){
  spellings.add(abbr[0]+' '+abbr[1]+'-'+abbr[2].toLowerCase());
  spellings.add(abbr[0]+' '+abbr[1]+abbr[2].toLowerCase());
 }
 const request=new URLSearchParams({origin:'*',format:'json',action:'query',redirects:'1',prop:'pageimages|pageterms|extracts|langlinks',exintro:'1',explaintext:'1',exlimit:'5',lllang:'ru',lllimit:'5',piprop:'thumbnail',pithumbsize:'300',pilicense:'free',titles:[...spellings].join('|')});
 try{
  const result=await fetch('https://en.wikipedia.org/w/api.php?'+request,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)});
  const pages=Object.values((await result.json()).query.pages);
  const known=credits.map(d=>norm(d.original)).filter(x=>x.length>=6);
  const day=birth&&new Date(birth).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const person=pages.find(p=>{
   if(!p.pageid||!/\b(actor|actress)\b/i.test(p.terms?.description?.join(' ')||''))return false;
   if(canonical)return norm(p.title.split(' (')[0])===norm(canonical.split(' (')[0]);
   return day&&p.extract?.includes(day)||known.some(t=>norm(p.extract||'').includes(t));
  });
  if(!node.isConnected||!person)return;
  const link='https://en.wikipedia.org/?curid='+Number(person.pageid);
  if(!photo&&person.thumbnail&&new URL(person.thumbnail.source).origin==='https://upload.wikimedia.org'){
   node.querySelector('.portrait').innerHTML=`<img src="${esc(person.thumbnail.source)}" alt="${esc(n)}"><a class="link" href="${link}" target="_blank" rel="noopener noreferrer">Фото и авторство ↗</a>`;
  }
  const russian=person.langlinks?.[0]?.['*'];
  const url=russian?'https://ru.wikipedia.org/wiki/'+encodeURIComponent(russian):link;
  const born=person.extract?.match(/\bborn (?:on )?(\d{1,2} [A-Z][a-z]+ \d{4}|[A-Z][a-z]+ \d{1,2}, \d{4})/i)?.[1];
  const info=node.querySelector('.bio');
  if(born&&!birth&&Number.isFinite(Date.parse(born)))info.insertAdjacentHTML('beforebegin','<p>Дата рождения · '+new Date(born).toLocaleDateString('ru-RU',{dateStyle:'long'})+'</p>');
  info.parentNode.insertAdjacentHTML('beforeend',`<p><a class="link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Биография · Википедия ${russian?'':'(EN)'} ↗</a></p>`);
 }catch{}
}
