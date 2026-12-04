// Reduce protected Wrangler JSON captures to fixed reactor-event counts.
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { protectedJson, writePrivateInventory } from './talos-deployment-collector.mjs';
import { normalizeDeployment } from './talos-deployment-pin.mjs';
import { createSampler } from './talos-telemetry-sampler.mjs';

const maxCaptureBytes = 32 * 1024 * 1024;
const eventNames = { talos: 'mapi.talos.reactor', keto: 'mapi.keto.reactor' };
const phases = ['start', 'ready', 'failed'];
const reasonsFor = { talos: ['initial', 'retry'], keto: ['initial', 'quota', 'retry'] };
const record = value => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const integer = value => Number.isSafeInteger(value) && value >= 0;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

function decode(log) {
  const message = log?.message;
  const raw = Array.isArray(message) ? message[0] : message;
  let value;
  try { value = typeof raw === 'string' ? JSON.parse(raw) : raw; }
  catch {
    return Object.values(eventNames).some(name => raw.includes(name)) ? { broken: true } : null;
  }
  if (!record(value) || !Object.values(eventNames).includes(value.event)) return null;
  if (Array.isArray(message) && message.length !== 1) return { broken: true };
  return { value, timestamp: log.timestamp };
}

export function createReactorReducer({ role, script, version, start, end }) {
  if (!Object.hasOwn(eventNames, role) || typeof script !== 'string' || !script || typeof version !== 'string' || !uuid.test(version) ||
      !integer(start) || !integer(end) || start >= end || end - start > 3_600_000) throw Error('Invalid reactor observation scope');
  const reasons = reasonsFor[role];
  const totals = Object.fromEntries(reasons.map(reason => [reason, {
    attempts: 0, ready: 0, failed: 0, unresolved: 0, maxReadyLinearMemoryBytes: null,
  }]));
  const inWindow = timestamp => timestamp >= start && timestamp < end;
  const stats = {
    invalidEnvelopes: 0, truncatedEnvelopes: 0, overloadNotifications: 0,
    unattributedEnvelopes: 0, invalidMarkers: 0, orphanOutcomes: 0, invalidPairs: 0,
  };

  function valid(marker) {
    if (marker.broken || !integer(marker.timestamp)) return false;
    const data = marker.value;
    if (data.event !== eventNames[role] || !phases.includes(data.phase) || !reasons.includes(data.reason)) return false;
    const allowed = ['event', 'phase', 'reason'];
    if (data.phase === 'ready' && Object.hasOwn(data, 'linearMemoryBytes')) {
      if (!integer(data.linearMemoryBytes) || data.linearMemoryBytes > 2 ** 32) return false;
      allowed.push('linearMemoryBytes');
    }
    return Object.keys(data).length === allowed.length && allowed.every(key => Object.hasOwn(data, key));
  }

  return {
    observe(entry) {
      if (!record(entry) || (entry.logs !== undefined && !Array.isArray(entry.logs))) {
        stats.invalidEnvelopes++;
        return;
      }
      if (entry.event?.type === 'overload') {
        stats.overloadNotifications++;
        return;
      }
      if (entry.truncated === true) {
        stats.truncatedEnvelopes++;
        return;
      }
      const markers = (entry.logs ?? []).map(decode).filter(Boolean);
      if (!markers.length) return;
      if (entry.scriptName !== script || typeof entry.scriptVersion?.id !== 'string' || entry.scriptVersion.id.toLowerCase() !== version.toLowerCase() ||
          (entry.executionModel !== undefined && entry.executionModel !== 'durableObject')) {
        stats.unattributedEnvelopes++;
        return;
      }
      const invalid = markers.filter(marker => !valid(marker)).length;
      stats.invalidMarkers += invalid;
      const [attempt, outcome] = markers;
      if (!valid(attempt)) return;
      if (attempt.value.phase !== 'start') {
        if (inWindow(attempt.timestamp)) stats.orphanOutcomes++;
        if (markers.length > 1) stats.invalidPairs++;
        return;
      }
      if (!inWindow(attempt.timestamp)) return;
      const counts = totals[attempt.value.reason];
      counts.attempts++;
      if (!outcome || invalid) {
        counts.unresolved++;
        return;
      }
      if (markers.length !== 2 || outcome.value.phase === 'start' || outcome.value.reason !== attempt.value.reason || outcome.timestamp < attempt.timestamp) {
        counts.unresolved++;
        stats.invalidPairs++;
        return;
      }
      counts[outcome.value.phase]++;
      if (Object.hasOwn(outcome.value, 'linearMemoryBytes')) {
        counts.maxReadyLinearMemoryBytes = Math.max(counts.maxReadyLinearMemoryBytes ?? 0, outcome.value.linearMemoryBytes);
      }
    },
    summary() { return { reasons: totals, ...stats }; },
  };
}

async function reduceCapture(path, options) {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const before = await file.stat();
    if (!before.isFile() || (before.mode & 0o777) !== 0o600 || before.size > maxCaptureBytes) throw Error('Protected capture required');
    const reducer = createReactorReducer(options);
    const sampler = createSampler([], reducer.observe);
    let framingComplete = true;
    let scanned;
    try {
      if (before.size > 0) {
        for await (const chunk of file.createReadStream({ encoding: 'utf8', autoClose: false, end: before.size - 1 })) sampler.push(chunk);
      }
      scanned = sampler.finish();
    } catch { framingComplete = false; }
    const after = await file.stat();
    if (after.size !== before.size || after.mtimeMs !== before.mtimeMs) throw Error('Capture changed during reduction');
    return {
      ...reducer.summary(), framingComplete,
      capturedEnvelopes: scanned?.events ?? null,
      sensitivePatternDetected: scanned ? Boolean(scanned.authorization || scanned.cookie || scanned.apiKey) : null,
    };
  } finally { await file.close(); }
}

function parseTimestamp(value) {
  const time = Date.parse(value);
  if (!Number.isFinite(time) || new Date(time).toISOString() !== value) throw Error('Invalid observation timestamp');
  return time;
}

async function main() {
  const [inventoryFile, startAt, endAt, talosCapture, ketoCapture, output] = process.argv.slice(2);
  if (process.argv.length !== 8) throw Error('Explicit inventory, observation window, captures and output required');
  const { workers } = normalizeDeployment(await protectedJson(resolve(inventoryFile)));
  const start = parseTimestamp(startAt), end = parseTimestamp(endAt);
  const paths = { talos: talosCapture, keto: ketoCapture };
  const sources = await Promise.all(Object.entries(paths).map(async ([role, file]) => {
    const worker = workers.find(entry => entry.role === role);
    const result = await reduceCapture(resolve(file), { role, script: worker.name, version: worker.versionId, start, end });
    return [role, result];
  }));
  const observations = Object.fromEntries(sources);
  const incomplete = Object.values(observations).some(item => !item.framingComplete || !item.capturedEnvelopes ||
    item.sensitivePatternDetected || item.invalidEnvelopes || item.truncatedEnvelopes || item.overloadNotifications || item.invalidMarkers || item.invalidPairs || item.unattributedEnvelopes ||
    item.orphanOutcomes || Object.values(item.reasons).some(counts => counts.unresolved));
  await writePrivateInventory(resolve(output), { startAt, endAt, observations, coverage: 'unverified', incomplete });
  console.log(JSON.stringify({ collected: true, incomplete, coverage: 'unverified' }));
  if (incomplete) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { await main(); } catch { console.error('Protected reactor observations unavailable.'); process.exitCode = 1; }
}
