import {generateKeyPairSync,randomBytes} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const directory=resolve('.mapi/talos-admin-private');
await mkdir(resolve('.mapi'),{recursive:true,mode:0o700});
await mkdir(directory,{mode:0o700}); // Never overwrite a partially prepared profile.
const {privateKey}=generateKeyPairSync('rsa',{modulusLength:4096,privateKeyEncoding:{type:'pkcs1',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
const token=()=>randomBytes(32).toString('base64url');
const phase1=token(), owner={MAPI_MASTER_KEY:Buffer.from(JSON.stringify({id:'talos-admin-private.pem',pem:privateKey})).toString('base64'),MAPI_OPERATOR_TOKEN:token(),MAPI_PHASE1_CONTROL_TOKEN:phase1,MAPI_TALOS_ADMIN_CONTROL_TOKEN:token()};
const bootstrap={MAPI_OPERATOR_TOKEN:token(),MAPI_PHASE1_CONTROL_TOKEN:phase1};
const talos={TALOS_HMAC:token(),TALOS_ADMIN_EVIDENCE_TOKEN:randomBytes(32).toString('hex')};
for (const [name,value] of [['owner',owner],['bootstrap',bootstrap],['talos',talos]]) await writeFile(resolve(directory,`${name}.json`),JSON.stringify(value),{mode:0o600,flag:'wx'});
console.log('Created private Talos Admin secrets; retain them across redeployments.');
