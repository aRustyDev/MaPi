// Node-side traffic for the two reviewed HTTPS loopback relays only.
import {request} from 'node:https';
import {stageALane} from './stage-a-lanes.mjs';
const origins=[stageALane('primary').scope.origin,stageALane('secondary').scope.origin];
const validHandle=value=>typeof value==='string' && /^[0-9a-f]{64}$/.test(value);
const unavailable=()=>new Error('Synthetic HTTPS request failed');
export async function contextSessionHandle(context,origin) {
  if(!origins.includes(origin))throw unavailable();
  try {const cookies=await context.cookies(origin), handles=cookies.filter(c=>c.name==='__Host-mapi_session');
    if(handles.length!==1 || !validHandle(handles[0].value))throw unavailable();
    return handles[0].value;
  } catch {throw unavailable();}
}
export function syntheticHTTPS({origin,operation,handle,signal}) {
  if(!origins.includes(origin) || !['session','logout','foreignLogout'].includes(operation) || !validHandle(handle)) throw unavailable();
  const url=new URL(origin), isSession=operation==='session';
  const headers={host:url.host,cookie:'__Host-mapi_session='+handle};
  if(!isSession)headers.origin=operation==='foreignLogout'?'https://foreign.invalid':origin;
  return new Promise((resolve,reject)=>{
    if(signal?.aborted){reject(unavailable());return;}
    const deadline=AbortSignal.timeout(15000);
    const boundedSignal=signal ? AbortSignal.any([signal,deadline]) : deadline;
    const req=request({hostname:'127.0.0.1',port:Number(url.port),servername:url.hostname,path:isSession?'/app/session':'/app/logout',method:isSession?'GET':'POST',headers,rejectUnauthorized:false,signal:boundedSignal},res=>{
      const status=res.statusCode;res.resume();res.on('end',()=>resolve(status));res.on('error',()=>reject(unavailable()));res.on('aborted',()=>reject(unavailable()));
    });
    req.setTimeout(15000,()=>req.destroy());req.on('error',()=>reject(unavailable()));req.end();
  });
}
