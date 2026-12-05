// Reduce selected Cloudflare Workers Trace Events fields in memory. Raw Event,
// Logs, Exceptions, request data and version metadata never enter the output.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

const name = /^[a-z][a-z0-9-]{0,62}$/;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const outcomes = ['ok','canceled','exception','unknown'];
const liveOutcomes = [...outcomes, 'exceededCpu', 'exceededMemory', 'scriptNotFound', 'responseStreamDisconnected'];
const maxEvents = 100000;
const count = value => Number.isSafeInteger(value) && value >= 0;
const p95 = values => values.length ? [...values].sort((a,b)=>a-b)[Math.ceil(values.length*0.95)-1] : null;
function verifyPin(pin) {
  if (!pin || typeof pin.script !== 'string' || !name.test(pin.script) || typeof pin.version !== 'string' || !uuid.test(pin.version) || !count(pin.startMs) || !count(pin.endMs) || pin.startMs >= pin.endMs || pin.endMs-pin.startMs > 3600000 || !count(pin.expectedInvocations) || pin.expectedInvocations === 0) throw Error('Invalid trace observation');
}
export function reduceWorkerTrace(events, pin) {
  verifyPin(pin);
  if (!Array.isArray(events) || events.length > maxEvents) throw Error('Invalid trace observation');
  const cpu=[], wall=[], statuses=Object.fromEntries(outcomes.map(key=>[key,0]));
  for (const event of events) {
    if (!event || event.ScriptName !== pin.script || event.ScriptVersion?.id !== pin.version || !count(event.EventTimestampMs) || event.EventTimestampMs < pin.startMs || event.EventTimestampMs >= pin.endMs || !count(event.CPUTimeMs) || !count(event.WallTimeMs) || !outcomes.includes(event.Outcome)) throw Error('Invalid trace event');
    cpu.push(event.CPUTimeMs); wall.push(event.WallTimeMs); statuses[event.Outcome]++;
  }
  return {script:pin.script,version:pin.version,startMs:pin.startMs,endMs:pin.endMs,observed:events.length,expectedInvocations:pin.expectedInvocations,countMatchesExpected:events.length===pin.expectedInvocations,cpuP95Ms:p95(cpu),wallP95Ms:p95(wall),outcomes:statuses,coverageProven:false};
}

// Wrangler Tail reports stream overload as a control event. Preserve it
// separately from Worker invocation outcomes, including when delivery resumes.
function liveTailReducer(pin) {
  verifyPin(pin);
  const statuses = Object.fromEntries(liveOutcomes.map(outcome => [outcome, 0]));
  const transport = { overload: 0, overloadStop: 0, truncatedInvocations: 0 };
  const inWindow = timestamp => count(timestamp) && timestamp >= pin.startMs && timestamp < pin.endMs;
  let observed = 0;
  let records = 0;
  function push(event) {
    if (++records > maxEvents || !event || typeof event !== 'object') throw Error('Invalid live tail event');
    const { type, message } = event.event ?? {};
    const timestamp = event.eventTimestamp;
    if (type === 'overload' || type === 'overload-stop') {
      if (typeof message !== 'string' ||
          (event.scriptName != null && event.scriptName !== pin.script) ||
          (event.scriptVersion != null && event.scriptVersion.id !== pin.version) ||
          (timestamp != null && !inWindow(timestamp))) throw Error('Invalid live tail control event');
      transport[type === 'overload' ? 'overload' : 'overloadStop']++;
      return;
    }
    if (event.scriptName !== pin.script || event.scriptVersion?.id !== pin.version ||
        !inWindow(timestamp) ||
        !liveOutcomes.includes(event.outcome) ||
        (event.truncated !== undefined && typeof event.truncated !== 'boolean')) throw Error('Invalid live tail event');
    statuses[event.outcome]++;
    observed++;
    if (event.truncated) transport.truncatedInvocations++;
  }
  function result() {
    return {
      script: pin.script, version: pin.version, startMs: pin.startMs, endMs: pin.endMs,
      expectedInvocations: pin.expectedInvocations, observed,
      countMatchesExpected: observed === pin.expectedInvocations,
      outcomes: statuses, transport, coverageProven: false,
    };
  }
  return { push, result };
}

export function reduceLiveWorkerTail(events, pin) {
  if (!Array.isArray(events)) throw Error('Invalid live tail observation');
  const reducer = liveTailReducer(pin);
  for (const event of events) reducer.push(event);
  return reducer.result();
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    if (process.argv.length !== 3) throw Error('Expected a live Tail pin');
    const reducer = liveTailReducer(JSON.parse(await readFile(process.argv[2], 'utf8')));
    const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
    for await (const line of lines) reducer.push(JSON.parse(line));
    process.stdout.write(JSON.stringify(reducer.result()) + '\n');
  } catch {
    console.error('Live Tail observation could not be reduced.');
    process.exitCode = 1;
  }
}
