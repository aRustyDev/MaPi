// Fixed labels only; error text and request data never reach the sink.
export function emitDiagnostic(sink,phase,status) { try { sink?.({phase,status}); } catch {} }
export function capacityStatus(status) { return status===200?'ok':status===401?'unauthenticated':status===403?'denied':status>=500 && status<=599?'unavailable':'unexpected'; }
export async function observedSession(operation,signal,sink) {
  let status;
  try { status=await operation(); }
  catch { emitDiagnostic(sink,'session',signal.aborted?'aborted':'failed'); throw Error('Private capacity traffic failed'); }
  if(status!==200) emitDiagnostic(sink,'session',capacityStatus(status));
  return {status:status===200?'active':status===401?'unauthenticated':'unavailable'};
}
