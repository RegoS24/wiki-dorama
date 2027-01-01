// Mount only after the existing API has authenticated viewerId and editor.
// This module never accepts a user-supplied person identifier or returns it.
const clubOps=['club.feed','club.post','club.publish','club.comments','club.comment','club.react','club.vote','club.image','club.report','club.moderate','club.leaders','club.awards','club.claim'];
const clubLimits={text:1800,comment:1000,image:240000};
const clubStr=(v,n)=>typeof v==='string'&&!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v)?v.trim().slice(0,n):'';
const clubInt=(v,n)=>Number.isInteger(v)&&v>=0&&v<n?v:0;
const clubId=v=>Number.isSafeInteger(v)&&v>0;
const clubJson=v=>{try{return JSON.parse(v)}catch{return {}}};
const clubWeek=now=>Math.floor((now+3*3600000+3*86400000)/604800000)*604800000-3*86400000-3*3600000;
const clubAvatar=data=>({author:clubStr(data.author,32)||'Зритель',portrait:clubInt(data.portrait,18),frame:clubInt(data.frame,12)});
function clubImage(raw){if(!raw)return '';if(typeof raw!=='string'||raw.length>Math.ceil(clubLimits.image*4/3)+4||!/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(raw))throw Error('Фото должно быть WebP до 240 КБ.');const b=atob(raw.slice(23));if(b.length>clubLimits.image||b.length<16||b.slice(0,4)!=='RIFF'||b.slice(8,12)!=='WEBP')throw Error('Не удалось проверить изображение.');return raw}
function clubCardRank(key){let h=2166136261;for(const c of 'wiki-card-v1:'+key){h^=c.codePointAt(0);h=Math.imul(h,16777619)}const v=(h>>>0)%100;return v<55?0:v<80?1:v<92?2:v<98?3:4}
export async function clubFeedAPI({data,viewerId,editor,all,q,json,error,env,now=Date.now(),baseCatalogLimit=1894}){
 const {op,id}=data,profile=typeof viewerId==='string'&&viewerId.startsWith('p:');
 const offset=Math.max(0,Math.min(5000,Number.isInteger(data.offset)?data.offset:0)),limit=12;
 const paginate=rows=>({items:rows.slice(0,limit),next:rows.length>limit?offset+limit:null});
 const requireProfile=()=>profile?null:error('Войди в профиль для общения.',403);
 const accessible=(r)=>r&&(r.visible===1||editor||profile&&r.person===viewerId);
 const publicProfile=({author,portrait,frame})=>({author,portrait,frame});
 const reactions=async(kind,entry)=>{const r=await q('SELECT COALESCE(SUM(value=1),0) likes,COALESCE(SUM(value=-1),0) dislikes,COALESCE(MAX(CASE WHEN person=? THEN value ELSE 0 END),0) mineUp,COALESCE(MIN(CASE WHEN person=? THEN value ELSE 0 END),0) mineDown FROM club_reactions WHERE kind=? AND entry=?',viewerId,viewerId,kind,entry).first();return {likes:r.likes,dislikes:r.dislikes,mine:r.mineUp||r.mineDown}};
 const safePost=async r=>{const extra=clubJson(r.extra),out={id:r.id,...publicProfile(r),kind:r.kind,body:r.body,created:r.created,visible:r.visible,pinned:!!r.pinned,image:!!r.image,own:profile&&r.person===viewerId,comments:(await q('SELECT COUNT(*) n FROM club_comments WHERE post=? AND visible=1',r.id).first()).n,...await reactions('post',r.id)};if(r.kind==='collection')out.collection={title:extra.title,ids:extra.ids};if(r.kind==='poll'){const votes=await all('SELECT choice,COUNT(*) n FROM club_poll_votes WHERE post=? GROUP BY choice',r.id);const mine=profile?await q('SELECT choice FROM club_poll_votes WHERE post=? AND person=?',r.id,viewerId).first():null;out.poll={options:extra.options,counts:extra.options.map((_,i)=>votes.find(v=>v.choice===i)?.n||0),mine:mine?.choice??null}}return out};
 const safeComment=async r=>({id:r.id,post:r.post,parent:r.parent,...publicProfile(r),body:r.body,created:r.created,visible:r.visible,own:profile&&r.person===viewerId,...await reactions('comment',r.id)});
 const leaderboard=async(category,week)=>{const table=category==='authors'?'club_posts':'club_comments',kind=category==='authors'?'post':'comment';return all(`SELECT t.person, MAX(t.author) author, MAX(t.portrait) portrait, MAX(t.frame) frame, SUM(r.value) score, COUNT(DISTINCT t.id) entries FROM ${table} t JOIN club_reaction_history r ON r.kind=? AND r.entry=t.id AND r.person<>t.person WHERE t.visible=1 AND t.created>=? AND t.created<? AND r.week=? ${kind==='comment'?'AND EXISTS(SELECT 1 FROM club_posts p WHERE p.id=t.post AND p.visible=1)':''} GROUP BY t.person HAVING SUM(r.value)>0 ORDER BY score DESC,entries DESC,MIN(t.created),t.person LIMIT 5`,kind,week,week+604800000,week)};
 if(op==='club.feed'){
  const pending=data.pending===true&&editor,kind=['post','news','poll','collection'].includes(data.filter)?data.filter:null;const rows=await all(pending?'SELECT * FROM club_posts WHERE visible=0 ORDER BY created DESC,id DESC LIMIT ? OFFSET ?':'SELECT * FROM club_posts WHERE (visible=1 OR person=?) AND (? IS NULL OR kind=?) ORDER BY pinned DESC,created DESC,id DESC LIMIT ? OFFSET ?',...(pending?[limit+1,offset]:[viewerId,kind,kind,limit+1,offset]));return json(paginate(await Promise.all(rows.map(safePost))))
 }
 if(op==='club.post'){if(!clubId(id))return error('Проверь пост.');const r=await q('SELECT * FROM club_posts WHERE id=?',id).first();return accessible(r)?json(await safePost(r)):error('Пост недоступен.',404)}
 if(op==='club.image'){if(!clubId(id))return error('Проверь пост.');const r=await q('SELECT image,person,visible FROM club_posts WHERE id=?',id).first();return accessible(r)&&r.image?json({image:r.image}):error('Фото недоступно.',404)}
 if(op==='club.comments'){if(!clubId(id))return error('Проверь пост.');const p=await q('SELECT person,visible FROM club_posts WHERE id=?',id).first();if(!accessible(p))return error('Пост недоступен.',404);const rows=await all('SELECT * FROM club_comments WHERE post=? AND (visible=1 OR person=? OR ?=1) ORDER BY created ASC,id ASC LIMIT ? OFFSET ?',id,viewerId,editor?1:0,limit+1,offset);return json(paginate(await Promise.all(rows.map(safeComment))))}
 if(op==='club.leaders'){
  const week=clubWeek(now),authors=await leaderboard('authors',week),commentators=await leaderboard('commentators',week);const best=await all('SELECT c.*,(SELECT COALESCE(SUM(value),0) FROM club_reactions r WHERE r.kind=\'comment\' AND r.entry=c.id AND r.created>=? AND r.created<?) score FROM club_comments c JOIN club_posts p ON p.id=c.post AND p.visible=1 WHERE c.visible=1 AND c.created>=? AND c.created<? ORDER BY score DESC,c.id ASC LIMIT 5',week,week+604800000,week,week+604800000);const clean=rows=>rows.map((r,i)=>({place:i+1,...publicProfile(r),score:r.score,entries:r.entries}));return json({week,end:week+604800000,authors:clean(authors),commentators:clean(commentators),best:await Promise.all(best.filter(r=>r.score>0).map(safeComment))})
 }
 if(op==='club.moderate'){
  if(!editor)return error('Только модератор.',403);const table=data.kind==='comment'?'club_comments':data.kind==='post'?'club_posts':null;if(!table||!clubId(id)||!['approve','hide','pin','unpin'].includes(data.action))return error('Проверь действие.');if(['pin','unpin'].includes(data.action)){if(table!=='club_posts')return error('Закрепить можно только пост.');await q('UPDATE club_posts SET pinned=? WHERE id=? AND visible=1',data.action==='pin'?1:0,id).run()}else await q(`UPDATE ${table} SET visible=? WHERE id=?`,data.action==='approve'?1:0,id).run();return json({ok:true})
 }
 if(!profile)return requireProfile();
 // Freeze each completed weekly category in one server transaction. A winner
 // can claim only its actual place and each claim is idempotent on reconnect.
 const closeWeek=async(week,category)=>{
  if(await q('SELECT 1 FROM club_weekly_closed WHERE week=? AND category=?',week,category).first())return;
  if(typeof env?.DB?.batch!=='function')throw Error('Недоступна транзакция награды.');
  const winners=await leaderboard(category,week);
  await env.DB.batch([...winners.map((r,i)=>q('INSERT OR IGNORE INTO club_weekly_winners(week,category,place,person,score) SELECT ?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM club_weekly_closed WHERE week=? AND category=?)',week,category,i+1,r.person,r.score,week,category)),q('INSERT OR IGNORE INTO club_weekly_closed VALUES(?,?)',week,category)]);
 };
 if(op==='club.awards'||op==='club.claim'){
  const last=clubWeek(now)-604800000,week=data.week??last;
  if(!Number.isSafeInteger(week)||clubWeek(week)!==week||week>last||week<last-11*604800000)return error('Неделя ещё не завершена.',400);
  const categories=['commentators','authors'];
  if(op==='club.awards'){
   for(const category of categories)await closeWeek(week,category);
   const rows=await all('SELECT w.week,w.category,w.place,w.score,a.card,a.rarity FROM club_weekly_winners w LEFT JOIN club_awards a ON a.week=w.week AND a.category=w.category AND a.person=w.person WHERE w.week=? AND w.person=? ORDER BY w.place,w.category',week,viewerId);
   return json({week,items:rows.map(r=>({...r,rarity:5-r.place}))})
  }
  const category=data.category;if(!categories.includes(category))return error('Проверь категорию.');await closeWeek(week,category);
  const won=await q('SELECT place FROM club_weekly_winners WHERE week=? AND category=? AND person=?',week,category,viewerId).first();if(!won)return error('Ты не занял призовое место этой недели.',403);
  const rank=5-won.place,previous=await q('SELECT card,rarity FROM club_awards WHERE week=? AND category=? AND person=?',week,category,viewerId).first();if(previous)return json({ok:true,...previous,place:won.place});
  const candidates=Array.isArray(data.candidates)?[...new Set(data.candidates)].filter(k=>typeof k==='string'&&/^d:[1-9]\d{0,7}$/.test(k)&&clubCardRank(k)===rank).slice(0,100):[];
  if(!candidates.length)return error('Нет новой карточки этой редкости.');
  const used=new Set((await all('SELECT card FROM club_awards WHERE person=?',viewerId)).map(r=>r.card));
  for(const card of candidates.filter(k=>!used.has(k))){const tid=Number(card.slice(2)),row=await q('SELECT body FROM catalog WHERE id=?',tid).first();if((!row&&tid>baseCatalogLimit)||row&&clubJson(row.body).hidden)continue;
   await q('INSERT OR IGNORE INTO club_awards VALUES(?,?,?,?,?)',week,category,viewerId,card,rank).run();
   const saved=await q('SELECT card,rarity FROM club_awards WHERE week=? AND category=? AND person=?',week,category,viewerId).first();if(saved)return json({ok:true,...saved,place:won.place});
  }
  return error('Все карточки этой редкости уже получены или недоступны.',409)
 }
 if(op==='club.publish'){
  const kind=data.kind||'post';if(!['post','news','poll','collection'].includes(kind)||kind==='news'&&!editor)return error('Публикация недоступна.',403);const body=clubStr(data.body,clubLimits.text),a=clubAvatar(data);let image='',extra={};try{image=clubImage(data.image)}catch(e){return error(e.message)}
  if(kind==='poll'){const opts=Array.isArray(data.options)?data.options.map(x=>clubStr(x,80)).filter(Boolean):[];if(!body||opts.length<2||opts.length>6||new Set(opts.map(x=>x.toLowerCase())).size!==opts.length)return error('Добавь вопрос и от двух до шести разных вариантов.');extra={options:opts}}
  if(kind==='collection'){const title=clubStr(data.collection?.title,44),ids=Array.isArray(data.collection?.ids)?[...new Set(data.collection.ids.filter(clubId))].slice(0,60):[];if(!title||!ids.length)return error('Выбери подборку.');for(const tid of ids){const row=await q('SELECT body FROM catalog WHERE id=?',tid).first();if((!row&&tid>baseCatalogLimit)||row&&clubJson(row.body).hidden)return error('В подборке есть недоступная дорама.')}extra={title,ids}}
  if(!body&&!image&&kind!=='collection')return error('Напиши текст или добавь фото.');if(await q('SELECT 1 FROM club_posts WHERE person=? AND created>?',viewerId,now-20000).first())return error('Подожди 20 секунд перед новой публикацией.',429);
  const r=await q('INSERT INTO club_posts(person,author,portrait,frame,kind,body,image,extra,created,visible) VALUES(?,?,?,?,?,?,?,?,?,?) RETURNING id,visible',viewerId,a.author,a.portrait,a.frame,kind,body,image,JSON.stringify(extra),now,editor?1:0).first();return json({ok:true,...r})
 }
 if(op==='club.comment'){
  if(!clubId(id))return error('Проверь пост.');const p=await q('SELECT visible FROM club_posts WHERE id=?',id).first();if(p?.visible!==1)return error('Пост недоступен.',404);const body=clubStr(data.body,clubLimits.comment),a=clubAvatar(data),parent=data.parent??null;if(!body)return error('Напиши комментарий.');if(parent!==null&&(!clubId(parent)||!await q('SELECT 1 FROM club_comments WHERE id=? AND post=? AND visible=1',parent,id).first()))return error('Ответ недоступен.');if(await q('SELECT 1 FROM club_comments WHERE person=? AND created>?',viewerId,now-5000).first())return error('Подожди несколько секунд.',429);const r=await q('INSERT INTO club_comments(post,person,author,portrait,frame,body,parent,created,visible) VALUES(?,?,?,?,?,?,?,?,?) RETURNING id,visible',id,viewerId,a.author,a.portrait,a.frame,body,parent,now,editor?1:0).first();return json({ok:true,...r})
 }
 if(op==='club.react'||op==='club.report'){
  const kind=data.kind,table=kind==='post'?'club_posts':kind==='comment'?'club_comments':null;if(!table||!clubId(id))return error('Проверь запись.');const row=await q(`SELECT person,visible${kind==='comment'?',post':''} FROM ${table} WHERE id=?`,id).first();if(row?.visible!==1||kind==='comment'&&!await q('SELECT 1 FROM club_posts WHERE id=? AND visible=1',row.post).first())return error('Запись недоступна.',404);if(row.person===viewerId)return error('Нельзя оценить собственную запись.');if(op==='club.report'){await q('INSERT OR IGNORE INTO club_reports VALUES(?,?,?,?)',kind,id,viewerId,now).run();return json({ok:true})}if(![-1,0,1].includes(data.value))return error('Проверь реакцию.');const current=data.value===0?q('DELETE FROM club_reactions WHERE kind=? AND entry=? AND person=?',kind,id,viewerId):q('INSERT INTO club_reactions VALUES(?,?,?,?,?) ON CONFLICT(kind,entry,person) DO UPDATE SET value=excluded.value,created=CASE WHEN club_reactions.value=excluded.value THEN club_reactions.created ELSE excluded.created END',kind,id,viewerId,data.value,now);await env.DB.batch([current,q('INSERT INTO club_reaction_history(kind,entry,person,week,value) VALUES(?,?,?,?,?) ON CONFLICT(kind,entry,person,week) DO UPDATE SET value=excluded.value',kind,id,viewerId,clubWeek(now),data.value)]);return json(await reactions(kind,id))
 }
 if(op==='club.vote'){
  if(!clubId(id))return error('Проверь опрос.');const r=await q('SELECT * FROM club_posts WHERE id=? AND kind=\'poll\' AND visible=1',id).first();if(!r)return error('Опрос недоступен.',404);const opts=clubJson(r.extra).options;if(!Number.isInteger(data.choice)||data.choice<0||data.choice>=opts.length)return error('Выбери вариант.');await q('INSERT INTO club_poll_votes VALUES(?,?,?) ON CONFLICT(post,person) DO UPDATE SET choice=excluded.choice',id,viewerId,data.choice).run();return json((await safePost(r)).poll)
 }
 return error('Неизвестный запрос.',404)
}
export {clubOps,clubWeek,clubCardRank};
