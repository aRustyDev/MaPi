import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { setTimeout } from "node:timers/promises";

async function port() { const s=createServer().listen(0,"127.0.0.1");await once(s,"listening");const p=s.address().port;await new Promise(done=>s.close(done));return p; }
const dir=await mkdtemp(resolve(tmpdir(),"mapi-recovery-epoch-guard-")), address=await port(), inspector=await port(), envFile=resolve(dir,"worker.env");
const {privateKey}=generateKeyPairSync("rsa",{modulusLength:2048,privateKeyEncoding:{type:"pkcs8",format:"pem"},publicKeyEncoding:{type:"spki",format:"pem"}});
const bootstrapKeys=generateKeyPairSync("ec",{namedCurve:"prime256v1"}),clientKeys=generateKeyPairSync("ec",{namedCurve:"prime256v1"}),replayKeys=generateKeyPairSync("ec",{namedCurve:"prime256v1"}),rpKeys=generateKeyPairSync("ec",{namedCurve:"prime256v1"});
const bootstrapPublic=JSON.stringify(bootstrapKeys.publicKey.export({format:"jwk"}));
const bootstrapPrivate=JSON.stringify(bootstrapKeys.privateKey.export({format:"jwk"}));
const master=Buffer.from(JSON.stringify({id:"master-test",pem:privateKey})).toString("base64");
await writeFile(envFile,`MAPI_MASTER_KEY=${master}\nMAPI_BOOTSTRAP_AUTHORITY_PUBLIC_JWK=${bootstrapPublic}\nMAPI_BOOTSTRAP_TEST_PRIVATE_JWK=${bootstrapPrivate}\nMAPI_BOOTSTRAP_CLIENT_PUBLIC_JWK=${JSON.stringify(clientKeys.publicKey.export({format:"jwk"}))}\nMAPI_BOOTSTRAP_REPLAY_PUBLIC_JWK=${JSON.stringify(replayKeys.publicKey.export({format:"jwk"}))}\nMAPI_BOOTSTRAP_RP_PUBLIC_JWK=${JSON.stringify(rpKeys.publicKey.export({format:"jwk"}))}\nMAPI_BOOTSTRAP_RP_TEST_PRIVATE_JWK=${JSON.stringify(rpKeys.privateKey.export({format:"jwk"}))}\nMAPI_BOOTSTRAP_CLIENT_TEST_PRIVATE_JWK=${JSON.stringify(clientKeys.privateKey.export({format:"jwk"}))}\nMAPI_BOOTSTRAP_REPLAY_TEST_PRIVATE_JWK=${JSON.stringify(replayKeys.privateKey.export({format:"jwk"}))}\n`,{mode:0o600});
const server=spawn(process.execPath,[resolve("node_modules/wrangler/bin/wrangler.js"),"dev","--local","--config","scripts/recovery-credential-inventory-test.wrangler.jsonc","--env-file",envFile,"--ip","127.0.0.1","--port",String(address),"--inspector-port",String(inspector),"--persist-to",dir],{stdio:["ignore","ignore","inherit"],env:{...process.env,WRANGLER_LOG_PATH:resolve(dir,"wrangler.log"),WRANGLER_SEND_METRICS:"false"}});
try {
  let response;
  for(let i=0;i<100;i++){if(server.exitCode!==null)throw new Error("local workerd exited");try{response=await fetch(`http://127.0.0.1:${address}/`,{signal:AbortSignal.timeout(120000)});break;}catch(error){if(error.name==="TimeoutError")throw error;await setTimeout(200);}}
  if(!response)throw new Error("local workerd did not start");
  const result=await response.json();
  if(response.status!==200)throw new Error(`guard test returned HTTP ${response.status}: ${result.error} ${result.stack}`);
  assert.equal(result.ok,true,result.error);
  console.log("Independent staging inventory rejects ambiguous retries, replay, unverified sealing and cross-project confusion.");
} finally {
  if(server.exitCode===null&&server.signalCode===null){const stopped=once(server,"exit");server.kill("SIGTERM");await stopped;}
  await rm(dir,{recursive:true,force:true});
}
