// After a deploy the old JS chunks are gone, so a page cached from before asks for files that 404.
// Drop the service worker cache and reload once, so the user just lands on the new version.
export async function recoverFromStaleChunk(error: unknown) {
  const e = error as { name?: string; message?: string } | undefined;
  if (!/ChunkLoadError|Loading (CSS )?chunk/i.test(`${e?.name} ${e?.message}`)) return false;
  const last = Number(sessionStorage.getItem("staleChunkReload") || 0);
  if (Date.now() - last < 60_000) return false; // tried a minute ago, show the error instead of looping
  sessionStorage.setItem("staleChunkReload", String(Date.now()));
  try {
    for (const r of (await navigator.serviceWorker?.getRegistrations()) || []) await r.unregister();
    for (const k of await caches.keys()) await caches.delete(k);
  } catch {}
  location.reload();
  return true;
}
