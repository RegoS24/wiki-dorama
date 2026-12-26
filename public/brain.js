import {CreateMLCEngine} from 'https://esm.run/@mlc-ai/web-llm@0.2.85';
try{
 const engine=await CreateMLCEngine('Qwen2.5-0.5B-Instruct-q4f32_1-MLC',{initProgressCallback:r=>postMessage({percent:Math.round(r.progress*100)})});
 postMessage({ready:true});
 self.onmessage=async({data:{id,context,text}})=>{
  try{
   const r=await engine.chat.completions.create({messages:[{role:'system',content:'Ты Вики, лисичка из Wiki Dorama. Ответь по-русски кратко и тепло. Используй только сведения из каталога, не выдумывай факты. '+context},{role:'user',content:text}],max_tokens:160,temperature:0.3});
   postMessage({id,text:r.choices[0].message.content});
  }catch{postMessage({error:true})}
 };
}catch{postMessage({error:true})}
