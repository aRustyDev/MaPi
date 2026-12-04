// Local-only traffic operations for qualification-load.mjs. The enclosing
// fixture owns seeding, deployment pinning, telemetry, outage and DB cleanup.
import { request as httpsRequest } from 'node:https';
import { performance } from 'node:perf_hooks';
import { request as httpRequest } from 'node:http';
import { readFile,lstat } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { chromium } from 'playwright';
import { item,validateManifest } from './capacity-seed-core.mjs';

const timeout=15000;
const origins=['https://localhost:18476','https://kratos-secondary.localhost:18477'];
const fail=()=>{throw Error('Private capacity traffic failed');};
const envForBrowser=()=>Object.fromEntries(['PATH','HOME','TMPDIR'].filter(k=>typeof process.env[k]==='string').map(k=>[k,process.env[k]]));
async function manifest(path) {
  try {if(!isAbsolute(path||''))fail();const st=await lstat(path);
  if(!st.isFile() || st.isSymbolicLink() || (st.mode&0o077)!==0 || (process.getuid && st.uid!==process.getuid()) || st.size>131072)fail();
  const value=validateManifest(JSON.parse(await readFile(path,'utf8')));if(value.pending!==false)fail();return value;} catch {fail();}
}
async function operatorCredential(path) {
  try {if(!isAbsolute(path||''))fail();const st=await lstat(path);if(!st.isFile() || st.isSymbolicLink() || (st.mode&0o077)!==0 || (process.getuid && st.uid!==process.getuid()) || st.size>45)fail();const value=(await readFile(path,'utf8')).replace(/\r?\n$/,'');if(!/^[A-Za-z0-9_-]{43}$/.test(value))fail();return value;}catch{fail();}
}
function operatorRead(project,expectedProject,credential,signal) {
  return new Promise((resolve,reject)=>{
    if(signal.aborted){reject(Error('Private capacity traffic interrupted'));return;}
    const req=httpRequest({hostname:'127.0.0.1',port:18880+project,path:'/read',method:'POST',headers:{authorization:credential},signal},res=>{
      let body='';res.setEncoding('utf8');res.on('data',chunk=>{body+=chunk;if(body.length>256)req.destroy();});res.on('end',()=>{try {const result=JSON.parse(body);if(res.statusCode!==200 || !['ok','denied','unavailable'].includes(result.status) || (result.status==='ok' && result.projectId!==expectedProject))fail();resolve({status:result.status});}catch{reject(Error('Private capacity traffic failed'));}});res.on('error',()=>reject(Error('Private capacity traffic failed')));res.on('aborted',()=>reject(Error('Private capacity traffic failed')));
    });req.setTimeout(timeout,()=>req.destroy());req.on('error',()=>reject(Error('Private capacity traffic failed')));req.end();
  });
}
function live(origin,cookie,signal) {
  return new Promise((resolve,reject)=>{
    if(signal?.aborted){reject(Error('Private capacity traffic interrupted'));return;}
    const req=httpsRequest(origin,{path:'/app/session',method:'GET',headers:{cookie},rejectUnauthorized:false,family:4,lookup:(_host,_opts,done)=>done(null,'127.0.0.1',4),signal},res=>{
      const status=res.statusCode;res.resume();res.on('end',()=>resolve(status));res.on('error',()=>reject(Error('Private capacity traffic failed')));res.on('aborted',()=>reject(Error('Private capacity traffic failed')));
    });
    req.setTimeout(timeout,()=>req.destroy());req.on('error',()=>reject(Error('Private capacity traffic failed')));req.end();
  });
}
class Gate {
  constructor(limit) {this.free=limit;this.waiters=[];}
  async acquire(signal) {
    if(signal.aborted)fail();
    if(this.free>0){this.free--;return;}
    await new Promise((resolve,reject)=>{const entry={resolve,reject,signal};const abort=()=>{this.waiters=this.waiters.filter(x=>x!==entry);reject(Error('Private capacity traffic interrupted'));};entry.abort=abort;signal.addEventListener('abort',abort,{once:true});this.waiters.push(entry);if(signal.aborted)abort();});
  }
  release() {const next=this.waiters.shift();if(next){next.signal.removeEventListener('abort',next.abort);next.resolve();}else this.free++;}
}
export async function createCapacityTraffic({projects,operatorCredentialPaths,warmSessionsPerProject=2,maxContexts=16}={}) {
  if(!Array.isArray(projects) || projects.length!==2 || !Number.isSafeInteger(warmSessionsPerProject) || warmSessionsPerProject<1 || warmSessionsPerProject>8 || !Number.isSafeInteger(maxContexts) || maxContexts<2*warmSessionsPerProject+8 || maxContexts>32)fail();
  const lanes=await Promise.all(projects.map(async (p,i)=>{if(p?.origin!==origins[i])fail();return {origin:origins[i],m:await manifest(p?.manifestPath),pool:[]};}));
  if(lanes[0].m.lane!=='primary' || lanes[1].m.lane!=='secondary' || lanes[0].m.project===lanes[1].m.project || (lanes[0].m.dbOrigin===lanes[1].m.dbOrigin && lanes[0].m.dbName===lanes[1].m.dbName))fail();
  if(operatorCredentialPaths!==undefined && (!Array.isArray(operatorCredentialPaths) || operatorCredentialPaths.length!==2))fail();
  const operators=operatorCredentialPaths ? await Promise.all(operatorCredentialPaths.map(operatorCredential)) : null;
  if(operators && operators[0]===operators[1])fail();
  const browser=await chromium.launch({headless:true,env:envForBrowser(),args:['--host-resolver-rules=MAP kratos-secondary.localhost 127.0.0.1']});
  const stop=new AbortController(),gate=new Gate(maxContexts),running=new Set();
  let warmed=false,warming=false,dirty=false,closed=false,closedAll=true,closing;
  const signalFor=s=>s?AbortSignal.any([stop.signal,s]):stop.signal;
  const run=fn=>{if(closed)return Promise.reject(Error('Private capacity traffic closed'));const p=Promise.resolve().then(fn);running.add(p);p.then(()=>running.delete(p),()=>running.delete(p));return p;};
  async function logout(context,origin) {
    try {const cookies=await context.cookies(origin);const handles=cookies.filter(c=>c.name==='__Host-mapi_session');if(handles.length===0)return true;if(handles.length!==1)return false;
      const response=await context.request.post(origin+'/app/logout',{headers:{origin},maxRedirects:0,timeout});return response.status()===303;
    }catch{return false;}
  }
  async function dispose(entry) {
    if(entry.disposed)return;entry.disposed=true;
    const ok=await logout(entry.context,entry.origin);if(!ok)dirty=true;
    try{await entry.context.close();}catch{dirty=true;closedAll=false;}gate.release();return ok && closedAll;
  }
  async function signin(project,index,signal,keep=false) {
    const lane=lanes[project];if(!lane || !Number.isSafeInteger(index) || index<0 || signal.aborted)fail();
    const selected=index%lane.m.passwords.length,account=item(lane.m,selected);await gate.acquire(signal);
    let entry,page,submitted=false,abort,abortClose,retained=false,result;
    try {
      const context=await browser.newContext({ignoreHTTPSErrors:true});entry={context,origin:lane.origin,disposed:false};
      page=await context.newPage();page.setDefaultTimeout(timeout);abort=()=>{if(submitted)dirty=true;abortClose=page.close().catch(()=>{});};signal.addEventListener('abort',abort,{once:true});if(signal.aborted)abort();
      const signInStartedAtMs=performance.now();
      const login=await page.goto(lane.origin+'/login',{timeout});if(login?.status()!==200 || page.url()!==lane.origin+'/login')fail();
      await page.getByLabel('Email').fill(account.email);await page.getByTestId('zitadel-input-password').fill(lane.m.passwords[selected]);
      submitted=true;await page.getByRole('button',{name:'Sign in',exact:true}).click();await page.waitForURL(lane.origin+'/app',{timeout});
      if(page.url()!==lane.origin+'/app' || signal.aborted)fail();
      const handles=(await context.cookies(lane.origin)).filter(c=>c.name==='__Host-mapi_session');
      if(handles.length!==1 || !/^[0-9a-f]{64}$/.test(handles[0].value))fail();
      entry.cookie='__Host-mapi_session='+handles[0].value;
      if(await live(lane.origin,entry.cookie,signal)!==200 || signal.aborted)fail();
      const signInMs=performance.now()-signInStartedAtMs;
      if(keep){lane.pool.push(entry);retained=true;}result={status:'authenticated',warm:true,signInStartedAtMs,signInMs,cleanupComplete:true};
    } catch {if(submitted && !entry?.cookie)dirty=true;throw Error('Private capacity traffic failed');}
    finally {if(abort)signal.removeEventListener('abort',abort);if(abortClose)await abortClose;if(!retained){if(entry){if(!await dispose(entry))fail();}else gate.release();}}
    return result;
  }
  return {
    warm(_input,signal) {return run(async()=>{if(warmed || warming || lanes.some(l=>l.pool.length))fail();warming=true;try{for(let p=0;p<2;p++)for(let i=0;i<warmSessionsPerProject;i++)await signin(p,i,signalFor(signal),true);warmed=true;return {bothReady:true};}catch{for(const lane of lanes)for(const entry of lane.pool.splice(0))await dispose(entry);throw Error('Private capacity traffic failed');}finally{warming=false;}});},
    session(input,signal) {return run(async()=>{const lane=lanes[input?.project],s=signalFor(signal);if(!warmed || !lane || !Number.isSafeInteger(input?.sequence) || input.sequence<0 || s.aborted)fail();const entry=lane.pool[input.sequence%lane.pool.length];const status=await live(lane.origin,entry.cookie,s);return {status:status===200?'active':status===401?'unauthenticated':'unavailable'};});},
    management(input,signal) {return run(async()=>{if(!warmed || !operators || ![0,1].includes(input?.project))return {status:'unavailable'};return operatorRead(input.project,lanes[input.project].m.project,operators[input.project],signalFor(signal));});},
    password(input,signal) {return run(()=>{if(!warmed)fail();return signin(input?.project,input?.identity,signalFor(signal));});},
    browser(input,signal) {return run(()=>{if(!warmed)fail();return signin(input?.project,input?.identity,signalFor(signal));});},
    close() {if(closing)return closing;closed=true;stop.abort();closing=(async()=>{await Promise.allSettled([...running]);for(const lane of lanes)for(const entry of lane.pool.splice(0))await dispose(entry);try{await browser.close();}catch{dirty=true;closedAll=false;}return {contextsClosed:closedAll,cleanupComplete:!dirty && closedAll};})();return closing;},
  };
}
