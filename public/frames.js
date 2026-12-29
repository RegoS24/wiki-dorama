'use strict';
// Gold collection release; verified assets are immutable by their cache version.
// IDs are shared with saved profiles and published club cards. Keep 0–7 stable.
const avatarFrames=[
 {name:'Без рамки'},
 {name:'Сирень'},
 {name:'Северное сияние',level:2},
 {name:'Золото',level:4},
 {name:'Хвойный звон',goal:1,task:'Пройди дорамометр',hint:'Ответь на все вопросы и получи подборку от Вики.',
  count:()=>Number(earned.has('quiz')||!!me.daily?.includes('quiz')),action:'data-quiz',label:'Пройти дорамометр'},
 {name:'Ледяная звезда',goal:3,task:'Добавь 3 дорамы в избранное',hint:'Нажми на сердечко у трёх разных дорам.',
  count:()=>saved.size},
 {name:'Снежная сакура',goal:2,task:'Выбери 2 любимых актёров',hint:'Открой дораму, нажми на имя актёра и выбери «В любимые актёры».',
  count:()=>new Set(me.stars).size},
 {name:'Корона киномана',goal:5,task:'Отметь 5 дорам как просмотренные',hint:'В карточке каждой дорамы выбери статус «Просмотрено».',
  count:()=>Object.values(me.history||{}).filter(p=>p?.state===3).length},
 {name:'Императорский дракон',premium:true,goal:50,task:'Заверши 50 дорам',hint:'Отметь 50 разных дорам как просмотренные. Эту рамку можно заслужить, а не купить.',count:()=>Object.values(me.history||{}).filter(p=>p?.state===3).length,action:'data-nav="profile-library"',label:'Мои дорамы'},
 {name:'Рубиновый феникс',premium:true,goal:500,task:'Посмотри 500 серий',hint:'Заверши 500 разных серий. Повторный просмотр одной серии не увеличивает счётчик.',count:()=>new Set(me.finished||[]).size},
 {name:'Небесная династия',premium:true,goal:25,task:'Достигни 25-го уровня дружбы',hint:'Выполняй задания Вики и повышай уровень дружбы до 25.',count:()=>1+Math.floor((Number(me.xp)||0)/50),action:'data-tree',label:'К заданиям Вики'},
 {name:'Вечное кино',premium:true,goal:150,task:'Набери 150 часов просмотра',hint:'Накопи 150 часов просмотра дорам. Пройденное время сохраняется в профиле.',count:()=>Math.floor((me.seconds||0)/3600),action:'data-nav="profile-library"',label:'Мои дорамы'}
];
const rewardIds=avatarFrames.flatMap((f,i)=>f.goal&&!f.premium?[i]:[]);
const premiumFrameIds=avatarFrames.flatMap((f,i)=>f.premium?[i]:[]);
const allRewardFrameIds=[...rewardIds,...premiumFrameIds];
const frameAvailable=id=>{
 const f=avatarFrames[id];
 return Number.isInteger(id)&&!!f&&(f.goal?!!me.unlockedFrames?.includes(id):!f.level||level()>=f.level);
};
const wornFrame=()=>frameAvailable(me.frame)?me.frame:0;

