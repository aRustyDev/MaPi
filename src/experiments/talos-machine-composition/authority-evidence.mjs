// Local-only evidence, used by separate synthetic fixture subclasses.
import { machineStorageEvidence } from '../../../worker/machine-evidence.js';
export async function authorityEvidence(storage, bootId) {
  const alarm = await storage.getAlarm();
  return machineStorageEvidence(storage.sql, bootId, { alarmScheduled: alarm !== null });
}
