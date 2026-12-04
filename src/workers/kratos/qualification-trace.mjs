// Reduce selected Cloudflare Workers Trace Events fields in memory. Raw Event,
// Logs, Exceptions, request data and version metadata never enter the output.
const name = /^[a-z][a-z0-9-]{0,62}$/;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const outcomes = ['ok','canceled','exception','unknown'];
const count = value => Number.isSafeInteger(value) && value >= 0;
const p95 = values => values.length ? [...values].sort((a,b)=>a-b)[Math.ceil(values.length*0.95)-1] : null;
export function reduceWorkerTrace(events, pin) {
  if (!Array.isArray(events) || events.length > 100000 || !pin || !name.test(pin.script ?? '') || !uuid.test(pin.version ?? '') || !count(pin.startMs) || !count(pin.endMs) || pin.startMs >= pin.endMs || pin.endMs-pin.startMs > 3600000 || !count(pin.expectedInvocations) || pin.expectedInvocations === 0) throw Error('Invalid trace observation');
  const cpu=[], wall=[], statuses=Object.fromEntries(outcomes.map(key=>[key,0]));
  for (const event of events) {
    if (!event || event.ScriptName !== pin.script || event.ScriptVersion?.id !== pin.version || !count(event.EventTimestampMs) || event.EventTimestampMs < pin.startMs || event.EventTimestampMs >= pin.endMs || !count(event.CPUTimeMs) || !count(event.WallTimeMs) || !outcomes.includes(event.Outcome)) throw Error('Invalid trace event');
    cpu.push(event.CPUTimeMs); wall.push(event.WallTimeMs); statuses[event.Outcome]++;
  }
  return {script:pin.script,version:pin.version,startMs:pin.startMs,endMs:pin.endMs,observed:events.length,expectedInvocations:pin.expectedInvocations,countMatchesExpected:events.length===pin.expectedInvocations,cpuP95Ms:p95(cpu),wallP95Ms:p95(wall),outcomes:statuses,coverageProven:false};
}
