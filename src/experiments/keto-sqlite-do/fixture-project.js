// Missing selectors preserve the original staging smoke storage identity.
export function fixtureGraph(selector) {
  if (selector === null) return "staging-smoke";
  if (!/^[a-f0-9]{32}-t[01]p[01]$/.test(selector)) return null;
  return `soak-${selector}`;
}
