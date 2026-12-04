// A fresh post-revoke result is evidence only when its first attempt succeeds.
export function maxAttempts(method, label) {
  return method === "POST" && !["freshDeny", "isolationDeny"].includes(label) ? 3 : 1;
}
