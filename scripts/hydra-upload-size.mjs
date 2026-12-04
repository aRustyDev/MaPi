export function hydraUploadHeadroom(output) {
  const match = /Total Upload:\s*([0-9]+(?:\.[0-9]+)?)\s*KiB\b/.exec(output);
  if (!match) throw Error('Wrangler did not report uncompressed upload size');
  const reportedKiB = Number(match[1]);
  // Wrangler rounds to two decimals; enforce the target at the upper bound.
  const upperBytes = Math.ceil((reportedKiB + 0.005) * 1024);
  const targetBytes = 55 * 1024 * 1024;
  if (!Number.isFinite(upperBytes) || upperBytes > targetBytes) throw Error(`Hydra upload exceeds 55 MiB: ${reportedKiB} KiB`);
  return { reportedKiB, minimumHeadroomBytes: targetBytes - upperBytes };
}
