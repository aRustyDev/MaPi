import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const directory=resolve('.mapi/talos-admin-private');
async function read(path) {try{return JSON.parse(await readFile(path,'utf8'));}catch{throw Error('Invalid protected input');}}
if (process.argv.length!==3) throw Error('Provide protected ordered project fixture records');
const fixtures=await read(process.argv[2]);
const projects=Array.isArray(fixtures) ? fixtures.map(x=>x?.projectId) : null;
if (!projects || projects.length!==2 || projects.some(p=>typeof p!=='string'||!/^proj_[A-Za-z0-9_-]{1,120}$/.test(p)) || projects[0]===projects[1]) throw Error('Invalid project scope');
const owner=await read(resolve(directory,'owner.json')), talos=await read(resolve(directory,'talos.json'));
if (!owner?.MAPI_MASTER_KEY || !owner?.MAPI_TALOS_ADMIN_CONTROL_TOKEN || !talos?.TALOS_HMAC || !/^[a-f0-9]{64}$/.test(talos.TALOS_ADMIN_EVIDENCE_TOKEN ?? '')) throw Error('Invalid owner or authority secrets');
const scope=JSON.stringify(projects);
await writeFile(resolve(directory,'owner-scoped.json'),JSON.stringify({...owner,MAPI_TALOS_ADMIN_PROJECTS:scope}),{mode:0o600,flag:'wx'});
await writeFile(resolve(directory,'talos-scoped.json'),JSON.stringify({...talos,TALOS_ADMIN_FENCE_PROJECTS:scope}),{mode:0o600,flag:'wx'});
await writeFile(resolve(directory,'evaluator-scoped.json'),JSON.stringify({MAPI_TALOS_ADMIN_PROJECTS:scope}),{mode:0o600,flag:'wx'});
console.log('Created reviewed private scope files.');
