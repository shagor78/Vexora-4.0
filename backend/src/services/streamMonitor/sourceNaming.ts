import type { CanonicalHealthStatus, DbHealthStatus, PublicMonitorState } from './types.ts';

const STRIP_TECH_PATTERN =
  /\b(\d{3,4}p|4k|8k|uhd|fhd|hd|sd|hevc|h\.?264|h\.?265|av1|vp9|aac|ac3|mp3|hls|m3u8|backup|primary|main|server|stream|source|cdn|feed|relay|\d+(\.\d+)?\s*(kbps|mbps|fps|hz))\b/gi;

export function stripResolutionTags(input: string): string {
  return String(input || '')
    .replace(/\(([^)]*)\)/g, (full, inner) => {
      return STRIP_TECH_PATTERN.test(inner) ? ' ' : full;
    })
    .replace(/\[([^\]]*)\]/g, ' ')
    .replace(STRIP_TECH_PATTERN, ' ')
    .replace(/[|•·\-_/]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Derives a clean, short channel brand prefix without any resolution, bitrate, codec, or URL noise.
 * Example: "BBC News (1080p)" -> "BBC", "CNN International" -> "CNN", "Star Jalsha" -> "Star Jalsha"
 */
export function deriveChannelSourcePrefix(channelName: string): string {
  const cleaned = stripResolutionTags(channelName)
    .replace(/\b(news|international|world|channel|tv|live|bangla|hindi|english|sports)\b$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  const candidate = cleaned || stripResolutionTags(channelName) || 'Channel';
  const words = candidate.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return words.slice(0, 2).join(' ');
  }
  return words[0] || 'Channel';
}

export function formatPublicSourceName(channelName: string, sourceIndex: number): string {
  const prefix = deriveChannelSourcePrefix(channelName);
  const idx = Math.max(1, Math.floor(Number(sourceIndex) || 1));
  return `${prefix} Source ${idx}`;
}

export function formatActiveBadge(channelName: string, sourceIndex: number): string {
  const cleanChannel = stripResolutionTags(channelName) || channelName.trim() || 'Live Channel';
  const idx = Math.max(1, Math.floor(Number(sourceIndex) || 1));
  return `${cleanChannel} | Active Source ${idx}`;
}

export function toMonitorState(healthStatus: string | null | undefined): PublicMonitorState {
  if (healthStatus === 'healthy') return 'HEALTHY';
  if (healthStatus === 'degraded') return 'UNSTABLE';
  if (healthStatus === 'offline') return 'OFFLINE';
  return 'CHECKING';
}

export function toCanonicalHealthStatus(healthStatus: string | null | undefined): CanonicalHealthStatus {
  const upper = String(healthStatus || '').toUpperCase();
  if (upper === 'HEALTHY') return 'HEALTHY';
  if (upper === 'DEGRADED' || upper === 'UNSTABLE') return 'DEGRADED';
  if (upper === 'OFFLINE' || upper === 'DOWN') return 'DOWN';
  return 'UNKNOWN';
}

export function redactStreamUrlCredentials(rawUrl: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) {
      parsed.username = '';
      parsed.password = '';
      return parsed.toString();
    }
    return trimmed;
  } catch {
    return trimmed.replace(/\/\/[^/@\s]+@/g, '//');
  }
}

export function normalizeDbHealthStatus(status: string | null | undefined): DbHealthStatus {
  if (status === 'healthy' || status === 'degraded' || status === 'offline') return status;
  return 'unknown';
}

export function sanitizePublicError(rawError: string | null | undefined): string | null {
  if (!rawError) return null;
  const trimmed = rawError.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  if (lower.includes('401') || lower.includes('403')) {
    return 'Source temporarily restricted';
  }
  if (lower.includes('timeout') || lower.includes('timed out') || lower.includes('abort')) {
    return 'Source response timed out';
  }
  if (lower.includes('html')) {
    return 'Source did not return a playable media stream';
  }
  if (lower.includes('frozen') || lower.includes('stalled') || lower.includes('stale')) {
    return 'Stream feed stalled';
  }
  if (lower.includes('segment') || lower.includes('variant')) {
    return 'Media segments temporarily unavailable';
  }
  if (lower.includes('decode') || lower.includes('video')) {
    return 'Video stream failed decode check';
  }

  // Strip URLs, IPs, ports, and domains from any fallback message
  const redacted = trimmed
    .replace(/https?:\/\/[^\s)]+/gi, '[source]')
    .replace(/\b\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?\b/g, '[server]')
    .replace(/\b[a-z0-9.-]+\.[a-z]{2,}(?::\d+)?\b/gi, '[host]');

  return redacted.length > 96 ? `${redacted.slice(0, 93)}...` : redacted;
}
