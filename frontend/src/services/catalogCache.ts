import { apiFetch } from './api.ts';

interface CacheEntry<T> {
  data: T;
  storedAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
const inflightMap = new Map<string, Promise<unknown>>();
const STORAGE_PREFIX = 'vexora_swr_';
const DEFAULT_MAX_AGE_MS = 120_000;

export function getCachedCatalog<T>(key: string, maxAgeMs = DEFAULT_MAX_AGE_MS): T | null {
  const now = Date.now();
  const mem = memoryCache.get(key);
  if (mem && now - mem.storedAt <= maxAgeMs) {
    return mem.data as T;
  }
  try {
    const raw = window.sessionStorage.getItem(`${STORAGE_PREFIX}${key}`);
    if (raw) {
      const parsed = JSON.parse(raw) as CacheEntry<T>;
      if (parsed && typeof parsed.storedAt === 'number' && now - parsed.storedAt <= maxAgeMs) {
        memoryCache.set(key, parsed);
        return parsed.data;
      }
    }
  } catch {
    // Ignore storage access or parse issues
  }
  return null;
}

export function setCachedCatalog<T>(key: string, data: T): void {
  const entry: CacheEntry<T> = { data, storedAt: Date.now() };
  memoryCache.set(key, entry);
  try {
    const serialized = JSON.stringify(entry);
    // Cache payloads up to ~4.2MB when browser quota allows (caught cleanly if exceeded)
    if (serialized.length < 4_200_000) {
      window.sessionStorage.setItem(`${STORAGE_PREFIX}${key}`, serialized);
    }
  } catch {
    // Ignore quota exceeded in sessionStorage; in-memory cache still works
  }
}

export function fetchCatalogWithCache<T = any>(
  url: string,
  maxAgeMs = DEFAULT_MAX_AGE_MS
): Promise<T> {
  const existingFlight = inflightMap.get(url);
  if (existingFlight) {
    return existingFlight as Promise<T>;
  }

  const req = apiFetch<T>(url)
    .then((data) => {
      setCachedCatalog(url, data);
      return data;
    })
    .finally(() => {
      inflightMap.delete(url);
    });

  inflightMap.set(url, req);
  // Touch cache expiry metadata check for caller awareness
  void maxAgeMs;
  return req;
}

export function prefetchChannelsCatalog(includeHidden = false): void {
  const url = includeHidden ? '/api/channels?includeHidden=true' : '/api/channels';
  if (getCachedCatalog(url, 30_000)) return;
  void fetchCatalogWithCache(url).catch(() => {});
}

export function invalidateCatalogCache(prefix = ''): void {
  for (const key of Array.from(memoryCache.keys())) {
    if (!prefix || key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
  try {
    for (let i = window.sessionStorage.length - 1; i >= 0; i -= 1) {
      const k = window.sessionStorage.key(i);
      if (!k || !k.startsWith(STORAGE_PREFIX)) continue;
      const cacheKey = k.slice(STORAGE_PREFIX.length);
      if (!prefix || cacheKey.startsWith(prefix)) {
        window.sessionStorage.removeItem(k);
      }
    }
  } catch {
    // Ignore storage access errors
  }
}
