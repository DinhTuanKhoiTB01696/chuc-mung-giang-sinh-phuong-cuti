/**
 * Lightweight background image preloader with deduplication and idle scheduling.
 * Keeps Image references cached so browser memory serves modal photos instantaneously.
 */

const cache = new Map<string, HTMLImageElement>();
const loadedSet = new Set<string>();

/** Immediately starts background preloading for the given URLs (async decode). */
export function preloadImages(urls: (string | undefined | null)[]): void {
  if (typeof window === 'undefined') return;
  for (const url of urls) {
    if (!url || cache.has(url)) continue;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      loadedSet.add(url);
    };
    img.src = url;
    if (img.complete && img.naturalWidth > 0) {
      loadedSet.add(url);
    }
    cache.set(url, img);
  }
}

/** Returns true if the URL is already decoded/ready in our in-memory preload cache. */
export function isImageReady(url: string): boolean {
  if (loadedSet.has(url)) return true;
  const cached = cache.get(url);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    loadedSet.add(url);
    return true;
  }
  return false;
}

/**
 * Staggered idle preloading so secondary chapters & 3D heart photos warm up smoothly
 * without competing with initial Chapter 1-2 photos or audio startup.
 */
export function idlePreloadImages(urls: string[], batchSize = 3, staggerMs = 260): () => void {
  if (typeof window === 'undefined') return () => {};
  const queue = urls.filter((u) => Boolean(u) && !cache.has(u));
  let cancelled = false;
  let timerId: number | null = null;
  let idleId: number | null = null;

  const ric = (window as unknown as {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  }).requestIdleCallback;
  const cic = (window as unknown as {
    cancelIdleCallback?: (id: number) => void;
  }).cancelIdleCallback;

  let cursor = 0;

  const scheduleNext = () => {
    if (cancelled || cursor >= queue.length) return;
    const runBatch = () => {
      if (cancelled) return;
      const slice = queue.slice(cursor, cursor + batchSize);
      cursor += batchSize;
      preloadImages(slice);
      if (cursor < queue.length) {
        timerId = window.setTimeout(scheduleNext, staggerMs);
      }
    };

    if (typeof ric === 'function') {
      idleId = ric(runBatch, { timeout: 1500 });
    } else {
      timerId = window.setTimeout(runBatch, staggerMs);
    }
  };

  timerId = window.setTimeout(scheduleNext, 650);

  return () => {
    cancelled = true;
    if (timerId !== null) window.clearTimeout(timerId);
    if (idleId !== null && typeof cic === 'function') cic(idleId);
  };
}
