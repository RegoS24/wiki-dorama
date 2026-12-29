'use strict';
const epKey=v=>v.season+':'+v.episode;
const epText=k=>'Сезон '+Number(k.split(':')[0])+' · Серия '+Number(k.split(':')[1]);
const problems={video:'Не запускается',audio:'Проблема со звуком',sub:'Нет субтитров',wrong:'Другая серия'};
function reactionBar(r){
 const heart=icon('heart'),useful=discussionSVG('<path d="M7 10v10H4V10Zm0 10h10a2 2 0 0 0 2-1.6l1-6A2 2 0 0 0 18 10h-5V6a3 3 0 0 0-3-3L7 10"/>'),wow=discussionSVG('<circle cx="12" cy="12" r="9"/><path d="M8.5 9h.01M15.5 9h.01" stroke-width="3"/><ellipse cx="12" cy="14.5" rx="2" ry="2.5"/>');
 return '<div class="bar reactions" role="group" aria-label="Реакции">'+[['heart',heart,r.hearts,'Нравится'],['useful',useful,r.helpful,'Полезно'],['wow',wow,r.wow,'Удивило']].map(([key,image,n,label])=>`<button type="button" title="${label}" aria-label="${label} · ${Math.max(0,Number(n)||0)}" aria-pressed="${key===r.reaction}" data-react="${key}" ${r.mine?'disabled':''}>${image}<span>${Math.max(0,Number(n)||0)}</span></button>`).join('')+'</div>';
}
function updateTopics(d){
 const el=$('#threadFilters select');
 if(!el)return;
 const keys=new Set(episodes(d).map(epKey));
 if(d.count)for(let n=1;n<=Math.min(d.count,1000);n++)keys.add('1:'+n);
 const prev=el.value;
 el.innerHTML=opt('',prev,'Все комментарии')+[...keys].sort((a,b)=>a.localeCompare(b,'ru',{numeric:true})).map(k=>opt(k,prev,epText(k))).join('');
}
function resumeAt(d,v){
 const time=me.marks?.[d.id+'-'+epKey(v)]??(progress(d).url===v.url?progress(d).time:0);
 return Math.max(0,Math.floor(time||0));
}
function preferVoice(d,v){
 me.track=typeOfVideo(v);
 (me.voiceById??={})[d.id]={voice:v.voice,track:me.track};
 saveMe();
}
function issueBox(d,v){
 return `<details class="issues"><summary>Сообщить о проблеме с серией</summary><div class="bar"><select aria-label="Что случилось">${Object.entries(problems).map(([v,n])=>opt(v,'',n)).join('')}</select><button class="secondary" data-issue="${epKey(v)}">Отправить редактору</button></div></details>`;
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-issue]');if(!b)return;
 b.disabled=true;
 try{await rpc('problem',{id:+modal.dataset.titleId,episode:b.dataset.issue,kind:b.parentNode.querySelector('select').value});b.textContent='Отправлено ✓'}
 catch(err){b.disabled=false;message(err.message)}
});
function yearRecord(){
 const key=today().slice(0,4);
 return (me.years??={})[key]??={done:[],episodes:[],seconds:0};
}
function rememberEpisode(d,v){
 const year=yearRecord();
 year.episodes=uniq([...year.episodes,d.id+'/'+v.season+'/'+v.episode]);
}
function watchSeconds(delta){me.seconds+=delta;yearRecord().seconds+=delta}
function introAt(time,v){
 const skip=$('#skipSong');if(skip)skip.hidden=time>=v.intro;
}
function setupPlayerTools(d,v,src,session,start){
 const frame=session.frame,box=frame.parentElement;
 const episode=epKey(v);
 box.insertAdjacentHTML('beforeend',`<div class="bar playerActions">
 ${v.intro?'<button id="skipSong" class="secondary">Пропустить заставку ›</button>':''}
 <button class="link" id="miniPlayer" aria-pressed="false">Мини-плеер</button>
 <button class="link" id="talkEpisode">Обсудить серию</button></div>
 <details><summary>Сохранить время вручную</summary><form class="bar"><input aria-label="Минуты и секунды" placeholder="ММ:СС" value="${clock(start)}" maxlength="7" required><button class="secondary">Запомнить</button></form></details>
 <small>Если в плеере есть кнопка «Картинка в картинке», она откроет видео поверх других окон. Мини-плеер работает внутри карточки.</small>`);
 const mini=$('#miniPlayer');
 mini.onclick=()=>{
  const on=box.classList.toggle('isMini');mini.setAttribute('aria-pressed',String(on));
  mini.textContent=on?'Развернуть':'Мини-плеер';
  if(!on)frame.scrollIntoView({block:'center'});
 };
 const talk=$('#talkEpisode');
 talk.onclick=()=>{
  $('[data-feed="comment"]').click();
  const t=$('#threadFilters select');t.value=episode;t.onchange();
  $('#reviews').scrollIntoView({block:'start'});
 };
 box.querySelector('form').onsubmit=e=>{
  e.preventDefault();const m=e.target.querySelector('input').value.trim().match(/^(\d{1,4}):([0-5]\d)$/);
  if(!m)return message('Введи время в формате ММ:СС');
  const sec=60*Number(m[1])+Number(m[2]);if(!sec&&me.marks)delete me.marks[d.id+'-'+episode];mark(d,1,v,sec);
  $('#watch').textContent='▶ С '+clock(sec);message('Позиция сохранена · '+clock(sec));
 };
 if(v.intro){
  introAt(start,v);
  $('#skipSong').onclick=()=>{
   if(src.kodik)frame.src=src.embed+'?start_from='+v.intro;
   else if(session.player?.seek)session.player.seek(v.intro);
   else frame.src=src.embed.replace('vkvideo.ru','vk.com')+'&js_api=1&autoplay=1&t='+v.intro;
   mark(d,1,v,v.intro);introAt(v.intro,v);
  };
 }
 if(!src.kodik)return;
 let last=null,stamp=0;
 const origin=new URL(src.embed).origin;
 const receive=e=>{
  if(playing!==session||e.source!==frame.contentWindow||e.origin!==origin)return;
  let m=e.data;if(typeof m==='string'){try{m=JSON.parse(m)}catch{return}}
  if(!m||typeof m!=='object')return;
  if(['kodik_player_video_ended','kodik_player_ended','kodik_player_end'].includes(m.key))return finish(d,v,true);
  if(m.key!=='kodik_player_time_update')return;
  const time=Number(m.value?.time??m.value);
  if(!Number.isFinite(time)||time<=0||time>86400)return;
  const now=performance.now(),delta=time-last;
  if(last!==null&&delta>0&&delta<6)watchSeconds(Math.min(delta,(now-stamp)/1000));
  stamp=now;last=time;introAt(time,v);
  if(Math.floor(progress(d).time)!==Math.floor(time))mark(d,1,v,time);
  $('#playInfo').textContent='Просмотр · '+clock(time)+' · позиция сохраняется';
 };
 window.addEventListener('message',receive);
 session.off=()=>window.removeEventListener('message',receive);
}
window.addEventListener('pagehide',()=>{if(account?.pending&&!account.conflict)flushProfile().catch(()=>{})});

