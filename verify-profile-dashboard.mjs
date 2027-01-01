import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
const js=n=>read('public/'+n+'.js','utf8');
const clip=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)+1));
const routeSrc=clip(js('discover'),'const profileRoutes=','function navigate(');
const viewSrc=clip(js('games'),'const profileNav=','function costume(');
const fixture=`
let page='profile',activeSet=null,me={history:{},finished:[],seconds:0,coins:12,xp:17,stars:[],cards:[],look:0,theme:'dark',auto:true};
let tabState=1,paused=false,snow=true,account=null,loginBusy=false,editor=false,vk=false,localEdition=false,ownerSite=false,fileEdition=false;
let auth={person:''},saved=new Set(),films=[{id:1,title:'Гоблин',year:2016,genre:'Фэнтези'},{id:2,title:'Первый мороз',year:2025,genre:'Драма'}];
let rewardIds=[4,5,6,7],avatarFrames=[{name:'Без рамки'},null,null,null,...[1,3,2,5].map((goal,i)=>({name:'Награда '+i,goal,task:'Задание',count:()=>0}))],covers=['a','b','c','winter'],looks=['По сезону'];
const genres=['Романтика','Драма'];const preferences=()=>[];
const statusNames=['Без статуса','Смотрю','В планах','Просмотрено','Брошено'];
const visible=()=>films,progress=d=>me.history[d.id]||{},byTime=(a,b)=>progress(b).stamp-progress(a).stamp,level=()=>1;
const icon=k=>'['+k+']',esc=s=>s,fox=()=>'<img alt="Вики">',resetDay=()=>{},signedIn=()=>!!account,connection=()=>null;
const allRewardFrameIds=rewardIds,avatarCollection=[{id:10,name:'Новая аватарка',tier:'quest',goal:5,task:'Задание',count:()=>0}],portraitAvailable=()=>false,avatarPreview=id=>'<span>avatar'+id+'</span>';
const achievementRows=()=>[{id:'cinema',name:'Киноман',task:'Просмотри дораму',goal:1,current:0,ico:'play',won:false}];
const tasks={open:'Открой дораму',like:'Добавь в избранное',chat:'Спроси Вики',quiz:'Пройди дорамометр',gift:'Забери подарок',guess:'Угадай дораму',rate:'Оцени дораму',episode:'Посмотри серию'};

const frameAvailable=id=>false,framePreview=id=>'<span>frame'+id+'</span>',frameStatus=()=>'<progress/>',wornFrame=()=>0,frameGallery=()=>'<div>Рамки аватара</div>',avatarGallery=()=>'<div>Коллекция аватарок</div>';
const suggest=()=>films,rail=(list,subtitle)=>list.map(d=>d.title+' '+subtitle(d)).join(' '),posters=list=>list.map(d=>d.title).join(' '),episodeLabel=()=> 'Серия 3',clock=t=>'01:15',actorChip=x=>x;
const albumKeys=()=>me.cards.map(n=>'a:'+n);const myLists=()=>[],personalSets=()=>'',personalMode=()=>false,album=()=>'<p>Коллекция актёров</p>',awards=()=>'<span>Киноман</span>';
const profileHeader=()=>'<header>Аватар</header>',profileAccess=()=>'<div>Связанные аккаунты</div>',providerButtons=()=>'<button>Войти через Google</button>',festival=()=>true;
`;
const api=runInNewContext([fixture,clip(js('games'),'const rewardTaskMeta=','const looks='),routeSrc,viewSrc,`({render:(part='overview')=>{profileSection=part;return profileView()},routeKey,parseProfileRoute,profileRoute,setPart:p=>profileSection=p,fill:()=>{me.history={1:{state:1,stamp:1,url:'url',time:75},2:{state:3,stamp:2}};me.finished=['1/1/1'];me.seconds=3600;saved.add(1)},setTab:n=>tabState=n,login:()=>account={label:'Синхронизировано'}})`].join('\n'));
for(const section of ['overview','library','rewards','appearance','settings']){
 const html=api.render(section);
 const key=api.profileRoute(section);assert.equal(api.parseProfileRoute(key),section);assert.equal(api.routeKey(),key);
 assert.equal((html.match(/aria-current="page"/g)||[]).length,1);assert.match(html,/Разделы профиля/);
 assert.equal((html.match(/class="dashNavButton"/g)||[]).length,5);
}
assert.equal(api.parseProfileRoute('profile-unknown'),null);
let html=api.render('overview');assert.match(html,/Выбор Вики для тебя/);assert.doesNotMatch(html,/data-account="logout"/);
api.fill();html=api.render('overview');assert.match(html,/Продолжить просмотр/);assert.match(html,/Гоблин Серия 3/);assert.match(html,/1 ч 0 м/);
api.setTab(1);assert.match(api.render('library'),/Гоблин/);api.setTab(3);assert.match(api.render('library'),/Первый мороз/);api.setTab(5);assert.match(api.render('library'),/Гоблин/);
assert.match(api.render('rewards'),/Рамки аватара/);assert.match(api.render('appearance'),/data-profile-cover="3" aria-pressed="true"/);
assert.match(api.render('settings'),/data-profile-theme="dark" aria-pressed="true"/);api.login();assert.match(api.render('settings'),/data-account="logout"/);
for(const p of ['index.html','ru/index.html'])assert.ok(read(p,'utf8').includes('profileDashboard')||read(p,'utf8').includes('profile-dashboard.css'));
console.log('OK: five profile routes, empty and populated overview, library states and favorites, rewards, appearance and settings');

assert.doesNotMatch(read("public/profile-dashboard.css","utf8"),/body:has\(\.rewardHub\)>header/);
assert.match(read("public/winter-theme.css","utf8"),/body>header \.brand\{flex-shrink:0\}/);

assert.doesNotMatch(read("public/profile-dashboard.css","utf8"),/:has\(\.rewardHub\)\s+\.identityHero/);

const actualHeader=clip(js("viewer"),"function profileHeader(){","function profileAccess(){");
assert.doesNotMatch(actualHeader,/profileSection/);
