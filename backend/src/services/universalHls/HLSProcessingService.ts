import fs from 'node:fs';
import path from 'node:path';
import type { CodecPlan, MediaProbeResult, ResolvedAuthContext, ResolvedSource, StreamingSessionRecord } from './types.ts';
import type { CodecDetector } from './CodecDetector.ts';
import type { FFmpegManager } from './FFmpegManager.ts';
import { DEFAULT_CACHE_TTL_MS, type HLSCacheManager } from './HLSCacheManager.ts';
import type { StreamingSessionManager } from './StreamingSessionManager.ts';

export class HLSProcessingService {
  constructor(
    private readonly codecDetector: CodecDetector,
    private readonly cacheManager: HLSCacheManager,
    private readonly ffmpegManager: FFmpegManager,
    private readonly sessionManager: StreamingSessionManager
  ) {}

  startOrReuseSession(params: {
    movieId: string;
    resolvedSource: ResolvedSource;
    authCtx: ResolvedAuthContext;
    probe: MediaProbeResult;
    finalSourceUrl: string;
    userId: number | null;
    profile: 'auto' | 'copy' | 'abr';
    preferHevc: boolean;
  }): StreamingSessionRecord {
    const {
      movieId,
      resolvedSource,
      authCtx,
      probe,
      finalSourceUrl,
      userId,
      profile,
      preferHevc,
    } = params;

    const resourceSnapshot = this.ffmpegManager.getResourceSnapshot();
    const codecPlan: CodecPlan = this.codecDetector.buildPlan(probe, {
      profile,
      preferHevc,
      isNativeHls: resolvedSource.isNativeHls,
      cpuConstrained: resourceSnapshot.cpuConstrained,
    });

    const cacheKey = this.cacheManager.computeCacheKey(
      resolvedSource.normalizedUrl,
      codecPlan.mode,
      preferHevc
    );

    // 1. Coalesce simultaneous requests for the exact same active stream/cacheKey
    const activeExisting = this.sessionManager.getActiveByCacheKey(cacheKey);
    if (activeExisting) {
      const playlistUrl = this.sessionManager.buildAuthenticatedPlaylistUrl(
        activeExisting.sessionId,
        userId
      );
      return { ...activeExisting, playlistUrl };
    }

    // 2. Reuse completed cached HLS files if unexpired
    const cached = this.cacheManager.getValidCachedEntry(cacheKey);
    if (cached && cached.meta.complete) {
      const sessionId = this.sessionManager.createSessionId();
      const playlistUrl = this.sessionManager.buildAuthenticatedPlaylistUrl(sessionId, userId);
      return this.sessionManager.register({
        sessionId,
        movieId,
        cacheKey,
        redactedSourceUrl: authCtx.redactedUrl,
        protocol: resolvedSource.protocol,
        status: 'ready',
        streamType: 'hls',
        playlistUrl,
        masterPlaylistPath: cached.masterPlaylistPath,
        cacheDir: cached.cacheDir,
        progress: 100,
        codecPlan,
        probe,
        userId,
        error: null,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        expiresAt: cached.meta.expiresAt,
      });
    }

    // 3. Prepare fresh cache directory and start FFmpeg progressive HLS job
    const cacheDir = this.cacheManager.prepareCacheDir(cacheKey, authCtx.redactedUrl, codecPlan.mode);
    const sessionId = this.sessionManager.createSessionId();
    const masterPlaylistPath = path.join(cacheDir, 'master.m3u8');
    const playlistUrl = this.sessionManager.buildAuthenticatedPlaylistUrl(sessionId, userId);

    const session = this.sessionManager.register({
      sessionId,
      movieId,
      cacheKey,
      redactedSourceUrl: authCtx.redactedUrl,
      protocol: resolvedSource.protocol,
      status: 'processing',
      streamType: 'hls',
      playlistUrl,
      masterPlaylistPath,
      cacheDir,
      progress: 0,
      codecPlan,
      probe,
      userId,
      error: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      expiresAt: Date.now() + DEFAULT_CACHE_TTL_MS,
    });

    const queueState = this.ffmpegManager.enqueue({
      sessionId,
      inputUrl: finalSourceUrl,
      protocol: resolvedSource.protocol,
      authCtx,
      codecPlan,
      outputDir: cacheDir,
      durationSeconds: probe.durationSeconds,
      onProgressiveReady: (readyMasterPath) => {
        this.sessionManager.update(sessionId, {
          status: 'ready',
          masterPlaylistPath: readyMasterPath,
          progress: Math.max(5, this.sessionManager.get(sessionId)?.progress || 5),
        });
      },
      onProgress: (percent) => {
        this.sessionManager.update(sessionId, { progress: percent });
      },
      onComplete: () => {
        this.cacheManager.markComplete(cacheKey);
        this.sessionManager.update(sessionId, { status: 'ready', progress: 100 });
      },
      onError: (errMsg) => {
        this.sessionManager.update(sessionId, { status: 'failed', error: errMsg });
        // Clean up failed incomplete directory if no valid playlist was created
        try {
          if (!fs.existsSync(path.join(cacheDir, 'v0', 'playlist.m3u8'))) {
            this.cacheManager.removeEntry(cacheKey);
          }
        } catch {}
      },
    });

    if (queueState === 'queued') {
      this.sessionManager.update(sessionId, { status: 'queued' });
    }

    return this.sessionManager.get(sessionId) || session;
  }
}
