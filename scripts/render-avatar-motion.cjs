/* Generate ornament-specific transparent overlays, not a live Canvas surface.
 * Requires optional authoring package @napi-rs/canvas; run from repo root.
 * node scripts/render-avatar-motion.cjs /tmp/avatar-motion
 */
const {createCanvas}=require('@napi-rs/canvas');
const fs=require('node:fs'),path=require('node:path');
const root=process.argv[2]||'/tmp/avatar-motion',size=256,fps=20,seconds=10,TAU=Math.PI*2;
const palette={
 dragon:{c:[63,255,164],w:[221,255,235],gems:[[263,32,14],[266,92,16],[271,138,7],[221,429,10],[436,365,7]],paths:[[[44,131],[82,86],[141,58],[184,18]],[[428,54],[452,89],[476,121],[458,161]],[[503,397],[461,391],[418,413],[373,438],[339,468],[355,493],[400,473],[437,465],[475,477]],[[284,489],[312,442],[332,400],[367,347],[351,312]],[[41,448],[72,421],[110,408],[132,394]]]},
 phoenix:{c:[255,78,42],w:[255,232,174],gems:[[256,99,10],[255,126,8],[187,294,12],[344,289,12],[254,419,14],[254,467,9],[384,393,18],[161,81,12]],paths:[[[408,76],[375,91],[345,72],[313,54]],[[425,71],[458,83],[478,109],[457,143],[439,164]],[[498,272],[459,309],[432,350],[403,367]],[[406,366],[434,391],[465,424],[489,474]],[[24,412],[63,423],[97,448],[129,471]],[[52,233],[36,209],[51,178],[79,151]],[[64,38],[93,45],[116,72],[151,85]]]},
 dynasty:{c:[109,149,255],w:[231,250,255],gems:[[267,47,19],[267,114,7],[119,87,11],[177,24,7],[346,30,7],[395,115,9],[442,99,10],[442,180,7],[442,238,11],[193,255,10],[193,296,11],[353,255,10],[353,297,11],[297,395,17],[305,444,14],[82,451,16],[437,437,13]],paths:[[[46,60],[76,37],[128,13],[156,0]],[[20,445],[75,437],[126,423],[163,452],[212,483]],[[431,421],[455,435],[483,465],[507,482]]]},
 cinema:{c:[188,136,250],w:[255,239,255],gems:[[276,355,15],[418,405,21],[427,337,10],[429,463,7],[380,392,9],[449,359,9]],paths:[[[359,452],[417,405],[455,380],[469,359]],[[391,445],[445,419],[457,439],[440,473]],[[48,384],[97,366],[144,353],[176,336]],[[432,181],[451,175],[483,180],[510,189]],[[374,245],[426,254],[452,238],[488,221],[512,208]],[[4,145],[22,104],[42,72],[70,92]]]}
};
const clamp=x=>Math.max(0,Math.min(1,x)),phase=x=>((x%1)+1)%1;
const rgba=(c,a)=>'rgba('+c.join(',')+','+clamp(a)+')';
function spot(ctx,x,y,r,c,a){if(a<=.005)return;let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(c,a));g.addColorStop(.24,rgba(c,a*.52));g.addColorStop(1,rgba(c,0));ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)}
function gleam(ctx,x,y,r,p,k,a=-.65){if(k<.005)return;ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(1,.38);spot(ctx,0,0,r,p.c,.53*k);spot(ctx,0,0,r*.60,p.w,.87*k);ctx.restore()}
function flare(ctx,x,y,r,p,k){spot(ctx,x,y,r*1.35,p.c,.28*k);spot(ctx,x,y,r*.28,p.w,.88*k);if(k<.06)return;
 for(const [a,scale] of [[-.12,1],[Math.PI/2-.12,.68],[Math.PI/4,.22],[-Math.PI/4,.18]]){
  const dx=Math.cos(a)*r*scale,dy=Math.sin(a)*r*scale,g=ctx.createLinearGradient(x-dx,y-dy,x+dx,y+dy);
  g.addColorStop(0,rgba(p.w,0));g.addColorStop(.5,rgba(p.w,.9*k));g.addColorStop(1,rgba(p.w,0));
  ctx.strokeStyle=g;ctx.lineWidth=1.05;ctx.beginPath();ctx.moveTo(x-dx,y-dy);ctx.lineTo(x+dx,y+dy);ctx.stroke()
 }
}
function sample(points,u){const z=clamp(u)*(points.length-1),i=Math.min(points.length-2,Math.floor(z)),k=z-i;return points[i].map((x,j)=>x+(points[i+1][j]-x)*k)}
function draw(ctx,p,t,n){
 ctx.clearRect(0,0,512,512);ctx.globalCompositeOperation='lighter';
 // Each piece of jewelry has a bright glint that advances across its own facet.
 for(const [i,[x,y,r]] of p.gems.entries()){
  const u=phase(t/(i===0?2.5:5)+i*.173),k=(.5+.5*Math.cos(TAU*u))**5;
  spot(ctx,x,y,r*1.55,p.c,.11+.27*k);
  gleam(ctx,x+(u-.5)*r*.7,y+(u-.5)*r*.28,r*1.25,p,.28+.69*k,-.8+i*.21);
  flare(ctx,x-r*.13,y-r*.12,r*(1.15+.32*k),p,k*.87);
 }
 // Moving sheen follows embroidered collars, actual feather tips, hair ornaments,
 // stars, and the paths of the background dragon / cinema ribbon.
 for(const [i,points] of p.paths.entries()){
  const head=phase(t/(i%2?5:10)+i*.18)*1.24;
  for(let j=0;j<7;j++){
   const u=head-.24*j/6;if(u<0||u>1)continue;
   const [x,y]=sample(points,u),a=sample(points,u-.014),b=sample(points,u+.014);
   const ang=Math.atan2(b[1]-a[1],b[0]-a[0]),k=(1-j/7)**1.4*Math.sin(Math.PI*clamp(head/1.24))**1.25;
   gleam(ctx,x,y,n==='dragon'?28:23,p,k*.86,ang);
  }
 }
 // The face is untouched; bright particles are confined to the environment.
 const env=n==='dragon'?[[39,179],[60,96],[465,103],[465,239],[36,331]]:n==='phoenix'?[[43,68],[65,200],[467,125],[483,280]]:n==='dynasty'?[[59,66],[88,148],[465,164],[45,267],[472,316],[92,432]]:[[51,121],[478,96],[460,222],[26,296]];
 for(const [i,[x,y]] of env.entries()){
  const k=.5+.5*Math.sin(TAU*t/5+i*1.7);
  const ang=TAU*t/10+i;
  if(n==='dragon'||n==='phoenix'){
   ctx.save();ctx.translate(x+Math.cos(ang)*10,y+Math.sin(ang)*12);ctx.rotate(ang*.2);ctx.scale(1,.65);spot(ctx,0,0,57,p.c,.09+.07*k);ctx.restore()
  } else flare(ctx,x,y,10,p,k**4*.74)
 }
 ctx.globalCompositeOperation='source-over';
}
for(const [name,p] of Object.entries(palette)){
 const dir=path.join(root,name);fs.mkdirSync(dir,{recursive:true});
 const canvas=createCanvas(size,size),ctx=canvas.getContext('2d',{alpha:true});ctx.setTransform(size/512,0,0,size/512,0,0);
 for(let i=0;i<fps*seconds;i++){
  draw(ctx,p,i/fps,name);
  // No opaque canvas; the entire portrait is the static, separately loaded art.
  fs.writeFileSync(path.join(dir,String(i).padStart(3,'0')+'.png'),canvas.toBuffer('image/png'));
 }
 console.log(name,fps*seconds)
}
