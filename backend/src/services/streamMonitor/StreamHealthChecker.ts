import {
  sanitizePublicError,
  toCanonicalHealthStatus,
  toMonitorState,
} from './sourceNaming.ts';
import { streamProbeService } from './StreamProbeService.ts';
import type { HealthCheckVerdict } from './types.ts';

const STALE_SEQUENCE_THRESHOLD = 6;

export class StreamHealthChecker {
  async checkSource(params: {
    streamUrl: string;
    deepProbe?: boolean;
    previousMediaSequence?: string | null;
    previousStaleCount?: number;
    allowLoopbackForTests?: boolean;
    connectTimeoutMs?: number;
    validationTimeoutMs?: number;
    retries?: number;
  }): Promise<HealthCheckVerdict> {
    const raw = await streamProbeService.probeStream(params.streamUrl, {
      deepProbe: params.deepProbe,
      allowLoopbackForTests: params.allowLoopbackForTests,
      connectTimeoutMs: params.connectTimeoutMs,
      validationTimeoutMs: params.validationTimeoutMs,
      retries: params.retries,
    });

    if (!raw.isPlayable) {
      return {
        ...raw,
        monitorState: toMonitorState(raw.healthStatus),
        canonicalHealthStatus: toCanonicalHealthStatus(raw.healthStatus),
        staleSequenceCount: 0,
        sanitizedError: sanitizePublicError(raw.details),
      };
    }

    let staleSequenceCount = 0;
    let isFrozen = false;
    let healthStatus = raw.healthStatus;
    let details = raw.details;

    if (raw.playlistInfo.isLivePlaylist && raw.mediaSequenceKey) {
      if (params.previousMediaSequence && params.previousMediaSequence === raw.mediaSequenceKey) {
        staleSequenceCount = (params.previousStaleCount || 0) + 1;
        if (staleSequenceCount >= STALE_SEQUENCE_THRESHOLD) {
          isFrozen = true;
          healthStatus = 'degraded';
          details = `Live playlist sequence appears stalled (${staleSequenceCount} checks unchanged)`;
        }
      } else {
        staleSequenceCount = 0;
      }
    }

    return {
      ...raw,
      healthStatus,
      monitorState: toMonitorState(healthStatus),
      canonicalHealthStatus: toCanonicalHealthStatus(healthStatus),
      isFrozen,
      staleSequenceCount,
      details,
      sanitizedError: healthStatus === 'healthy' ? null : sanitizePublicError(details),
    };
  }
}

export const streamHealthChecker = new StreamHealthChecker();
