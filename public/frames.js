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

// Premium motion compositor. The original artwork and the avatar stay still.
// Each ornament has an independently choreographed loop, with continuous trails
// and real alpha-masked metallic reflections instead of full-frame flashes.
const premiumMotion={
 dragon:{period:8.6,color:[91,232,193],white:[213,255,242],crest:[.5,.105]},
 phoenix:{period:7.2,color:[255,94,46],white:[255,225,164],crest:[.5,.11]},
 celestial:{period:11.2,color:[123,154,255],white:[233,246,255],crest:[.5,.115]},
 cinema:{period:9.4,color:[185,150,240],white:[253,248,255],crest:[.5,.115]}
};
function initPremiumMotion(){
 if(typeof window==='undefined'||typeof document==='undefined'||!window.IntersectionObserver||!window.requestAnimationFrame||!document.body)return;
 const media=window.matchMedia('(prefers-reduced-motion: reduce)'),states=new Map(),visible=new Set(),masks=new Map();
 let req=0,last=0;
 const TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x)),phase=x=>((x%1)+1)%1;
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 const envelope=x=>Math.sin(Math.PI*clamp(x))**1.25;
 const rgb=(c,a)=>'rgba('+c.join(',')+','+clamp(a)+')';
 const rand=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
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
 // Points are specified in a normalized 512x512 artwork-space.
 const pt=(a,r)=>[256+Math.cos(a)*r,256+Math.sin(a)*r];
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
 function trace(ctx,fn,head,length,color,white,strength,n=28){
  const pts=Array.from({length:n+1},(_,i)=>fn(head-length*(1-i/n)));
  for(let i=1;i<=n;i++){
   const k=i/n,fade=k**1.8*strength;
   // Soft colored body + thin bright filament + polished white tip.
   seg(ctx,pts[i-1],pts[i],color,2+9*k,fade*.16);
   seg(ctx,pts[i-1],pts[i],color,.7+3.1*k,fade*.72);
   seg(ctx,pts[i-1],pts[i],white,.35+1.05*k,fade*.62);
  }
  const q=pts[n];spot(ctx,q[0],q[1],16,color,.35*strength);spot(ctx,q[0],q[1],4,white,.78*strength);
 }
 function crest(ctx,p,t,weight=1){
  const x=p.crest[0]*512,y=p.crest[1]*512,k=(.5+.5*Math.sin(t*TAU/p.period+.7))**5;
  spot(ctx,x,y,32,p.color,(.06+.20*k)*weight);
  spot(ctx,x,y,10,p.white,.36*k*weight);
 }
 // A slow, coherent sweep of the light across the physical metal of the frame.
 function metal(ctx,s,p,t){
  if(!s.mask?.ready)return;
  ctx.save();
  const u=phase(t/p.period),a=TAU*u-Math.PI/2,r=198;
  const [x,y]=pt(a,r);
  // Elliptical specular lobe with soft fall-off, no rectangular flash edge.
  ctx.save();ctx.translate(x,y);ctx.rotate(a+Math.PI/2+.24);
  ctx.scale(1,.30);spot(ctx,0,0,80,p.white,.68);spot(ctx,0,0,108,p.color,.20);ctx.restore();
  spot(ctx,x,y,70,p.color,.10);
  crest(ctx,p,t,1);
  ctx.globalCompositeOperation='destination-in';ctx.drawImage(s.mask.image,0,0,512,512);
  ctx.restore();
 }
 function jade(ctx,p,t){
  // Two streams ascend around the serpentine dragon bodies. Offset ripples
  // follow the curved bodies rather than rotating the artwork.
  for(let side=0;side<2;side++){
   const speed=t/p.period+.43*side,head=phase(speed),path=u=>{
    const f=clamp(u),a=Math.PI/2+((side?1:-1)*Math.PI*f);
    const r=195+11*Math.sin(f*TAU*1.6)+4*Math.sin(f*TAU*3-t*1.2);
    return pt(a,r);
   },strength=envelope(head);
   trace(ctx,path,head,.24,p.color,p.white,strength,30);
   // Sparse jade flecks emerge only along the moving current.
   for(let j=0;j<12;j++){
    const u=phase(head-rand(j+7+side*19)*.27),f=path(u);
    const a=Math.atan2(f[1]-256,f[0]-256),offset=4+rand(j+4)*11,life=phase(t*.27+rand(j+5)),op=envelope(life)*strength;
    const px=f[0]+Math.cos(a)*offset,py=f[1]+Math.sin(a)*offset;
    spot(ctx,px,py,2+rand(j+8)*3,p.color,.4*op);
   }
  }
 }
 function flames(ctx,p,t){
  // Feather-shaped flames rise along the two phoenix wings; three uneven
  // threads overlap and dissipate like embers instead of blinking.
  for(let side=0;side<2;side++)for(let j=0;j<3;j++){
   const head=phase(t/(p.period*(.77+.14*j))+.31*side+.19*j);
   const path=u=>{const f=clamp(u),a=Math.PI/2+(side?1:-1)*Math.PI*f;
    return pt(a,193+j*5+10*Math.sin(f*Math.PI*1.5)+3*Math.sin(f*12-t*2+j));};
   trace(ctx,path,head,.17+j*.025,p.color,p.white,envelope(head)*(.9-j*.18),22);
  }
  for(let j=0;j<20;j++){
   const f=phase(t*.19+rand(j+31)),side=j%2?1:-1;
   const a=Math.PI/2+side*(.2+f*.79)*Math.PI,r=203+f*10+rand(j+70)*12;
   const [x,y]=pt(a,r),life=envelope(f),flicker=.62+.38*Math.sin(t*2.7+j);
   const direction=side*1.2;seg(ctx,[x+direction*2,y+4],[x,y],p.color,1.3,life*.45);
   spot(ctx,x,y,2.2+rand(j+3)*2.5,p.white,life*flicker*.44);
  }
 }
 function constellation(ctx,p,t){
  // A tilted orbital cluster courses over the real astrolabe rim.
  const orbit=u=>pt(u,202+5*Math.sin(u*2+.6));
  const angle=t*TAU/p.period;
  for(let j=0;j<3;j++){
   const a=angle-j*.48,fn=u=>orbit(u);
   trace(ctx,fn,a,.47,p.color,p.white,.62-j*.12,24);
   const [x,y]=orbit(a);spot(ctx,x,y,18,p.color,.20);spot(ctx,x,y,4.4,p.white,.75);
  }
  // The supporting constellation is a very fine fragment, never across a face.
  const p1=orbit(angle),p2=orbit(angle-.48),p3=orbit(angle-.96);
  seg(ctx,p1,p2,p.color,.65,.3);seg(ctx,p2,p3,p.color,.55,.18);
  for(let j=0;j<16;j++){
   const a=angle-rand(j+17)*1.3,[x,y]=pt(a,205+rand(j)*13),k=(.5+.5*Math.sin(t*.9+j*2))**3;
   spot(ctx,x,y,2+rand(j+33)*2,p.white,.66*k);
  }
 }
 function lens(ctx,p,t){
  // A projected light glides around the lower filmstrip, individual sprocket
  // holes respond in a travelling sequence; the crown catches a restrained flare.
  const z=phase(t/p.period),a=.16*Math.PI+z*.68*Math.PI;
  const path=u=>pt(u,198+3*Math.sin(u*6));
  trace(ctx,path,a,.29,p.color,p.white,envelope(z)*.8,25);
  for(let j=0;j<15;j++){
   const q=.20*Math.PI+j*.044*Math.PI,[x,y]=pt(q,202);
   const k=Math.exp(-(((q-a)/.19)**2))*envelope(z);
   spot(ctx,x,y,5,p.white,.45*k);
  }
  const k=(.5+.5*Math.sin(t*TAU/p.period-Math.PI*.2))**7,x=256,y=58;
  spot(ctx,x,y,25,p.color,.36*k);spot(ctx,x,y,6,p.white,.78*k);
  if(k>.12){
   seg(ctx,[x-25*k,y],[x+25*k,y],p.white,.8,k*.5);
   seg(ctx,[x-14*k,y-2],[x+14*k,y+2],p.color,2,k*.2);
  }
 }
 function draw(s,p,t,width){
  const {ctx}=s;
  ctx.clearRect(0,0,512,512);ctx.globalCompositeOperation='source-over';
  metal(ctx,s,p,t);
  // All particles live in the outer ornament band; the avatar opening stays clear.
  ctx.globalCompositeOperation='lighter';
  if(width<62){
   const a=t*TAU/p.period,[x,y]=pt(a,195);spot(ctx,x,y,11,p.color,.19);spot(ctx,x,y,3.8,p.white,.55);
  }else if(s.theme==='dragon')jade(ctx,p,t);
  else if(s.theme==='phoenix')flames(ctx,p,t);
  else if(s.theme==='celestial')constellation(ctx,p,t);
  else lens(ctx,p,t);
  ctx.globalCompositeOperation='source-over';
 }
}
if(typeof window!=='undefined'&&typeof document!=='undefined'&&typeof window.IntersectionObserver==='function'){
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initPremiumMotion,{once:true});else initPremiumMotion();
}
