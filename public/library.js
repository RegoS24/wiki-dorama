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
 const plot=id===191?'Ангел Дан должен помочь балерине Ёнсо, которая разуверилась в любви. Неожиданно для самого Дана эта миссия становится его собственной историей любви.':[alias&&'Оригинальное название — «'+alias+'»',dirs.length&&'Режиссура — '+dirs.join(', '),net.length&&'Премьера на '+net.join(', ')].filter(Boolean).join('. ')||country+' · '+year;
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
// Free Wikimedia Commons portraits; exact canonical actor matches from Wikipedia pageimages (pilicense=free).
const actorWikiPhotos=new Map([["Пэ Ён Джун","1/1f/Bae_Yong_Joon.jpg"],["Хикари Мицусима","a/af/Mitsushima_Hikari_at_Opening_Ceremony_of_the_Tokyo_International_Film_Festival_2017_%2828423651399%29.jpg"],["Такэру Сато","4/41/Sato_Takeru_from_%22One_Night%22_at_Opening_Ceremony_of_the_Tokyo_International_Film_Festival_2019_%2849013876096%29.jpg"],["Масатака Кубота","e/ed/%E3%80%8E%E6%9D%B1%E4%BA%AC%E5%96%B0%E7%A8%AE_%E3%83%88%E3%83%BC%E3%82%AD%E3%83%A7%E3%83%BC%E3%82%B0%E3%83%BC%E3%83%AB%E3%80%90S%E3%80%91%E3%80%8F_%E8%88%9E%E5%8F%B0%E6%8C%A8%E6%8B%B6_-_%E7%AA%AA%E7%94%B0%E6%AD%A3%E5%AD%9D.png"],["Кэнто Ямадзаки","5/5d/Kingdom%2BSingapore%2BPremiere%2BPress%2BConference%2Bcaagvhp5Gwax.jpg"],["Тао Цутия","0/05/Tao_Tsuchiya_IMG_0919-30_20181111.jpg"],["Харуна Кавагути","3/37/Haruna_Kawaguchi_20230623.jpg"],["Рэн Мэгуро","4/44/Ren_Meguro_Snow_Man.jpg"],["Юи Арагаки","1/14/Aragaki_Yui_from_%22%28Ab%29normal_Desire%22_at_Red_Carpet_of_the_Tokyo_International_Film_Festival_2023_%2853348431124%29.jpg"],["Гэн Хосино","d/d9/GenHoshino2017.jpg"],["Сюнъя Сираиси","9/9d/39th_Tokyo_International_Film_Festival_-_Shunya_Shiraishi.png"],["Эрика Савадзири","9/94/ERIKA_SAWAJIRI_%E2%80%93_2026_BIFF_%E2%80%93_P2.jpg"],["Тонтаван Тантиветчакун","5/52/Tontawan_Tantivejakul_at_2026_Shanghai_International_Film_Festival_01_%28cropped3%29.jpg"],["Брайт Вачиравит","2/2e/BrightVC.jpg"],["Чича Аматаякул","3/3b/Yokohama_International_Film_Festival_2024_Chicha_Amatayakul_%2853869357639%29.jpg"],["Ом Пават","6/6d/Pawat_Chittsawangdee_Doi_Kham_2022.jpg"],["Нанон Корапат","4/45/Nanon_Korapat_Kirdpan_at_GMMTV%27s_2024_Up%26Above_Part_2_event%2C_23_April_2024.png"],["Биллкин","5/59/Billkin_%40_LAHNMAH_%28cropped%29.png",true],["Пи Пи Крит","5/5c/Ppkrit_profile_pic.jpg"],["Элис Кэ","0/00/ELLE_DIOR_%E8%83%BD%E9%87%8F%E5%A4%A7%E4%BD%BF%EF%BC%8D%E6%9F%AF%E4%BD%B3%E5%AC%BF_%28cropped%29.png"],["Грег Сюй","4/4d/%E3%80%8A%E4%BB%96%E5%B9%B4%E6%97%A5%E3%80%8B%E8%87%BA%E5%8C%97%E9%A6%96%E6%98%A0%E5%85%B8%E7%A6%AE%EF%BC%8D%E8%A8%B1%E5%85%89%E6%BC%A2_01.png"],["Джозеф Чан","f/f1/Joseph_Chang_20150318_2.jpg"],["Мао Иноуэ","e/ea/Inoue_Mao_from_%22Sunset_Sunrise%22_at_Red_Carpet_of_the_Tokyo_International_Film_Festival_2024_%2854578082078%29_%28cropped%29.jpg"],["Дзюн Мацумото","5/56/Jun_Matsumoto_%28Arashi%29.jpg",true],["Дзюри Уэно","b/b7/Juri_Ueno_in_PIFF_2008.jpg"],["Хироси Тамаки","d/d4/Jurassic_World_Fallen_Kingdom_Japan_Premiere_Red_Carpet_Tamaki_Hiroshi_%2842383307614%29.jpg"],["Сара Минами","1/19/Minami_Sara_from_%22The_Dogs_of_Karma%22_at_Red_Carpet_of_the_Tokyo_International_Film_Festival_2024_%2854578072765%29.jpg"],["Сатоси Цумабуки","9/90/Satoshi_Tsumabuki_Cannes_2015.jpg"],["Ко Сибасаки","5/56/Ko_Shibasaki_20200527_728_2.png"],["Монэ Камисираиси","3/3f/Mone_Kamishiraishi_headshot_2024.jpg"],["Сатоми Исихара","7/72/Godzilla_Resurgence_World_Premiere_Red_Carpet_Ishihara_Satomi_%28cropped%29.jpg"],["Арата Иура","8/8c/Iura_Arata_from_%22Adabana%22_at_Red_Carpet_of_the_Tokyo_International_Film_Festival_2024_%2854578250110%29.jpg"],["Го Аяно","f/fc/Go_Ayano_20151028.jpg",true],["Юки Фурукава","e/ed/Yuki_Furukawa.jpg"],["Сакура Андо","f/f0/Ando_Sakura_at_Opening_Ceremony_of_the_Tokyo_International_Film_Festival_2017_%2828423646269%29.jpg"],["Юя Ягира","b/bf/Yagira_Yuya_from_%22Gannibal%22_at_Red_Carpet_of_the_Tokyo_International_Film_Festival_2022_%2852461443328%29.jpg"],["Сё Касамацу","d/db/Kasamatsu_Show_at_2026_Busan_International_Film_Festival.jpg"],["Вин Метавин","d/d9/Metawin-opas-iakajorn-at-world-fashion-spring-summer-2025-at-siam-paragon.jpg"],["Майл Пхакпхум","5/59/240314_Mile_%281%29.jpg"],["Апо Наттавин","2/27/ApoChongQing.jpg"],["Крист Пирават","a/a1/Perawat_Sangpotirat_2025-05-06.png"],["Сингто Прачайя","1/13/Prachaya_Ruangroj_2025-05-06.png"],["Чимон Вачиравит","8/81/Wachirawit_2026-12-09.jpg"],["Микс Сахапхап","d/d9/Sahaphap_2026-12-09.jpg"],["Эрт Пирапат","3/3a/Pirapat_2026-12-09.jpg"],["Барби Сюй","0/09/Barbie_Hsu_%28cropped%29.jpg"],["Шерил Ян","5/53/Cheryl_Yang_20221022.jpg"],["Се Ин Сюань","c/ce/Hsieh_Ying-xuan_at_the_83rd_Venice_International_Film_Festival-21_%28cropped%29.jpg"],["Ван Цзин","b/b8/Gingle_Wang_20220611.jpg"]].map(([n,path,original])=>{const file=path.split('/').at(-1);return [n,{url:original?'https://upload.wikimedia.org/wikipedia/commons/'+path:'https://thumb.wikimedia.org/wikipedia/commons/thumb/'+path+'/330px-'+file,link:'https://commons.wikimedia.org/wiki/File:'+file}]}));
function wikiPhoto(value){
 try{const u=new URL(value);if(!['https://upload.wikimedia.org','https://thumb.wikimedia.org'].includes(u.origin)||!u.pathname.startsWith('/wikipedia/commons/'))return null;
 const parts=u.pathname.split('/'),file=parts.includes('thumb')?parts.at(-2):parts.at(-1);
 if(!file||/(?:signature|[-_]sign[._-]|logo|coat_of_arms)/i.test(file))return null;
 return {url:u.href,link:'https://commons.wikimedia.org/wiki/File:'+file};
 }catch{return null}
}

