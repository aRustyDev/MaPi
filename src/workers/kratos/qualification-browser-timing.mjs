// Streaming reduction of version-pinned private Tail events. No raw logs,
// requests, credentials, IDs or exception text are retained or returned.
const name=/^[a-z][a-z0-9-]{0,62}$/;
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const number=n=>Number.isSafeInteger(n) && n>=0;
const fail=()=>{throw Error('Invalid browser timing observation');};
const keys=['boundary','count','duration_ms','event','failed','observed','rejected','supported'];
const boundaries=[13,14,15,16];
function record(value) {
  if(!value || typeof value!=='object' || Array.isArray(value) || Object.keys(value).length!==keys.length || !keys.every(k=>Object.hasOwn(value,k)) ||
     value.event!=='mapi.kratos.timing.v1' || !boundaries.includes(value.boundary) || value.supported!==1 ||
     ![0,1].includes(value.observed) || ![0,1].includes(value.count) || value.observed!==value.count ||
     ![0,1].includes(value.failed) || ![0,1].includes(value.rejected) || value.failed+value.rejected>value.count ||
     typeof value.duration_ms!=='number' || !Number.isFinite(value.duration_ms) || value.duration_ms<0 || value.duration_ms>=120000 ||
     (!value.count && value.duration_ms!==0))fail();
  return value;
}
export function createBrowserTimingReducer(pin) {
  if(!pin || typeof pin.script!=='string' || typeof pin.version!=='string' || !name.test(pin.script) || !uuid.test(pin.version) || !number(pin.startMs) || !number(pin.endMs) || pin.startMs>=pin.endMs || pin.endMs-pin.startMs>3600000)fail();
  const target={script:pin.script,version:pin.version,startMs:pin.startMs,endMs:pin.endMs};
  const totals=Object.fromEntries(boundaries.map(id=>[id,{count:0,failed:0,rejected:0,durationMs:0}]));
  const summary={events:0,proofEvents:0,noTimingEvents:0,stockOnlyEvents:0,proofOnly:0,fallback:0,denied:0,unavailable:0,proofUnobserved:0};
  let invalid=false;
  function ingest(event) {
      if(summary.events>=100000 || !event || typeof event!=='object' || event.scriptName!==target.script || event.scriptVersion?.id!==target.version ||
         !number(event.eventTimestamp) || event.eventTimestamp<target.startMs || event.eventTimestamp>=target.endMs || (event.truncated!==undefined && event.truncated!==false) || !Array.isArray(event.logs) || event.logs.length>128)fail();
      const rows=[];
      for(const log of event.logs) {
        if(!log || !Array.isArray(log.message) || log.message.length>8)fail();
        for(const message of log.message) {
          if(typeof message!=='string' || message.length>8192)fail();
          let value;try{value=JSON.parse(message);}catch{if(message.includes('mapi.kratos.timing.v1'))fail();continue;}
          if(value?.event==='mapi.kratos.timing.v1')rows.push(record(value));
        }
      }
      if(rows.length===0){summary.events++;summary.noTimingEvents++;return;}
      // A Tail event with multiple/interleaved authentication observations is
      // deliberately rejected; this reducer does not guess associations.
      if(rows.length===2 && rows[0].boundary===13 && rows[1].boundary===14){
        if(rows[1].count && (!rows[0].count || rows[0].failed || rows[0].rejected))fail();
        summary.events++;summary.stockOnlyEvents++;return;
      }
      if(rows.length!==4 || rows.some((row,index)=>row.boundary!==boundaries[index]))fail();
      const [lookup,fence,proof,stock]=rows;
      if((proof.count && (!lookup.count || lookup.failed || lookup.rejected)) ||
         (stock.count && (!proof.count || proof.failed || proof.rejected)) ||
         (fence.count && (!lookup.count || lookup.failed || lookup.rejected || !proof.count || proof.failed || proof.rejected || (stock.count && (stock.failed || stock.rejected)))) ||
         (!proof.count && (stock.count || fence.count || (lookup.count && !lookup.failed && !lookup.rejected))) ||
         (proof.count && !proof.failed && !proof.rejected && !stock.count && !fence.count))fail();
      const category=!proof.count?'proofUnobserved':proof.failed?'unavailable':proof.rejected?'denied':stock.count?'fallback':'proofOnly';
      for(const row of rows){const item=totals[row.boundary];item.count+=row.count;item.failed+=row.failed;item.rejected+=row.rejected;item.durationMs+=row.duration_ms;}
      summary.events++;summary.proofEvents++;summary[category]++;
  }
  return {
    push(event){if(invalid)fail();try{ingest(event);}catch{invalid=true;fail();}},
    result(){if(invalid || !totals[15].count)fail();return {...target,...summary,boundaries:Object.fromEntries(boundaries.map(id=>[id,{...totals[id]}])),coverageProven:false};},
  };
}
