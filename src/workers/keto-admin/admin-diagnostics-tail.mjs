import { adminUnavailableMarker } from '../../../worker/runtime-diagnostics.js';

const owner = 'mapi-nextgen-keto-admin-private-staging';
const workerVersion = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const revokePath = /^\/api\/v1\/grants\/asgn_[A-Za-z0-9_-]{1,128}$/;
const runtimeOutcomes = new Set(['ok', 'exception', 'exceededCpu', 'exceededMemory', 'canceled', 'scriptNotFound']);

function readMarker(message) {
  if (typeof message !== 'string' || !message.includes('mapi.admin.unavailable')) return;
  try {
    const marker = JSON.parse(message);
    if (marker?.event === 'mapi.admin.unavailable') {
      return adminUnavailableMarker(marker.operation, marker.phase, marker.reason);
    }
  } catch { /* Ignore unrelated console output. */ }
}

function isRevoke503(event) {
  if (event?.request?.method !== 'DELETE' || event.response?.status !== 503) return false;
  try { return revokePath.test(new URL(event.request.url).pathname); }
  catch { return false; }
}

export default {
  tail(events) {
    for (const event of events) {
      const ownerVersion = event.scriptVersion?.id;
      if (event.scriptName !== owner || typeof ownerVersion !== 'string' || !workerVersion.test(ownerVersion)) continue;

      for (const log of event.logs) {
        for (const message of log.message) {
          const marker = readMarker(message);
          if (marker) console.log({ ...marker, ownerVersion, sourceTimestamp: log.timestamp });
        }
      }

      if (isRevoke503(event.event)) {
        console.log({
          event: 'mapi.admin.owner_response',
          ownerVersion,
          operation: 'delete',
          status: 503,
          outcome: runtimeOutcomes.has(event.outcome) ? event.outcome : 'unknown',
          sourceTimestamp: event.eventTimestamp,
        });
      }
    }
  },
};
