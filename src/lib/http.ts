type Entry = { value?: unknown; error?: unknown; expires: number; pending?: Promise<unknown> };

const FAILURE_TTL = 60_000;

const MAX_ENTRIES = 300;
const cache = new Map<string, Entry>();

/**
 * In-memory cache. Concurrent callers share one request, and if a refresh
 * fails the previous value is served rather than nothing. Failures are
 * remembered for a minute so that a source that is down doesn't slow every search.
 */
export async function cached<T>(
  key: string,
  ttlSeconds: number | ((value: T) => number),
  load: () => Promise<T>,
): Promise<T> {
  const entry = cache.get(key);
  if (entry?.pending) return entry.pending as Promise<T>;
  if (entry && entry.expires > Date.now()) {
    if ('error' in entry) throw entry.error;
    return entry.value as T;
  }

  const pending = load().then(
    (value) => {
      const seconds = typeof ttlSeconds === 'function' ? ttlSeconds(value) : ttlSeconds;
      cache.delete(key);
      cache.set(key, { value, expires: Date.now() + seconds * 1000 });
      while (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value!);
      return value;
    },
    (err) => {
      if (entry && 'value' in entry) {
        cache.set(key, { value: entry.value, expires: Date.now() + FAILURE_TTL });
        return entry.value as T;
      }
      cache.set(key, { error: err, expires: Date.now() + FAILURE_TTL });
      throw err;
    },
  );
  cache.set(key, { ...(entry && 'value' in entry && { value: entry.value }), expires: 0, pending });
  return pending;
}

/** Stops waiting after a while. The work carries on, so the next caller may find it cached. */
export function withDeadline<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new DOMException('Too slow', 'TimeoutError')), ms);
  });
  return Promise.race([promise, deadline]).finally(() => clearTimeout(timer));
}

export class HttpError extends Error {
  status: number;
  constructor(status: number) {
    super(`HTTP ${status}`);
    this.status = status;
  }
}

type Options = RequestInit & { timeout?: number };

/** Waits before each new try after a dropped connection. NVD drops several in a row at times. */
const RETRY_DELAYS = [500, 1500, 4000];

async function request(url: string, { timeout = 12_000, ...init }: Options): Promise<Response> {
  const signal = AbortSignal.timeout(timeout);
  for (let tries = 0; ; tries++) {
    try {
      const res = await fetch(url, { ...init, cache: 'no-store', signal });
      if (!res.ok) throw new HttpError(res.status);
      return res;
    } catch (err) {
      // fetch throws a TypeError when the connection fails. Anything else is a real answer.
      if (!(err instanceof TypeError) || tries >= RETRY_DELAYS.length) throw err;
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS[tries]));
    }
  }
}

export async function getJson<T>(url: string, options: Options = {}): Promise<T> {
  return (await request(url, options)).json() as Promise<T>;
}

export async function getText(url: string, options: Options = {}): Promise<string> {
  return (await request(url, options)).text();
}

/** Resolves to null on 404, which most of these APIs use for "no such CVE". */
export async function orNull<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch (err) {
    if (err instanceof HttpError && err.status === 404) return null;
    throw err;
  }
}

export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}
