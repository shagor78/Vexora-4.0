import { ChannelStream } from '../types/platform.ts';

const TECH_TAG_PATTERN =
  /\b(\d{3,4}p|4k|8k|uhd|fhd|hd|sd|hevc|h\.?264|h\.?265|av1|vp9|aac|ac3|mp3|hls|m3u8|backup|primary|main|server|stream|source|cdn|feed|relay|\d+(\.\d+)?\s*(kbps|mbps|fps|hz))\b/gi;

export function stripTechTags(value: string): string {
  return String(value || '')
    .replace(/\(([^)]*)\)/g, (full, inner) => (TECH_TAG_PATTERN.test(inner) ? ' ' : full))
    .replace(/\[([^\]]*)\]/g, ' ')
    .replace(TECH_TAG_PATTERN, ' ')
    .replace(/[|•·\-_/]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function deriveFrontendChannelPrefix(channelName: string): string {
  const cleaned = stripTechTags(channelName)
    .replace(/\b(news|international|world|channel|tv|live|bangla|hindi|english|sports)\b$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  const candidate = cleaned || stripTechTags(channelName) || 'Channel';
  const words = candidate.split(/\s+/).filter(Boolean);
  return words.length >= 2 ? words.slice(0, 2).join(' ') : words[0] || 'Channel';
}

export function getLiveSourceDisplayName(
  channelTitle: string,
  stream: Partial<ChannelStream>,
  fallbackIndex: number
): string {
  const idx = stream.sourceIndex && stream.sourceIndex > 0
    ? stream.sourceIndex
    : stream.configuredOrder && stream.configuredOrder > 0
    ? stream.configuredOrder
    : fallbackIndex;

  if (stream.displayName) {
    return stripTechTags(stream.displayName) || `${deriveFrontendChannelPrefix(channelTitle)} Source ${idx}`;
  }
  return `${deriveFrontendChannelPrefix(channelTitle)} Source ${idx}`;
}

export function getLiveActiveBadgeText(channelTitle: string, sourceIndex: number): string {
  const cleanTitle = stripTechTags(channelTitle) || channelTitle || 'Live Channel';
  return `${cleanTitle} | Active Source ${Math.max(1, sourceIndex)}`;
}

export function isLiveSourceRunning(stream: Partial<ChannelStream>): boolean {
  return (
    stream.isActive !== false &&
    stream.healthStatus !== 'offline' &&
    stream.monitorState !== 'OFFLINE'
  );
}

export function getLivePriorityBadge(stream: Partial<ChannelStream>): {
  text: string;
  dotClass: string;
  badgeClass: string;
} {
  const rank = stream.effectivePriority || stream.dynamicPriority || stream.priority || 1;
  const canonical = stream.canonicalHealthStatus;
  if (
    canonical === 'DOWN' ||
    stream.healthStatus === 'offline' ||
    stream.monitorState === 'OFFLINE'
  ) {
    return {
      text: 'Down',
      dotClass: 'bg-red-500',
      badgeClass: 'text-red-300',
    };
  }
  if (
    canonical === 'DEGRADED' ||
    stream.healthStatus === 'degraded' ||
    stream.monitorState === 'UNSTABLE'
  ) {
    return {
      text: `Degraded · P${rank}`,
      dotClass: 'bg-amber-400',
      badgeClass: 'text-amber-300',
    };
  }
  if (
    canonical === 'HEALTHY' ||
    stream.healthStatus === 'healthy' ||
    stream.monitorState === 'HEALTHY'
  ) {
    return {
      text: `Healthy · P${rank}`,
      dotClass: 'bg-emerald-400',
      badgeClass: 'text-emerald-300',
    };
  }
  return {
    text: `P${rank}`,
    dotClass: 'bg-slate-400',
    badgeClass: 'text-slate-300',
  };
}
