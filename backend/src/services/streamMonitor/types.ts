export type DbHealthStatus = 'healthy' | 'degraded' | 'offline' | 'unknown';
export type PublicMonitorState = 'HEALTHY' | 'UNSTABLE' | 'OFFLINE' | 'CHECKING';
export type CanonicalHealthStatus = 'HEALTHY' | 'DEGRADED' | 'DOWN' | 'UNKNOWN';

export interface MonitorConfig {
  enabled: boolean;
  autoFailoverEnabled: boolean;
  activeIntervalSec: number;
  standbyIntervalSec: number;
  deepProbeIntervalSec: number;
  hysteresisMargin: number;
  stabilityChecks: number;
  recoveryThreshold: number;
  cooldownSec: number;
  maxConcurrency: number;
  connectTimeoutMs: number;
  validationTimeoutMs: number;
  probeRetries: number;
}

export interface StreamPlaylistInfo {
  type: 'master' | 'media' | 'progressive' | 'invalid';
  format?: string;
  variants: number;
  segments: number;
  variantVerified?: boolean;
  segmentVerified?: boolean;
  isLivePlaylist?: boolean;
  mediaSequenceKey?: string | null;
  targetDurationSec?: number | null;
  videoCodec?: string | null;
  audioCodec?: string | null;
  width?: number | null;
  height?: number | null;
  deepProbed?: boolean;
  decodeVerified?: boolean;
}

export interface HealthCheckVerdict {
  isPlayable: boolean;
  healthStatus: 'healthy' | 'degraded' | 'offline';
  monitorState: PublicMonitorState;
  canonicalHealthStatus: CanonicalHealthStatus;
  responseTimeMs: number;
  startupDelayMs: number | null;
  httpStatus: number | null;
  videoOk: boolean;
  audioOk: boolean;
  isFrozen: boolean;
  staleSequenceCount: number;
  mediaSequenceKey: string | null;
  details: string;
  sanitizedError: string | null;
  playlistInfo: StreamPlaylistInfo;
}

export interface PublicLiveSource {
  id: number;
  channelId: number;
  sourceIndex: number;
  displayName: string;
  configuredPriority: number;
  effectivePriority: number;
  dynamicPriority: number;
  priority: number;
  healthStatus: DbHealthStatus;
  canonicalHealthStatus: CanonicalHealthStatus;
  monitorState: PublicMonitorState;
  healthScore: number;
  isPrimaryLocked: boolean;
  isActiveSource: boolean;
  responseTimeMs: number | null;
  startupDelayMs: number | null;
  lastCheckedAt: string | null;
  lastTransitionAt: string | null;
  playbackUrl: string;
  lastError: string | null;
}

export interface PublicFailoverEvent {
  type: 'session_state' | 'failover' | 'priority_update' | 'source_status' | 'heartbeat';
  channelId: number;
  activeStreamId: number | null;
  activeSourceIndex: number | null;
  activeDisplayName: string | null;
  reason?: string;
  sources: PublicLiveSource[];
  timestamp: string;
}

export interface PlaybackSessionRecord {
  sessionId: string;
  channelId: number;
  currentStreamId: number | null;
  createdAt: number;
  lastHeartbeatAt: number;
  userId: number | null;
}

export interface PriorityEvaluationResult {
  channelId: number;
  activeStreamId: number | null;
  switched: boolean;
  restoredPrimary?: boolean;
  previousActiveStreamId: number | null;
  reason: string;
  scoresByStreamId: Map<number, number>;
  prioritiesByStreamId: Map<number, number>;
}
