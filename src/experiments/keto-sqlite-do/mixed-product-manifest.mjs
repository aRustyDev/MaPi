export const fixtureAlias = 'keto-d1-local';
export const scopes = Object.freeze(['t0p0', 't0p1', 't1p0', 't1p1']);
export const localTuplesPerGraph = 24;
export const localDurationMs = 4000;
export const controlledStopMs = 1250;
export const localMaxOutstanding = 8;

export const localRates = Object.freeze({
  pointCheck: 4,
  adminList: 2,
  mutation: 1,
  coldControl: 1,
});
