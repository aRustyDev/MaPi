// Bounded tail sampler. Raw events remain in memory and are never printed.
import { spawn } from 'node:child_process';
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const MAX_EVENT=1024*1024, MAX_SECRETS=100;
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const patterns={authorization:/\bauthorization\b\s*["']?\s*[:=]\s*["']?\s*(?:bearer|basic)\s+(?!\[redacted\]|<redacted>|redacted)[^\s"',}]+/i,cookie:/\b(?:set-cookie|cookie)\b\s*["']?\s*[:=]\s*["']?\s*[^\s"',;}=]+=[^\s"',;}]+/i,apiKey:/\b(?:x-api-key|api[_-]?key)\b\s*["']?\s*[:=]\s*["']?\s*(?!\[redacted\]|redacted|null)[^\s"',}]{4,}/i};
export function createSampler(secrets=[], onEvent){
 if(!Array.isArray(secrets)||secrets.length>MAX_SECRETS||!secrets.every(x=>typeof x==='string'&&x.length>=12&&x.length<=4096))throw Error('Invalid canaries');
 const stats={events:0,authorization:0,cookie:0,apiKey:0,knownSecret:0,malformed:0,oversized:0};
 let buffer='',depth=0,inString=false,escaped=false;
 function consume(event){stats.events++;const strings=[];const visit=v=>{if(typeof v==='string')strings.push(v);else if(v&&typeof v==='object')for(const [k,x] of Object.entries(v)){strings.push(k);visit(x);}};visit(event);const text=[JSON.stringify(event),...strings];for(const [name,re] of Object.entries(patterns))if(text.some(x=>re.test(x)))stats[name]++;if(secrets.some(s=>text.some(x=>x.includes(s))))stats.knownSecret++;onEvent?.(event);}
 return {
  push(chunk){for(const c of chunk){if(depth===0){if(/\s/.test(c))continue;if(c!=='{'&&c!=='['){stats.malformed++;throw Error('Invalid tail stream');}buffer=c;depth=1;inString=false;escaped=false;continue;}buffer+=c;if(buffer.length>MAX_EVENT){stats.oversized++;throw Error('Tail event too large');}if(inString){if(escaped)escaped=false;else if(c==='\\')escaped=true;else if(c==='"')inString=false;}else if(c==='"')inString=true;else if(c==='{'||c==='[')depth++;else if(c==='}'||c===']'){depth--;if(depth===0){try{consume(JSON.parse(buffer));}catch{stats.malformed++;throw Error('Invalid tail event');}buffer='';}}}},
  finish(){if(depth!==0){stats.malformed++;throw Error('Incomplete tail event');}return {...stats};}
 };
}
async function protectedJson(path){let f;try{f=await open(path,constants.O_RDONLY|constants.O_NOFOLLOW);const st=await f.stat();if(!st.isFile()||(st.mode&0o777)!==0o600||st.size>262144)throw Error();return JSON.parse(await f.readFile('utf8'));}catch{throw Error('Protected input unavailable');}finally{await f?.close();}}
export async function sample({durationMs=90000,qualification,canaries=[],spawnTail=spawn}){
 if(!Number.isSafeInteger(durationMs)||durationMs<60000||durationMs>90000)throw Error('Invalid sample duration');
 const workers=qualification?.deployment?.workers, account=qualification?.deployment?.accountId;
 if(qualification?.issue!==198||qualification?.passed!==true||!/^[a-f0-9]{32}$/i.test(account??'')||!Array.isArray(workers)||process.env.CLOUDFLARE_ACCOUNT_ID!==account)throw Error('Invalid target pin');
 const targets=[['app','mapi-machine-held-private-staging','src/workers/machine-held-app/wrangler.oidc.jsonc',[]],['talos','mapi-talos-staging','src/workers/talos/wrangler.jsonc',['--env','staging']]];
 const selected=targets.map(([role,name,config,env])=>{const rows=workers.filter(w=>w.role===role&&w.name===name&&w.traffic===100&&uuid.test(w.versionId??''));if(rows.length!==1)throw Error('Invalid target pin');return [role,config,env,rows[0].versionId];});
 const instances=selected.map(([role,config,env,version])=>{const accumulator=createSampler(canaries);const child=spawnTail(process.execPath,[resolve('node_modules/wrangler/bin/wrangler.js'),'tail','--config',config,...env,'--format','json','--sampling-rate','0.05','--version-id',version],{stdio:['ignore','pipe','pipe'],env:{...process.env,WRANGLER_SEND_METRICS:'false',WRANGLER_WRITE_LOGS:'false',WRANGLER_LOG:'none'}});return {role,child,accumulator,failed:false,exit:false};});
 try {
  for(const entry of instances){entry.child.stdout.setEncoding('utf8');entry.child.stdout.on('data',chunk=>{try{entry.accumulator.push(chunk);}catch{entry.failed=true;entry.child.kill('SIGTERM');}});entry.child.stderr.resume();entry.child.on('error',()=>{entry.failed=true;});entry.child.on('exit',()=>{entry.exit=true;});}
  await new Promise(done=>setTimeout(done,durationMs));
 } finally {
  for(const e of instances){e.endedEarly=e.exit;if(!e.exit)e.child.kill('SIGTERM');}
  await Promise.all(instances.map(e=>e.exit ? Promise.resolve() : new Promise(done=>{const timer=setTimeout(()=>{e.failed=true;e.child.kill('SIGKILL');done();},5000);e.child.once('close',()=>{clearTimeout(timer);done();});})));
 }
 const results={};for(const e of instances){let stats;try{stats=e.accumulator.finish();}catch{e.failed=true;}if(e.failed||e.endedEarly||!stats?.events)throw Error('Tail sample incomplete');results[e.role]=stats;}
 return {durationMs,workers:results,detected:Object.values(results).some(s=>s.authorization||s.cookie||s.apiKey||s.knownSecret)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){try{if(process.argv.length!==4)throw Error();const [qualification,canaryFile]=await Promise.all([protectedJson(process.argv[2]),protectedJson(process.argv[3])]);const result=await sample({qualification,canaries:canaryFile.canaries});console.log(JSON.stringify(result));if(result.detected)process.exitCode=1;}catch{console.error('Telemetry sample incomplete or sensitive data detected.');process.exitCode=1;}}
