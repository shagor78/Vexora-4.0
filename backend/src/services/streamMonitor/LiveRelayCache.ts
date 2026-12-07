import crypto from 'node:crypto';
import { liveSourceValidator } from './SourceValidator.ts';

interface CachedRelayAsset {
  streamId: number;
  targetUrl: string;
  createdAt: number;
}

interface CachedPlaylist {
  body: string;
  finalUrl: string;
  rawBody: string;
  isMaster: boolean;
  expiresAt: number;
}

interface CachedSegment {
  buffer: Buffer;
  contentType: string;
  expiresAt: number;
}

interface CachedRedirect {
  resolvedUrl: string;
  expiresAt: number;
}

const RELAY_ASSET_TTL_MS = 60 * 60 * 1000;
const MAX_RELAY_ASSETS = 50_000;
const MEDIA_PLAYLIST_CACHE_TTL_MS = 5_000;
const MASTER_PLAYLIST_CACHE_TTL_MS = 30_000;
const NEGATIVE_PLAYLIST_CACHE_TTL_MS = process.env.VITEST ? 0 : 6_000;
const REDIRECT_CACHE_TTL_MS = 120_000;
const SEGMENT_CACHE_TTL_MS = 18_000;
const MAX_SINGLE_SEGMENT_BYTES = 12 * 1024 * 1024;
const MAX_SEGMENT_CACHE_BYTES = 96 * 1024 * 1024;
const PREWARM_COOLDOWN_MS = 2_500;

export class LiveRelayCache {
  private assets = new Map<string, CachedRelayAsset>();
  private playlistCache = new Map<string, CachedPlaylist>();
  private failedPlaylistCache = new Map<
    string,
    { expiresAt: number; message: string; upstreamStatus?: number; invalidPlaylist?: boolean }
  >();
  private inFlightPlaylists = new Map<string, Promise<{ body: string; finalUrl: string }>>();
  private segmentCache = new Map<string, CachedSegment>();
  private inFlightSegments = new Map<string, Promise<void>>();
  private totalSegmentCacheBytes = 0;
  private redirectCache = new Map<string, CachedRedirect>();
  private lastPrewarmAt = new Map<number, number>();

  registerAsset(streamId: number, targetUrl: string): string {
    if (this.assets.size > MAX_RELAY_ASSETS) {
      this.pruneExpired();
    }
    const key = crypto
      .createHash('sha256')
      .update(`${streamId}:${targetUrl}`)
      .digest('hex')
      .slice(0, 24);
    this.assets.set(key, {
      streamId,
      targetUrl,
      createdAt: Date.now(),
    });
    return key;
  }

  resolveAsset(streamId: number, key: string): string | null {
    const entry = this.assets.get(key);
    if (!entry) return null;
    if (entry.streamId !== streamId) return null;
    if (Date.now() - entry.createdAt > RELAY_ASSET_TTL_MS) {
      this.assets.delete(key);
      return null;
    }
    return entry.targetUrl;
  }

  pruneExpired(nowMs = Date.now()) {
    for (const [k, v] of this.assets.entries()) {
      if (nowMs - v.createdAt > RELAY_ASSET_TTL_MS) {
        this.assets.delete(k);
      }
    }
    for (const [k, v] of this.playlistCache.entries()) {
      if (nowMs > v.expiresAt) {
        this.playlistCache.delete(k);
      }
    }
    for (const [k, v] of this.failedPlaylistCache.entries()) {
      if (nowMs > v.expiresAt) {
        this.failedPlaylistCache.delete(k);
      }
    }
    for (const [k, v] of this.segmentCache.entries()) {
      if (nowMs > v.expiresAt) {
        this.totalSegmentCacheBytes = Math.max(0, this.totalSegmentCacheBytes - v.buffer.length);
        this.segmentCache.delete(k);
      }
    }
    for (const [k, v] of this.redirectCache.entries()) {
      if (nowMs > v.expiresAt) {
        this.redirectCache.delete(k);
      }
    }
  }