function unlockFrames(notify=true){
 const fresh=allRewardFrameIds.filter(id=>!frameAvailable(id)&&avatarFrames[id].count()>=avatarFrames[id].goal);
 if(!fresh.length)return false;
 me.unlockedFrames=[...me.unlockedFrames||[],...fresh];
 if(notify){
  const owner=me;
  queueMicrotask(()=>{
   if(me===owner)message(fresh.length===1?'Открыта рамка «'+avatarFrames[fresh[0]].name+'»!':'Открыто рамок в профиле — '+fresh.length);
  });
 }
 return true;
}
function restoreFrames(){
 // Credit existing collections before the daily quiz record is cleared.
 const frames=unlockFrames(false),achievements=unlockAchievements();
 if(frames||achievements)saveMe();
}
function wearFrame(id){
 if(!frameAvailable(id))return false;
 me.frame=id;saveMe();paintMember();
 return true;
}
function framedAvatar(content,id=wornFrame()){
 const ring=Number.isInteger(id)&&avatarFrames[id]?id:0;
 // Effects live outside the photo and do not intercept avatar clicks.
 const premium=avatarFrames[ring].premium,glints=premium?'<canvas class="premiumMotion" aria-hidden="true"></canvas>':'';
 return `<i class="framedAvatar" data-ring="${ring}"${premium?' data-premium':''}>${content}${glints}</i>`;
}
function framePreview(id){
 const src=signedIn()?photoUrl():portraits[foxIndex()];
 return framedAvatar(`<img alt="" referrerpolicy="no-referrer" src="${esc(src)}">`,id);
}
function frameStatus(id,compact=false){
 const f=avatarFrames[id];
 if(frameAvailable(id))return `<span class="frameWon">${icon('check')}${wornFrame()===id?'Надета':'Получена'}</span>`;
 const n=Math.min(f.count(),f.goal);
 return `<span class="frameProgress">${icon('lock')}<progress ${compact?'aria-hidden="true"':'aria-label="'+f.name+'"'} max="${f.goal}" value="${n}"></progress>${n} / ${f.goal}</span>`;
}
function frameGallery(){
 return heading('Рамки аватара','<button data-frame-menu>Все рамки ›</button>')+
 '<div class="frameGrid">'+rewardIds.map(id=>{
  const f=avatarFrames[id];
  return `<button class="frameCard" data-try-frame="${id}" aria-haspopup="dialog" aria-pressed="${wornFrame()===id}">
   ${framePreview(id)}<b>${f.name}</b><span class="frameTask">${f.task}</span>${frameStatus(id,true)}</button>`;
 }).join('')+'</div><h3 class="baseFrameTitle">Базовые рамки и уровни дружбы</h3><div class="baseFrameGrid">'+avatarFrames.slice(0,4).map((f,id)=>`<button class="baseFrameChoice" data-try-frame="${id}" aria-pressed="${wornFrame()===id}">${framePreview(id)}<span><b>${f.name}</b><small>${wornFrame()===id?'Надета · ✓':frameAvailable(id)?'Доступна': 'Уровень '+level()+' / '+f.level}</small></span></button>`).join('')+'</div>'+premiumFrameGallery();
}
const premiumTier=()=>'<span class="premiumTier" aria-label="Премиальная рамка уровня GOLD">✦ GOLD</span>';
function premiumFrameGallery(){
 return '<section class="premiumFrameSection"><div class="premiumFrameHead"><div><h3>Премиум-коллекция</h3><p>Редкие анимированные рамки за выдающиеся достижения.</p></div><span class="premiumTier">✦ PREMIUM</span></div><div class="frameGrid premiumFrameGrid">'+premiumFrameIds.map(id=>{
  const f=avatarFrames[id];
  return `<button class="frameCard premiumFrameCard" data-try-frame="${id}" aria-haspopup="dialog" aria-pressed="${wornFrame()===id}">${premiumTier()}${framePreview(id)}<b>${f.name}</b><span class="frameTask">${f.task}</span>${frameStatus(id,true)}</button>`;
 }).join('')+'</div></section>';
}
function frameDialog(id){
 const f=avatarFrames[id];if(!f)return;
 const active=wornFrame()===id,open=frameAvailable(id);
 const label=active&&!id?'Готово':active||!id?'Снять рамку':'Надеть рамку';
 const action=open?`<button class="primary" data-wear-frame="${active?0:id}">${label}</button>`
 :f.goal?`<button class="primary" ${f.action||'data-nav="catalog"'}>${f.label||'В каталог'}</button>`
 :'<button class="primary" data-tree>К заданиям Вики</button>';
 const desc=f.goal?(open?'Задание выполнено. Рамка останется в коллекции.':f.hint)
 :open?(id?'Базовая рамка':'Аватар без украшений'):'Достигни уровня дружбы '+f.level+'. Сейчас у тебя уровень '+level()+'.';
 show(titleBar('Рамки аватара')+`<div class="frameRoom">
  <div class="frameFitting" data-try-frame="${id}"${f.premium?' data-premium-fit':''}>${f.premium?premiumTier():''}${framePreview(id)}
   <h3>${f.name}</h3>${f.goal?frameStatus(id):''}<p>${desc}</p>${action}
  </div>
  <div class="frameChoices">${rewardIds.map(i=>`<button aria-label="${avatarFrames[i].name}" data-try-frame="${i}" aria-pressed="${id===i}">${framePreview(i)}</button>`).join('')}</div>
  <h3 class="baseFrameTitle">Премиум-коллекция</h3><div class="frameChoices premiumFrameChoices">${premiumFrameIds.map(i=>`<button aria-label="${avatarFrames[i].name}" data-try-frame="${i}" aria-pressed="${id===i}">${framePreview(i)}</button>`).join('')}</div>
  <div class="filters">${avatarFrames.slice(0,4).map((v,i)=>`<button data-try-frame="${i}" aria-pressed="${i===id}">${v.name}${frameAvailable(i)?'':' · ур. '+v.level}</button>`).join('')}</div>
 </div>`);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const a=b.dataset;
 if('frameMenu'in a)frameDialog(wornFrame()||rewardIds[0]);
 if('tryFrame'in a)frameDialog(+a.tryFrame);
 if('wearFrame'in a&&wearFrame(+a.wearFrame))modal.close();
});

