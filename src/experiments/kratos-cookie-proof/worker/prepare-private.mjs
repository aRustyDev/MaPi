// Offline-only package from a separately reviewed local cookie build.
import {createHash} from 'node:crypto';
import {lstat,mkdir,readFile,writeFile} from 'node:fs/promises';
import {isAbsolute,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {operatorScopeFields,sameOperatorScope} from '../../../workers/kratos/operator/scope.mjs';
const files=['worker.mjs','wasm_exec.js','cookie.wasm'];
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const fail=()=>new Error('Private cookie package rejected');
export async function preparePrivateCookie({build,output,pin}) {
  if(!isAbsolute(build||'') || !isAbsolute(output||'') || resolve(build)===resolve(output) || pin?.confirmation!=='private-kratos-cookie-digest-227' ||
     pin.kratos!=='9d7085948039ffb8960160d4979f71527b5cf4d5' || typeof pin.account!=='string' || !/^[a-f0-9]{32}$/.test(pin.account) ||
     !pin.scope || Object.keys(pin.scope).length!==operatorScopeFields.length || !operatorScopeFields.every(k=>Object.hasOwn(pin.scope,k)) || !sameOperatorScope(pin.scope,pin.scope) ||
     !pin.sha256 || Object.keys(pin.sha256).length!==files.length || files.some(file=>!/^[a-f0-9]{64}$/.test(pin.sha256[file]||'')))throw fail();
  const data={};
  for(const file of files){const path=join(build,file),stat=await lstat(path);if(!stat.isFile() || stat.isSymbolicLink() || stat.size<1 || stat.size>55*1024*1024)throw fail();data[file]=await readFile(path);if(sha(data[file])!==pin.sha256[file])throw fail();}
  const source=await readFile(fileURLToPath(new URL('./worker.mjs',import.meta.url)));if(!data['worker.mjs'].equals(source))throw fail();
  if(!data['cookie.wasm'].subarray(0,8).equals(Buffer.from([0,97,115,109,1,0,0,0])))throw fail();
  const name='mapi-kratos-staging-cookie-digest-227';
  const config={account_id:pin.account,name,main:'./worker.mjs',compatibility_date:'2026-11-25',workers_dev:false,preview_urls:false,secrets:{required:['KRATOS_COOKIE_KEYS']},vars:{KRATOS_COOKIE_NAME:'ory_kratos_session',KRATOS_COOKIE_PROFILE:'stage-nonpersistent-v1',COOKIE_SCOPE:pin.scope}};
  await mkdir(output,{mode:0o700});
  for(const [file,bytes] of Object.entries(data))await writeFile(join(output,file),bytes,{mode:0o600,flag:'wx'});
  const configBytes=Buffer.from(JSON.stringify(config,null,2)+'\n');await writeFile(join(output,'wrangler.json'),configBytes,{mode:0o600,flag:'wx'});
  const manifest={version:1,name,expectedKratos:pin.kratos,files:Object.fromEntries(Object.entries(data).map(([name,bytes])=>[name,{sha256:sha(bytes),bytes:bytes.length}])),configSha256:sha(configBytes)};
  await writeFile(join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{mode:0o600,flag:'wx'});
  return manifest;
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try {if(process.argv.length!==5)throw fail();const [build,output,pinPath]=process.argv.slice(2);if(!isAbsolute(pinPath))throw fail();const stat=await lstat(pinPath);if(!stat.isFile() || stat.isSymbolicLink() || stat.size>16384 || (stat.mode&0o077)!==0 || (process.getuid && stat.uid!==process.getuid()))throw fail();await preparePrivateCookie({build,output,pin:JSON.parse(await readFile(pinPath,'utf8'))});console.log('Private cookie package prepared.');}catch{console.error('Private cookie package rejected.');process.exitCode=1;}
}
