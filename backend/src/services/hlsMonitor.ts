import { intelligentStreamMonitor } from './streamMonitor/IntelligentStreamMonitor.ts';
import { streamHealthChecker } from './streamMonitor/StreamHealthChecker.ts';

export interface HlsProbeResult {
  isPlayable: boolean;
  healthStatus: 'healthy' | 'degraded' | 'offline';
  responseTimeMs: number;
  httpStatus: number | null;
  details: string;
  playlistInfo: {
    type: 'master' | 'media' | 'progressive' | 'invalid';
    format?: string;
    variants: number;
    segments: number;
    variantVerified?: boolean;
    segmentVerified?: boolean;
  };
}

export async function probePlayableHlsStream(streamUrl: string): Promise<HlsProbeResult> {
  const verdict = await streamHealthChecker.checkSource({
    streamUrl,
    deepProbe: false,
  });

  return {
    isPlayable: verdict.isPlayable,
    healthStatus: verdict.healthStatus,
    responseTimeMs: verdict.responseTimeMs,
    httpStatus: verdict.httpStatus,
    details: verdict.details,
    playlistInfo: {
      type: verdict.playlistInfo.type,
      format: verdict.playlistInfo.format,
      variants: verdict.playlistInfo.variants,
      segments: verdict.playlistInfo.segments,
      variantVerified: verdict.playlistInfo.variantVerified,
      segmentVerified: verdict.playlistInfo.segmentVerified,
    },
  };
}

export async function recomputeChannelHealth(
  channelId: number
): Promise<'healthy' | 'degraded' | 'offline' | 'unknown'> {
  return intelligentStreamMonitor.recomputeChannelHealth(channelId);
}

export async function checkAndLogStream(
  streamId: number,
  mode: 'scheduled' | 'manual_test' = 'scheduled'
) {
  return intelligentStreamMonitor.checkSingleStream(streamId, {
    mode,
    deepProbe: mode === 'manual_test',
  });
}

export async function runHourlyStreamHealthSweep() {
  return intelligentStreamMonitor.runFullSweep({ deepProbe: false });
}

let started = false;

export function startStreamMonitorCron() {
  if (started) return null;
  started = true;
  void intelligentStreamMonitor.start().catch((err) => {
    console.error('[IntelligentStreamMonitor] Startup error:', err);
  });
  return null;
}

export function stopStreamMonitorCron() {
  started = false;
  intelligentStreamMonitor.stop();
}
