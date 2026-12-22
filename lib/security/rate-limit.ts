interface RateLimitRecord {
  count: number;
  windowStart: number;
}

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const MAX_BUCKETS_PER_STORE = 5000;
const stores = new Map<string, Map<string, RateLimitRecord>>();

function getStore(storeName: string): Map<string, RateLimitRecord> {
  let store = stores.get(storeName);
  if (!store) {
    store = new Map<string, RateLimitRecord>();
    stores.set(storeName, store);
  }
  return store;
}

function pruneExpired(store: Map<string, RateLimitRecord>, now: number, windowMs: number) {
  for (const [k, record] of store.entries()) {
    if (now - record.windowStart >= windowMs) {
      store.delete(k);
    }
  }
  if (store.size >= MAX_BUCKETS_PER_STORE) {
    const excess = store.size - MAX_BUCKETS_PER_STORE + 1;
    let removed = 0;
    for (const k of store.keys()) {
      store.delete(k);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function getClientIp(request: { headers: { get(name: string): string | null } }): string {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp.slice(0, 64);

  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);

  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }

  return '127.0.0.1';
}

export function checkRateLimit(
  storeName: string,
  key: string,
  options: RateLimitOptions
): RateLimitResult {
  const now = Date.now();
  const store = getStore(storeName);
  const existing = store.get(key);

  if (!existing || now - existing.windowStart >= options.windowMs) {
    if (store.size >= MAX_BUCKETS_PER_STORE) {
      pruneExpired(store, now, options.windowMs);
    }
    store.set(key, { count: 1, windowStart: now });
    return {
      allowed: true,
      remaining: Math.max(0, options.limit - 1),
      retryAfterSeconds: Math.ceil(options.windowMs / 1000),
    };
  }

  if (existing.count >= options.limit) {
    const retryMs = Math.max(0, options.windowMs - (now - existing.windowStart));
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil(retryMs / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, options.limit - existing.count),
    retryAfterSeconds: Math.max(1, Math.ceil((options.windowMs - (now - existing.windowStart)) / 1000)),
  };
}

export function resetRateLimit(storeName: string, key: string): void {
  const store = stores.get(storeName);
  if (store) {
    store.delete(key);
  }
}
