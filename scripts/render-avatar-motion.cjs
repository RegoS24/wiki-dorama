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
function spot(ctx,x,y,r,c,a){if(a<=.005)return;let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(c,a));g.addColorStop(.22,rgba(c,a*.72));g.addColorStop(.58,rgba(c,a*.23));g.addColorStop(1,rgba(c,0));ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)}
function gleam(ctx,x,y,r,p,k,a=-.65){if(k<.005)return;ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(1,.23);spot(ctx,0,0,r,p.c,.48*k);spot(ctx,0,0,r*.58,p.w,.65*k);ctx.restore()}
function flare(ctx,x,y,r,p,k){spot(ctx,x,y,r*1.30,p.c,.31*k);spot(ctx,x,y,r*.24,p.w,.58*k);spot(ctx,x,y,Math.max(1.2,r*.07),p.w,.82*k);if(k<.06)return;
 for(const [a,scale] of [[-.12,1],[Math.PI/2-.12,.68],[Math.PI/4,.22],[-Math.PI/4,.18]]){
  const dx=Math.cos(a)*r*scale,dy=Math.sin(a)*r*scale,g=ctx.createLinearGradient(x-dx,y-dy,x+dx,y+dy);
  g.addColorStop(0,rgba(p.w,0));g.addColorStop(.5,rgba(p.w,.9*k));g.addColorStop(1,rgba(p.w,0));
  ctx.strokeStyle=g;ctx.lineWidth=.85;ctx.beginPath();ctx.moveTo(x-dx,y-dy);ctx.lineTo(x+dx,y+dy);ctx.stroke()
 }
}
function sample(points,u){const z=clamp(u)*(points.length-1),i=Math.min(points.length-2,Math.floor(z)),k=z-i;return points[i].map((x,j)=>x+(points[i+1][j]-x)*k)}
function draw(ctx,p,t,n){
 ctx.clearRect(0,0,512,512);ctx.globalCompositeOperation='lighter';
 // Each piece of jewelry has a bright glint that advances across its own facet.
 for(const [i,[x,y,r]] of p.gems.entries()){
  const u=phase(t/(i===0?2.5:5)+i*.173),k=(.5+.5*Math.cos(TAU*u))**2.5;
  spot(ctx,x,y,r*1.48,p.c,.15+.30*k);
  gleam(ctx,x+(u-.5)*r*.7,y+(u-.5)*r*.28,r*1.10,p,.38+.49*k,-.8+i*.21);
  flare(ctx,x-r*.13,y-r*.12,r*(1.28+.28*k),p,k*.86);
 }
 // Moving sheen follows embroidered collars, actual feather tips, hair ornaments,
 // stars, and the paths of the background dragon / cinema ribbon.
 for(const [i,points] of p.paths.entries()){
  const wave=TAU*t/5+i*.88;
  for(let j=0;j<points.length;j++){
   const [x,y]=points[j],a=points[Math.max(0,j-1)],b=points[Math.min(points.length-1,j+1)];
   const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
   // Each tiny metal detail lights up in sequence, with a quiet, broad
   // illumination field and a slender specular edge. Never a moving blob.
   const k=(.5+.5*Math.sin(wave-j*.9))**2.5;
   spot(ctx,x,y,23,p.c,.12+.17*k);
   if(n==='dragon'||n==='phoenix'||n==='cinema')gleam(ctx,x,y,10+2*(j%3),p,k*.77,angle);
   else flare(ctx,x,y,6,p,k*.56);
  }
 }
 // Soft volumetric light in the background, at the edges INSIDE the
 // circular crop. No generic strobe or uniform overlay.
 const rim={
  dragon:[[[103,91],[75,144],[63,205],[70,271],[92,334],[137,398]],[[402,92],[441,149],[455,210],[449,269],[427,331],[391,394]],[[159,427],[222,472],[281,475],[340,447],[391,394]]],
  phoenix:[[[110,88],[82,132],[66,196],[70,258],[87,308]],[[395,89],[430,130],[452,180],[449,249],[425,316]],[[119,386],[159,432],[215,465],[282,470],[350,446],[397,402]]],
  dynasty:[[[102,88],[74,130],[63,188],[69,243]],[[407,91],[441,147],[453,209],[440,263]],[[119,389],[163,435],[218,469],[286,473],[351,442],[401,399]]],
  cinema:[[[102,91],[76,143],[62,203],[76,270]],[[391,100],[430,148],[449,204],[441,266]],[[132,399],[183,447],[241,472],[302,470],[356,442],[403,392]]]
 }[n];
 for(const [i,points] of rim.entries()){
  const phaseHead=phase(t/5+i*.32)*1.24;
  for(let j=0;j<10;j++){
   const u=phaseHead-.24*j/9;if(u<0||u>1)continue;
   const [x,y]=sample(points,u),a=sample(points,u-.015),b=sample(points,u+.015),angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
   const k=(1-j/10)**1.5*Math.sin(Math.PI*clamp(phaseHead/1.24))**1.25;
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(1,.65);
   spot(ctx,0,0,74,p.c,k*.14);
   ctx.restore();

  }
 }
 const env=n==='dragon'?[[82,158],[105,104],[424,129],[446,234],[91,326]]:n==='phoenix'?[[111,93],[84,200],[426,131],[439,280],[363,396]]:n==='dynasty'?[[105,103],[87,164],[433,164],[76,267],[430,316],[122,412]]:[[89,155],[426,135],[437,222],[80,296]];
 for(const [i,[x,y]] of env.entries()){
  const k=.5+.5*Math.sin(TAU*t/5+i*1.7),ang=TAU*t/10+i;
  if(n==='dragon'||n==='phoenix'){
   ctx.save();ctx.translate(x+Math.cos(ang)*12,y+Math.sin(ang)*13);ctx.rotate(ang*.2);ctx.scale(1,.61);
   spot(ctx,0,0,75,p.c,.13+.12*k);ctx.restore();
  }else{
   spot(ctx,x,y,48,p.c,.10+.12*k);flare(ctx,x,y,9,p,k**3*.62);
  }
 }
 // Preserve eyes, nose, and mouth entirely; a feathered cutout avoids abrupt
 // edges while keeping jewelry near the forehead and ears luminous.
 ctx.globalCompositeOperation='destination-out';
 ctx.save();ctx.translate(258,228);ctx.scale(.83,1.12);spot(ctx,0,0,104,[0,0,0],1);ctx.restore();
 ctx.globalCompositeOperation='source-over';
 // The very central portrait pixels must be fully transparent, never a glow on lips.
 ctx.save();ctx.beginPath();ctx.ellipse(258,228,54,69,0,0,TAU);ctx.clip();ctx.clearRect(175,144,165,170);ctx.restore();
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
