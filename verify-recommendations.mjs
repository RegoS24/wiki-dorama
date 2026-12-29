import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {runInNewContext} from 'node:vm';
const js=name=>read('public/'+name+'.js','utf8');
const item=(id,title,genre,cast,country='Корея',extra={})=>({id,title,original:title,alias:'',genre,cast,country,year:2025,plot:'Сюжет',videos:[],schedule:[],...extra});
const dramas=[
 item(1,'Моя любимая','Фэнтези, Романтика','Ли Мин Хо'),
 item(2,'Другая фантазия','Фэнтези','Другой'),
 item(3,'Новая роль','Фэнтези','Lee Min Ho'),
 item(4,'Брошенный хоррор','Ужасы','Актёр X'),
 item(5,'Другой хоррор','Ужасы','Актёр X'),
 item(6,'Детектив','Детектив','Незнакомый','Япония'),
 item(7,'Нейтральная комедия','Комедия','Другой','Китай'),
 item(8,'Уже законченная','Фэнтези','Lee Min Ho'),
 item(9,'В планах','Фэнтези','Новый'),
 item(10,'Скрытый тайтл','Фэнтези','Lee Min Ho','Корея',{hidden:true}),
 item(11,'Новинка зрителей','История','Новый','Япония'),
 item(12,'Одна максимальная оценка','История','Новый','Китай'),
 item(13,'Серия уже просмотрена','Фэнтези','Lee Min Ho'),
 item(14,'Минус за оценку','Триллер','Актёр Y'),
 item(15,'Похожий триллер','Триллер','Актёр Y')
];
const ratings=[{title:1,average:4.7,n:12,mine:5},{title:4,average:4.7,n:14,mine:1},{title:11,average:4.8,n:300},{title:12,average:5,n:1},{title:14,average:4.6,n:40,mine:1}];
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
let active=false,privateStars={};
const state={history:{},genres:[],stars:[],finished:[]};
const saved=new Set();
const account={};
const ctx={document:{addEventListener(){}},window:{addEventListener(){}},dramas,additions:[],ratings,popular:[{title:11,n:120},{title:12,n:4}],saved,me:state,account,signedIn:()=>active,personalMode:()=>false,local:()=>privateStars,
 available:d=>!!d&&!d.hidden,visible:()=>dramas.filter(d=>!d.hidden),movie:id=>dramas.find(d=>d.id===id),datesOf:d=>d.schedule,art:d=>'assets/'+d.id+'.webp',esc,escapeText:esc,
 personKey:n=>/ли мин хо|lee min ho/i.test(n)?'actor-min-ho':n,
 icon:k=>'<svg></svg>',displayDate:d=>d,epText:k=>'Серия '+k.split(':')[1],airLabels:{},moods:{},
 calendarRows:()=>[],calendarAddDays:()=>'',activities:()=>'',clubStrip:()=>'',festival:()=>false,
 fetch:()=>{throw new Error('must never send profile data')},rpc:()=>{throw new Error('must never send profile data')}};
const rec=runInNewContext(js('discover')+'\n'+js('cinema')+'\n;collections.splice(0,collections.length);({recommendationList,suggest,recommendationShelf,homeRows})',ctx);
const ids=rows=>Array.from(rows,x=>x.id);
const neutral=ids(rec.suggest());
assert.equal(rec.recommendationList().personalized,false);
assert.ok(neutral.indexOf(11)<neutral.indexOf(12)||!neutral.includes(12),'well-supported rating and weekly popularity beat one vote');
assert.doesNotMatch(rec.recommendationShelf(),/Любимый актёр|Любимый жанр|По просмотрам/);
state.genres=['Фэнтези'];state.stars=['Ли Мин Хо'];state.history={1:{state:3},4:{state:4},8:{state:3},9:{state:2}};state.finished=['13/1/1'];saved.add(1);
assert.deepEqual(ids(rec.suggest()),neutral,'guest ranking ignores even populated local profile signals');
active=true;
const personal=rec.recommendationList();
assert.equal(personal.personalized,true);assert.equal(personal.items[0].d.id,3);
assert.match(personal.items[0].reason,/Любимый актёр/);
for(const id of [1,4,8,9,10,13,14])assert.ok(!ids(rec.suggest()).includes(id),'exclude observed, rated and hidden title '+id);
assert.ok(personal.items.find(r=>r.d.id===5).score<personal.items.find(r=>r.d.id===6).score,'abandonment and poor rating lower related horror');
assert.ok(personal.items.find(r=>r.d.id===15).score<personal.items.find(r=>r.d.id===6).score,'one-star history lowers related thriller');
assert.match(rec.homeRows(),/homePersonal/);assert.match(rec.homeRows(),/Любимый актёр: Ли Мин Хо/);
const similar=ids(rec.suggest(dramas[0]));
assert.ok(similar.includes(3));assert.ok(!similar.includes(1));
active=false;assert.deepEqual(ids(rec.suggest(dramas[0])),similar,'similar titles independent of account');
active=true;state.genres=[];state.stars=[];state.history={};state.finished=[];saved.clear();
ctx.ratings=ratings.map(r=>({...r,mine:undefined}));
assert.equal(rec.recommendationList().personalized,false,'new profile starts neutral rather than inheriting previous profile');
assert.deepEqual(ids(rec.suggest()),neutral);
state.history={1:{state:3},4:{state:4}};state.finished=['1/1/1'];ctx.account=null;privateStars={14:1};
const localHistory=rec.recommendationList();
assert.equal(localHistory.personalized,true);
assert.match(localHistory.items[0].reason,/Знакомый актёр|По просмотрам/);
assert.ok(ids(rec.suggest()).indexOf(3)<ids(rec.suggest()).indexOf(6));
assert.ok(!localHistory.items.some(r=>r.d.id===15)||localHistory.items.find(r=>r.d.id===15).score<localHistory.items.find(r=>r.d.id===6).score,'locally scoped private rating is honored without a cloud account');
const before=JSON.stringify(state);rec.recommendationList();assert.equal(JSON.stringify(state),before,'ranking never changes profile data');
console.log('OK: guest-neutral, private, alias-aware tastes, positive and negative signals, excluded observed/hidden titles, evidence-weighted votes, stable cold start, genuine home rendering');
