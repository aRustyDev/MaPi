// Offline-only packaging of independently reviewed staging engine artifacts.
import {createHash} from 'node:crypto';
import {lstat,readFile,mkdir,writeFile} from 'node:fs/promises';
import {isAbsolute,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const files=['worker.mjs','runtime.mjs','telemetry.mjs','sql.js','wasm_exec.js','kratos.wasm','kratos.memory.txt','identity.schema.txt'];
const localFiles=['fault-engine-local.mjs','browser-adapter.mjs','session-authority.mjs'];
const digest=b=>createHash('sha256').update(b).digest('hex');
const failed=()=>new Error('Fault engine package rejected');
const hex32=/^[a-f0-9]{32}$/,hex64=/^[a-f0-9]{64}$/;
export async function prepareFaultEngine({source,output,pin}) {
  if(!isAbsolute(source||'') || !isAbsolute(output||'') || resolve(source)===resolve(output) ||
     pin?.confirmation!=='disposable-kratos-fault-engine-227' || !/^[a-f0-9]{24}$/.test(pin.run||'') ||
     !hex32.test(pin.account||'') || !hex32.test(pin.hyperdrive||'') || /^0+$/.test(pin.hyperdrive) ||
     !Array.isArray(pin.protectedHyperdrives) || pin.protectedHyperdrives.length!==2 ||
     pin.protectedHyperdrives.some(x=>!hex32.test(x) || /^0+$/.test(x)) || new Set([pin.hyperdrive,...pin.protectedHyperdrives]).size!==3 ||
     !/^mapi-kratos-[a-z0-9-]{1,40}-verifier$/.test(pin.verifier||'') ||
     !hex64.test(pin.engineConfigSha256||'') || !pin.artifacts || files.some(file=>!hex64.test(pin.artifacts[file]||'')) || Object.keys(pin.artifacts).length!==files.length)throw failed();
  const data={};
  for(const file of files) {
    const path=join(source,file),stat=await lstat(path);
    if(!stat.isFile() || stat.isSymbolicLink() || stat.size>60*1024*1024)throw failed();
    data[file]=await readFile(path);if(digest(data[file])!==pin.artifacts[file])throw failed();
  }
  const enginePath=join(source,'engine.json'),engineStat=await lstat(enginePath);
  if(!engineStat.isFile() || engineStat.isSymbolicLink() || engineStat.size>16384)throw failed();
  const original=await readFile(enginePath);if(digest(original)!==pin.engineConfigSha256)throw failed();
  let config;try{config=JSON.parse(original);}catch{throw failed();}
  const keys=['account_id','compatibility_date','workers_dev','preview_urls','observability','name','main','rules','hyperdrive','services','vars'];
  if(Object.keys(config).some(k=>!keys.includes(k)) || config.account_id!==pin.account || config.main!=='./worker.mjs' ||
     config.workers_dev!==false || config.preview_urls!==false || config.vars?.KRATOS_PUBLIC_URL!=='http://127.0.0.1:8788' ||
     config.vars?.KRATOS_UI_URL!=='http://127.0.0.1:8788' || config.vars?.KRATOS_ENABLED!=='true' || config.vars?.KRATOS_FIXTURE!=='false' ||
     Object.keys(config.vars||{}).some(k=>!['KRATOS_PUBLIC_URL','KRATOS_UI_URL','KRATOS_ENABLED','KRATOS_FIXTURE','KRATOS_TIMINGS'].includes(k)) ||
     !Array.isArray(config.hyperdrive) || config.hyperdrive.length!==1 || config.hyperdrive[0].binding!=='KRATOS_POSTGRES' ||
     !pin.protectedHyperdrives.includes(config.hyperdrive[0].id) || !Array.isArray(config.services) || config.services.length!==1 ||
     config.services[0].binding!=='KRATOS_VERIFIER' || config.services[0].service!==pin.verifier)throw failed();
  const engineName='mapi-kratos-fault-'+pin.run;
  const engine={...config,name:engineName,hyperdrive:[{binding:'KRATOS_POSTGRES',id:pin.hyperdrive}]};
  const local={name:'mapi-kratos-fault-local-'+pin.run,main:'./fault-engine-local.mjs',compatibility_date:'2026-11-25',workers_dev:false,preview_urls:false,dev:{ip:'127.0.0.1',port:18882},vars:{PROJECT:'proj_fault_'+pin.run,ORIGIN:'https://localhost:18478'},services:[{binding:'ENGINE',service:engineName,remote:true}],durable_objects:{bindings:[{name:'BROWSER',class_name:'OutageBrowser'},{name:'SESSIONS',class_name:'SessionStore'}]},migrations:[{tag:'v1',new_sqlite_classes:['OutageBrowser','SessionStore']}]};
  const root=fileURLToPath(new URL('.',import.meta.url));
  for(const file of localFiles)data[file]=await readFile(join(root,file));
  // telemetry.mjs is already reviewed as an engine artifact; it is also used
  // by the local SessionAuthority and must remain the exact same module.
  await mkdir(output,{mode:0o700});
  for(const [file,contents] of Object.entries(data))await writeFile(join(output,file),contents,{mode:0o600,flag:'wx'});
  const sha256=Object.fromEntries(Object.entries(data).map(([name,bytes])=>[name,digest(bytes)]));
  for(const [name,value] of [['engine.json',engine],['local.json',local]]){const bytes=Buffer.from(JSON.stringify(value,null,2)+'\n');await writeFile(join(output,name),bytes,{mode:0o600,flag:'wx'});sha256[name]=digest(bytes);}
  await writeFile(join(output,'fault-manifest.json'),JSON.stringify({version:1,engine:engineName,sourceEngineConfigSha256:pin.engineConfigSha256,sha256},null,2)+'\n',{mode:0o600,flag:'wx'});
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{if(process.argv.length!==5)throw failed();const [source,output,pinPath]=process.argv.slice(2);const info=await lstat(pinPath);if(!isAbsolute(pinPath)||!info.isFile()||info.isSymbolicLink()||(info.mode&0o077)!==0||(process.getuid && info.uid!==process.getuid())||info.size>16384)throw failed();await prepareFaultEngine({source,output,pin:JSON.parse(await readFile(pinPath,'utf8'))});console.log('Private fault engine package prepared.');}catch{console.error('Private fault engine package rejected.');process.exitCode=1;}
}