// Premium motion compositor. The unchanged artworks receive physically located
// gemstone caustics, traced ornament reflections, mist, and moving film mechanics.
const premiumMotion={
 dragon:{color:[40,242,156],white:[221,255,233]},
 phoenix:{color:[255,77,69],white:[255,221,157]},
 celestial:{color:[116,161,255],white:[221,245,255]},
 cinema:{color:[203,174,246],white:[253,248,255]}
};
function initPremiumMotion(){
 if(typeof window==='undefined'||typeof document==='undefined'||!window.IntersectionObserver||!window.requestAnimationFrame||!document.body)return;
 const media=window.matchMedia('(prefers-reduced-motion: reduce)'),states=new Map(),visible=new Set(),masks=new Map();
 let req=0,last=0;
 const TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x)),phase=x=>((x%1)+1)%1;
 const envelope=x=>Math.sin(Math.PI*clamp(x))**1.25;
 const rgb=(c,a)=>'rgba('+c.join(',')+','+clamp(a)+')';
 function getMask(el){
  const uri=getComputedStyle(el.parentElement,':after').backgroundImage;
  const match=uri.match(/^url\(["']?(.*?)["']?\)$/);if(!match)return null;
  let m=masks.get(match[1]);
  if(!m){
   const image=new Image();m={image,ready:false};masks.set(match[1],m);image.onload=()=>{m.ready=true};image.onerror=()=>{m.ready=false};image.src=match[1];
  }
  return m;
 }
 const keys=['dragon','phoenix','celestial','cinema'];
 function create(el){
  if(states.has(el))return;
  const theme=keys[Number(el.parentElement.dataset.ring)-8];if(!theme)return;
  const ctx=el.getContext('2d',{alpha:true,desynchronized:true});if(!ctx)return;
  states.set(el,{el,ctx,theme,seed:Number(el.parentElement.dataset.ring)*17,size:0,mask:null});
  observer.observe(el);
 }
 function cleanup(){
  for(const [el,s] of states)if(!el.isConnected){observer.unobserve(el);visible.delete(el);states.delete(el)}
 }
 function scan(node=document.body){
  if(node.nodeType!==1)return;
  if(node.matches?.('canvas.premiumMotion'))create(node);
  node.querySelectorAll?.('canvas.premiumMotion').forEach(create);
 }
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries)e.isIntersecting?visible.add(e.target):visible.delete(e.target);
  schedule();
 },{rootMargin:'12px',threshold:[0,.01]});
 const mutation=new MutationObserver(records=>{for(const r of records)for(const n of r.addedNodes)scan(n);cleanup();schedule()});
 mutation.observe(document.body,{childList:true,subtree:true});scan();
 function schedule(){
  if(!req&&!document.hidden&&!media.matches&&visible.size)req=window.requestAnimationFrame(frame);
 }
 function pause(){
  if(req)window.cancelAnimationFrame(req);req=0;last=0;
  if(media.matches)for(const {el,ctx} of states.values())ctx.clearRect(0,0,el.width,el.height);
 }
 document.addEventListener('visibilitychange',()=>document.hidden?pause():schedule());
 media.addEventListener?.('change',()=>{pause();schedule()});
 function frame(ms){
  req=0;
  if(document.hidden||media.matches||!visible.size)return;
  // Render visible decorations only; small byline avatars cost less than large previews.
  if(ms-last<25){schedule();return}last=ms;
  const active=[...visible].filter(el=>el.isConnected).sort((a,b)=>b.clientWidth-a.clientWidth).slice(0,12);
  for(const el of active){
   const s=states.get(el);if(!s)continue;
   const width=el.clientWidth;if(!width)continue;
   const dpr=Math.min(window.devicePixelRatio||1,2),size=Math.min(440,Math.max(56,Math.round(width*dpr)));
   if(s.size!==size){el.width=el.height=size;s.size=size;s.ctx.setTransform(size/512,0,0,size/512,0,0)}
   if(!s.mask||!s.mask.ready)s.mask=getMask(el);
   const p=premiumMotion[s.theme],time=ms/1000+s.seed*.077;
   draw(s,p,time,width);
  }
  schedule();
 }
 function spot(ctx,x,y,r,color,alpha){
  if(alpha<.005||r<=0)return;
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,rgb(color,alpha));g.addColorStop(.24,rgb(color,alpha*.57));g.addColorStop(1,rgb(color,0));
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
 }
 function seg(ctx,a,b,color,width,alpha){
  if(alpha<.008||width<=0)return;
  ctx.strokeStyle=rgb(color,alpha);ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
 }
 // All coordinates are traced from the 512×512 rendering of the actual four
 // illustrations, not from a generic circular orbit. No artwork is rescaled
 // or modified: the moving specular layer is composited over its alpha.
 const jadeBody=[
  [[250,418],[211,433],[181,419],[154,411],[121,399],[103,376],[85,348],[69,323],[67,298],[63,273],[66,245],[59,222],[70,206],[94,192],[112,176],[105,153],[96,134],[105,115],[124,103],[147,91],[170,100],[194,112]],
  [[262,418],[301,433],[331,419],[358,411],[391,399],[409,376],[427,348],[443,323],[445,298],[449,273],[446,245],[453,222],[442,206],[418,192],[400,176],[407,153],[416,134],[407,115],[388,103],[365,91],[342,100],[318,112]]
 ];
 const featherPaths=[
  [[337,96],[352,121],[378,140],[405,153],[430,179],[448,210],[451,239],[444,267],[432,299],[418,329],[398,360],[372,392],[341,430],[320,460]],
  [[360,112],[386,125],[417,133],[447,151],[463,176],[469,204],[465,234],[453,255],[433,267],[413,269],[386,272]],
  [[382,145],[399,165],[414,192],[414,224],[402,251],[383,268]],
  [[442,244],[439,285],[419,310],[390,326],[360,333],[341,330]],
  [[437,310],[423,344],[402,381],[381,407],[363,425]],
  [[238,99],[212,96],[183,99],[155,109],[124,123],[99,144],[76,167],[49,201]],
  [[209,103],[180,113],[149,129],[117,150],[91,177],[62,203]],
  [[58,215],[69,239],[72,274],[88,306],[112,336],[137,364],[167,383],[194,410],[231,427]],
  [[69,331],[92,352],[120,371],[153,393],[187,412],[219,427]],
  [[111,380],[141,399],[170,414],[195,424],[224,427]],
  [[334,398],[357,377],[382,350],[405,322]]
 ];
 const phoenixFlowers=[[53,242,13],[71,293,20],[116,323,19],[345,372,20],[86,180,8],[112,237,5],[258,413,12]];
 const starCrystals=[[108,108,14],[152,137,9],[60,267,13],[133,347,10],[132,405,8],[71,396,9],[359,117,8],[433,150,10],[434,209,8],[450,266,15],[379,346,10],[379,404,8],[439,395,9],[391,232,10],[369,174,6],[256,423,13]];
 const cinemaBranches=[
  [[113,114],[97,138],[82,160],[65,187],[59,216],[64,253],[76,286],[95,315],[115,341],[128,364]],
  [[399,114],[415,138],[430,160],[447,187],[453,216],[448,253],[436,286],[417,315],[397,341],[384,364]],
  [[116,112],[137,116],[153,111]],[[99,140],[116,147],[139,144]],[[78,161],[95,177],[111,180]],[[61,184],[76,192],[98,185]],
  [[50,204],[53,219],[66,231]],[[80,322],[101,340],[122,347]],[[44,327],[66,340],[94,349]],
  [[396,112],[375,116],[359,111]],[[413,140],[396,147],[373,144]],[[434,161],[417,177],[401,180]],[[451,184],[436,192],[414,185]],
  [[462,204],[459,219],[446,231]],[[432,322],[411,340],[390,347]],[[468,327],[446,340],[418,349]]
 ];
 const filmTracks=[
  [[82,380],[92,367],[112,359],[133,357],[154,360],[174,367],[180,376]],
  [[96,408],[112,399],[131,394],[151,394],[169,400],[183,407],[200,416],[213,421]],
  [[305,401],[321,401],[344,397],[363,386],[380,374],[389,366],[397,371]],
  [[306,437],[327,437],[350,432],[370,424],[387,413],[399,398],[407,386]]
 ];
 const crystalShapes={
  dragon:[[256,45],[275,68],[276,88],[256,108],[236,88],[237,67]],
  phoenix:[[256,54],[272,67],[273,87],[256,101],[239,87],[240,67]],
  celestial:[[256,51],[279,82],[256,112],[233,82]],
  cinema:[[242,58],[270,58],[276,66],[276,92],[269,100],[243,100],[236,92],[236,66]]
 };
 function polygon(ctx,points){
  ctx.beginPath();ctx.moveTo(...points[0]);for(const q of points.slice(1))ctx.lineTo(...q);ctx.closePath();
 }
 // Arc-length sampled Catmull–Rom curve, so the specular travels at uniform
 // speed even over tight coils, wings and the folded film ribbon.
 const paths=new WeakMap();
 function curve(points){
  if(paths.has(points))return paths.get(points);
  const a=[],dist=[0],at=i=>points[Math.max(0,Math.min(points.length-1,i))];
  for(let i=0;i<points.length-1;i++)for(let j=0;j<12;j++){
   const t=j/12,p0=at(i-1),p1=at(i),p2=at(i+1),p3=at(i+2);
   a.push(p1.map((v,k)=>.5*((2*v)+(-p0[k]+p2[k])*t+(2*p0[k]-5*v+4*p2[k]-p3[k])*t*t+(-p0[k]+3*v-3*p2[k]+p3[k])*t*t*t)));
  }
  a.push(points.at(-1));
  for(let i=1;i<a.length;i++)dist[i]=dist[i-1]+Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]);
  const total=dist.at(-1);
  const f=u=>{
   const d=clamp(u)*total;let lo=0,hi=a.length-1;
   while(hi-lo>1){const m=(lo+hi)>>1;if(dist[m]<d)lo=m;else hi=m}
   const r=(d-dist[lo])/(dist[hi]-dist[lo]||1);
   return a[lo].map((v,k)=>v+(a[hi][k]-v)*r);
  };f.lengthPx=total;paths.set(points,f);return f;
 }
 function gleam(ctx,x,y,r,p,k,angle=-.65){
  if(k<.005)return;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(1,.34);
  spot(ctx,0,0,r,p.color,k*.56);spot(ctx,0,0,r*.58,p.white,k*.78);ctx.restore();
 }
 function flare(ctx,x,y,r,p,k,angle=0){
  if(k<.01)return;
  spot(ctx,x,y,r*1.35,p.color,k*.35);spot(ctx,x,y,r*.28,p.white,k*.8);
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  for(const [a,scale] of [[0,1],[Math.PI/2,.67],[Math.PI/4,.22],[-Math.PI/4,.19]]){
   const dx=Math.cos(a)*r*scale,dy=Math.sin(a)*r*scale;
   // Narrow tapered diffraction rays and a pin-sharp white center.
   const g=ctx.createLinearGradient(-dx,-dy,dx,dy);
   g.addColorStop(0,rgb(p.white,0));g.addColorStop(.5,rgb(p.white,k*.93));g.addColorStop(1,rgb(p.white,0));
   ctx.strokeStyle=g;ctx.lineWidth=1.05;ctx.beginPath();ctx.moveTo(-dx,-dy);ctx.lineTo(dx,dy);ctx.stroke();
  }
  ctx.restore();
 }
 function crest(ctx,s,p,t){
  const poly=crystalShapes[s.theme],x=256,y=79;
  const u=phase(t/3.9+.13),wave=envelope(u),scanX=227+59*u;
  ctx.save();polygon(ctx,poly);ctx.clip();
  // Light moves through individually bordered facets, with caustics and a
  // broad reflection across the *stone* instead of a blinking icon on top.
  spot(ctx,x,y,32,p.color,.23+.24*wave);
  const facets=poly.map((a,i)=>[a,poly[(i+1)%poly.length],[x,y]]);
  for(let i=0;i<facets.length;i++){
   const f=facets[i],cx=(f[0][0]+f[1][0]+x)/3,cy=(f[0][1]+f[1][1]+y)/3;
   const hit=Math.exp(-(((cx-scanX)/12)**2))*(.72+.28*Math.sin(t*2+i));
   ctx.save();polygon(ctx,f);ctx.clip();gleam(ctx,cx,cy,25,p,hit*.9,-.85+i*.34);ctx.restore();
  }
  ctx.save();ctx.translate(scanX,y);ctx.rotate(-.63);ctx.scale(.28,1);
  spot(ctx,0,0,38,p.white,.86*wave);ctx.restore();
  ctx.restore();
  // The cut edge catches two brief flashes, at different times and corners.
  const k=Math.exp(-(((u-.34)/.105)**2)),k2=Math.exp(-(((u-.76)/.095)**2));
  flare(ctx,poly[0][0],poly[0][1]+3,21,p,k*.93,-.12);
  flare(ctx,poly[2][0]-2,poly[2][1]-2,14,p,k2*.85,.17);
 }
 function sweep(ctx,points,head,p,power=1,span=.19,r=24){
  const f=curve(points);
  // Overlapping light lobes reveal polished edges/scales, preserving the
  // underlying intricate metal or feather texture.
  for(let i=0;i<7;i++){
   const u=head-span*i/6;if(u<0||u>1)continue;
   const [x,y]=f(u),a=f(u-.006),b=f(u+.006),angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
   const k=(1-i/7)**1.5*power*envelope(clamp(head/(1+span)));
   gleam(ctx,x,y,r*(.77+.23*i/6),p,k,angle);
   spot(ctx,x,y,r*.68,p.color,k*.26);
  }
 }
 function haze(ctx,s,p,t){
  // Slowly curling soft fog banks OUTSIDE the physical rim, with gently
  // drifting depth, irregular width and no particles or flat opaque halo.
  const bank=s.theme==='dragon'?jadeBody:featherPaths.slice(0,7);
  for(let i=0;i<22;i++){
   const f=curve(bank[i%bank.length]),u=phase(i*.173+t/(19+i%3*3)),q=f(u);
   const a=Math.atan2(q[1]-256,q[0]-256),offset=19+9*Math.sin(t*.6+i*1.7);
   const x=q[0]+Math.cos(a)*offset,y=q[1]+Math.sin(a)*offset;
   const v=.07+.085*envelope(phase(t*.055+i*.139));
   ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI/2+.24*Math.sin(t*.4+i));ctx.scale(1,.55);
   spot(ctx,0,0,47+(i%5)*3,p.color,v);ctx.restore();
  }
 }
 function jade(ctx,p,t){
  for(let i=0;i<jadeBody.length;i++){
   const head=phase(t/7.6+i*.16)*1.24;
   sweep(ctx,jadeBody[i],head,p,1,.24,27);
   sweep(ctx,jadeBody[i],phase(t/9.6+.48+i*.16)*1.17,p,.42,.17,20);
  }
  for(const [i,[x,y]] of [[0,[253,427]],[1,[256,486]],[2,[256,414]]]){
   const k=(.5+.5*Math.sin(t*1.6+i*1.2))**3;
   gleam(ctx,x,y,15,p,k*.7,.4);
  }
 }
 function flames(ctx,p,t){
  for(let i=0;i<featherPaths.length;i++){
   const head=phase(t/(5.4+(i%4)*.55)+i*.113)*1.23;
   sweep(ctx,featherPaths[i],head,p,.77+(i%3)*.10,.23,19+(i%3)*3);
  }
  for(const [i,[x,y,r]] of phoenixFlowers.entries()){
   const k=(.5+.5*Math.sin(t*1.35+i*1.31))**3;
   spot(ctx,x,y,r*1.3,p.color,.33+.20*k);
   gleam(ctx,x,y,r,p,.4+.5*k,.7);
   flare(ctx,x,y,r*.58,p,k*.62,.3);
  }
 }
 const skyA=[[81,187],[68,243],[80,304],[109,356],[152,389],[203,410]],skyB=[[432,185],[442,239],[433,300],[403,356],[361,390],[310,411]];
 function constellation(ctx,p,t){
  for(const [i,[x,y,r]] of starCrystals.entries()){
   const k=(.5+.5*Math.sin(t*(.95+i%3*.16)+i*2.39))**4;
   gleam(ctx,x,y,r*1.4,p,.28+.52*k,-.8+i*.23);
   flare(ctx,x,y,r*(1.15+.28*k),p,k*.91,.06*Math.sin(t+i));
  }
  // Travelling blue-violet sheen in the inlaid galaxy, between fixed stars.
  sweep(ctx,skyA,phase(t/8)*1.23,p,.71,.23,23);
  sweep(ctx,skyB,phase(t/8+.42)*1.23,p,.71,.23,23);
 }
 function film(ctx,s,p,t){
  if(!s.mask?.ready)return;
  // The real five-spoke film reel is extracted optically from the unchanged
  // source artwork and rotated within its circular bezel. Its jewel stays put.
  const x=256,y=423,angle=t*TAU/13;
  ctx.save();ctx.beginPath();ctx.arc(x,y,30.7,0,TAU);ctx.clip();
  ctx.translate(x,y);ctx.rotate(angle);ctx.translate(-x,-y);
  ctx.drawImage(s.mask.image,0,0,512,512);ctx.restore();
  ctx.save();ctx.beginPath();ctx.arc(x,y,7.8,0,TAU);ctx.clip();ctx.drawImage(s.mask.image,0,0,512,512);ctx.restore();
  // Each perforated edge is locally re-surfaced and the sprocket holes
  // translate continuously along the sampled 3-D folded ribbon paths.
  for(const [i,points] of filmTracks.entries()){
   const f=curve(points),len=f.lengthPx,step=8.5,offset=phase(t*.78+i*.23)*step;
   for(let j=1;j<=Math.ceil(len/5);j++){
    const u=j/Math.ceil(len/5),q=f(u),prev=f(u-1/Math.ceil(len/5));
    const k=.48+.35*Math.sin(u*6.4+i*1.4);
    seg(ctx,prev,q,[196+Math.round(k*37),180+Math.round(k*45),200+Math.round(k*35)],4.7,.98);
   }
   for(let d=offset+3;d<len-2;d+=step){
    const u=d/len,q=f(u),a=f(u-.008),b=f(u+.008),rot=Math.atan2(b[1]-a[1],b[0]-a[0]);
    ctx.save();ctx.translate(...q);ctx.rotate(rot);ctx.fillStyle='rgba(28,24,36,.94)';ctx.fillRect(-1.65,-1.47,3.3,2.94);ctx.restore();
   }
   const head=phase(t/5.7+i*.16)*1.24;
   sweep(ctx,points,head,p,.58,.24,11);
  }
 }
 function lens(ctx,p,t){
  for(let i=0;i<cinemaBranches.length;i++){
   const q=phase(t/(5.8+(i%5)*.24)+i*.093)*1.24;
   sweep(ctx,cinemaBranches[i],q,p,i<2?.92:.67,.24,i<2?22:14);
  }
  for(const [i,[x,y,r]] of [[0,[65,264,12]],[1,[447,264,12]],[2,[113,168,8]],[3,[399,168,8]],[4,[256,423,8]]]){
   const k=(.5+.5*Math.sin(t*1.4+i*1.9))**4;gleam(ctx,x,y,r*1.4,p,k,.4);flare(ctx,x,y,r,p,k*.8);
  }
 }
 function draw(s,p,t,width){
  const {ctx}=s;
  ctx.clearRect(0,0,512,512);ctx.globalCompositeOperation='source-over';
  if(!s.mask?.ready)return;
  // Motion and reflection on the art, including real rotating film reel.
  if(s.theme==='cinema'&&width>=62)film(ctx,s,p,t);
  ctx.globalCompositeOperation='lighter';
  if(width<62){
   const path=s.theme==='dragon'?jadeBody[0]:s.theme==='phoenix'?featherPaths[0]:s.theme==='cinema'?cinemaBranches[0]:skyB;
   sweep(ctx,path,phase(t/5.5)*1.24,p,.82,.24,24);
  }else if(s.theme==='dragon')jade(ctx,p,t);
  else if(s.theme==='phoenix')flames(ctx,p,t);
  else if(s.theme==='celestial')constellation(ctx,p,t);
  else lens(ctx,p,t);
  crest(ctx,s,p,t);
  ctx.globalCompositeOperation='destination-in';ctx.drawImage(s.mask.image,0,0,512,512);
  ctx.globalCompositeOperation='lighter';
  // Mist is intentionally outside the metallic mask; small avatars retain
  // the crystalline highlights without expensive fog or reel detail.
  if(width>=62&&(s.theme==='dragon'||s.theme==='phoenix'))haze(ctx,s,p,t);
  ctx.globalCompositeOperation='source-over';
 }

}
if(typeof window!=='undefined'&&typeof document!=='undefined'&&typeof window.IntersectionObserver==='function'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initPremiumMotion,{once:true});else initPremiumMotion();
}