const imageURLs=sources=>[...new Set(sources.filter(Boolean).flatMap(x=>{try{return [new URL(x,document.baseURI).href]}catch{return []}}))];
const posterSources=d=>imageURLs([!localEdition&&d.cover&&mediaURL(d.cover),storedArt(d.id),d.poster,d.imdb&&imdbPoster(d.imdb),!fileEdition&&d.id>=1&&d.id<=1894&&service+'/poster/'+d.id]);
const actorSources=n=>{const [,file,slug]=actorIndex.get(n)||[];const code=slug?.match(/^(\d+)-/)?.[1];return imageURLs([photoFor(n),file&&mdlImage(file),!fileEdition&&code&&service+'/cast/'+code,actorWikiPhotos.get(n)?.url])};
function retryPoster(img){
 if(!img.dataset.posterFailed||img.dataset.posterRetried||Date.now()-Number(img.dataset.posterFailed)<30000)return false;
 const r=img.getBoundingClientRect();if(r.bottom<-320||r.top>innerHeight+320||r.right<-320||r.left>innerWidth+320)return false;
 const d=movie(+img.dataset.posterId),source=img.dataset.actor?actorSources(img.dataset.actor)[0]:d&&posterSources(d)[0];
 if(!source)return false;
 delete img.dataset.posterFailed;img.dataset.posterRetried='1';img.referrerPolicy='no-referrer';img.src=source;return true;
}
function retryPosters(){for(const img of document.querySelectorAll('img[data-poster-failed]'))retryPoster(img)}
function imageFallback({target:el}){
 if(el.tagName!=='IMG'||el.src.startsWith('data:'))return;
 if(el.matches?.('#member img,.identityHero .avatar,.miniBanner img,.faces img')&&el.src.startsWith('https://')&&new URL(el.src).origin!==location.origin){el.src=portraits[0];return;}
 const actor=el.dataset.actor;
 const id=actor?0:+(el.dataset.posterId||posterMap.get(el.src)||el.closest('[data-open]')?.dataset.open||el.closest('.film .still')?.closest('dialog')?.dataset.titleId||0);
 const d=movie(id);
 if(actor||d){
  if(d)el.dataset.posterId=id;
  const urls=actor?actorSources(actor):posterSources(d);
  const current=new URL(el.src,document.baseURI).href;
  const next=urls[urls.indexOf(current)+1];
  if(next){
   el.referrerPolicy='no-referrer';el.src=next;
   if(d&&el.closest('.still')&&!defaultBanners.includes(id))el.closest('.still').style.setProperty('--still','url("'+next+'")');
   if(actor&&next===actorWikiPhotos.get(actor)?.url){const portrait=el.closest('.portrait');if(portrait&&!portrait.querySelector('[data-wiki-photo-credit]'))portrait.insertAdjacentHTML('beforeend','<a class="link" data-wiki-photo-credit href="'+esc(actorWikiPhotos.get(actor).link)+'" target="_blank" rel="noopener noreferrer">Фото и авторство ↗</a>')}
   return;
  }
  el.dataset.posterFailed=Date.now();
 }
 const text=actor||d?.title||'Wiki Dorama';
 const words=(text.match(/.{1,14}(?:\s|$)|.{1,14}/gu)||[text]).slice(0,5);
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
  const verified=actorWikiPhotos.get(n)||wikiPhoto(person.thumbnail?.source);
  if(verified){
   actorWikiPhotos.set(n,verified);const current=node.querySelector('.portrait img');
   if(!current||current.dataset.posterFailed&&current.src!==verified.url)node.querySelector('.portrait').innerHTML=`<img data-actor="${esc(n)}" src="${esc(verified.url)}" alt="${esc(n)}" decoding="async" referrerpolicy="no-referrer"><a class="link" data-wiki-photo-credit href="${esc(verified.link)}" target="_blank" rel="noopener noreferrer">Фото и авторство ↗</a>`;
  }
  const russian=person.langlinks?.[0]?.['*'];
  const url=russian?'https://ru.wikipedia.org/wiki/'+encodeURIComponent(russian):link;
  const born=person.extract?.match(/\bborn (?:on )?(\d{1,2} [A-Z][a-z]+ \d{4}|[A-Z][a-z]+ \d{1,2}, \d{4})/i)?.[1];
  const info=node.querySelector('.bio');
  if(born&&!birth&&Number.isFinite(Date.parse(born)))info.insertAdjacentHTML('beforebegin','<p>Дата рождения · '+new Date(born).toLocaleDateString('ru-RU',{dateStyle:'long'})+'</p>');
  info.parentNode.insertAdjacentHTML('beforeend',`<p><a class="link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Биография · Википедия ${russian?'':'(EN)'} ↗</a></p>`);
 }catch{}
}
