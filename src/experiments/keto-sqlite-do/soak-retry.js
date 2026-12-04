// A fresh post-revoke result is evidence only when its first attempt succeeds.
export function maxAttempts(method, label) {
  return method === "POST" && label !== "freshDeny" ? 3 : 1;
}
