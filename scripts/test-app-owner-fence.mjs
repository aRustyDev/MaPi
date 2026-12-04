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
const dir=await mkdtemp(resolve(tmpdir(),"mapi-app-owner-fence-")), address=await port(), inspector=await port(), envFile=resolve(dir,"worker.env");
const {privateKey}=generateKeyPairSync("rsa",{modulusLength:2048,privateKeyEncoding:{type:"pkcs8",format:"pem"},publicKeyEncoding:{type:"spki",format:"pem"}});
const master=Buffer.from(JSON.stringify({id:"master-test",pem:privateKey})).toString("base64");
await writeFile(envFile,`MAPI_MASTER_KEY=${master}\n${process.env.MAPI_TEST_HYDRA === "1" ? "MAPI_HYDRA_ENABLED=1\nMAPI_OPERATOR_TOKEN=test-operator\nMAPI_RELOCATION_ENABLED=1\nMAPI_FENCE_WRITERS_DRAINED=1\nMAPI_RELOCATION_CONTROL_TOKEN=test-control\n" : ""}`,{mode:0o600});
const server=spawn(process.execPath,[resolve("node_modules/wrangler/bin/wrangler.js"),"dev","--local","--config","scripts/app-owner-fence-test.wrangler.jsonc","--env-file",envFile,"--ip","127.0.0.1","--port",String(address),"--inspector-port",String(inspector),"--persist-to",dir],{stdio:["ignore","ignore","inherit"],env:{...process.env,WRANGLER_LOG_PATH:resolve(dir,"wrangler.log"),WRANGLER_SEND_METRICS:"false"}});
try {
  let response;
  for(let i=0;i<100;i++){if(server.exitCode!==null)throw new Error("local workerd exited");try{response=await fetch(`http://127.0.0.1:${address}/`,{signal:AbortSignal.timeout(120000)});break;}catch(error){if(error.name==="TimeoutError")throw error;await setTimeout(200);}}
  if(!response)throw new Error("local workerd did not start");
  if(response.status!==200)throw new Error(`guard test returned HTTP ${response.status}: ${await response.text()}`);
  const result=await response.json();assert.equal(result.ok,true,result.error);
  console.log("Real application Go mutations reject stale and frozen owner routes.");
} finally {
  if(server.exitCode===null&&server.signalCode===null){const stopped=once(server,"exit");server.kill("SIGTERM");await stopped;}
  await rm(dir,{recursive:true,force:true});
}
