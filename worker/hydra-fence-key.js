// Callers validate the identity before deriving a private Durable Object name.
export function hydraFenceName(identity) {
  return JSON.stringify([identity.projectId, identity.sessionId]);
}
