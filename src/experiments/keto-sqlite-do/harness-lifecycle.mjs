import { setTimeout as delay } from "node:timers/promises";

// Each fixture owns its process group. No caller-wide kill or port matching.
export const grouped = process.platform !== "win32";

export function cancellation() {
  const controller = new AbortController();
  const stop = name => {
    if (controller.signal.aborted) return;
    process.exitCode = name === "SIGINT" ? 130 : 143;
    controller.abort(new Error(`Incomplete fixture: ${name}`));
  };
  const onInt = () => stop("SIGINT");
  const onTerm = () => stop("SIGTERM");
  process.on("SIGINT", onInt);
  process.on("SIGTERM", onTerm);
  return {
    signal: controller.signal,
    release() {
      process.off("SIGINT", onInt);
      process.off("SIGTERM", onTerm);
    },
  };
}

export async function stopChild(child) {
  if (!child?.pid) return;
  const send = signal => {
    try {
      if (grouped) return process.kill(-child.pid, signal);
      return child.exitCode === null && child.signalCode === null && child.kill(signal);
    } catch (error) {
      if (error.code === "ESRCH") return false;
      throw error;
    }
  };
  for (const signal of ["SIGTERM", "SIGKILL"]) {
    if (!send(signal)) return;
    const until = performance.now() + 2000;
    while (performance.now() < until) {
      if (!send(0)) return;
      await delay(25);
    }
  }
  throw new Error("Fixture process group did not stop within the cleanup budget");
}
