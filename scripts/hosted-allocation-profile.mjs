// Only profile the explicitly named disposable recovery fixture and object.
import { gzipSync } from 'node:zlib';
const fixtureName=/^mapi-recovery-proof-[a-f0-9]{16}$/;
const accountIdPattern=/^[a-f0-9]{32}$/,actorIdPattern=/^[a-f0-9]{64}$/;

export async function hostedProfileNamespace({accountId,workerName,className,token,fetcher=fetch}) {
  if(!accountIdPattern.test(accountId)||!fixtureName.test(workerName)||!['ProofOwner','ProofController'].includes(className)||!token)throw Error('invalid disposable profiling target');
  for(let page=1;page<=10;page++){
    const response=await fetcher(`https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/durable_objects/namespaces?page=${page}&per_page=1000`,{headers:{authorization:`Bearer ${token}`},signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error(`namespace query HTTP ${response.status}`);
    const body=await response.json();if(body.success!==true||!Array.isArray(body.result))throw Error('invalid namespace response');
    const matches=body.result.filter(item=>item.script===workerName&&item.class===className&&accountIdPattern.test(item.id??''));
    if(matches.length>1)throw Error('ambiguous disposable namespace');
    if(matches.length===1)return matches[0].id;
    if(page>=(body.result_info?.total_pages??1))break;
  }
  throw Error('disposable namespace not found');
}

export async function captureHostedAllocationProfile({accountId,workerName,namespaceId,actorId,token,fetcher=fetch,durationMs=15000}) {
  if(!accountIdPattern.test(accountId)||!fixtureName.test(workerName)||!accountIdPattern.test(namespaceId)||!actorIdPattern.test(actorId)||!token||!Number.isInteger(durationMs)||durationMs<1000||durationMs>50000)throw Error('invalid disposable profiling target');
  const startedAt=Date.now();
  const response=await fetcher(`https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/workers/${workerName}/versions/latest-deployed/profile`,{method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify({duration_ms:durationMs,profile_type:'heap',namespace_id:namespaceId,actor_id:actorId}),signal:AbortSignal.timeout(durationMs+30000)});
  if(!response.ok){
    let category='unclassified',codes=[];
    try{const body=await response.json(),errors=Array.isArray(body.errors)?body.errors:[];codes=errors.map(error=>error.code).filter(Number.isSafeInteger).slice(0,4);const messages=errors.map(error=>String(error.message??'').toLowerCase()).join(' ');if(messages.includes('no recent executions'))category='no-recent-executions';else if(messages.includes('no loaded isolate'))category='no-loaded-isolate';else if(messages.includes('profiling is unavailable'))category='profiling-unavailable';else if(messages.includes('does not support runtime profiling'))category='unsupported';else if(messages.includes('could not start profiling'))category='start-failed';}catch{}
    return {ok:false,status:response.status,category,codes,startedAt,endedAt:Date.now()};
  }
  const size=Number(response.headers.get('content-length'));if(Number.isFinite(size)&&size>10000000)throw Error('profile exceeds capture limit');
  let bytes=Buffer.from(await response.arrayBuffer());if(bytes.length<2||bytes.length>10000000)throw Error('invalid allocation profile size');
  const encoding=(response.headers.get('content-encoding')??'').toLowerCase(),type=(response.headers.get('content-type')??'').toLowerCase();
  const format=bytes[0]===0x1f&&bytes[1]===0x8b?'gzip':bytes[0]===0x0a?'protobuf-candidate':bytes[0]===0x7b?'json':bytes[0]===0x3c?'html':'other';
  if(format==='protobuf-candidate'&&encoding.includes('gzip'))bytes=gzipSync(bytes);
  else if(format!=='gzip')return {ok:false,status:response.status,category:'unexpected-format',codes:[],format,size:bytes.length,contentType:type.startsWith('application/json')?'json':type.startsWith('application/octet-stream')?'binary':type?'other':'missing',contentEncoding:encoding.includes('gzip')?'gzip':encoding?'other':'missing',startedAt,endedAt:Date.now()};
  return {ok:true,bytes,format,startedAt,endedAt:Date.now()};
}
