#!/usr/bin/env node
// The trusted private fixture provides target-specific provisioning and observations.
import { verifyDeploymentPin } from './talos-deployment-pin.mjs';
import { performance } from 'node:perf_hooks';
import { writeFile, lstat } from 'node:fs/promises';
import { openSync, createWriteStream, realpathSync } from 'node:fs';
import { resolve, dirname, basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const fail = message => { throw Error(message); };
const failureReasons = new WeakMap();

function loadFailure(reason, priorFailure) {
  const reasons = [...(failureReasons.get(priorFailure) ?? []), reason];
  const error = Error(`Load run failed [${reasons.join(', ')}].`);
  failureReasons.set(error, reasons);
  return error;
}

export function formatLoadFailure(error) {
  const reasons = failureReasons.get(error);
  const status = reasons ? ` [${reasons.join(', ')}]` : '';
  return `Load run failed${status}. Check the private fixture and diagnostics.`;
}
const integer = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;
const percentile = (values, p) => values.length ? [...values].sort((a, b) => a - b)[Math.ceil(values.length * p) - 1] : null;


const heldPhases = ['held', 'overlap', 'revoked', 'fresh-denied', 'stale-denied'];
const heldFailures = ['admission', 'intent', 'arm', 'record-arm', 'park', 'traffic', 'revoke', 'fresh', 'journal', 'release', 'stale', 'finish', 'cleanup'];

function probeResults(rows) {
  if (!Array.isArray(rows) || rows.length !== 2 || !rows.every(row => row &&
    typeof row.passed === 'boolean' && typeof row.cleanup === 'boolean' && (row.failedAt === null || heldFailures.includes(row.failedAt)))) return null;
  return rows.map(({ passed, cleanup, failedAt }) => ({ passed, cleanup, failedAt }));
}


function validateAggregate(value) {
  const hex = /^[a-f0-9]{64}$/i, uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
  const valid = (row, owner) => row && uuid.test(row.bootId ?? '') && hex.test(row.schemaDigest ?? '') && integer(row.changes,0,Number.MAX_SAFE_INTEGER) && (!owner || (integer(row.handlerStarts,0,Number.MAX_SAFE_INTEGER) && integer(row.auditEvents,0,Number.MAX_SAFE_INTEGER)));
  if (!value || !valid(value.registry,false) || !Array.isArray(value.owners) || value.owners.length !== 2 || !value.owners.every(row => valid(row,true))) fail('Invalid aggregate observation');
}
function compareAggregate(before, after, successes) {
  if (before.registry.bootId !== after.registry.bootId) throw loadFailure('registry-restarted');
  if (!isDeepStrictEqual(before.registry, after.registry)) throw loadFailure('registry-state-changed');
  for (const [index, initial] of before.owners.entries()) {
    const current = after.owners[index];
    if (initial.bootId !== current.bootId) throw loadFailure('owner-restarted');
    if (initial.schemaDigest !== current.schemaDigest || initial.changes !== current.changes || initial.auditEvents !== current.auditEvents) {
      throw loadFailure('owner-state-changed');
    }
    if (current.handlerStarts - initial.handlerStarts !== successes[index]) throw loadFailure('owner-handler-count-mismatch');
  }
}

export async function run(fixture, { keyCount = 10000, rate = 100, durationSeconds = 1800, concurrency = 128, timeoutMs = 10000, lifecycleTimeoutMs = 900000, qualificationTimeoutMs = timeoutMs, scheduleEvidencePath, slotEvidencePath } = {}, clock = { now: () => performance.now(), sleep: ms => new Promise(resolve => setTimeout(resolve, ms)) }, slotStreamFactory = fd => createWriteStream(null, { fd, autoClose: true })) {
  if (!integer(keyCount, 10, 10000) || keyCount % 10 || !integer(rate, 1, 100) ||
      !integer(durationSeconds, 1, 1800) || !integer(concurrency, 1, 256) || !integer(timeoutMs, 100, 120000) || !integer(lifecycleTimeoutMs, 100, 1800000) || !integer(qualificationTimeoutMs, 100, 120000)) fail('Invalid load bounds');
  if (scheduleEvidencePath !== undefined && (typeof scheduleEvidencePath !== 'string' || !scheduleEvidencePath)) fail('Invalid schedule evidence path');
  if (slotEvidencePath !== undefined && (typeof slotEvidencePath !== 'string' || !slotEvidencePath)) fail('Invalid slot evidence path');
  if (scheduleEvidencePath !== undefined && slotEvidencePath !== undefined) {
    const canonical = path => join(realpathSync(dirname(resolve(path))), basename(resolve(path)));
    if (canonical(scheduleEvidencePath) === canonical(slotEvidencePath)) fail('Evidence paths must differ');
  }
  const target = fixture?.target, revision = fixture?.revision;
  if (typeof target !== 'string' || typeof revision !== 'string' || !/^[A-Za-z0-9_.-]{1,80}$/.test(target) || !/^[a-f0-9]{7,64}$/i.test(revision)) fail('Invalid target or revision');
  for (const name of ['preflight', 'prepare', 'verify', 'cleanup']) if (typeof fixture[name] !== 'function') fail(`Missing fixture operation: ${name}`);
  const aggregate = fixture.observationMode === 'aggregate-read-only';
  if (fixture.observationMode !== undefined && !aggregate) fail('Invalid observation mode');
  if (fixture.heldProbes !== undefined && (!aggregate || typeof fixture.heldProbes !== 'function')) fail('Invalid held probes');
  if (aggregate && (typeof fixture.observe !== 'function' || typeof fixture.postflight !== 'function')) fail('Missing aggregate observation or deployment recheck');
  const call = async (name, ...args) => {
    const controller = new AbortController(); let timer;
    const deadline = name === 'prepare' || name === 'cleanup' ? lifecycleTimeoutMs :
      ['preflight', 'postflight'].includes(name) ? qualificationTimeoutMs : timeoutMs;
    try {
      return await Promise.race([
        Promise.resolve().then(() => fixture[name](...args, controller.signal)),
        new Promise((_, reject) => { timer = setTimeout(() => { controller.abort(); reject(Error('timeout')); }, deadline); }),
      ]);
    } finally { clearTimeout(timer); }
  };
  const observe = async () => {
    let observation;
    try { observation = await call('observe'); }
    catch { throw loadFailure('observation-unavailable'); }
    try { validateAggregate(observation); }
    catch { throw loadFailure('observation-invalid'); }
    return observation;
  };
  const total = rate * durationSeconds, latencies = [], buckets = [];
  let attempted = 0, completed = 0, errors = 0, falseAllows = 0, missed = 0, lateMissed = 0, capacityMissed = 0, peakConcurrency = 0;
  let maxScheduleLagMs = 0, maxSchedulerGapMs = 0, previousScheduleCheck;
  const successes = [0, 0];
  const active = new Set();
  const startWall = new Date().toISOString();
  let start, offering = false, probeTask, probeController, heldProbeFailed = false, heldProbes = null;
  const heldProbePhases = [], heldPhaseCounts = [0, 0];
  // Reserve the path before preflight or any fixture mutation. Never block the scheduler on disk.
  let stream, closed, evidenceFailed = false;
  if (slotEvidencePath !== undefined) {
    const fd = openSync(slotEvidencePath, 'wx', 0o600);
    stream = slotStreamFactory(fd);
    closed = new Promise(resolve => stream.once('close', resolve));
    stream.on('error', () => { evidenceFailed = true; });
  }
  const sinkFailed = () => {
    if (stream && (stream.destroyed || stream.errored)) evidenceFailed = true;
    return evidenceFailed;
  };
  const record = row => {
    if (!stream) return true;
    if (sinkFailed()) return false;
    const line = JSON.stringify(row) + '\n';
    if (stream.writableLength + Buffer.byteLength(line) > 1024 * 1024) { evidenceFailed = true; return false; }
    stream.write(line);
    return true;
  };
  record({ type: 'profile', version: 1, qualified: false, fixtureRevision: revision, keyCount, projectKeys: [keyCount * 0.7, keyCount * 0.3], rate, durationSeconds, concurrency, timeoutMs, scheduled: total, startedAt: startWall });
  let outerFailure;
  try {
    // Once the slot file is reserved, reject a colliding aggregate path before fixture work.
    if (stream && scheduleEvidencePath !== undefined) {
      try { await lstat(scheduleEvidencePath); throw Object.assign(Error('Evidence path exists'), { code: 'EEXIST' }); }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    const preflight = await call('preflight');
    if (!preflight || preflight.verified !== true) fail('Fixture did not verify the target');
    verifyDeploymentPin(preflight.qualified, preflight.live);
    let failure;
    try {
      if (sinkFailed()) throw loadFailure('slot-evidence-incomplete');
      const prepared = await call('prepare', { keyCount, projectKeys: [keyCount * 0.7, keyCount * 0.3] });
      if (!prepared || prepared.projectKeys?.[0] !== keyCount * 0.7 || prepared.projectKeys?.[1] !== keyCount * 0.3 || prepared.isolated !== true) fail('Fixture did not confirm isolated issued keys');
      const projectKeys = [keyCount * 0.7, keyCount * 0.3];
      const before = aggregate ? await observe() : null;
      const loadStartedAt = new Date().toISOString();
      start = clock.now();
      previousScheduleCheck = start;
      offering = true;
      const stopped = () => sinkFailed() || heldProbeFailed;
      const startProbes = () => {
        probeController = new AbortController();
        let abortTimer, deadlineTimer;
        const task = Promise.resolve().then(() => fixture.heldProbes({
          offering: () => offering && !stopped() && clock.now() < start + durationSeconds * 1000,
          successCount: project => project === 0 || project === 1 ? successes[project] : undefined,
          progress(project, phase) {
            if (!offering || clock.now() >= start + durationSeconds * 1000 || ![0, 1].includes(project) ||
              typeof phase !== 'string' || heldPhases[heldPhaseCounts[project]] !== phase) fail('Invalid held-probe phase');
            heldPhaseCounts[project]++;
            const entry = { project, phase, elapsedMs: clock.now() - start };
            heldProbePhases.push(entry);
            record({ type: 'held-probe-phase', ...entry });
          },
        }, probeController.signal));
        probeTask = Promise.race([
          task,
          new Promise((_, reject) => {
            abortTimer = setTimeout(() => probeController.abort(), 40000);
            deadlineTimer = setTimeout(() => reject(Error('deadline')), 45000);
          }),
        ]).then(rows => {
          heldProbes = probeResults(rows);
          heldProbeFailed = !heldProbes || heldProbes.some(row => !row.passed || !row.cleanup || row.failedAt !== null) ||
            heldPhaseCounts.some(count => count !== heldPhases.length);
        }).catch(() => { heldProbeFailed = true; }).finally(() => {
          clearTimeout(abortTimer); clearTimeout(deadlineTimer);
        });
      };
      for (let i = 0; i < total; i++) {
        const scheduled = start + i * 1000 / rate;
        const delay = scheduled - clock.now();
        if (delay > 0) await clock.sleep(delay);
        if (stopped()) break;
        const checkedAt = clock.now();
        if (fixture.heldProbes && !probeTask && checkedAt >= start + durationSeconds * 250 && checkedAt < start + durationSeconds * 1000) startProbes();
        const lag = Math.max(0, checkedAt - scheduled);
        maxScheduleLagMs = Math.max(maxScheduleLagMs, lag);
        maxSchedulerGapMs = Math.max(maxSchedulerGapMs, checkedAt - previousScheduleCheck);
        previousScheduleCheck = checkedAt;
        const second = Math.floor(i / rate);
        const bucket = buckets[second] ??= { second, scheduled: 0, attempted: 0, completed: 0, errors: 0, falseAllows: 0, missed: 0, lateMissed: 0, capacityMissed: 0 };
        // Drop expired arrivals and do not queue beyond the cap.
        if (lag >= 1000 / rate) {
          if (!record({ type: 'miss', sequence: i, reason: 'late' })) break;
          bucket.scheduled++; missed++; lateMissed++; bucket.missed++; bucket.lateMissed++; continue;
        }
        if (active.size >= concurrency) {
          if (!record({ type: 'miss', sequence: i, reason: 'capacity' })) break;
          bucket.scheduled++; missed++; capacityMissed++; bucket.missed++; bucket.capacityMissed++; continue;
        }
        const slot = i % 10;
        const project = slot < 7 ? 0 : 1;
        const group = Math.floor(i / 10);
        const projectIndex = project === 0 ? 7 * group + slot : 3 * group + slot - 7;
        const keyIndex = projectIndex % projectKeys[project];
        if (!record({ type: 'attempt', sequence: i, project })) break;
        bucket.scheduled++; attempted++; bucket.attempted++;
        const began = clock.now();
        const task = (async () => {
          let outcome = 'error', unsafe = false, wasCompleted = false;
          try {
            const result = await call('verify', { project, keyIndex, sequence: i });
            if (aggregate) {
              if (!result || result.expected !== 'allow' || result.decision !== 'allow' || result.status !== 200 || !isDeepStrictEqual(result.body, {ready:true})) throw Error('invalid read-only completion');
              successes[project]++; completed++; bucket.completed++; wasCompleted = true; outcome = 'success'; return;
            }
            if (!result || !['allow', 'deny', 'unavailable'].includes(result.decision) || !['allow', 'deny'].includes(result.expected) ||
                !integer(result.dispatches, 0, Number.MAX_SAFE_INTEGER) || !integer(result.mutations, 0, Number.MAX_SAFE_INTEGER) || !integer(result.successAudits, 0, Number.MAX_SAFE_INTEGER)) throw Error('invalid observation');
            if ((result.expected === 'deny' && result.decision === 'allow') || (result.decision !== 'allow' && (result.dispatches || result.mutations || result.successAudits)) || (result.expected === 'deny' && (result.dispatches || result.mutations || result.successAudits))) { falseAllows++; bucket.falseAllows++; unsafe = true; }
            if (result.decision !== result.expected || (result.expected === 'allow' && result.dispatches !== 1)) { errors++; bucket.errors++; } else { outcome = 'success'; }
            completed++; bucket.completed++; wasCompleted = true;
          } catch { errors++; bucket.errors++; }
          finally { const latencyMs = clock.now() - began; latencies.push(latencyMs); record({ type: 'completion', sequence: i, outcome, completed: wasCompleted, unsafe, latencyMs }); }
        })();
        active.add(task); peakConcurrency = Math.max(peakConcurrency, active.size);
        task.finally(() => active.delete(task));
      }
      while (!stopped() && clock.now() < start + durationSeconds * 1000) {
        if (fixture.heldProbes && !probeTask) {
          const probeAt = start + durationSeconds * 250;
          if (clock.now() < probeAt) await clock.sleep(probeAt - clock.now());
          if (!stopped() && clock.now() < start + durationSeconds * 1000) startProbes();
        }
        await clock.sleep(start + durationSeconds * 1000 - clock.now());
      }
      const offeredFullWindow = clock.now() >= start + durationSeconds * 1000;
      offering = false;
      maxSchedulerGapMs = Math.max(maxSchedulerGapMs, clock.now() - previousScheduleCheck);
      await Promise.all(active);
      const elapsedMs = clock.now() - start;
      const loadEndedAt = new Date().toISOString();
      if (probeTask) { probeController.abort(); await probeTask; }
      if (fixture.heldProbes) {
        if (!probeTask) heldProbeFailed = true;
        record({ type: 'held-probes', results: heldProbes });
      }
      const scheduleComplete = offeredFullWindow && !sinkFailed() && attempted + missed === total;
      if (scheduleComplete) record({ type: 'schedule-complete', attempted, completed, errors, falseAllows, missed, lateMissed, capacityMissed });
      const schedule = { target, fixtureRevision: revision, startedAt: startWall, loadStartedAt, loadEndedAt, keyCount, projectKeys, rate, durationSeconds, scheduled: total, attempted, completed, errors, falseAllows, missed, lateMissed, capacityMissed, maxScheduleLagMs, maxSchedulerGapMs, peakConcurrency, elapsedMs, completedPerSecond: completed * 1000 / elapsedMs, p95Ms: percentile(latencies, .95), p99Ms: percentile(latencies, .99), buckets };
      if (fixture.heldProbes) Object.assign(schedule, { heldProbes, heldProbePhases });
      let runFailure = sinkFailed() ? loadFailure('slot-evidence-incomplete') : undefined;
      if (heldProbeFailed) runFailure = loadFailure('held-probes-failed', runFailure);
      if (scheduleEvidencePath !== undefined) {
        try {
          const metadata = stream || fixture.heldProbes ? { scheduleComplete: scheduleComplete && !sinkFailed(), observedSlots: attempted + missed } : {};
          await writeFile(scheduleEvidencePath, JSON.stringify({ qualified: false, ...schedule, ...metadata }, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
        } catch (error) {
          // Preserve historical aggregate-only error behavior. In slot mode, finish checks first.
          if (!stream) throw error;
          runFailure = loadFailure('schedule-evidence-unavailable', runFailure);
        }
      }
      if (aggregate) {
        let observationFailure;
        try { compareAggregate(before, await observe(), successes); }
        catch (error) {
          for (const reason of failureReasons.get(error) ?? []) runFailure = loadFailure(reason, runFailure);
          observationFailure = error;
        }
        // The authenticated, read-only deployment check remains useful even
        // when the final owner/registry observation is unavailable or mismatched.
        try { verifyDeploymentPin(preflight.qualified, await call('postflight')); }
        catch { runFailure = loadFailure('deployment-postflight-unverified', runFailure); }
        if (observationFailure && !failureReasons.has(observationFailure)) throw observationFailure;
      }
      if (runFailure) throw runFailure;
      return { ...schedule, endedAt: new Date().toISOString(), passed: errors === 0 && falseAllows === 0 && missed === 0 };
    } catch (error) {
      failure = error;
      throw error;
    } finally {
      offering = false;
      if (probeTask) { probeController.abort(); await probeTask; }
      await Promise.all(active);
      try { await call('cleanup'); }
      catch { throw loadFailure('cleanup-unverified', failure); }
    }
  } catch (error) {
    outerFailure = error;
    throw error;
  } finally {
    if (stream) {
      if (!stream.destroyed) stream.end();
      if (!stream.closed) await closed;
      if (stream.errored) evidenceFailed = true;
      if (evidenceFailed && !failureReasons.get(outerFailure)?.includes('slot-evidence-incomplete')) throw loadFailure('slot-evidence-incomplete', outerFailure);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [fixturePath, ...args] = process.argv.slice(2);
    if (!fixturePath || args.length % 2) fail('Supply a fixture and optional evidence paths');
    const options = {};
    const flags = new Map([['--schedule-evidence', 'scheduleEvidencePath'], ['--slot-evidence', 'slotEvidencePath']]);
    for (let i = 0; i < args.length; i += 2) {
      const key = flags.get(args[i]);
      if (!key || !args[i + 1] || options[key]) fail('Invalid evidence option');
      options[key] = args[i + 1];
    }
    const fixture = (await import(pathToFileURL(resolve(fixturePath)).href)).default;
    const result = await run(fixture, { qualificationTimeoutMs: 60_000, ...options });
    console.log(JSON.stringify(result, null, 2));
    if (!result.passed) process.exitCode = 1;
  } catch (error) {
    console.error(formatLoadFailure(error));
    process.exitCode = 1;
  }
}
