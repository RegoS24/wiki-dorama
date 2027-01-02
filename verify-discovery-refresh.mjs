import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const js=name=>readFileSync('public/'+name+'.js','utf8');
const dramas=[
 {id:1,title:'Гоблин',original:'Goblin Guardian',alias:'Демон',cast:'Гон Ю',genre:'Фэнтези, Романтика',country:'Корея',year:2016,count:16,plot:'Магия',videos:[{season:1,episode:1},{season:1,episode:2}],schedule:[{date:'2027-01-05',key:'1:2'}]},
 {id:2,title:'Дорама Б',original:'Drama B',alias:'',cast:'Другой',genre:'Фэнтези',country:'Корея',year:2022,count:12,plot:'Любовь',videos:[],schedule:[{date:'2027-01-03',key:'1:1'},{date:'2027-01-10',key:'1:2'}]},
 {id:3,title:'Дорама В',original:'Drama V',alias:'',cast:'Третий',genre:'Детектив',country:'Китай',year:2023,plot:'Тайна',videos:[],schedule:[]},
 {id:4,title:'Дорама Г',original:'Drama G',alias:'',cast:'Четвёртый',genre:'Драма',country:'Япония',year:2024,plot:'Тайна',videos:[],schedule:[]}
];
const ratings=[{title:1,average:4.7,n:12},{title:2,average:4.7,n:4},{title:3,average:3.4,n:10},{title:4,average:5,n:0}];
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const context={document:{addEventListener(){}},window:{addEventListener(){}},dramas,additions:[],ratings,
 saved:new Set([1]),me:{history:{1:{state:1,season:1,episode:2,time:132,stamp:1}},genres:['Фэнтези'],stars:[],finished:['1/1/1']},account:{},personalMode:()=>false,visible:()=>dramas,available:d=>!!d&&!d.hidden,movie:id=>dramas[id-1],datesOf:d=>d.schedule,art:d=>'assets/'+d.id+'.webp',esc,escapeText:esc,icon:k=>'<svg></svg>',displayDate:d=>d,epText:k=>'Серия '+k.split(':')[1],airLabels:{},moods:{}};
const app=runInNewContext(js('discover')+'\n'+js('cinema')+'\n;({ratingIndex,filterTitles,baseState,badges,posters,rail,dramaCard,suggest,upcomingRows,continueWatching,episodeGrid})',context),serialize=input=>JSON.parse(JSON.stringify(input));
const filter=f=>Array.from(app.filterTitles({...app.baseState(),...f},dramas,new Set([1])),d=>d.id);
assert.deepEqual(filter({rating:'4.5',sort:'rating'}),[1,2]);
assert.deepEqual(filter({sort:'rating'}),[1,2,3,4]);
assert.deepEqual(filter({q:'Goblin Guardian'}),[1]);
assert.deepEqual(filter({q:'Демон'}),[1]);
assert.deepEqual(filter({rating:'5'}),[]);
assert.equal(app.ratingIndex().has(4),false);
assert.match(app.badges({...app.baseState(),rating:'4.5'})[0],/4,5/);
assert.match(app.posters([dramas[0]]),/catalogRating/);
assert.doesNotMatch(app.posters([dramas[3]]),/catalogRating/);
const rendered=app.dramaCard(dramas[0],{score:app.ratingIndex(),eager:true,priority:true});
assert.ok(app.posters([dramas[0]]).includes(rendered));
const shelf=app.rail([dramas[0]]),ranked=app.rail([dramas[0]],d=>d.country,true);
for(const markup of [rendered,shelf,ranked]){
 assert.match(markup,/class="dramaCard/);
 assert.match(markup,/class="poster" data-open="1"/);
 assert.match(markup,/class="dramaArt"/);
 assert.match(markup,/class="catalogRating" aria-label="Рейтинг/);
 assert.match(markup,/data-like="1" aria-pressed="true"/);
 assert.match(markup,/data-poster-id="1"/);
 assert.doesNotMatch(markup,/dramaEpisodes|▶\s*2/);
}
assert.deepEqual(filter({videos:true}),[1]);
assert.equal(dramas[0].videos.length,2);
assert.match(ranked,/class="dramaRank" aria-label="Место 1"/);
assert.doesNotMatch(shelf,/class="dramaRank"/);
assert.match(app.rail([dramas[3]]),/data-like="4" aria-pressed="false"/);
assert.doesNotMatch(app.rail([dramas[3]]),/catalogRating/);

assert.equal(app.suggest()[0].id,2);
assert.equal(app.suggest(dramas[0])[0].id,2);
assert.deepEqual(serialize(app.upcomingRows(dramas,'2027-01-01',7)),[{date:'2027-01-03',key:'1:1',id:2},{date:'2027-01-05',key:'1:2',id:1}]);
const resume=app.continueWatching([dramas[0]]);
assert.match(resume,/data-resume-title="1"/);
assert.match(resume,/2:12/);
assert.match(resume,/1 из 16/);
const grid=app.episodeGrid(dramas[0],dramas[0].videos,dramas[0].videos[1]);
assert.match(grid,/Серия 1, просмотрена/);
assert.match(grid,/data-episode-number="2" aria-pressed="true"/);
console.log('OK: real vote thresholds and sort, bilingual title and alias search, personalized picks, seven-day dates, resume progress and selectable episode grid');
