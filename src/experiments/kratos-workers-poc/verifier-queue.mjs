// Only fixed numeric measurements may leave the private verifier boundary.
const integer = value => typeof value === 'string' && /^(0|[1-9]\d{0,14})$/.test(value) && Number.isSafeInteger(Number(value));
export function verifierObservation(headers) {
  const wait = headers.get('x-mapi-verifier-wait-ns');
  const peak = headers.get('x-mapi-verifier-peak');
  if (!integer(wait) || !integer(peak)) return {event:'mapi.kratos.verifier.queue.v1', observed:0, wait_ms:-1, pendingVerificationPeak:-1};
  return {event:'mapi.kratos.verifier.queue.v1', observed:1, wait_ms:Number(wait)/1e6, pendingVerificationPeak:Number(peak)};
}
export function verifierSnapshot(value) {
  if (!value || Object.keys(value).sort().join(',') !== 'pendingVerification,pendingVerificationPeak' ||
      !Number.isSafeInteger(value.pendingVerification) || value.pendingVerification < 0 ||
      !Number.isSafeInteger(value.pendingVerificationPeak) || value.pendingVerificationPeak < value.pendingVerification) return null;
  return {pendingVerification:value.pendingVerification, pendingVerificationPeak:value.pendingVerificationPeak};
}
