// CI-only publication. The official VK package receives the app service token
// through the environment; no token is written to config, artifacts or logs.
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {spawn,execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const APP='54996619', root=path.resolve(import.meta.dirname,'..');
async function summary(status,detail){
 const file=process.env.GITHUB_STEP_SUMMARY;if(!file)return;
 try{await fs.appendFile(file,'## VK Hosting — '+status+'\n\n'+detail+'\n')}catch{console.warn('Could not write GitHub job summary.')}
}
export function productionUrls(output){
 let prod=false;const urls=new Set();
 for(const row of output.split(/\r?\n/)){
  const line=row.replace(/\x1b\[[0-9;]*m/g,'').trim();
  if(line==='URLs changed for production:'){prod=true;continue}
  if(line==='URLs changed for dev:'||line.startsWith('URL changed for test group')){prod=false;continue}
  if(!prod)continue;
  for(const candidate of line.match(/https:\/\/[^\s]+/g)||[]){
   try{const u=new URL(candidate);if(u.protocol==='https:'&&/^prod-app54996619(?:-[a-zA-Z0-9-]+)?\.pages(?:-ac)?\.vk-apps\.(?:com|ru)$/.test(u.hostname)&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&/^(?:\/|\/index\.html)$/.test(u.pathname))urls.add(u.href)}catch{}
  }
 }
 return [...urls];
}
// Parse only fixed, non-secret publisher milestones as output arrives. Never
// print the original output, even on timeout or a partially written line.
export function diagnosticEvents(output){
 const clean=output.replace(/\x1b\[[0-9;]*m/g,'');
 const events=[];
 // Official API errors have a numeric code; expose only that code, not the
 // raw message, request URL or token. Networking codes are fixed allowlist.
 const apiError=clean.match(/(?:^|\n)\s*(?:Error:\s*)?(\d{1,5}):\s/);
 if(apiError)events.push('VK API returned error code '+apiError[1]);
 const uploadDetail=clean.match(/\b(wrong_arch_mp3_file|wrong_arch_file|docs_upload_arch_fail|wrong_arch_mp4_file)\b/);
 if(uploadDetail)events.push('VK archive detail '+uploadDetail[1]);
 const net=clean.match(/\b(ENOTFOUND|EAI_AGAIN|ECONNRESET|ECONNREFUSED|ETIMEDOUT|UND_ERR_CONNECT_TIMEOUT|CERT_HAS_EXPIRED|UNABLE_TO_VERIFY_LEAF_SIGNATURE)\b/);
 if(net)events.push('VK publisher network error '+net[1]);
 const version=clean.match(/(?:^|\n)Uploaded version (\d{1,12})!/);
 if(version)events.push('VK acknowledged uploaded version '+version[1]);
 for(const [literal,event] of [
  ['Deploy success...','VK reported deployment success'],
  ['URLs changed for production:','VK reported production URL update'],
  ['URLs changed for dev:','VK reported development URL update'],
  ['Please, confirm deploy on your phone.','VK requested owner confirmation'],
  ['Please, enter code from Administration:','VK requested owner confirmation'],
  ['Deploy confirmed successfully.','VK reported owner confirmation completed']
 ])if(clean.includes(literal)&&!events.includes(event))events.push(event);
 return events;
}
export function deploymentOutcome(output,code){
 const clean=output.replace(/\x1b\[[0-9;]*m/g,'');
 if(/Please, confirm deploy on your phone|Please, enter code from Administration/.test(clean)&&!clean.includes('Deploy confirmed successfully.'))return {ok:false,reason:'VK requires confirmation from the app owner; no automatic retry.'};
 const error=clean.match(/Deploy failed, error code: #(\d+)/);
 if(error)return {ok:false,reason:'VK rejected the deploy (code '+error[1]+'); no automatic retry.'};
 if(code!==0)return {ok:false,reason:'Official publisher failed (exit '+code+'); check token or hosting status.'};
 const urls=productionUrls(clean);
 if(!urls.length)return {ok:false,reason:'No verified production URL returned by VK; deployment unconfirmed.'};
 return {ok:true,urls};
}
async function verifyRemote(urls,commit){
 const expected='<meta name="wiki-dorama-release" content="'+commit+'">';
 for(const url of urls){
  let confirmed=false;
  for(let i=0;i<5;i++){
   try{const u=new URL(url);u.searchParams.set('verify',commit);const r=await fetch(u,{redirect:'error',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});if(r.ok){const html=await r.text();if(html.includes(expected)&&!html.includes('<meta name="local-edition"')){confirmed=true;break}}}catch{}
   if(i<4)await new Promise(r=>setTimeout(r,12000));
  }
  if(!confirmed)throw Error('VK returned a production URL, but the expected release is not yet verified. No retry of upload.');
 }
}
async function main(){
 const config=JSON.parse(await fs.readFile(path.join(root,'vk-hosting-config.json'),'utf8'));
 assert.equal(config.app_id,APP);assert.equal(config.static_path,'vk-dist');
 assert.deepEqual(config.endpoints,{mobile:'index.html',mvk:'index.html',web:'index.html'});
 const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();assert.match(head,/^[0-9a-f]{40}$/);
 const html=await fs.readFile(path.join(root,'vk-dist/index.html'),'utf8');
 assert.ok(html.includes('<meta name="wiki-dorama-release" content="'+head+'">'),'build must match checked-out commit');
 assert.ok(!html.includes('<meta name="local-edition"'),'VK requires shared online catalogue');
 if(process.argv.includes('--prepare-only')){console.log('Verified VK build '+head+'; no upload.');return}
 const token=process.env.MINI_APPS_ACCESS_TOKEN;
 if(!token?.trim()){console.log('::notice::VK publication skipped: add repository secret VK_DEPLOY_TOKEN. Build verified.');await summary('Not published','Build verified; add repository secret VK_DEPLOY_TOKEN.');return}
 if(process.env.GITHUB_ACTIONS!=='true'||process.env.GITHUB_REF!=='refs/heads/main'||process.env.GITHUB_SHA!==head)throw Error('Production deployment is only allowed from GitHub Actions main.');
 const current=execFileSync('git',['ls-remote','origin','refs/heads/main'],{cwd:root,encoding:'utf8',timeout:30000}).trim().split(/\s+/)[0];
 if(current!==head){console.log('::notice::Newer commit exists; old release skipped.');await summary('Skipped','A newer commit is available.');return}
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'wiki-vk-release-'));
 try{
  await fs.cp(path.join(root,'vk-dist'),path.join(folder,'vk-dist'),{recursive:true});
  await fs.rm(path.join(folder,'vk-dist','.wikidorama-build'),{force:true}); // local build marker is not a hosting asset
  await fs.writeFile(path.join(folder,'vk-hosting-config.json'),JSON.stringify({static_path:'vk-dist',app_id:APP,endpoints:config.endpoints,noprompt:true,update_prod:1,update_dev:1}));
  const bin=path.join(root,'node_modules/@vkontakte/vk-miniapps-deploy/bin/vk-miniapps-deploy');
  let out='';const reported=new Set();
  console.log('Official VK publisher started; awaiting upload acknowledgement.');
  const progress=()=>{for(const event of diagnosticEvents(out))if(!reported.has(event)){reported.add(event);console.log(event)}};
  const code=await new Promise((resolve,reject)=>{
   const child=spawn(process.execPath,[bin],{cwd:folder,env:{...process.env,XDG_CONFIG_HOME:folder,MINI_APPS_ACCESS_TOKEN:token,MINI_APPS_APP_ID:APP,MINI_APPS_ENVIRONMENT:'production',CI_URLS:'1',FORCE_COLOR:'0'},stdio:['ignore','pipe','pipe']});
   const timeout=setTimeout(()=>{progress();child.kill('SIGTERM');reject(Error(reported.has('VK requested owner confirmation')&&!reported.has('VK reported owner confirmation completed')?'VK owner confirmation timed out; no automatic retry.':reported.size?'VK hosting timed out after reported milestones; no automatic retry.':'VK publisher timed out before any upload acknowledgement; no automatic retry.'))},900000);
   const read=data=>{out+=data.toString();if(out.length>262144){child.kill('SIGTERM');reject(Error('Publisher output exceeded safe limit.'));return}progress()};
   child.stdout.on('data',read);child.stderr.on('data',read);child.on('error',()=>{clearTimeout(timeout);reject(Error('Could not launch VK publisher.'))});child.on('close',status=>{clearTimeout(timeout);resolve(status??1)});
  });
  // Safe diagnostic facts; never expose raw publisher output or token-bearing URLs.
  const clean=out.replace(/\x1b\[[0-9;]*m/g,'');
  progress();
  console.log('VK publisher exit '+code+'; production URL event '+(clean.includes('URLs changed for production:')?'present':'absent')+'; deploy success event '+(clean.includes('Deploy success...')?'present':'absent')+'; owner confirmation '+(clean.includes('Please, confirm deploy on your phone.')?'requested':'not reported'));
  const result=deploymentOutcome(out,code);if(!result.ok)throw Error(result.reason);
  // No raw CLI output, no secrets. Only validated public production URLs.
  await verifyRemote(result.urls,head);
  console.log('Verified VK production release '+head);for(const url of result.urls)console.log(url);
  await summary('Published and verified','Release: '+head+'\n\n'+result.urls.map(u=>'- '+u).join('\n'));
 }finally{await fs.rm(folder,{recursive:true,force:true})}
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(async e=>{console.error('VK publication: '+e.message);await summary('Not verified','The official publisher or release verification failed. See the sanitized job log. Do not retry blindly.');process.exitCode=1});
