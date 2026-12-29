/* Optional asset authoring tool: requires @napi-rs/canvas; run from repo root.
 * node scripts/render-premium-motion.cjs dragon /tmp/alpha-render
 * Then python scripts/encode-premium-motion.py dragon /tmp/alpha-render
 */
const fs=require('node:fs');const path=require('node:path');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {draw,premiumMotion}=require('./premium-motion-source.cjs');
const width=320,fps=24,period=12,total=fps*period,name=process.argv[2],root=process.argv[3]||'/tmp/alpha-render';
if(!premiumMotion[name])throw Error('Unknown ornament');
(async()=>{
 const image=await loadImage('public/assets/frame-royal-hd-'+name+'.webp');
 const a=createCanvas(width,width),b=createCanvas(width,width),out=createCanvas(width,width);
 const ctx=a.getContext('2d'),ctx2=b.getContext('2d'),base=out.getContext('2d');
 for(const c of [ctx,ctx2])c.setTransform(width/512,0,0,width/512,0,0);
 const p=premiumMotion[name],state={ctx,theme:name,mask:{image,ready:true}},state2={...state,ctx:ctx2},dir=path.join(root,name);
 fs.mkdirSync(dir,{recursive:true});
 for(let i=0;i<total;i++){
  const t=i/fps;draw(state,p,t,width);base.clearRect(0,0,width,width);
  if(t>period-1.6){
    const blend=(t-(period-1.6))/1.6,w=blend*blend*(3-2*blend);draw(state2,p,t-period,width);
    base.globalAlpha=1-w;base.drawImage(a,0,0);base.globalAlpha=w;base.drawImage(b,0,0);base.globalAlpha=1;
  }else base.drawImage(a,0,0);
  const bytes=base.getImageData(0,0,width,width).data;
  if(bytes[3]!==0||bytes[((width/2|0)*width+(width/2|0))*4+3]!==0)throw Error('Opaque background: '+name+' '+i);
  fs.writeFileSync(path.join(dir,String(i).padStart(3,'0')+'.png'),out.toBuffer('image/png'));
 }
 console.log(name,total,'frames, corners/avatar transparent');
})().catch(e=>{console.error(e);process.exit(1)});
