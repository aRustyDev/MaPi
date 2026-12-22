// Offline local reduction. No hosted authorization path. The original runner
// exit is evidence supplied by the supervisor, not reconstructed from a label.
import { isDeepStrictEqual as equal } from 'node:util';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { reviewSeries } from './decision-series.mjs';

const steps = [
  ['admin','issue','ack-suppressed'], ['admin','retry','settled'],
  ['authority','validate','allowed'], ['authority','validate','revoked'],
  ['jobs','audit','notification-suppressed'], ['recovery','restart','interrupted'],
  ['recovery','owner','reconstructed'], ['authority','validate','revoked-after-restart'],
  ['authority','neighbor','allowed'], ['jobs','readback','caught-up'],
];

export function validRecovery(probe) {
  if (!probe || !Array.isArray(probe.spans) || probe.spans.length !== steps.length ||
      typeof probe.trace !== 'string' || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(probe.trace)) return false;
  const {trace, spans, ...metrics} = probe;
  return equal(metrics, {replayedCommands:1, newAudits:2, falseAllows:0, pendingLocalReadback:0, hostedRelay:false}) &&
    steps.every(([role, operation, outcome], i) => {
      const elapsedMs = spans[i]?.elapsedMs;
      return Number.isFinite(elapsedMs) && elapsedMs >= 0 &&
        equal(spans[i], {role, operation, outcome, sequence:i + 1, elapsedMs});
    });
}

export function localQualification({samples, pin, events, codes}) {
  const result = reviewSeries(samples, pin, events);
  const seen = new Set(Object.values(events).map(rows => rows[0].trace));
  const windows = result.windows.map(w => {
    const row = samples[w.name], op = row.load.operations.verify;
    const code = codes[w.name];
    if (![0,1].includes(code)) throw Error('Missing strict exit');
    const lifetime = w.consistent && w.lifetime === 'same-instance';
    const traffic = row.load.offerWindowMs === row.load.durationMs && row.load.interrupted === false &&
      op.offered === row.load.durationMs / 10 && op.achieved === op.offered && op.retries === 0 &&
      op.successfulLatency?.count === op.achieved && equal(op.failures,{}) &&
      w.accounted && equal(row.statuses,{200:op.offered}) &&
      equal(row.attempts, row.successful) && equal(row.successful,[op.offered * 7 / 10,op.offered * 3 / 10]);
    const pair = equal(row.readback, {stable:true, owners:2, alarmsAbsent:true, auditRows:[7006,3006],pages:[28,12]});
    const recovered = validRecovery(row.restartProbe) && !seen.has(row.restartProbe.trace);
    if (recovered) seen.add(row.restartProbe.trace);
    const m = row.matrix;
    const admission = m.projects === 2 && m.authorityEvidence?.projects === 2 &&
      equal(m.measuredStores,['mapi-owners','mapi-registry','talos-projects','keto-graphs']) &&
      m.allowed === 2 && m.deniedBeforeRevoke === 12 &&
      m.freshDeniedAfterRevoke === 8 && m.heldDeniedAfterRevoke === 2 && m.injectedDependencyFailures === 4 &&
      m.rejectedHandlerStarts === 0 && m.rejectedSQLiteChanges === 0 && m.rejectedAuditEvents === 0 &&
      m.authorityEvidence?.bootAndSchemaStable === true && m.authorityEvidence.alarmScheduledStable === true &&
      m.authorityEvidence.rejectedSQLiteChanges === 0;
    const authorization = w.exact && w.consistent && w.durable && w.recovered && pair && recovered && admission;
    const exitMatches = code === (w.strict ? 0 : 1);
    return {name:w.name, code, exitMatches, lifetime, authorization, traffic, recovered,
      diagnostic:w.proposed, localPass:w.proposed && authorization && traffic && exitMatches};
  });
  return {windows, totals: result.totals, localPass:windows.every(w => w.localPass), hostedQualified:false};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const verdict = localQualification(JSON.parse(readFileSync(process.argv[2])));
    console.log(JSON.stringify(verdict,null,2));
    if (!verdict.localPass) process.exitCode = 1;
  } catch {
    console.error('Invalid or incomplete local qualification evidence');
    process.exitCode = 1;
  }
}
