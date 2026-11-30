// Synthetic fixture diagnostics only. Categorize the actual error first so an
// unrelated failure cannot be attributed to the evidence's timestamp.
export function classifyRegistrationFailure(message, evidence, now) {
  if(message==='Bootstrap source evidence expired')return 'expired-after-verification';
  if(message==='Bootstrap source evidence unverified'){
    if(Number.isSafeInteger(evidence?.issuedAt)&&evidence.issuedAt>now)return 'unverified-with-future-issued-at';
    if(Number.isSafeInteger(evidence?.expiresAt)&&evidence.expiresAt<=now)return 'unverified-with-expired-evidence';
    return 'signature-or-evidence';
  }
  if(message==='Bootstrap source drain unverified')return 'drain-unverified';
  if(message==='Bootstrap source drain unavailable')return 'drain-unavailable';
  if(message==='Independent source keys unavailable'||message==='Bootstrap source keys not independent')return 'source-keys-unavailable';
  if(message==='Bootstrap source evidence conflict')return 'evidence-conflict';
  return 'unclassified';
}
