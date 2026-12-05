// Feed the decompressor bounded input chunks so restoration does not retain a
// second full copy of the initialized Wasm memory in the isolate's JS heap.
const inputChunkBytes = 4096;

export function decodePackedMemory(encoded) {
  const binary = atob(encoded);
  const compressed = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) compressed[i] = binary.charCodeAt(i);
  return compressed;
}

export async function restorePackedMemory(compressed, memory, signal) {
  let inputOffset = 0;
  let outputOffset = 0;
  const source = new ReadableStream({
    pull(controller) {
      const end = Math.min(inputOffset + inputChunkBytes, compressed.byteLength);
      controller.enqueue(compressed.subarray(inputOffset, end));
      inputOffset = end;
      if (end === compressed.byteLength) controller.close();
    },
  });
  const target = new WritableStream({
    write(chunk) {
      if (chunk.byteLength > memory.byteLength - outputOffset) {
        throw new Error('Kratos memory image exceeds initial memory');
      }
      memory.set(chunk, outputOffset);
      outputOffset += chunk.byteLength;
    },
  });
  await source.pipeThrough(new DecompressionStream('gzip')).pipeTo(target, { signal });
  return outputOffset;
}
