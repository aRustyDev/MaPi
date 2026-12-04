export function uploadHeadroom(output) {
  const match = /Total Upload:\s*([0-9]+(?:\.[0-9]+)?)\s*KiB\b/.exec(output);
  if (!match) throw new Error("Wrangler did not report uncompressed upload size");
  const reportedKiB = Number(match[1]);
  // Wrangler rounds to two decimals. Check the upper edge of that interval.
  const maximumBytes = Math.ceil((reportedKiB + 0.005) * 1024);
  if (!Number.isFinite(maximumBytes) || maximumBytes >= 55 * 1024 * 1024) {
    throw new Error(`Issuer exceeds 55 MiB: ${match[1]} KiB`);
  }
  return { reportedKiB, minimumHeadroomBytes: 55 * 1024 * 1024 - maximumBytes };
}
