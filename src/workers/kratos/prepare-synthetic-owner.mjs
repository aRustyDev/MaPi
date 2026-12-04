// Generate a private config only; this script never contacts Cloudflare.
import { mkdir, writeFile } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';
const [directory,hyperdrive,network]=process.argv.slice(2);
if(process.argv.length!==5 || !isAbsolute(directory||'') || !/^[0-9a-f]{32}$/i.test(hyperdrive||'') || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(network||'')) throw Error('usage: node prepare-synthetic-owner.mjs <absolute-new-directory> <hyperdrive-id> <network-uuid>');
await mkdir(directory,{recursive:false,mode:0o700});
const config={name:'mapi-kratos-identity-owner-candidate',main:resolve('src/workers/kratos/identity-owner-service.mjs'),compatibility_date:'2026-11-25',compatibility_flags:['nodejs_compat'],workers_dev:false,preview_urls:false,hyperdrive:[{binding:'KRATOS_POSTGRES',id:hyperdrive}],vars:{OWNER_ORGANIZATION:'org-mapi-synthetic-143',OWNER_DATABASE:'kratos-staging-synthetic-143',OWNER_NETWORK:network}};
await writeFile(resolve(directory,'owner.json'),JSON.stringify(config,null,2)+'\n',{flag:'wx',mode:0o600});
