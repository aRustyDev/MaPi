const encoder=new TextEncoder();
// Cloudflare bookmarks are opaque. Restrict the test executor to a bounded
// ASCII representation and never put a raw bookmark in the registry journal.
export async function recoveryBookmarkDigest(bookmark) {
  if(typeof bookmark!=='string' || !/^[A-Za-z0-9_-]{1,512}$/.test(bookmark)) throw Error('Invalid recovery bookmark');
  const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(bookmark)));
  return Array.from(bytes,byte=>byte.toString(16).padStart(2,'0')).join('');
}
