import fs from 'node:fs';
import { CodecDetector } from './CodecDetector.ts';
import { FFmpegManager } from './FFmpegManager.ts';
import { HLSCacheManager } from './HLSCacheManager.ts';
import { HLSProcessingService } from './HLSProcessingService.ts';
import { MediaProbeError, MediaProbeService } from './MediaProbeService.ts';
import { SourceAuthentication } from './SourceAuthentication.ts';
import { SourceResolutionError, SourceResolver } from './SourceResolver.ts';
import { SourceValidationError, SourceValidator } from './SourceValidator.ts';
import { StreamCleanupService } from './StreamCleanupService.ts';
import { StreamingSessionManager } from './StreamingSessionManager.ts';
import type { StreamingSessionRecord, UniversalStreamStartInput } from './types.ts';

export { SourceResolutionError, SourceValidationError, MediaProbeError };

export class UniversalHLSService {
  readonly resolver = new SourceResolver();
  readonly auth = new SourceAuthentication();
  readonly validator = new SourceValidator();
  readonly probeService = new MediaProbeService();
  readonly codecDetector = new CodecDetector();
  readonly cacheManager = new HLSCacheManager();
  readonly ffmpegManager = new FFmpegManager();
  readonly sessionManager = new StreamingSessionManager();
  readonly processingService: HLSProcessingService;
  readonly cleanupService: StreamCleanupService;

  constructor() {
    this.processingService = new HLSProcessingService(
      this.codecDetector,
      this.cacheManager,
      this.ffmpegManager,
      this.sessionManager
    );
    this.cleanupService = new StreamCleanupService(this.cacheManager, this.sessionManager);
    this.cleanupService.startScheduler();
  }

  async startStream(
    input: UniversalStreamStartInput,
    options?: { allowLoopbackForTests?: boolean }
  ): Promise<StreamingSessionRecord> {
    const resolved = this.resolver.resolve(input.sourceUrl, input.sourceAuth?.adapterKey);
    const authCtx = this.auth.resolveAuth(resolved, input.sourceAuth);

    const validation = await this.validator.validateAndProbe(resolved, authCtx, options);

    // Native .m3u8 streams are validated and handed directly to the player without re-transcoding
    if (resolved.isNativeHls) {
      const sessionId = this.sessionManager.createSessionId();
      const cacheKey = this.cacheManager.computeCacheKey(resolved.normalizedUrl, 'native_hls', false);
      const safePlaylistUrl =
        resolved.protocol === 'http'
          ? `/api/media-proxy?url=${encodeURIComponent(validation.finalUrl)}`
          : validation.finalUrl;

      return this.sessionManager.register({
        sessionId,
        movieId: input.movieId,
        cacheKey,
        redactedSourceUrl: authCtx.redactedUrl,
        protocol: resolved.protocol,
        status: 'ready',
        streamType: 'hls',
        playlistUrl: safePlaylistUrl,
        masterPlaylistPath: '',
        cacheDir: '',
        progress: 100,
        codecPlan: {
          mode: 'passthrough_hls',
          videoAction: 'copy',
          audioAction: 'copy',
          reason: 'Native HLS manifest detected; passed through cleanly.',
          sourceResolution: 'adaptive',
          renditions: [],
          preserveAspectRatio: true,
          supportsSeeking: true,
        },
        probe: null,
        userId: input.userId ?? null,
        error: null,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        expiresAt: Date.now() + 6 * 60 * 60 * 1000,
      });
    }

    const probe = await this.probeService.probe(
      validation.finalUrl,
      resolved.protocol,
      authCtx,
      validation.supportsRange
    );

    return this.processingService.startOrReuseSession({
      movieId: input.movieId,
      resolvedSource: resolved,
      authCtx,
      probe,
      finalSourceUrl: validation.finalUrl,
      userId: input.userId ?? null,
      profile: input.profile || 'auto',
      preferHevc: Boolean(input.preferHevc),
    });
  }

  getSessionStatus(sessionId: string): StreamingSessionRecord | null {
    return this.sessionManager.get(sessionId);
  }

  authorizeAndResolveSegmentPath(
    sessionId: string,
    relativePath: string,
    token: string
  ): { filePath: string; session: StreamingSessionRecord } {
    const session = this.sessionManager.get(sessionId);
    if (!session || !session.cacheDir) {
      throw new SourceValidationError('Streaming session not found or expired.', 404);
    }

    if (!this.sessionManager.verifyPlaybackToken(token, sessionId)) {
      throw new SourceValidationError('Invalid or expired HLS playback token.', 401);
    }

    const cleanRel = String(relativePath || '').replace(/^\/+/, '');
    const ext = cleanRel.split('.').pop()?.toLowerCase() || '';
    if (!['m3u8', 'ts', 'm4s', 'mp4', 'vtt'].includes(ext)) {
      throw new SourceValidationError('Unsupported HLS segment or playlist file type.', 403);
    }

    const filePath = this.cacheManager.resolveSafeFilePath(session.cacheDir, cleanRel);
    if (!fs.existsSync(filePath)) {
      throw new SourceValidationError('HLS playlist or segment not yet ready.', 404);
    }

    return { filePath, session };
  }

  rewriteAuthenticatedPlaylist(playlistContent: string, token: string): string {
    const encodedToken = encodeURIComponent(token);
    return playlistContent
      .split(/\r?\n/)
      .map((line) => {
        const trimmed = line.trim();
        if (!trimmed) return line;
        if (trimmed.startsWith('#')) {
          return line.replace(/URI="([^"]+)"/g, (_m, uri) => {
            const sep = uri.includes('?') ? '&' : '?';
            return `URI="${uri}${sep}st=${encodedToken}"`;
          });
        }
        const sep = trimmed.includes('?') ? '&' : '?';
        return `${trimmed}${sep}st=${encodedToken}`;
      })
      .join('\n');
  }

  getDiagnostics() {
    return {
      resources: this.ffmpegManager.getResourceSnapshot(),
      cache: this.cacheManager.getDiskUsageSummary(),
      sessions: this.sessionManager.listAll().map((s) => ({
        sessionId: s.sessionId,
        movieId: s.movieId,
        protocol: s.protocol,
        status: s.status,
        progress: s.progress,
        mode: s.codecPlan?.mode || null,
        sourceResolution: s.codecPlan?.sourceResolution || null,
        redactedSourceUrl: s.redactedSourceUrl,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
        error: s.error,
      })),
    };
  }
}

export const universalHlsService = new UniversalHLSService();
