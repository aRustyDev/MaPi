import { DurableObject } from 'cloudflare:workers';
import { readJSON } from '../worker/recovery-bootstrap-http.js';
const spanNames=['mapi-trace-control','mapi-custody-probe','mapi-custody-store','mapi-custody-read','mapi-custody-audit','mapi-vault-putSecret','mapi-vault-getWriterSecret','mapi-vault-advanceCustodyAudit','mapi-vault-verifyCustody'];

export class TraceReceiver extends DurableObject {
  constructor(ctx,env){super(ctx,env);ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS trace_counts (id INTEGER PRIMARY KEY CHECK(id=1), batches INTEGER NOT NULL, spans INTEGER NOT NULL, custody INTEGER NOT NULL, secret_hit INTEGER NOT NULL, auth_hit INTEGER NOT NULL, access_hit INTEGER NOT NULL, query_hit INTEGER NOT NULL); INSERT OR IGNORE INTO trace_counts VALUES (1,0,0,0,0,0,0,0); CREATE TABLE IF NOT EXISTS trace_named (id INTEGER PRIMARY KEY CHECK(id=1), named INTEGER NOT NULL); INSERT OR IGNORE INTO trace_named VALUES (1,0); CREATE TABLE IF NOT EXISTS trace_diagnostics (id INTEGER PRIMARY KEY CHECK(id=1),denied INTEGER NOT NULL,invalid INTEGER NOT NULL,last_error TEXT NOT NULL,encoding TEXT NOT NULL); INSERT OR IGNORE INTO trace_diagnostics VALUES (1,0,0,\'\',\'\'); CREATE TABLE IF NOT EXISTS trace_presence (trace_id TEXT PRIMARY KEY, spans INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS trace_coverage (trace_id TEXT NOT NULL, name TEXT NOT NULL, spans INTEGER NOT NULL, PRIMARY KEY(trace_id,name)); CREATE TABLE IF NOT EXISTS trace_shape (id INTEGER PRIMARY KEY CHECK(id=1),names INTEGER NOT NULL,hex_ids INTEGER NOT NULL,base64_ids INTEGER NOT NULL,probe_text INTEGER NOT NULL); INSERT OR IGNORE INTO trace_shape VALUES (1,0,0,0,0)');}
  record(payload){return this.ctx.storage.transactionSync(()=>{
    const serialized=JSON.stringify(payload), groups=payload.resourceSpans;
    if(!Array.isArray(groups))throw Error('Invalid trace export');
    let count=0,custody=0,named=0,names=0,hexIds=0,base64Ids=0,probeText=0;
    this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS trace_span_ids (trace_id TEXT NOT NULL, span_id TEXT NOT NULL, expected_name TEXT NOT NULL, PRIMARY KEY(trace_id,span_id)); CREATE TABLE IF NOT EXISTS trace_delivery (trace_id TEXT NOT NULL, span_id TEXT NOT NULL, lag_ms INTEGER NOT NULL, PRIMARY KEY(trace_id,span_id)); CREATE TABLE IF NOT EXISTS trace_delivery_batch (trace_id TEXT NOT NULL,span_id TEXT NOT NULL,batch INTEGER NOT NULL,PRIMARY KEY(trace_id,span_id))');
    const receivedAt=Date.now(),batch=this.ctx.storage.sql.exec('SELECT batches FROM trace_counts WHERE id=1').one().batches+1;
    for(const group of groups)for(const scope of group.scopeSpans??[])for(const span of scope.spans??[]){
      const serializedSpan=JSON.stringify(span);count++;if(/custody|putSecret|getWriterSecret|verifyCustody/i.test(serializedSpan))custody++;if(serializedSpan.includes('mapi-custody-probe'))probeText++;if(typeof span.name==='string')names++;if(span.name==='mapi-custody-probe')named++;if(typeof span.traceId==='string'&&/^[A-Za-z0-9+/]{22}==$/.test(span.traceId))base64Ids++;
      if(typeof span.traceId==='string'&&/^[a-f0-9]{32}$/i.test(span.traceId)){
        hexIds++;const traceId=span.traceId.toLowerCase(),known=spanNames.includes(span.name);this.ctx.storage.sql.exec('INSERT INTO trace_presence VALUES (?,1) ON CONFLICT(trace_id) DO UPDATE SET spans=spans+1',traceId);
        if(known)this.ctx.storage.sql.exec('INSERT INTO trace_coverage VALUES (?,?,1) ON CONFLICT(trace_id,name) DO UPDATE SET spans=spans+1',traceId,span.name);
        if(typeof span.spanId==='string'&&/^[a-f0-9]{16}$/i.test(span.spanId)){
          const spanId=span.spanId.toLowerCase();this.ctx.storage.sql.exec('INSERT OR REPLACE INTO trace_span_ids VALUES (?,?,?)',traceId,spanId,known?span.name:'other');
          if(known)this.ctx.storage.sql.exec('INSERT OR IGNORE INTO trace_delivery_batch VALUES (?,?,?)',traceId,spanId,batch);
          if(known&&typeof span.endTimeUnixNano==='string'&&/^[0-9]{16,20}$/.test(span.endTimeUnixNano)){const lag=BigInt(receivedAt)-BigInt(span.endTimeUnixNano)/1000000n;if(lag>=0n&&lag<=86400000n)this.ctx.storage.sql.exec('INSERT OR IGNORE INTO trace_delivery VALUES (?,?,?)',traceId,spanId,Number(lag));}
        }
      }
    }
    const hit=marker=>typeof marker==='string'&&marker.length>0&&serialized.includes(marker)?1:0;
    this.ctx.storage.sql.exec('UPDATE trace_counts SET batches=batches+1,spans=spans+?,custody=custody+?,secret_hit=MAX(secret_hit,?),auth_hit=MAX(auth_hit,?),access_hit=MAX(access_hit,?),query_hit=MAX(query_hit,?) WHERE id=1',count,custody,hit(this.env.CUSTODY_MARKER),hit(this.env.AUTH_MARKER),hit(this.env.ACCESS_MARKER),hit(this.env.QUERY_MARKER));
    this.ctx.storage.sql.exec('UPDATE trace_named SET named=named+? WHERE id=1',named);
    this.ctx.storage.sql.exec('UPDATE trace_shape SET names=names+?,hex_ids=hex_ids+?,base64_ids=base64_ids+?,probe_text=probe_text+? WHERE id=1',names,hexIds,base64Ids,probeText);
    return true;
  });}
  failure(kind,encoding,stage){if(!['denied','invalid'].includes(kind))throw Error('Invalid diagnostic');const safeEncoding=['gzip','identity','br',''].includes(encoding)?encoding:'other',safeStage=['parse','record','auth'].includes(stage)?stage:'other';this.ctx.storage.sql.exec(`UPDATE trace_diagnostics SET ${kind}=${kind}+1,last_error=?,encoding=? WHERE id=1`,safeStage,safeEncoding);}
  status(){return {...this.ctx.storage.sql.exec('SELECT * FROM trace_counts WHERE id=1').one(),...this.ctx.storage.sql.exec('SELECT named FROM trace_named WHERE id=1').one(),...this.ctx.storage.sql.exec('SELECT names,hex_ids,base64_ids,probe_text FROM trace_shape WHERE id=1').one(),...this.ctx.storage.sql.exec('SELECT denied,invalid,last_error,encoding FROM trace_diagnostics WHERE id=1').one()};}
  coverage(expected){if(!Array.isArray(expected)||expected.length>2*spanNames.length||expected.some(x=>!spanNames.includes(x.name)||typeof x.traceId!=='string'||!/^[a-f0-9]{32}$/i.test(x.traceId)||typeof x.spanId!=='string'||!/^[a-f0-9]{16}$/i.test(x.spanId)))throw Error('Invalid coverage request');this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS trace_span_ids (trace_id TEXT NOT NULL, span_id TEXT NOT NULL, expected_name TEXT NOT NULL, PRIMARY KEY(trace_id,span_id)); CREATE TABLE IF NOT EXISTS trace_delivery (trace_id TEXT NOT NULL, span_id TEXT NOT NULL, lag_ms INTEGER NOT NULL, PRIMARY KEY(trace_id,span_id)); CREATE TABLE IF NOT EXISTS trace_delivery_batch (trace_id TEXT NOT NULL,span_id TEXT NOT NULL,batch INTEGER NOT NULL,PRIMARY KEY(trace_id,span_id))');return expected.map(({name,traceId,spanId})=>{const row=[...this.ctx.storage.sql.exec('SELECT s.expected_name,d.lag_ms,b.batch FROM trace_span_ids s LEFT JOIN trace_delivery d ON d.trace_id=s.trace_id AND d.span_id=s.span_id LEFT JOIN trace_delivery_batch b ON b.trace_id=s.trace_id AND b.span_id=s.span_id WHERE s.trace_id=? AND s.span_id=?',traceId.toLowerCase(),spanId.toLowerCase())][0];return {name,tracePresent:[...this.ctx.storage.sql.exec('SELECT spans FROM trace_presence WHERE trace_id=?',traceId.toLowerCase())][0]?.spans??0,spanPresent:Boolean(row),named:row?.expected_name===name,deliveryLagMs:row?.expected_name===name?row.lag_ms??null:null,deliveryBatch:row?.expected_name===name?row.batch??null:null};});}
  snapshot(expected){return {status:this.status(),coverage:this.coverage(expected)};}
  async clear(){await this.ctx.storage.deleteAll();}
}

export default {async fetch(request,env){
  const path=new URL(request.url).pathname,receiver=env.TRACE_RECEIVER.getByName('capture');
  if(request.headers.get('authorization')!==`Bearer ${env.RECEIVER_TOKEN}`){if(path==='/v1/traces')await receiver.failure('denied',request.headers.get('content-encoding')||'','auth');return new Response(null,{status:403});}
  if(request.method==='GET'&&path==='/status')return Response.json(await receiver.status(),{headers:{'cache-control':'no-store'}});
  if(request.method==='POST'&&path==='/coverage'){try{return Response.json(await receiver.coverage(await readJSON(request.body,8192)),{headers:{'cache-control':'no-store'}});}catch{return new Response(null,{status:400});}}
  if(request.method==='POST'&&path==='/snapshot'){try{return Response.json(await receiver.snapshot(await readJSON(request.body,8192)),{headers:{'cache-control':'no-store'}});}catch{return new Response(null,{status:400});}}
  if(request.method==='POST'&&path==='/clear'){await receiver.clear();return Response.json({ok:true});}
  if(request.method!=='POST'||path!=='/v1/traces')return new Response(null,{status:404});
  let stage='parse';try{
    const encoding=(request.headers.get('content-encoding')||'identity').toLowerCase();
    if(!['identity','gzip'].includes(encoding))return new Response(null,{status:415});
    const body=encoding==='gzip'?request.body?.pipeThrough(new DecompressionStream('gzip')):request.body;
    const payload=await readJSON(body,2*1024*1024);stage='record';await receiver.record(payload);return Response.json({});
  }catch{await receiver.failure('invalid',request.headers.get('content-encoding')||'',stage);return new Response(null,{status:400});}
}};
