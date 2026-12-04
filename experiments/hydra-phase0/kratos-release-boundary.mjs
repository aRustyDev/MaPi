import { checkReleaseAuthority } from "./release-authority.mjs";

// Private opt-in boundary: the resolver must read an immutable, trusted grant
// mapping and make closeGrant durable for that exact mapping. It must never
// derive a binding from OAuth request data. No such production resolver is
// supplied by this experiment.
export async function releaseKratosGrant({ session, grant, attempt, epoch, fence, resolver, authority }) {
  if (!/^kratos_[A-Za-z0-9_-]{1,121}$/.test(session) || !/^[A-Za-z0-9_-]{1,128}$/.test(grant)) return false;
  if (!await fence.settle(attempt, "committed")) return false;
  let mapping;
  try { mapping = await resolver.lookup(session, grant); } catch { return false; }
  if (!mapping || mapping.session !== session || mapping.grant !== grant || mapping.provider !== "kratos") return false;
  const result = await checkReleaseAuthority(authority, mapping.binding);
  if (result.status === "inactive") {
    // A matching mapping is required before the resolver can schedule cleanup.
    try { await resolver.closeGrant(session, grant); } catch { /* denial remains */ }
    return false;
  }
  if (result.status !== "active") return false;
  return fence.release(attempt, epoch);
}