  invalidateStream(streamId: number) {
    const prefix = `${streamId}:`;
    for (const k of this.playlistCache.keys()) {
      if (k.startsWith(prefix)) this.playlistCache.delete(k);
    }
    for (const k of this.failedPlaylistCache.keys()) {
      if (k.startsWith(prefix)) this.failedPlaylistCache.delete(k);
    }
    for (const [k, v] of this.segmentCache.entries()) {
      if (k.startsWith(prefix)) {
        this.totalSegmentCacheBytes = Math.max(0, this.totalSegmentCacheBytes - v.buffer.length);
        this.segmentCache.delete(k);
      }
    }
    this.lastPrewarmAt.delete(streamId);
  }

  rewritePlaylist(streamId: number, manifestUrl: string, playlistBody: string): string {
    const lines = playlistBody.split(/\r?\n/);
    const out: string[] = [];

    const toProxyUri = (rawRef: string): string => {
      try {
        const resolved = new URL(rawRef, manifestUrl).toString();
        const key = this.registerAsset(streamId, resolved);
        return `/api/live/streams/${streamId}/asset/${key}`;
      } catch {
        return rawRef;
      }
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        out.push(line);
        continue;
      }

      if (trimmed.startsWith('#')) {
        // Rewrite URI="..." inside #EXT-X-KEY, #EXT-X-MAP, #EXT-X-MEDIA, etc.
        const rewrittenTag = line.replace(/URI="([^"]+)"/gi, (_m, uri) => {
          return `URI="${toProxyUri(uri)}"`;
        });
        out.push(rewrittenTag);
        continue;
      }

      out.push(toProxyUri(trimmed));
    }

    return out.join('\n');
  }

  async getRewrittenPlaylist(
    streamId: number,
    sourceUrl: string,
    options?: { prefetchChildren?: boolean; prewarmSegments?: boolean }
  ): Promise<{ body: string; finalUrl: string }> {
    const cacheKey = `${streamId}:${sourceUrl}`;
    const now = Date.now();
    const cached = this.playlistCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      if (options?.prefetchChildren !== false && options?.prewarmSegments) {
        this.scheduleChildWarmup(
          streamId,
          cached.finalUrl,
          cached.rawBody,
          cached.isMaster,
          true
        );
      }
      return { body: cached.body, finalUrl: cached.finalUrl };
    }

    if (NEGATIVE_PLAYLIST_CACHE_TTL_MS > 0) {
      const failed = this.failedPlaylistCache.get(cacheKey);
      if (failed && failed.expiresAt > now) {
        const err: any = new Error(failed.message);
        if (failed.upstreamStatus) err.upstreamStatus = failed.upstreamStatus;
        if (failed.invalidPlaylist) err.invalidPlaylist = true;
        throw err;
      }
    }

    const existingFlight = this.inFlightPlaylists.get(cacheKey);
    if (existingFlight) {
      return existingFlight;
    }

    const recordNegativeFailure = (err: any) => {
      if (NEGATIVE_PLAYLIST_CACHE_TTL_MS <= 0) return;
      this.failedPlaylistCache.set(cacheKey, {
        expiresAt: Date.now() + NEGATIVE_PLAYLIST_CACHE_TTL_MS,
        message: err?.message || 'Upstream playlist unreachable',
        upstreamStatus: err?.upstreamStatus,
        invalidPlaylist: err?.invalidPlaylist,
      });
    };

    const task = (async () => {
      let fetched: { response: Response; finalUrl: string } | null = null;
      let lastErr: any = null;
      const cachedRedirect = this.redirectCache.get(sourceUrl);
      const startUrl =
        cachedRedirect && cachedRedirect.expiresAt > Date.now()
          ? cachedRedirect.resolvedUrl
          : sourceUrl;
      const hasRedirectOverride = startUrl !== sourceUrl;
      const maxAttempts = hasRedirectOverride ? 2 : 1;

      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        const fetchTarget = attempt === 1 ? startUrl : sourceUrl;
        const attemptTimeoutMs = attempt === 1 ? (hasRedirectOverride ? 3500 : 4500) : 4500;
        try {
          const candidate = await this.fetchUpstreamValidated(
            fetchTarget,
            undefined,
            attemptTimeoutMs
          );
          if (
            !candidate.response.ok &&
            hasRedirectOverride &&
            attempt === 1 &&
            (candidate.response.status >= 500 || candidate.response.status === 404 || candidate.response.status === 403)
          ) {
            await candidate.response.body?.cancel().catch(() => {});
            this.redirectCache.delete(sourceUrl);
            continue;
          }
          fetched = candidate;
          break;
        } catch (err) {
          lastErr = err;
          this.redirectCache.delete(sourceUrl);
        }
      }
      if (!fetched) {
        const finalErr = lastErr || new Error('Upstream playlist unreachable');
        recordNegativeFailure(finalErr);
        throw finalErr;
      }
      const { response, finalUrl } = fetched;
      if (!response.ok) {
        await response.body?.cancel().catch(() => {});
        const err: any = new Error(`Upstream HTTP ${response.status}`);
        err.upstreamStatus = response.status;
        recordNegativeFailure(err);
        throw err;
      }

      if (finalUrl && finalUrl !== sourceUrl) {
        this.redirectCache.set(sourceUrl, {
          resolvedUrl: finalUrl,
          expiresAt: Date.now() + REDIRECT_CACHE_TTL_MS,
        });
      }

      const rawBody = await response.text();
      if (!rawBody.trimStart().startsWith('#EXTM3U')) {
        this.redirectCache.delete(sourceUrl);
        const err: any = new Error('Live source did not return a playable stream playlist');
        err.invalidPlaylist = true;
        recordNegativeFailure(err);
        throw err;
      }

      this.failedPlaylistCache.delete(cacheKey);
      const isMaster = rawBody.includes('#EXT-X-STREAM-INF');
      const rewritten = this.rewritePlaylist(streamId, finalUrl, rawBody);
      const ttl = isMaster ? MASTER_PLAYLIST_CACHE_TTL_MS : MEDIA_PLAYLIST_CACHE_TTL_MS;

      if (this.playlistCache.size > 1500) {
        this.pruneExpired();
      }
      this.playlistCache.set(cacheKey, {
        body: rewritten,
        finalUrl,
        rawBody,
        isMaster,
        expiresAt: Date.now() + ttl,
      });

      if (options?.prefetchChildren !== false) {
        this.scheduleChildWarmup(
          streamId,
          finalUrl,
          rawBody,
          isMaster,
          Boolean(options?.prewarmSegments)
        );
      }

      return { body: rewritten, finalUrl };
    })();

    this.inFlightPlaylists.set(cacheKey, task);
    try {
      return await task;
    } finally {
      this.inFlightPlaylists.delete(cacheKey);
    }
  }

  private scheduleChildWarmup(
    streamId: number,
    manifestUrl: string,
    rawPlaylist: string,
    isMaster: boolean,
    prewarmSegments: boolean
  ) {
    const rawLines = rawPlaylist.split(/\r?\n/).map((l) => l.trim());
    const lines = rawLines.filter((l) => l && !l.startsWith('#'));
    if (lines.length === 0) return;

    if (isMaster) {
      // Parse #EXT-X-STREAM-INF bandwidths so we warm both index 0 and the ABR-matched (~1.5 Mbps) variant
      const variants: Array<{ rel: string; bandwidth: number }> = [];
      let pendingBandwidth = 0;
      for (const line of rawLines) {
        if (!line) continue;
        if (line.startsWith('#EXT-X-STREAM-INF')) {
          const m = /BANDWIDTH=(\d+)/i.exec(line);
          pendingBandwidth = m ? Number(m[1]) : 0;
          continue;
        }
        if (line.startsWith('#')) continue;
        variants.push({ rel: line, bandwidth: pendingBandwidth });
        pendingBandwidth = 0;
      }

      const uniqueTargets: Array<{ rel: string; bandwidth: number }> = [];
      const seenRel = new Set<string>();
      for (const v of variants) {
        if (seenRel.has(v.rel)) continue;
        seenRel.add(v.rel);
        uniqueTargets.push(v);
      }

      // Find variant closest to Hls.js default ABR estimate (1.5 Mbps)
      let abrBestIdx = 0;
      let abrBestDiff = Infinity;
      uniqueTargets.forEach((v, idx) => {
        if (v.bandwidth > 0) {
          const diff = Math.abs(v.bandwidth - 1_500_000);
          if (diff < abrBestDiff) {
            abrBestDiff = diff;
            abrBestIdx = idx;
          }
        }
      });

      const selectedIndices = Array.from(new Set([abrBestIdx, 0, 1].filter((i) => i < uniqueTargets.length))).slice(0, 3);
      selectedIndices.forEach((vIdx) => {
        const target = uniqueTargets[vIdx];
        if (!target) return;
        const shouldWarmSegs = prewarmSegments && (vIdx === abrBestIdx || vIdx === 0);
        try {
          const variantUrl = new URL(target.rel, manifestUrl).toString();
          void this.getRewrittenPlaylist(streamId, variantUrl, {
            prefetchChildren: shouldWarmSegs,
            prewarmSegments: shouldWarmSegs,
          }).catch(() => {});
        } catch {
          // ignore invalid URI
        }
      });
      return;
    }

    if (prewarmSegments) {
      const isLive = !rawPlaylist.includes('#EXT-X-ENDLIST');
      const segTargets = isLive ? lines.slice(-3) : lines.slice(0, 1);
      for (const rel of segTargets) {
        if (/\.m3u8(\?|$)/i.test(rel)) continue;
        try {
          const segUrl = new URL(rel, manifestUrl).toString();
          void this.prewarmSegment(streamId, segUrl, 5500).catch(() => {});
        } catch {
          // ignore invalid URI
        }
      }
    }
  }

  private storeCachedSegment(segKey: string, buffer: Buffer, contentType: string) {
    if (buffer.length === 0 || buffer.length > MAX_SINGLE_SEGMENT_BYTES) return;
    const prev = this.segmentCache.get(segKey);
    if (prev) {
      this.totalSegmentCacheBytes = Math.max(0, this.totalSegmentCacheBytes - prev.buffer.length);
      this.segmentCache.delete(segKey);
    }
    this.pruneExpired();
    while (
      this.totalSegmentCacheBytes + buffer.length > MAX_SEGMENT_CACHE_BYTES &&
      this.segmentCache.size > 0
    ) {
      const oldestKey = this.segmentCache.keys().next().value;
      if (!oldestKey) break;
      const oldest = this.segmentCache.get(oldestKey);
      if (oldest) {
        this.totalSegmentCacheBytes = Math.max(
          0,
          this.totalSegmentCacheBytes - oldest.buffer.length
        );
      }
      this.segmentCache.delete(oldestKey);
    }
    this.segmentCache.set(segKey, {
      buffer,
      contentType,
      expiresAt: Date.now() + SEGMENT_CACHE_TTL_MS,
    });
    this.totalSegmentCacheBytes += buffer.length;
  }

  async prewarmSegment(streamId: number, targetUrl: string, timeoutMs = 8000): Promise<void> {
    const segKey = `${streamId}:${targetUrl}`;
    const existing = this.segmentCache.get(segKey);
    if (existing && existing.expiresAt > Date.now()) return;

    const flight = this.inFlightSegments.get(segKey);
    if (flight) return flight;

    const task = (async () => {
      try {
        const { response, finalUrl } = await this.fetchUpstreamValidated(
          targetUrl,
          undefined,
          timeoutMs
        );
        if (!response.ok) {
          await response.body?.cancel().catch(() => {});
          return;
        }
        const contentLength = Number(response.headers.get('content-length') || '0');
        if (contentLength > MAX_SINGLE_SEGMENT_BYTES) {
          await response.body?.cancel().catch(() => {});
          return;
        }
        const ct =
          (response.headers.get('content-type') || '').toLowerCase() ||
          (/\.(m4s|mp4)(\?|$)/i.test(finalUrl) ? 'video/mp4' : 'video/mp2t');
        const arrBuf = await Promise.race([
          response.arrayBuffer(),
          new Promise<never>((_resolve, reject) =>
            setTimeout(() => reject(new Error('Segment prewarm body timeout')), 9000)
          ),
        ]);
        const buf = Buffer.from(arrBuf);
        if (buf.length > 0 && buf.length <= MAX_SINGLE_SEGMENT_BYTES) {
          this.storeCachedSegment(segKey, buf, ct);
        }
      } catch {
        // Prewarm is strictly best-effort
      }
    })();

    this.inFlightSegments.set(segKey, task);
    try {
      await task;
    } finally {
      this.inFlightSegments.delete(segKey);
    }
  }

  async prewarmStream(streamId: number, sourceUrl: string): Promise<boolean> {
    const now = Date.now();
    const last = this.lastPrewarmAt.get(streamId) || 0;
    if (now - last < PREWARM_COOLDOWN_MS) {
      return true;
    }
    this.lastPrewarmAt.set(streamId, now);
    try {
      await this.getRewrittenPlaylist(streamId, sourceUrl, {
        prefetchChildren: true,
        prewarmSegments: true,
      });
      return true;
    } catch {
      return false;
    }
  }

  consumeCachedSegment(streamId: number, targetUrl: string): CachedSegment | null {
    const segKey = `${streamId}:${targetUrl}`;
    const entry = this.segmentCache.get(segKey);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.totalSegmentCacheBytes = Math.max(0, this.totalSegmentCacheBytes - entry.buffer.length);
      this.segmentCache.delete(segKey);
      return null;
    }
    return entry;
  }

  async getOrAwaitCachedSegment(
    streamId: number,
    targetUrl: string,
    abortSignal?: AbortSignal
  ): Promise<CachedSegment | null> {
    const direct = this.consumeCachedSegment(streamId, targetUrl);
    if (direct) return direct;

    const segKey = `${streamId}:${targetUrl}`;
    const flight = this.inFlightSegments.get(segKey);
    if (!flight) return null;

    if (abortSignal?.aborted) return null;
    try {
      await Promise.race([
        flight,
        new Promise<void>((resolve) => {
          if (!abortSignal) return;
          abortSignal.addEventListener('abort', () => resolve(), { once: true });
        }),
      ]);
    } catch {
      return null;
    }
    if (abortSignal?.aborted) return null;
    return this.consumeCachedSegment(streamId, targetUrl);
  }

  async fetchUpstreamValidated(
    targetUrl: string,
    rangeHeader?: string,
    timeoutMs = 20000,
    externalSignal?: AbortSignal
  ): Promise<{ response: Response; finalUrl: string }> {
    let currentUrl = targetUrl;
    let redirects = 4;
    const allowLoopback = liveSourceValidator.allowLoopbackForTests();

    while (redirects >= 0) {
      if (externalSignal?.aborted) {
        const abortErr: any = new Error('Client aborted upstream request');
        abortErr.name = 'AbortError';
        throw abortErr;
      }

      await liveSourceValidator.validateStreamUrl(currentUrl, {
        allowLoopbackForTests: allowLoopback,
      });

      const headers: Record<string, string> = {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Accept: '*/*',
      };
      if (rangeHeader) headers.Range = rangeHeader;

      const controller = new AbortController();
      const onExternalAbort = () => controller.abort();
      if (externalSignal) {
        externalSignal.addEventListener('abort', onExternalAbort, { once: true });
      }
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetch(currentUrl, {
          method: 'GET',
          headers,
          redirect: 'manual',
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (externalSignal) {
          externalSignal.removeEventListener('abort', onExternalAbort);
        }

        if (response.status >= 300 && response.status < 400 && response.headers.get('location')) {
          await response.body?.cancel().catch(() => {});
          currentUrl = new URL(response.headers.get('location')!, currentUrl).toString();
          redirects -= 1;
          continue;
        }
        return { response, finalUrl: currentUrl };
      } catch (err) {
        clearTimeout(timer);
        if (externalSignal) {
          externalSignal.removeEventListener('abort', onExternalAbort);
        }
        throw err;
      }
    }

    throw new Error('Too many upstream redirects');
  }
}

export const liveRelayCache = new LiveRelayCache();
