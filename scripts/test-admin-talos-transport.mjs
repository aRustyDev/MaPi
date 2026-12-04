import assert from "node:assert/strict";
import { armTransportLoss } from "../src/experiments/talos-poc/transport-loss.mjs";
import { generateKeyPairSync, randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { setTimeout } from "node:timers/promises";

function post(url, headers, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const req = request(url, { method: "POST", headers, agent: false, signal: AbortSignal.timeout(timeout) }, res => {
      const chunks = []; let size = 0;
      res.on("data", chunk => { size += chunk.length; if (size > 8192) res.destroy(); else chunks.push(chunk); });
      res.on("error", reject);
      res.on("end", () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString() }));
    });
    req.on("error", reject); req.end("{}");
  });
}
async function port() { const s=createServer().listen(0,"127.0.0.1");await once(s,"listening");const p=s.address().port;await new Promise(done=>s.close(done));return p; }
const dir=await mkdtemp(resolve(tmpdir(),"mapi-admin-talos-replay-")), address=await port(), inspector=await port(), envFile=resolve(dir,"worker.env");
const {privateKey}=generateKeyPairSync("rsa",{modulusLength:2048,privateKeyEncoding:{type:"pkcs8",format:"pem"},publicKeyEncoding:{type:"spki",format:"pem"}});
const token=randomBytes(32).toString("hex");
const master=Buffer.from(JSON.stringify({id:"master-test",pem:privateKey})).toString("base64");
await writeFile(envFile,`MAPI_MASTER_KEY=${master}\nTALOS_HMAC=${randomBytes(32).toString("hex")}\nLOSS_FIXTURE_TOKEN=${token}\n`,{mode:0o600});
const server=spawn(process.execPath,[resolve("node_modules/wrangler/bin/wrangler.js"),"dev","--local","--config","scripts/admin-talos-transport-test.wrangler.jsonc","--env-file",envFile,"--ip","127.0.0.1","--port",String(address),"--inspector-port",String(inspector),"--persist-to",dir],{stdio:["ignore","ignore","inherit"],env:{...process.env,WRANGLER_LOG_PATH:resolve(dir,"wrangler.log"),WRANGLER_SEND_METRICS:"false"}});
try {
  const base=`http://127.0.0.1:${address}`;
  let response;
  for(let i=0;i<100;i++){if(server.exitCode!==null)throw new Error("local workerd exited");try{response=await post(`${base}/setup`,{"x-fixture-token":token},120000);break;}catch(error){if(error.name==="TimeoutError")throw error;await setTimeout(200);}}
  assert.equal(response?.status,204,"fixture setup failed");
  const loss=await armTransportLoss({target:`${base}/issue`,expectedStatus:201});
  try {
    let dropped = false;
    try { await post(loss.url,{"x-loss-gate":loss.gate,"x-fixture-token":token}); } catch { dropped = true; }
    assert.deepEqual(await Promise.race([loss.outcome, setTimeout(30000, undefined, { ref: false }).then(() => { throw Error("Loss outcome timed out"); })]),{state:"dropped",status:201});
    assert.equal(dropped,true);
    const replay=await post(`${base}/issue`,{"x-fixture-token":token});
    assert.equal(replay.status,201);
    const result=JSON.parse(replay.body);
    assert.equal(result.hasSecret,false);
    assert.ok(result.keyId && result.location);
    console.log("Real Nextgen Admin session and Talos issue recovered after local socket loss.");
  } finally { await loss.close(); }

} finally {
  if(server.exitCode===null&&server.signalCode===null){const stopped=once(server,"exit");server.kill("SIGTERM");await stopped;}
  await rm(dir,{recursive:true,force:true});
}
