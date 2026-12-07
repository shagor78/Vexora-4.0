import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Captions,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Languages,
  List,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Scan,
  Settings,
  Settings2,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { usePlatform } from '../platform/PlatformContext.tsx';
import { AndroidMedia3Adapter } from '../player/AndroidMedia3Adapter.ts';
import { HlsJsAdapter } from '../player/HlsJsAdapter.ts';
import { NativeHlsAdapter } from '../player/NativeHlsAdapter.ts';
import type { PlaybackAdapter, PlaybackState } from '../player/PlaybackAdapter.ts';
import { apiFetch, formatTimecode, resolveApiUrl } from '../services/api.ts';
import { ChannelStream } from '../types/platform.ts';
import {
  getLivePriorityBadge,
  getLiveSourceDisplayName,
} from '../utils/liveSourceFormat.ts';
import { useMobileDeviceViewport } from '../utils/mobileViewport.ts';

export function normalizeStreamUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  try {
    return encodeURI(decodeURI(trimmed));
  } catch {
    return trimmed.replace(/ /g, '%20');
  }
}

export function isPrivateNetworkHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:') return false;
    const h = u.hostname;
    return (
      h.startsWith('10.') ||
      h.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(h)
    );
  } catch {
    return false;
  }
}

export function isDirectVideoUrl(raw: string): boolean {
  return /\.(mp4|m4v|webm|mov|mkv|avi|ts|mpeg|mpg)(\?.*)?$/i.test(raw);
}

export function requiresUniversalHlsTranscode(raw: string): boolean {
  const lower = (raw || '').toLowerCase();
  return (
    /^(ftp|ftps|sftp):\/\//i.test(lower) ||
    /\.(mkv|avi|mov|ts|mpeg|mpg)(\?.*)?$/i.test(lower)
  );
}

interface SwitchMetricEntry {
  seq: number;
  scopeKey: string;
  title: string;
  streamId: number | null;
  streamUrl: string;
  isLive: boolean;
  reusedHlsInstance: boolean;
  switchInitiatedAt: number;
  manifestLoadedAt: number | null;
  firstSegmentLoadedAt: number | null;
  firstFrameRenderedAt: number | null;
  totalStartupMs: number | null;
  failed: boolean;
  errorReason?: string;
}

declare global {
  interface Window {
    __vexoraSwitchTelemetry?: {
      current: SwitchMetricEntry | null;
      history: SwitchMetricEntry[];
      failedSwitchCount: number;
      hlsCreationCount: number;
      hlsReuseCount: number;
    };
  }
}

const FAILED_STREAM_COOLDOWN_MS = 45_000;
const recentFailedStreamCache = new Map<number, number>();

function isStreamRecentlyFailed(streamId: number): boolean {
  if (!streamId || streamId <= 0) return false;
  const failedAt = recentFailedStreamCache.get(streamId);
  if (!failedAt) return false;
  if (Date.now() - failedAt > FAILED_STREAM_COOLDOWN_MS) {
    recentFailedStreamCache.delete(streamId);
    return false;
  }
  return true;
}

function markStreamRecentlyFailed(streamId: number): void {
  if (!streamId || streamId <= 0) return;
  recentFailedStreamCache.set(streamId, Date.now());
}

function clearStreamRecentlyFailed(streamId: number): void {
  if (!streamId || streamId <= 0) return;
  recentFailedStreamCache.delete(streamId);
}

function getLiveHealthSortRank(s: ChannelStream): number {
  if (isStreamRecentlyFailed(s.id)) return 4;
  if (s.healthStatus === 'healthy') return 0;
  if (s.healthStatus === 'degraded') return 1;
  if (s.healthStatus === 'unknown' || !s.healthStatus) return 2;
  return 3; // offline
}

interface HlsPlayerProps {
  title: string;
  subtitle?: string;
  posterUrl?: string;
  isLive?: boolean;
  hlsUrl?: string;
  streams?: ChannelStream[];
  activeStreamId?: number | null;
  channelId?: number;
  contentId?: number;
  episodeId?: number;
  initialTimeSeconds?: number;
  hasPrevious?: boolean;
  hasNext?: boolean;
  onPrevious?: () => void;
  onNext?: () => void;
  onBack?: () => void;
  onActiveStreamChange?: (channelId: number, streamId: number) => void;
  autoPlayNext?: boolean;
  embedded?: boolean;
  mobileFullscreen?: boolean;
  prefetchChannelIds?: number[];
  onToggleChannelList?: () => void;
  channelListOpen?: boolean;
  channelListLabel?: string;
  mobileChannelDrawer?: React.ReactNode;
  fullscreenDrawer?: React.ReactNode;
  channelLogoUrl?: string;
  channelCategory?: string;
  channelDescription?: string;
  remoteOsd?: {
    digits: string;
    notice: string | null;
    previewName?: string | null;
  };
}

export function HlsPlayer({
  title,
  subtitle,
  posterUrl,
  isLive = false,
  hlsUrl,
  streams,
  activeStreamId,
  channelId,
  contentId,
  episodeId,
  initialTimeSeconds = 0,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
  onBack,
  onActiveStreamChange,
  autoPlayNext = true,
  embedded = false,
  mobileFullscreen,
  prefetchChannelIds,
  onToggleChannelList,
  channelListOpen = false,
  channelListLabel = 'Toggle channel playlist',
  mobileChannelDrawer,
  fullscreenDrawer,
  remoteOsd,
}: HlsPlayerProps) {
  const platform = usePlatform();
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsAdapterRef = useRef<HlsJsAdapter | null>(null);
  const nativeAdapterRef = useRef<NativeHlsAdapter | null>(null);
  const androidMedia3AdapterRef = useRef<AndroidMedia3Adapter | null>(null);
  const activeAdapterRef = useRef<PlaybackAdapter | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const scopeKey = `${channelId ?? 0}:${episodeId ?? 0}:${contentId ?? 0}`;

  const [selectionState, setSelectionState] = useState<{
    key: string;
    streamId: number | null;
  }>({ key: scopeKey, streamId: activeStreamId ?? null });
  const selectedStreamId =
    selectionState.key === scopeKey ? selectionState.streamId : activeStreamId ?? null;
  const setSelectedStreamId = (streamId: number | null) => {
    setSelectionState({ key: scopeKey, streamId });
  };

  const lastPlaybackProgressRef = useRef<number>(Date.now());
  const streamLoadStartedAtRef = useRef<number>(Date.now());
  const isPlayingRef = useRef<boolean>(false);
  const isBufferingRef = useRef<boolean>(true);
  const userPausedRef = useRef<boolean>(false);
  const orderedStreamsRef = useRef<ChannelStream[]>([]);
  const prefetchIdsRef = useRef<number[]>(prefetchChannelIds || []);
  prefetchIdsRef.current = prefetchChannelIds || [];

  const switchSeqRef = useRef<number>(0);
  const mediaRecoverAttemptsRef = useRef<number>(0);
  const networkRecoverAttemptsRef = useRef<number>(0);
  const failedStreamIdsRef = useRef<{ key: string; ids: Set<number> }>({
    key: scopeKey,
    ids: new Set(),
  });
  const prefetchAbortRef = useRef<AbortController | null>(null);
  const prefetchTimerRef = useRef<number | null>(null);
  const activeMetricRef = useRef<SwitchMetricEntry | null>(null);
  const currentChannelIdRef = useRef<number | undefined>(channelId);
  const activeStreamRef = useRef<ChannelStream | undefined>(undefined);
  const onActiveStreamChangeRef = useRef(onActiveStreamChange);
  currentChannelIdRef.current = channelId;
  onActiveStreamChangeRef.current = onActiveStreamChange;

  const lastScopeKeyRef = useRef<string>(scopeKey);
  if (lastScopeKeyRef.current !== scopeKey) {
    lastScopeKeyRef.current = scopeKey;
    streamLoadStartedAtRef.current = Date.now();
    isPlayingRef.current = false;
    userPausedRef.current = false;
    failedStreamIdsRef.current = { key: scopeKey, ids: new Set() };
  }

  const effectivePropStreams = streams;
  const hasConfiguredLiveSources = Boolean(
    isLive && effectivePropStreams && effectivePropStreams.length > 0
  );

  const baseStreams: ChannelStream[] =
    effectivePropStreams && effectivePropStreams.length > 0
      ? [...effectivePropStreams]
          .filter((s) => (isLive ? s.isActive !== false : true))
          .sort((a, b) => {
            if (isLive) {
              const healthDiff = getLiveHealthSortRank(a) - getLiveHealthSortRank(b);
              if (healthDiff !== 0) return healthDiff;
              const prioA = a.configuredPriority || a.priority || a.configuredOrder || a.sourceIndex || 999;
              const prioB = b.configuredPriority || b.priority || b.configuredOrder || b.sourceIndex || 999;
              return prioA - prioB || a.id - b.id;
            }
            return a.priority - b.priority;
          })
          .map((s) => ({
            ...s,
            streamUrl:
              isLive && s.id > 0
                ? s.playbackUrl || `/api/live/streams/${s.id}/manifest.m3u8`
                : normalizeStreamUrl(s.streamUrl || s.playbackUrl || ''),
          }))
      : !isLive && hlsUrl
      ? [
          {
            id: 0,
            channelId: channelId || 0,
            label: isDirectVideoUrl(hlsUrl) ? 'Direct HD Video' : 'Primary Adaptive HLS',
            streamUrl: normalizeStreamUrl(hlsUrl),
            priority: 1,
            sourceIndex: 1,
            dynamicPriority: 1,
            isActive: true,
            healthStatus: 'healthy',
            responseTimeMs: null,
            lastHttpStatus: null,
            lastError: null,
            lastCheckedAt: null,
            consecutiveFailures: 0,
          },
        ]
      : isLive && hlsUrl && !hasConfiguredLiveSources
      ? [
          {
            id: 0,
            channelId: channelId || 0,
            label: 'Source 1',
            streamUrl: normalizeStreamUrl(hlsUrl),
            priority: 1,
            sourceIndex: 1,
            dynamicPriority: 1,
            isActive: true,
            healthStatus: 'healthy',
            responseTimeMs: null,
            lastHttpStatus: null,
            lastError: null,
            lastCheckedAt: null,
            consecutiveFailures: 0,
          },
        ]
      : [];

  const isHttpsPage =
    typeof window !== 'undefined' && window.location.protocol === 'https:';

  const orderedStreams: ChannelStream[] = React.useMemo(() => {
    if (isLive) {
      const seen = new Set<number>();
      return baseStreams.filter((s) => {
        if (!s.streamUrl || seen.has(s.id)) return false;
        seen.add(s.id);
        return true;
      });
    }
    const expanded: ChannelStream[] = [];
    for (const s of baseStreams) {
      if (!s.streamUrl) continue;
      if (requiresUniversalHlsTranscode(s.streamUrl)) {
        expanded.push({
          ...s,
          label: `${s.label} (Universal HLS)`,
          streamUrl: `universal-hls://${s.streamUrl}`,
        });
        continue;
      }
      expanded.push(s);
      if (isHttpsPage && s.streamUrl.startsWith('http://')) {
        const proxyPath = `/api/media-proxy?url=${encodeURIComponent(s.streamUrl)}`;
        expanded.push({
          ...s,
          id: s.id ? -Math.abs(s.id) : -999,
          label: `${s.label} (HTTPS Relay)`,
          streamUrl: proxyPath,
          priority: s.priority + 100,
        });
      }
      if (isDirectVideoUrl(s.streamUrl)) {
        expanded.push({
          ...s,
          id: s.id ? -Math.abs(s.id) - 500 : -1500,
          label: `${s.label} (Universal HLS)`,
          streamUrl: `universal-hls://${s.streamUrl}`,
          priority: s.priority + 200,
        });
      }
    }
    return expanded;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseStreams.map((s) => `${s.id}:${s.streamUrl}:${s.priority}`).join('|'), isHttpsPage, isLive]);

  const primaryDirectHttpUrl = !isLive
    ? baseStreams.find((s) => s.streamUrl.startsWith('http://'))?.streamUrl || ''
    : '';
  const isPrivateHttpBlocked = Boolean(
    !isLive && isHttpsPage && primaryDirectHttpUrl && isPrivateNetworkHttpUrl(primaryDirectHttpUrl)
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [autoplayMutedNotice, setAutoplayMutedNotice] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [statusMessageState, setStatusMessageState] = useState<{
    key: string;
    msg: string | null;
  }>({ key: scopeKey, msg: null });
  const statusMessage = statusMessageState.key === scopeKey ? statusMessageState.msg : null;
  const setStatusMessage = (msg: string | null) => {
    setStatusMessageState({ key: scopeKey, msg });
  };
  const [fatalErrorState, setFatalErrorState] = useState<{
    key: string;
    msg: string | null;
  }>({ key: scopeKey, msg: null });
  const fatalError = fatalErrorState.key === scopeKey ? fatalErrorState.msg : null;
  const setFatalError = (msg: string | null) => {
    setFatalErrorState({ key: scopeKey, msg });
  };
  const [retryNonce, setRetryNonce] = useState(0);

  const [qualityLevels, setQualityLevels] = useState<Array<{ index: number; label: string }>>([]);
  const [activeQuality, setActiveQuality] = useState<number>(-1);
  const [audioTracks, setAudioTracks] = useState<Array<{ index: number; label: string }>>([]);
  const [activeAudio, setActiveAudio] = useState<number>(0);
  const [subtitleTracks, setSubtitleTracks] = useState<Array<{ index: number; label: string }>>([]);
  const [activeSubtitle, setActiveSubtitle] = useState<number>(-1);
  const [settingsMenu, setSettingsMenu] = useState<'none' | 'quality' | 'audio' | 'subs' | 'source'>('none');
  const [nextCountdown, setNextCountdown] = useState<number | null>(null);
  const { isMobileViewport, viewportWidth, viewportHeight, isPortrait } = useMobileDeviceViewport();
  const [localMobileExpanded, setLocalMobileExpanded] = useState(false);
  const [mobileControlsVisible, setMobileControlsVisible] = useState(true);
  const [mobileTouchNonce, setMobileTouchNonce] = useState(0);
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);
  const [videoFit, setVideoFit] = useState<'contain' | 'cover'>('contain');
  const mobileSeekBarRef = useRef<HTMLDivElement>(null);
  const isSeekingMobileRef = useRef(false);
  const [fsControlsVisible, setFsControlsVisible] = useState(true);
  const [fsActivityNonce, setFsActivityNonce] = useState(0);

  const isMobileOverlayActive =
    isMobileViewport &&
    (mobileFullscreen !== undefined
      ? mobileFullscreen || localMobileExpanded
      : Boolean(onBack) && !embedded
      ? true
      : localMobileExpanded);

  const isCssLandscapeRotated = isMobileOverlayActive && isPortrait;
  const canShowChannelList = Boolean(onToggleChannelList);

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active) {
        setFsControlsVisible(true);
        setFsActivityNonce((n) => n + 1);
      }
      if (!active) {
        try {
          (screen.orientation as any)?.unlock?.();
        } catch {
          // ignore orientation unlock failure
        }
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (isMobileOverlayActive || !isFullscreen) {
      setFsControlsVisible(true);
      return;
    }
    if (!isPlaying || buffering || Boolean(fatalError) || settingsMenu !== 'none' || channelListOpen) {
      setFsControlsVisible(true);
      return;
    }
    const timer = window.setTimeout(() => setFsControlsVisible(false), 2500);
    return () => window.clearTimeout(timer);
  }, [
    isMobileOverlayActive,
    isFullscreen,
    isPlaying,
    buffering,
    fatalError,
    settingsMenu,
    channelListOpen,
    fsActivityNonce,
  ]);

  useEffect(() => {
    if (!isMobileOverlayActive) {
      setMobileSettingsOpen(false);
      return;
    }
    setMobileControlsVisible(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileOverlayActive, scopeKey]);

  useEffect(() => {
    if (!isMobileOverlayActive) return;
    if (!isPlaying || buffering || Boolean(fatalError) || mobileSettingsOpen || settingsMenu !== 'none') {
      setMobileControlsVisible(true);
      return;
    }
    const timer = window.setTimeout(() => setMobileControlsVisible(false), 3500);
    return () => window.clearTimeout(timer);
  }, [
    isMobileOverlayActive,
    isPlaying,
    buffering,
    fatalError,
    mobileSettingsOpen,
    settingsMenu,
    mobileTouchNonce,
  ]);

  isBufferingRef.current = buffering;
  orderedStreamsRef.current = orderedStreams;

  const streamIndex = React.useMemo(() => {
    if (orderedStreams.length === 0) return 0;
    if (selectedStreamId !== null) {
      const found = orderedStreams.findIndex((s) => s.id === selectedStreamId);
      if (found >= 0) return found;
    }
    if (isLive && activeStreamId) {
      const found = orderedStreams.findIndex((s) => s.id === activeStreamId);
      if (
        found >= 0 &&
        orderedStreams[found].healthStatus !== 'offline' &&
        !isStreamRecentlyFailed(orderedStreams[found].id)
      ) {
        return found;
      }
    }
    return 0;
  }, [orderedStreams, selectedStreamId, isLive, activeStreamId]);

  const activeStream = orderedStreams[streamIndex];
  activeStreamRef.current = activeStream;

  useEffect(() => {
    setNextCountdown(null);
  }, [channelId, episodeId, contentId]);

  const isLiveRef = useRef(isLive);
  const initialTimeRef = useRef(initialTimeSeconds);
  const volumeRef = useRef(volume);
  const isMutedRef = useRef(isMuted);
  isLiveRef.current = isLive;
  initialTimeRef.current = initialTimeSeconds;
  volumeRef.current = volume;
  isMutedRef.current = isMuted;

  const ensureTelemetryBucket = () => {
    if (typeof window === 'undefined') return null;
    if (!window.__vexoraSwitchTelemetry) {
      window.__vexoraSwitchTelemetry = {
        current: null,
        history: [],
        failedSwitchCount: 0,
        hlsCreationCount: 0,
        hlsReuseCount: 0,
      };
    }
    return window.__vexoraSwitchTelemetry;
  };

  // Keep HTML5 video element and native Media3 volume & mute strictly synced from initial load
  useEffect(() => {
    const video = videoRef.current;
    const targetVol = Math.min(1, Math.max(0, volume));
    if (video) {
      if (Math.abs(video.volume - targetVol) > 0.005) {
        video.volume = targetVol;
      }
      if (video.muted !== isMuted) {
        video.muted = isMuted;
      }
    }
    if (activeAdapterRef.current?.engineName === 'android-media3') {
      activeAdapterRef.current.setVolume(targetVol);
      activeAdapterRef.current.setMuted(isMuted);
    }
  }, [volume, isMuted, activeStream?.streamUrl, retryNonce]);

  const scheduleAdjacentPrewarm = (delayMs = 120) => {
    if (!isLiveRef.current || !currentChannelIdRef.current) return;
    const nextIds = prefetchIdsRef.current.slice(0, 3);
    if (nextIds.length === 0) return;
    if (prefetchTimerRef.current !== null) {
      window.clearTimeout(prefetchTimerRef.current);
    }
    prefetchTimerRef.current = window.setTimeout(() => {
      prefetchTimerRef.current = null;
      if (document.hidden) return;
      prefetchAbortRef.current?.abort();
      const controller = new AbortController();
      prefetchAbortRef.current = controller;
      apiFetch('/api/live/channels/prewarm', {
        method: 'POST',
        signal: controller.signal,
        body: JSON.stringify({ channelIds: nextIds }),
      }).catch(() => {});
    }, delayMs);
  };

  const scheduleAdjacentPrewarmRef = useRef(scheduleAdjacentPrewarm);
  scheduleAdjacentPrewarmRef.current = scheduleAdjacentPrewarm;

  const triggerFailover = (reason: string) => {
    const currentOrdered = orderedStreamsRef.current;
    const currentActive = activeStreamRef.current;
    const currentIdx = currentActive
      ? currentOrdered.findIndex((s) => s.id === currentActive.id)
      : 0;
    const failedStream = currentActive || currentOrdered[Math.max(0, currentIdx)];
    const bucket = ensureTelemetryBucket();

    if (!failedStream) {
      setStatusMessage(null);
      setFatalError('All configured video stream sources are currently unavailable.');
      setBuffering(false);
      if (activeMetricRef.current && !activeMetricRef.current.failed) {
        activeMetricRef.current.failed = true;
        activeMetricRef.current.errorReason = reason;
        if (bucket) bucket.failedSwitchCount += 1;
      }
      return;
    }

    if (failedStreamIdsRef.current.key !== scopeKey) {
      failedStreamIdsRef.current = { key: scopeKey, ids: new Set() };
    }
    failedStreamIdsRef.current.ids.add(failedStream.id);
    if (isLiveRef.current && failedStream.id > 0) {
      markStreamRecentlyFailed(failedStream.id);
    }

    const candidates = currentOrdered.filter(
      (s) => s.id !== failedStream.id && !failedStreamIdsRef.current.ids.has(s.id)
    );
    const nextCandidate =
      candidates.find((s) => s.healthStatus !== 'offline' && !isStreamRecentlyFailed(s.id)) ||
      candidates.find((s) => s.healthStatus !== 'offline') ||
      candidates[0];

    if (channelId && failedStream.id > 0) {
      apiFetch(`/api/channels/${channelId}/streams/${failedStream.id}/failover-report`, {
        method: 'POST',
        body: JSON.stringify({
          reason,
          nextStreamId: nextCandidate?.id ?? null,
        }),
      }).catch(() => {});
    }

    if (nextCandidate) {
      activeAdapterRef.current?.stop();
      if (channelId && nextCandidate.id > 0) {
        onActiveStreamChangeRef.current?.(channelId, nextCandidate.id);
      }
      const nextDisplay = isLiveRef.current
        ? getLiveSourceDisplayName(
            title,
            nextCandidate,
            currentOrdered.findIndex((s) => s.id === nextCandidate.id) + 1
          )
        : nextCandidate.label;
      setStatusMessage(`Source interrupted. Switching to ${nextDisplay}...`);
      setSelectedStreamId(nextCandidate.id);
      return;
    }

    if (activeMetricRef.current && !activeMetricRef.current.failed) {
      activeMetricRef.current.failed = true;
      activeMetricRef.current.errorReason = reason;
      if (bucket) bucket.failedSwitchCount += 1;
    }

    if (isLiveRef.current) {
      const failedName = getLiveSourceDisplayName(title, failedStream, Math.max(0, currentIdx) + 1);
      setStatusMessage(null);
      setFatalError(
        currentOrdered.length > 1
          ? `${failedName} is currently down or unavailable. Select another source below or retry.`
          : `${failedName} is currently down or unavailable. Please retry.`
      );
      setBuffering(false);
      setIsPlaying(false);
      return;
    }

    setStatusMessage(null);
    setFatalError('All configured video stream sources are currently unavailable.');
    setBuffering(false);
  };

  const triggerFailoverRef = useRef(triggerFailover);
  triggerFailoverRef.current = triggerFailover;

  // Cleanly destroy adapters ONLY on component unmount so consecutive switches reuse Hls.js / ExoPlayer pipeline
  useEffect(() => {
    return () => {
      if (prefetchTimerRef.current !== null) {
        window.clearTimeout(prefetchTimerRef.current);
      }
      prefetchAbortRef.current?.abort();
      hlsAdapterRef.current?.destroy();
      hlsAdapterRef.current = null;
      nativeAdapterRef.current?.destroy();
      nativeAdapterRef.current = null;
      androidMedia3AdapterRef.current?.destroy();
      androidMedia3AdapterRef.current = null;
      activeAdapterRef.current = null;
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeStream?.streamUrl) {
      switchSeqRef.current += 1;
      if (prefetchTimerRef.current !== null) {
        window.clearTimeout(prefetchTimerRef.current);
        prefetchTimerRef.current = null;
      }
      prefetchAbortRef.current?.abort();
      hlsAdapterRef.current?.detach();
      nativeAdapterRef.current?.stop();
      androidMedia3AdapterRef.current?.stop();
      if (video) {
        video.pause();
        video.removeAttribute('src');
        video.load();
      }
      setBuffering(false);
      setIsPlaying(false);
      setStatusMessage(null);
      setFatalError(null);
      return;
    }

    switchSeqRef.current += 1;
    const seq = switchSeqRef.current;

    if (prefetchTimerRef.current !== null) {
      window.clearTimeout(prefetchTimerRef.current);
      prefetchTimerRef.current = null;
    }
    prefetchAbortRef.current?.abort();
    streamLoadStartedAtRef.current = Date.now();
    isPlayingRef.current = false;
    setIsPlaying(false);
    setBuffering(true);
    setStatusMessage(null);
    setFatalError(null);
    setAutoplayMutedNotice(false);
    setQualityLevels([]);
    setAudioTracks([]);
    setSubtitleTracks([]);

    mediaRecoverAttemptsRef.current = 0;
    networkRecoverAttemptsRef.current = 0;

    video.volume = Math.min(1, Math.max(0, volumeRef.current));
    video.muted = isMutedRef.current;

    const metric: SwitchMetricEntry = {
      seq,
      scopeKey,
      title,
      streamId: activeStream.id ?? null,
      streamUrl: activeStream.streamUrl,
      isLive,
      reusedHlsInstance: false,
      switchInitiatedAt: typeof performance !== 'undefined' ? performance.now() : Date.now(),
      manifestLoadedAt: null,
      firstSegmentLoadedAt: null,
      firstFrameRenderedAt: null,
      totalStartupMs: null,
      failed: false,
    };
    activeMetricRef.current = metric;
    const telemetryBucket = ensureTelemetryBucket();
    if (telemetryBucket) {
      telemetryBucket.current = metric;
      telemetryBucket.history.push(metric);
      if (telemetryBucket.history.length > 50) telemetryBucket.history.shift();
    }

    const rawTarget = activeStream.streamUrl;
    let checkUrlForExt = rawTarget;
    if (rawTarget.startsWith('/api/media-proxy?url=')) {
      try {
        checkUrlForExt = decodeURIComponent(rawTarget.split('url=')[1] || '');
      } catch {}
    }
    const isDirectVideoFile =
      !rawTarget.startsWith('universal-hls://') && isDirectVideoUrl(checkUrlForExt);

    const adapterCallbacks = {
      onManifestParsed: ({
        levels,
        switchSeq: cbSeq,
      }: {
        levels: Array<{ index: number; label: string }>;
        reusedInstance: boolean;
        switchSeq: number;
      }) => {
        if (seq !== switchSeqRef.current || cbSeq !== seq) return;
        const m = activeMetricRef.current;
        if (m && m.seq === seq && m.manifestLoadedAt === null) {
          m.manifestLoadedAt = performance.now();
        }
        setQualityLevels(levels);
        setActiveQuality(-1);
        lastPlaybackProgressRef.current = Date.now();
        if (video.readyState >= 2) {
          setBuffering(false);
        }
        setStatusMessage(null);
        scheduleAdjacentPrewarmRef.current(120);
      },
      onFragLoaded: (cbSeq: number) => {
        if (seq !== switchSeqRef.current || cbSeq !== seq) return;
        const m = activeMetricRef.current;
        if (m && m.seq === seq && m.firstSegmentLoadedAt === null) {
          m.firstSegmentLoadedAt = performance.now();
        }
      },
      onFragBuffered: (cbSeq: number) => {
        if (seq !== switchSeqRef.current || cbSeq !== seq) return;
        const m = activeMetricRef.current;
        if (m && m.seq === seq && m.firstSegmentLoadedAt === null) {
          m.firstSegmentLoadedAt = performance.now();
        }
        lastPlaybackProgressRef.current = Date.now();
        if (isBufferingRef.current) setBuffering(false);
        setStatusMessage(null);
      },
      onAudioTracksUpdated: (tracks: Array<{ index: number; label: string }>, activeIdx: number) => {
        if (seq !== switchSeqRef.current) return;
        setAudioTracks(tracks);
        setActiveAudio(activeIdx);
      },
      onSubtitleTracksUpdated: (tracks: Array<{ index: number; label: string }>, activeIdx: number) => {
        if (seq !== switchSeqRef.current) return;
        setSubtitleTracks(tracks);
        setActiveSubtitle(activeIdx);
      },
      onAutoplayMuted: () => {
        if (seq !== switchSeqRef.current) return;
        setIsMuted(true);
        setAutoplayMutedNotice(true);
      },
      onRecoveringMedia: (msg: string) => {
        if (seq !== switchSeqRef.current) return;
        setStatusMessage(msg);
      },
      onInstanceCreated: () => {
        if (telemetryBucket) telemetryBucket.hlsCreationCount += 1;
      },
      onInstanceReused: () => {
        metric.reusedHlsInstance = true;
        if (telemetryBucket) telemetryBucket.hlsReuseCount += 1;
      },
      onStateChange: (nextState: PlaybackState, cbSeq: number) => {
        if (seq !== switchSeqRef.current || cbSeq !== seq) return;
        if (nextState === 'playing') {
          isPlayingRef.current = true;
          setIsPlaying(true);
          setBuffering(false);
          setStatusMessage(null);
          lastPlaybackProgressRef.current = Date.now();
          const m = activeMetricRef.current;
          if (m && m.seq === seq && m.firstFrameRenderedAt === null) {
            const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
            m.firstFrameRenderedAt = nowPerf;
            m.totalStartupMs = Math.round(nowPerf - m.switchInitiatedAt);
          }
        } else if (nextState === 'paused') {
          isPlayingRef.current = false;
          setIsPlaying(false);
        } else if (nextState === 'buffering' || nextState === 'loading') {
          setBuffering(true);
        } else if (nextState === 'ended') {
          if (!isLiveRef.current && hasNext && autoPlayNext) {
            setNextCountdown(6);
          }
        }
      },
      onProgress: ({ currentTime: t, duration: d, switchSeq: cbSeq }: { currentTime: number; duration: number; switchSeq: number }) => {
        if (seq !== switchSeqRef.current || cbSeq !== seq) return;
        lastPlaybackProgressRef.current = Date.now();
        if (isBufferingRef.current && t > 0) setBuffering(false);
        setCurrentTime(t);
        if (d > 0) setDuration(d);
      },
      onEnded: (cbSeq: number) => {
        if (seq !== switchSeqRef.current || cbSeq !== seq) return;
        if (!isLiveRef.current && hasNext && autoPlayNext) {
          setNextCountdown(6);
        }
      },
      onError: ({ reason }: { reason: string; fatal: boolean }) => {
        if (seq !== switchSeqRef.current) return;
        triggerFailoverRef.current(reason);
      },
    };

    const getOrCreateHlsAdapter = () => {
      if (!hlsAdapterRef.current) {
        hlsAdapterRef.current = new HlsJsAdapter({
          hasFallbackSource: () => {
            const currentId = activeStreamRef.current?.id;
            return orderedStreamsRef.current.some(
              (s) =>
                s.id !== currentId &&
                !failedStreamIdsRef.current.ids.has(s.id) &&
                s.healthStatus !== 'offline'
            );
          },
          isPlayingNow: () => isPlayingRef.current,
        });
      }
      hlsAdapterRef.current.initialize(video, adapterCallbacks);
      return hlsAdapterRef.current;
    };

    const getOrCreateNativeAdapter = () => {
      if (!nativeAdapterRef.current) {
        nativeAdapterRef.current = new NativeHlsAdapter();
      }
      nativeAdapterRef.current.initialize(video, adapterCallbacks);
      return nativeAdapterRef.current;
    };

    const getOrCreateAndroidMedia3Adapter = () => {
      if (!androidMedia3AdapterRef.current) {
        androidMedia3AdapterRef.current = new AndroidMedia3Adapter();
      }
      androidMedia3AdapterRef.current.initialize(video, adapterCallbacks);
      return androidMedia3AdapterRef.current;
    };

    const useAndroidMedia3 =
      platform.capabilities.preferredPlaybackEngine === 'android-media3' &&
      AndroidMedia3Adapter.isSupported();

    if (isDirectVideoFile) {
      hlsAdapterRef.current?.destroy();
      hlsAdapterRef.current = null;
      if (useAndroidMedia3) {
        nativeAdapterRef.current?.stop();
        const androidAdapter = getOrCreateAndroidMedia3Adapter();
        activeAdapterRef.current = androidAdapter;
        androidAdapter.load({
          url: rawTarget,
          isLive,
          initialTimeSeconds: initialTimeRef.current,
          shouldAutoPlay: !userPausedRef.current,
          volume: volumeRef.current,
          muted: isMutedRef.current,
          lowMemoryMode: platform.capabilities.lowMemoryMode,
          switchSeq: seq,
        });
        return () => {
          androidAdapter.stop();
        };
      }
      const nativeAdapter = getOrCreateNativeAdapter();
      activeAdapterRef.current = nativeAdapter;
      nativeAdapter.load(
        {
          url: rawTarget,
          isLive,
          initialTimeSeconds: initialTimeRef.current,
          shouldAutoPlay: !userPausedRef.current,
          volume: volumeRef.current,
          muted: isMutedRef.current,
          lowMemoryMode: platform.capabilities.lowMemoryMode,
          switchSeq: seq,
        },
        { directMedia: true }
      );
      return () => {
        nativeAdapter.stop();
      };
    }

    let cancelled = false;
    let pollTimer: number | null = null;

    const mountHlsUrl = (resolvedHlsUrl: string) => {
      if (cancelled || seq !== switchSeqRef.current) return;
      const finalUrl = resolveApiUrl(resolvedHlsUrl);
      if (useAndroidMedia3) {
        hlsAdapterRef.current?.detach();
        nativeAdapterRef.current?.stop();
        const androidAdapter = getOrCreateAndroidMedia3Adapter();
        activeAdapterRef.current = androidAdapter;
        androidAdapter.load({
          url: finalUrl,
          isLive,
          initialTimeSeconds: initialTimeRef.current,
          shouldAutoPlay: !userPausedRef.current,
          volume: volumeRef.current,
          muted: isMutedRef.current,
          lowMemoryMode: platform.capabilities.lowMemoryMode,
          switchSeq: seq,
        });
      } else if (HlsJsAdapter.isSupported()) {
        nativeAdapterRef.current?.stop();
        androidMedia3AdapterRef.current?.stop();
        const hlsAdapter = getOrCreateHlsAdapter();
        activeAdapterRef.current = hlsAdapter;
        hlsAdapter.load({
          url: finalUrl,
          isLive,
          initialTimeSeconds: initialTimeRef.current,
          shouldAutoPlay: !userPausedRef.current,
          volume: volumeRef.current,
          muted: isMutedRef.current,
          lowMemoryMode: platform.capabilities.lowMemoryMode,
          switchSeq: seq,
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        androidMedia3AdapterRef.current?.stop();
        const nativeAdapter = getOrCreateNativeAdapter();
        activeAdapterRef.current = nativeAdapter;
        nativeAdapter.load({
          url: finalUrl,
          isLive,
          initialTimeSeconds: initialTimeRef.current,
          shouldAutoPlay: !userPausedRef.current,
          volume: volumeRef.current,
          muted: isMutedRef.current,
          lowMemoryMode: platform.capabilities.lowMemoryMode,
          switchSeq: seq,
        });
      } else {
        setStatusMessage(null);
        setFatalError('HLS playback is not supported in this browser.');
        setBuffering(false);
      }
    };

    if (rawTarget.startsWith('universal-hls://')) {
      const actualSourceUrl = rawTarget.slice('universal-hls://'.length);
      setStatusMessage('Analyzing media codecs & preparing HLS stream...');

      const startUniversalSession = async () => {
        try {
          const started = await apiFetch('/api/stream/start', {
            method: 'POST',
            body: JSON.stringify({
              movieId: contentId ? String(contentId) : undefined,
              episodeId: episodeId || undefined,
              channelId: channelId || undefined,
              sourceUrl: actualSourceUrl,
              preferHevc: platform.capabilities.supportsHevc,
            }),
          });

          if (cancelled || seq !== switchSeqRef.current) return;

          if (started.status === 'ready' && started.playlistUrl) {
            mountHlsUrl(started.playlistUrl);
            return;
          }

          if (started.status === 'failed') {
            triggerFailoverRef.current(started.error || 'Universal HLS processing failed');
            return;
          }

          const poll = async () => {
            if (cancelled || seq !== switchSeqRef.current) return;
            try {
              const st = await apiFetch(`/api/stream/status/${encodeURIComponent(started.sessionId)}`);
              if (cancelled || seq !== switchSeqRef.current) return;
              if (st.status === 'ready' && st.playlistUrl) {
                mountHlsUrl(st.playlistUrl);
                return;
              }
              if (st.status === 'failed') {
                triggerFailoverRef.current(st.error || 'Universal HLS transcoding failed');
                return;
              }
              setStatusMessage(
                st.status === 'queued'
                  ? 'Queued for HLS packaging...'
                  : `Preparing adaptive HLS stream (${st.progress || 0}%)...`
              );
              pollTimer = window.setTimeout(poll, 650);
            } catch (err: any) {
              if (!cancelled && seq === switchSeqRef.current) {
                triggerFailoverRef.current(err?.message || 'Unable to check HLS status');
              }
            }
          };

          pollTimer = window.setTimeout(poll, 500);
        } catch (err: any) {
          if (!cancelled && seq === switchSeqRef.current) {
            triggerFailoverRef.current(err?.message || 'Universal HLS startup failed');
          }
        }
      };

      void startUniversalSession();

      return () => {
        cancelled = true;
        if (pollTimer !== null) window.clearTimeout(pollTimer);
        activeAdapterRef.current?.stop();
      };
    }

    mountHlsUrl(activeStream.streamUrl);

    return () => {
      cancelled = true;
      if (pollTimer !== null) window.clearTimeout(pollTimer);
      activeAdapterRef.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeStream?.id, activeStream?.streamUrl, retryNonce]);

  useEffect(() => {
    if (!contentId && !channelId) return;
    const interval = setInterval(() => {
      const adapter = activeAdapterRef.current;
      const isNativeMedia3 = adapter?.engineName === 'android-media3';
      if (isNativeMedia3 && adapter) {
        if (adapter.getPlaybackState() !== 'playing') return;
        apiFetch('/api/watch-history', {
          method: 'POST',
          body: JSON.stringify({
            contentId: contentId || null,
            episodeId: episodeId || null,
            channelId: channelId || null,
            positionSeconds: Math.floor(adapter.getCurrentTime() || 0),
            durationSeconds: Math.floor(adapter.getDuration() || 0),
          }),
        }).catch(() => {});
        return;
      }
      const video = videoRef.current;
      if (!video || video.paused) return;
      apiFetch('/api/watch-history', {
        method: 'POST',
        body: JSON.stringify({
          contentId: contentId || null,
          episodeId: episodeId || null,
          channelId: channelId || null,
          positionSeconds: Math.floor(video.currentTime || 0),
          durationSeconds: Math.floor(video.duration || 0),
        }),
      }).catch(() => {});
    }, 10000);
    return () => clearInterval(interval);
  }, [contentId, episodeId, channelId]);

  useEffect(() => {
    if (activeAdapterRef.current?.engineName !== 'android-media3') return;
    const raf = window.requestAnimationFrame(() => {
      activeAdapterRef.current?.syncViewportRect?.();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isFullscreen, channelListOpen, isMobileOverlayActive, embedded]);

  useEffect(() => {
    activeAdapterRef.current?.setVideoFit?.(videoFit);
  }, [videoFit]);

  useEffect(() => {
    const onMediaCommand = (ev: Event) => {
      const action = (ev as CustomEvent<{ action?: string }>).detail?.action;
      if (!action) return;
      const adapter = activeAdapterRef.current;
      if (adapter?.engineName === 'android-media3') {
        if (action === 'play') {
          userPausedRef.current = false;
          adapter.play();
          isPlayingRef.current = true;
          setIsPlaying(true);
        } else if (action === 'pause' || action === 'stop') {
          userPausedRef.current = true;
          adapter.pause();
          isPlayingRef.current = false;
          setIsPlaying(false);
        } else if (action === 'play_pause') {
          togglePlay();
        } else if (action === 'fast_forward') {
          seekBySeconds(10);
        } else if (action === 'rewind') {
          seekBySeconds(-10);
        }
      }
    };
    window.addEventListener('vexora:media-command', onMediaCommand);
    return () => window.removeEventListener('vexora:media-command', onMediaCommand);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLive, duration]);

  useEffect(() => {
    if (nextCountdown === null) return;
    if (nextCountdown <= 0) {
      setNextCountdown(null);
      onNext?.();
      return;
    }
    const timer = setTimeout(() => setNextCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => clearTimeout(timer);
  }, [nextCountdown, onNext]);

  const handleVolumeChange = (val: number) => {
    const clamped = Math.min(1, Math.max(0, Number.isFinite(val) ? val : 0));
    const video = videoRef.current;
    volumeRef.current = clamped;
    isMutedRef.current = clamped === 0;
    setVolume(clamped);
    if (clamped > 0) {
      setAutoplayMutedNotice(false);
    }
    if (activeAdapterRef.current?.engineName === 'android-media3') {
      activeAdapterRef.current.setVolume(clamped);
      activeAdapterRef.current.setMuted(clamped === 0);
      setIsMuted(clamped === 0);
    }
    if (video) {
      video.volume = clamped;
      video.muted = clamped === 0;
      setIsMuted(clamped === 0);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const video = videoRef.current;
    if (!video) return;
    const isOuterContainer = e.target === containerRef.current;
    const isTv = platform.capabilities.isTv;

    if (e.key === 'Escape' || e.key === 'Backspace') {
      if (settingsMenu !== 'none') {
        e.preventDefault();
        e.stopPropagation();
        setSettingsMenu('none');
        return;
      }
      if (document.fullscreenElement) {
        e.preventDefault();
        e.stopPropagation();
        document.exitFullscreen?.().catch(() => {});
        return;
      }
      if (onBack && (!isTv || e.target === containerRef.current)) {
        e.preventDefault();
        e.stopPropagation();
        onBack();
      }
      return;
    }

    // Do not hijack Enter/Space when a specific player control button or menu item is focused
    if (!isOuterContainer) {
      return;
    }

    // On Smart TV inline player, allow D-pad arrows to move focus out to Navbar, controls, or channels
    if (
      isTv &&
      !isFullscreen &&
      (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')
    ) {
      return;
    }

    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      togglePlay();
    } else if (e.key === 'ArrowRight') {
      if (!isLive) seekBySeconds(10);
      else onNext?.();
    } else if (e.key === 'ArrowLeft') {
      if (!isLive) seekBySeconds(-10);
      else onPrevious?.();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const base = isMuted ? 0 : volume;
      handleVolumeChange(Math.min(1, Number((base + 0.1).toFixed(2))));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const base = isMuted ? 0 : volume;
      handleVolumeChange(Math.max(0, Number((base - 0.1).toFixed(2))));
    } else if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      toggleMute();
    } else if (e.key === 'f' || e.key === 'F') {
      toggleFullscreen();
    }
  };

  const togglePlay = () => {
    if (activeAdapterRef.current?.engineName === 'android-media3') {
      if (!isPlayingRef.current) {
        userPausedRef.current = false;
        activeAdapterRef.current.play();
        isPlayingRef.current = true;
        setIsPlaying(true);
      } else {
        userPausedRef.current = true;
        activeAdapterRef.current.pause();
        isPlayingRef.current = false;
        setIsPlaying(false);
      }
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      userPausedRef.current = false;
      if (isMobileViewport && embedded && !isMobileOverlayActive) {
        setLocalMobileExpanded(true);
      }
      video.play().catch(() => {});
    } else {
      userPausedRef.current = true;
      video.pause();
    }
  };

  const toggleMute = () => {
    if (activeAdapterRef.current?.engineName === 'android-media3') {
      const nextMuted = !isMutedRef.current;
      isMutedRef.current = nextMuted;
      activeAdapterRef.current.setMuted(nextMuted);
      if (!nextMuted && volumeRef.current === 0) {
        const restored = 0.9;
        volumeRef.current = restored;
        activeAdapterRef.current.setVolume(restored);
        setVolume(restored);
      }
      if (!nextMuted) {
        setAutoplayMutedNotice(false);
      }
      setIsMuted(nextMuted);
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    if (!nextMuted && video.volume === 0) {
      const restored = volume > 0 ? volume : 0.9;
      video.volume = restored;
      setVolume(restored);
    }
    if (!nextMuted) {
      setAutoplayMutedNotice(false);
    }
    setIsMuted(nextMuted);
  };

  const toggleFullscreen = () => {
    const el = containerRef.current;
    const videoEl = videoRef.current as any;
    if (!el) return;
    if (!document.fullscreenElement) {
      if (typeof el.requestFullscreen === 'function') {
        el.requestFullscreen()
          .then(() => {
            setIsFullscreen(true);
            if (isMobileViewport) {
              try {
                (screen.orientation as any)?.lock?.('landscape')?.catch?.(() => {});
              } catch {
                // ignore unsupported orientation lock
              }
            }
          })
          .catch(() => {
            if (videoEl && typeof videoEl.webkitEnterFullscreen === 'function') {
              try {
                videoEl.webkitEnterFullscreen();
              } catch {
                // ignore
              }
            }
          });
      } else if (videoEl && typeof videoEl.webkitEnterFullscreen === 'function') {
        try {
          videoEl.webkitEnterFullscreen();
        } catch {
          // ignore
        }
      }
    } else {
      document.exitFullscreen?.()
        .then(() => {
          setIsFullscreen(false);
          try {
            (screen.orientation as any)?.unlock?.();
          } catch {
            // ignore
          }
        })
        .catch(() => {});
    }
  };

  const seekBySeconds = (delta: number) => {
    if (activeAdapterRef.current?.engineName === 'android-media3') {
      setMobileTouchNonce((n) => n + 1);
      if (isLive) return;
      const cur = activeAdapterRef.current.getCurrentTime();
      const maxDur = activeAdapterRef.current.getDuration() || duration || cur + Math.max(0, delta);
      const nextT = Math.min(maxDur, Math.max(0, cur + delta));
      activeAdapterRef.current.seek(nextT);
      setCurrentTime(nextT);
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    setMobileTouchNonce((n) => n + 1);
    if (isLive) {
      if (video.seekable && video.seekable.length > 0) {
        const start = video.seekable.start(0);
        const end = video.seekable.end(video.seekable.length - 1);
        const target = Math.min(end, Math.max(start, video.currentTime + delta));
        video.currentTime = target;
      }
      return;
    }
    const maxDur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : duration || 0;
    const nextT = Math.min(maxDur, Math.max(0, video.currentTime + delta));
    video.currentTime = nextT;
    setCurrentTime(nextT);
  };

  const handleTogglePipOrFit = async () => {
    setMobileTouchNonce((n) => n + 1);
    const video = videoRef.current as any;
    if (video && typeof document !== 'undefined' && (document as any).pictureInPictureEnabled) {
      try {
        if ((document as any).pictureInPictureElement) {
          await (document as any).exitPictureInPicture();
          return;
        }
        if (typeof video.requestPictureInPicture === 'function' && video.readyState >= 1) {
          await video.requestPictureInPicture();
          return;
        }
      } catch {
        // Fallback to Screen Fit toggle if PiP is blocked
      }
    }
    setVideoFit((prev) => (prev === 'contain' ? 'cover' : 'contain'));
  };

  const handleMobileClose = () => {
    setMobileSettingsOpen(false);
    setSettingsMenu('none');
    setLocalMobileExpanded(false);
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    try {
      (screen.orientation as any)?.unlock?.();
    } catch {
      // ignore
    }
    if (embedded) {
      videoRef.current?.pause();
    }
    onBack?.();
  };

  const selectQuality = (lvlIndex: number) => {
    activeAdapterRef.current?.setQualityLevel(lvlIndex);
    setActiveQuality(lvlIndex);
    setSettingsMenu('none');
  };

  const selectAudio = (idx: number) => {
    activeAdapterRef.current?.setAudioTrack(idx);
    setActiveAudio(idx);
    setSettingsMenu('none');
  };

  const selectSubtitle = (idx: number) => {
    activeAdapterRef.current?.setSubtitleTrack(idx);
    setActiveSubtitle(idx);
    setSettingsMenu('none');
  };

  const applyMobileSeekAtPointer = (
    clientX: number,
    clientY: number,
    minVal: number,
    maxVal: number
  ) => {
    const bar = mobileSeekBarRef.current;
    if (!bar || maxVal <= minVal) return;
    const rect = bar.getBoundingClientRect();
    const ratio = isCssLandscapeRotated
      ? Math.min(1, Math.max(0, (clientY - rect.top) / Math.max(1, rect.height)))
      : Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    const targetTime = minVal + ratio * (maxVal - minVal);
    if (activeAdapterRef.current?.engineName === 'android-media3') {
      activeAdapterRef.current.seek(targetTime);
    } else if (videoRef.current) {
      videoRef.current.currentTime = targetTime;
    }
    setCurrentTime(targetTime);
    setMobileTouchNonce((n) => n + 1);
  };

  const mobileLandscapeContainerStyle: React.CSSProperties | undefined = isMobileOverlayActive
    ? isCssLandscapeRotated
      ? {
          width: `${viewportHeight}px`,
          height: `${viewportWidth}px`,
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%) rotate(90deg)',
          transformOrigin: 'center center',
        }
      : {
          top: 0,
          left: 0,
          width: '100vw',
          height: '100dvh',
        }
    : undefined;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={(e) => {
        if (!isMobileOverlayActive && isFullscreen) {
          setFsControlsVisible(true);
          setFsActivityNonce((n) => n + 1);
        }
        handleKeyDown(e);
      }}
      onMouseMove={() => {
        if (!isMobileOverlayActive && isFullscreen) {
          setFsControlsVisible(true);
          setFsActivityNonce((n) => n + 1);
        }
      }}
      style={mobileLandscapeContainerStyle}
      data-mobile-landscape={isMobileOverlayActive ? 'true' : undefined}
      data-native-transparent="true"
      className={
        isMobileOverlayActive
          ? 'fixed z-[70] flex items-center justify-center overflow-hidden bg-black focus:outline-none select-none'
          : isFullscreen
          ? 'tv-focusable group relative flex h-full w-full flex-col overflow-hidden bg-black focus:outline-none'
          : embedded
          ? 'tv-focusable group relative flex w-full flex-col bg-black focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400'
          : 'tv-focusable group relative flex w-full flex-col rounded-xl border border-white/10 bg-black focus:outline-none focus-visible:ring-2 focus-visible:ring-pink-400'
      }
    >
      <div
        data-native-transparent="true"
        className={
          isMobileOverlayActive
            ? 'contents'
            : isFullscreen
            ? 'relative flex-1 min-h-0 w-full overflow-hidden bg-black'
            : embedded
            ? 'relative aspect-video w-full overflow-hidden bg-black'
            : 'relative aspect-video w-full overflow-hidden rounded-t-[11px] bg-black'
        }
      >
      <video
        ref={videoRef}
        poster={posterUrl}
        autoPlay
        playsInline
        preload="auto"
        onClick={() => {
          if (isMobileOverlayActive) {
            if (mobileSettingsOpen) {
              setMobileSettingsOpen(false);
              return;
            }
            setMobileControlsVisible((prev) => !prev);
            setMobileTouchNonce((n) => n + 1);
            return;
          }
          togglePlay();
        }}
        onPlay={() => {
          const el = videoRef.current;
          if (el && el.readyState >= 2) {
            setIsPlaying(true);
            isPlayingRef.current = true;
          }
          lastPlaybackProgressRef.current = Date.now();
        }}
        onPause={() => {
          setIsPlaying(false);
          isPlayingRef.current = false;
        }}
        onWaiting={() => setBuffering(true)}
        onPlaying={() => {
          isPlayingRef.current = true;
          setIsPlaying(true);
          setBuffering(false);
          setStatusMessage(null);
          lastPlaybackProgressRef.current = Date.now();
          const m = activeMetricRef.current;
          if (m && m.seq === switchSeqRef.current && m.firstFrameRenderedAt === null) {
            const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
            m.firstFrameRenderedAt = nowPerf;
            m.totalStartupMs = Math.round(nowPerf - m.switchInitiatedAt);
          }
        }}
        onCanPlay={() => {
          lastPlaybackProgressRef.current = Date.now();
          setBuffering(false);
          setStatusMessage(null);
          const el = videoRef.current;
          if (el && el.paused && !userPausedRef.current) {
            el.play().catch(() => {});
          }
        }}
        onTimeUpdate={() => {
          lastPlaybackProgressRef.current = Date.now();
          if (isBufferingRef.current) setBuffering(false);
          setCurrentTime(videoRef.current?.currentTime || 0);
        }}
        onVolumeChange={() => {
          const el = videoRef.current;
          if (!el) return;
          setIsMuted(el.muted);
          if (!el.muted && Math.abs(el.volume - volumeRef.current) > 0.01) {
            setVolume(el.volume);
          }
        }}
        onLoadedMetadata={() => setDuration(videoRef.current?.duration || 0)}
        onEnded={() => {
          if (!isLive && hasNext && autoPlayNext) {
            setNextCountdown(6);
          }
        }}
        onError={() => {
          if (!videoRef.current?.getAttribute('src')) return;
          if (orderedStreams.length > 0 && !fatalError) {
            triggerFailover('HTML5 Video element decode/network error');
          }
        }}
        className={`native-video-surface-slot h-full w-full cursor-pointer ${
          isMobileOverlayActive && videoFit === 'cover' ? 'object-cover' : 'object-contain'
        }`}
      />

      {!isLive && !isMobileOverlayActive && (!isPlaying || (isFullscreen && fsControlsVisible)) && (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-4">
          <div className="rounded-lg bg-black/75 px-3 py-1.5">
            <h2 className="font-display text-sm font-bold text-white sm:text-base">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-300">{subtitle}</p>}
          </div>

          {activeStream && (
            <div className="hidden sm:flex items-center gap-2 rounded-md bg-black/75 px-2.5 py-1 text-xs text-slate-200">
              <span>{activeStream.label}</span>
              {orderedStreams.length > 1 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-amber-300">
                    Source {streamIndex + 1}/{orderedStreams.length}
                  </span>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {isFullscreen && remoteOsd && (remoteOsd.digits || remoteOsd.notice) && (
        <div className="pointer-events-none absolute right-5 top-16 z-30 min-w-[200px] rounded-2xl border border-pink-500/40 bg-[#0D1018]/90 px-4 py-3 shadow-2xl backdrop-blur-md">
          {remoteOsd.digits ? (
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-pink-400">
                Remote Tune
              </span>
              <p className="font-mono-num text-2xl font-extrabold tracking-wider text-white">
                CH {remoteOsd.digits}
              </p>
              <p className="truncate text-xs text-slate-300">
                {remoteOsd.previewName || 'Searching channel number...'}
              </p>
            </div>
          ) : (
            <p className="font-mono-num text-sm font-bold text-white">{remoteOsd.notice}</p>
          )}
        </div>
      )}

      {orderedStreams.length === 0 && !fatalError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0D14]/95 p-6 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-pink-500/30 bg-pink-500/10 text-pink-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <p className="mt-3 font-display text-base font-bold text-white">
            {hasConfiguredLiveSources ? 'No Active Sources' : 'Stream URL Pending'}
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-400">
            {hasConfiguredLiveSources
              ? 'No active live stream URLs are enabled for this channel.'
              : 'This channel logo is ready. Add its HLS (.m3u8) stream URL in the Admin Console to start live playback.'}
          </p>
        </div>
      )}

      {(buffering || statusMessage) && orderedStreams.length > 0 && !fatalError && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
          <div className="rounded-full bg-black/60 p-2.5">
            <RefreshCw className="h-7 w-7 animate-spin text-amber-400" />
          </div>
          {statusMessage && (
            <p className="mt-3 max-w-md rounded-lg bg-black/80 px-3 py-1.5 text-xs font-medium text-amber-200">
              {statusMessage}
            </p>
          )}
        </div>
      )}

      {!isMobileOverlayActive &&
        !isPlaying &&
        !buffering &&
        !fatalError &&
        orderedStreams.length > 0 &&
        nextCountdown === null && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label="Play video"
            className="absolute inset-0 flex items-center justify-center bg-transparent"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-[#0F1117] shadow-2xl transition-transform group-hover:scale-105">
              <Play className="ml-1 h-7 w-7 fill-current" />
            </span>
          </button>
        )}

      {autoplayMutedNotice && isMuted && isPlaying && (
        <button
          type="button"
          onClick={() => {
            if (isMuted) {
              toggleMute();
            } else {
              setAutoplayMutedNotice(false);
            }
          }}
          className={`absolute right-4 z-30 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/80 px-3 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur-md hover:bg-white/15 ${
            isMobileOverlayActive ? 'top-16' : 'top-14'
          }`}
        >
          <VolumeX className="h-3.5 w-3.5 text-amber-400" />
          <span>Tap to Unmute</span>
        </button>
      )}

      {fatalError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden bg-black/85 p-6 text-center backdrop-blur-sm">
          {isPrivateHttpBlocked && posterUrl && (
            <img
              src={posterUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 blur-sm"
            />
          )}
          <div className="relative z-10 flex flex-col items-center">
            {isPrivateHttpBlocked && primaryDirectHttpUrl ? (
              <a
                href={primaryDirectHttpUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Play video now"
                className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-r from-[#9333EA] to-[#EC4899] text-white shadow-2xl transition-transform hover:scale-105"
              >
                <Play className="ml-1 h-7 w-7 fill-current" />
              </a>
            ) : (
              <AlertTriangle className="h-10 w-10 text-red-400" />
            )}
            <p className="mt-3 max-w-md text-sm font-medium text-white">
              {isPrivateHttpBlocked
                ? 'Ready for direct BDIX playback — click Play below to start auto-playing in full HD.'
                : fatalError}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              {!isLive && primaryDirectHttpUrl && (
                <>
                  <a
                    href={primaryDirectHttpUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#9333EA] to-[#EC4899] px-4 py-2 text-xs font-semibold text-white hover:brightness-110"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Play Now</span>
                  </a>
                  <a
                    href={
                      typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent)
                        ? `intent://${primaryDirectHttpUrl.replace(/^https?:\/\//i, '')}#Intent;scheme=http;type=video/mp4;action=android.intent.action.VIEW;end`
                        : `vlc://${primaryDirectHttpUrl}`
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Open in VLC / Player</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(primaryDirectHttpUrl).catch(() => {});
                      setCopiedUrl(true);
                      setTimeout(() => setCopiedUrl(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/15"
                  >
                    {copiedUrl ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedUrl ? 'Copied' : 'Copy Stream URL'}</span>
                  </button>
                </>
              )}
              {isLive && orderedStreams.length > 0 && (
                <div className="mb-1 flex flex-wrap items-center justify-center gap-2">
                  {orderedStreams.map((s, idx) => {
                    const isCurrent = streamIndex === idx;
                    const labelText = getLiveSourceDisplayName(title, s, idx + 1);
                    return (
                      <button
                        key={s.id || idx}
                        type="button"
                        onClick={() => {
                          clearStreamRecentlyFailed(s.id);
                          failedStreamIdsRef.current.ids.delete(s.id);
                          setFatalError(null);
                          setSelectedStreamId(s.id);
                          setRetryNonce((n) => n + 1);
                        }}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          isCurrent
                            ? 'border-red-400/50 bg-red-500/20 text-red-200 hover:bg-red-500/30'
                            : 'border-white/20 bg-white/10 text-white hover:bg-amber-500 hover:border-amber-500 hover:text-slate-950'
                        }`}
                      >
                        {labelText}
                        {isCurrent ? ' (Current)' : ''}
                      </button>
                    );
                  })}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  const targetId = activeStream?.id ?? orderedStreams[0]?.id ?? null;
                  if (targetId) {
                    clearStreamRecentlyFailed(targetId);
                    failedStreamIdsRef.current.ids.delete(targetId);
                  }
                  setFatalError(null);
                  setSelectedStreamId(targetId);
                  setRetryNonce((n) => n + 1);
                }}
                className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
              >
                {isLive ? 'Retry Current Source' : 'Retry Inline'}
              </button>
            </div>
          </div>
        </div>
      )}

      {nextCountdown !== null && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-6 text-center">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Up Next</p>
          <p className="mt-1 font-display text-xl font-bold text-white">
            Starting next episode in {nextCountdown}s
          </p>
          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setNextCountdown(null);
                onNext?.();
              }}
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              Play Next Now
            </button>
            <button
              type="button"
              onClick={() => setNextCountdown(null)}
              className="rounded-lg border border-white/20 px-4 py-2 text-xs font-medium text-white hover:bg-white/10"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {isMobileOverlayActive && (
        <>
          {/* Mobile Full-Screen Top Bar */}
          <div
            className={`absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 bg-gradient-to-b from-black/85 via-black/45 to-transparent px-3.5 pb-8 pt-[max(0.75rem,env(safe-area-inset-top))] transition-opacity duration-200 ${
              !channelListOpen && (mobileControlsVisible || fatalError || orderedStreams.length === 0)
                ? 'opacity-100'
                : 'pointer-events-none opacity-0'
            }`}
          >
            <div className="flex min-w-0 items-center gap-2">
              {isLive && (
                <span className="shrink-0 rounded bg-red-600/90 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  LIVE
                </span>
              )}
              <button
                type="button"
                onClick={handleMobileClose}
                aria-label="Close player"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/15"
              >
                <X className="h-5 w-5" />
              </button>
              <h2 className="truncate font-display text-sm font-semibold text-white drop-shadow sm:text-base">
                {title}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {canShowChannelList && onToggleChannelList && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileTouchNonce((n) => n + 1);
                    onToggleChannelList();
                  }}
                  aria-label={channelListLabel}
                  aria-expanded={channelListOpen}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                    channelListOpen ? 'bg-pink-600 text-white' : 'text-white hover:bg-white/15'
                  }`}
                >
                  <List className="h-5 w-5" />
                </button>
              )}

              <button
                type="button"
                onClick={handleTogglePipOrFit}
                aria-label="Picture in picture or screen fit"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-white/15"
              >
                {typeof document !== 'undefined' && (document as any).pictureInPictureEnabled ? (
                  <PictureInPicture2 className="h-5 w-5" />
                ) : (
                  <Scan className="h-5 w-5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileTouchNonce((n) => n + 1);
                  toggleFullscreen();
                }}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen landscape'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-white/15"
              >
                {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Center Playback Controls (Rewind 15s / Play-Pause / Forward 15s) */}
          {mobileControlsVisible &&
            !channelListOpen &&
            !buffering &&
            !fatalError &&
            orderedStreams.length > 0 &&
            nextCountdown === null && (
              <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center gap-8 sm:gap-12">
                <button
                  type="button"
                  onClick={() => seekBySeconds(-15)}
                  aria-label="Rewind 15 seconds"
                  className="pointer-events-auto relative flex h-12 w-12 items-center justify-center rounded-full text-white/95 active:scale-95 hover:bg-white/10"
                >
                  <RotateCcw className="h-8 w-8 stroke-[1.6]" />
                  <span className="absolute mt-1 font-mono-num text-[9px] font-bold">15</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMobileTouchNonce((n) => n + 1);
                    togglePlay();
                  }}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="pointer-events-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white shadow-2xl backdrop-blur-sm active:scale-95"
                >
                  {isPlaying ? (
                    <Pause className="h-8 w-8 fill-current" />
                  ) : (
                    <Play className="ml-1 h-8 w-8 fill-current" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => seekBySeconds(15)}
                  aria-label="Forward 15 seconds"
                  className="pointer-events-auto relative flex h-12 w-12 items-center justify-center rounded-full text-white/95 active:scale-95 hover:bg-white/10"
                >
                  <RotateCw className="h-8 w-8 stroke-[1.6]" />
                  <span className="absolute mt-1 font-mono-num text-[9px] font-bold">15</span>
                </button>
              </div>
            )}

          {/* Mobile Bottom Bar (Red Seekbar + Time/LIVE + Next + Settings) */}
          <div
            className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/65 to-transparent px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-10 transition-opacity duration-200 ${
              mobileControlsVisible && !channelListOpen && !fatalError
                ? 'opacity-100'
                : 'pointer-events-none opacity-0'
            }`}
          >
            {(() => {
              const video = videoRef.current;
              let pct = 100;
              let minRange = 0;
              let maxRange = duration || 100;
              let curVal = Math.min(currentTime, maxRange);

              if (!isLive) {
                pct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
              } else if (video && video.seekable && video.seekable.length > 0) {
                const start = video.seekable.start(0);
                const end = video.seekable.end(video.seekable.length - 1);
                if (end - start > 5) {
                  minRange = start;
                  maxRange = end;
                  curVal = Math.min(end, Math.max(start, currentTime));
                  pct = Math.min(100, Math.max(0, ((curVal - start) / (end - start)) * 100));
                }
              }

              return (
                <div
                  ref={mobileSeekBarRef}
                  role="slider"
                  tabIndex={0}
                  aria-label={isLive ? 'Live stream progress' : 'Seek video timeline'}
                  aria-valuemin={Math.round(minRange)}
                  aria-valuemax={Math.round(maxRange)}
                  aria-valuenow={Math.round(curVal)}
                  onPointerDown={(e) => {
                    isSeekingMobileRef.current = true;
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    applyMobileSeekAtPointer(e.clientX, e.clientY, minRange, maxRange);
                  }}
                  onPointerMove={(e) => {
                    if (!isSeekingMobileRef.current) return;
                    applyMobileSeekAtPointer(e.clientX, e.clientY, minRange, maxRange);
                  }}
                  onPointerUp={() => {
                    isSeekingMobileRef.current = false;
                  }}
                  onPointerCancel={() => {
                    isSeekingMobileRef.current = false;
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight') {
                      e.preventDefault();
                      seekBySeconds(10);
                    } else if (e.key === 'ArrowLeft') {
                      e.preventDefault();
                      seekBySeconds(-10);
                    }
                  }}
                  className="relative mb-2 flex h-5 w-full cursor-pointer items-center touch-none"
                >
                  <div className="relative h-1 w-full rounded-full bg-white/35">
                    <div
                      className="h-full rounded-full bg-red-500"
                      style={{ width: `${pct}%` }}
                    />
                    <span
                      className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500 shadow"
                      style={{ left: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })()}

            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-3">
                {!isLive ? (
                  <span className="font-mono-num text-xs font-medium text-white tabular-nums whitespace-nowrap">
                    {formatTimecode(currentTime)} / {formatTimecode(duration)}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-white whitespace-nowrap">
                    <span className="h-2 w-2 rounded-full bg-red-500" />
                    <span>LIVE</span>
                  </span>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMobileTouchNonce((n) => n + 1);
                    toggleMute();
                  }}
                  aria-label={isMuted ? 'Unmute' : 'Mute'}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-200 hover:bg-white/15 hover:text-white"
                >
                  {isMuted ? <VolumeX className="h-4 w-4 text-amber-400" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onInput={(e) => {
                    setMobileTouchNonce((n) => n + 1);
                    handleVolumeChange(Number((e.target as HTMLInputElement).value));
                  }}
                  onChange={(e) => {
                    setMobileTouchNonce((n) => n + 1);
                    handleVolumeChange(Number(e.target.value));
                  }}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  aria-label="Volume"
                  className="w-16 sm:w-24 cursor-pointer accent-amber-400"
                />
              </div>

              <div className="flex shrink-0 items-center gap-3">
                {hasPrevious && onPrevious && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileTouchNonce((n) => n + 1);
                      onPrevious();
                    }}
                    aria-label={isLive ? 'Previous channel' : 'Previous episode'}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
                  >
                    <SkipBack className="h-4 w-4 fill-current" />
                    <span>Prev</span>
                  </button>
                )}

                {hasNext && onNext && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileTouchNonce((n) => n + 1);
                      onNext();
                    }}
                    aria-label={isLive ? 'Next channel' : 'Next episode'}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
                  >
                    <SkipForward className="h-4 w-4 fill-current" />
                    <span>Next</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMobileTouchNonce((n) => n + 1);
                    setMobileSettingsOpen((prev) => !prev);
                  }}
                  aria-label="Player settings"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
                >
                  <Settings className="h-4 w-4" />
                  <span>Settings</span>
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Unified Settings Sheet */}
          {mobileSettingsOpen && (
            <>
              <div
                aria-hidden="true"
                onClick={() => setMobileSettingsOpen(false)}
                className="absolute inset-0 z-30 bg-black/50"
              />
              <div className="absolute bottom-14 right-4 z-40 max-h-[75%] w-72 overflow-y-auto rounded-2xl border border-white/15 bg-[#10131C]/95 p-3 text-white shadow-2xl backdrop-blur-xl">
                <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Settings
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileSettingsOpen(false)}
                    aria-label="Close settings"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-3">
                  <div>
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Screen Fit
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setVideoFit('contain')}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                          videoFit === 'contain'
                            ? 'bg-red-600 text-white'
                            : 'bg-white/10 text-slate-200 hover:bg-white/15'
                        }`}
                      >
                        Fit Screen
                      </button>
                      <button
                        type="button"
                        onClick={() => setVideoFit('cover')}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                          videoFit === 'cover'
                            ? 'bg-red-600 text-white'
                            : 'bg-white/10 text-slate-200 hover:bg-white/15'
                        }`}
                      >
                        Fill Zoom
                      </button>
                    </div>
                  </div>

                  {((isLive && orderedStreams.length >= 1) || orderedStreams.length > 1) && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {isLive ? 'Stream Sources' : 'Failover Sources'}
                      </p>
                      <div className="space-y-1">
                        {orderedStreams.map((s, idx) => {
                          const badge = isLive ? getLivePriorityBadge(s) : null;
                          const labelText = isLive
                            ? getLiveSourceDisplayName(title, s, idx + 1)
                            : s.label;
                          const isCurrent = streamIndex === idx;
                          return (
                            <button
                              key={s.id || idx}
                              type="button"
                              onClick={() => {
                                clearStreamRecentlyFailed(s.id);
                                failedStreamIdsRef.current.ids.delete(s.id);
                                setFatalError(null);
                                setSelectedStreamId(s.id);
                                setRetryNonce((n) => n + 1);
                                setMobileSettingsOpen(false);
                              }}
                              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs ${
                                isCurrent
                                  ? 'bg-amber-500 text-slate-950 font-semibold'
                                  : 'bg-white/5 text-slate-200 hover:bg-white/10'
                              }`}
                            >
                              <span className="truncate">{labelText}</span>
                              {isLive && badge && (
                                <span className="inline-flex shrink-0 items-center gap-1 font-mono-num text-[10px]">
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                      isCurrent ? 'bg-slate-950' : badge.dotClass
                                    }`}
                                  />
                                  <span>{badge.text}</span>
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {qualityLevels.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Video Quality
                      </p>
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            selectQuality(-1);
                            setMobileSettingsOpen(false);
                          }}
                          className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs ${
                            activeQuality === -1
                              ? 'bg-amber-500 text-slate-950 font-semibold'
                              : 'bg-white/5 text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          Auto (Adaptive ABR)
                        </button>
                        {qualityLevels.map((lvl) => (
                          <button
                            key={lvl.index}
                            type="button"
                            onClick={() => {
                              selectQuality(lvl.index);
                              setMobileSettingsOpen(false);
                            }}
                            className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-mono-num ${
                              activeQuality === lvl.index
                                ? 'bg-amber-500 text-slate-950 font-semibold'
                                : 'bg-white/5 text-slate-200 hover:bg-white/10'
                            }`}
                          >
                            {lvl.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {audioTracks.length > 1 && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Audio Language
                      </p>
                      <div className="space-y-1">
                        {audioTracks.map((t) => (
                          <button
                            key={t.index}
                            type="button"
                            onClick={() => {
                              selectAudio(t.index);
                              setMobileSettingsOpen(false);
                            }}
                            className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs ${
                              activeAudio === t.index
                                ? 'bg-amber-500 text-slate-950 font-semibold'
                                : 'bg-white/5 text-slate-200 hover:bg-white/10'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {subtitleTracks.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Subtitles / CC
                      </p>
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            selectSubtitle(-1);
                            setMobileSettingsOpen(false);
                          }}
                          className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs ${
                            activeSubtitle === -1
                              ? 'bg-amber-500 text-slate-950 font-semibold'
                              : 'bg-white/5 text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          Off
                        </button>
                        {subtitleTracks.map((t) => (
                          <button
                            key={t.index}
                            type="button"
                            onClick={() => {
                              selectSubtitle(t.index);
                              setMobileSettingsOpen(false);
                            }}
                            className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs ${
                              activeSubtitle === t.index
                                ? 'bg-amber-500 text-slate-950 font-semibold'
                                : 'bg-white/5 text-slate-200 hover:bg-white/10'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Mobile/Tablet Overlay List View Drawer */}
          {canShowChannelList ? mobileChannelDrawer : null}
        </>
      )}
      </div>

      {!isMobileOverlayActive && (
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className={
          isFullscreen
            ? `absolute inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[#0E1119]/95 px-4 py-2.5 transition-opacity duration-200 ${
                fsControlsVisible ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`
            : embedded
            ? 'relative z-20 border-t border-white/10 bg-[#0E1119] px-4 py-2.5'
            : 'relative z-20 rounded-b-[11px] border-t border-white/10 bg-[#0E1119] px-4 py-2.5'
        }
      >
        {!isLive && (
          <div className="mb-2 flex items-center gap-3">
            <span className="font-mono-num text-xs text-slate-300">{formatTimecode(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={Math.min(currentTime, duration || 100)}
              onChange={(e) => {
                const t = Number(e.target.value);
                if (activeAdapterRef.current?.engineName === 'android-media3') {
                  activeAdapterRef.current.seek(t);
                } else if (videoRef.current) {
                  videoRef.current.currentTime = t;
                }
                setCurrentTime(t);
              }}
              aria-label="Seek video timeline"
              className="h-1 flex-1 cursor-pointer accent-amber-400"
            />
            <span className="font-mono-num text-xs text-slate-400">{formatTimecode(duration)}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {hasPrevious && onPrevious && (
              <button
                type="button"
                onClick={onPrevious}
                aria-label={isLive ? 'Previous channel' : 'Previous episode'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10"
              >
                {isLive ? <ChevronLeft className="h-5 w-5" /> : <SkipBack className="h-4 w-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400"
            >
              {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
            </button>

            {hasNext && onNext && (
              <button
                type="button"
                onClick={onNext}
                aria-label={isLive ? 'Next channel' : 'Next episode'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10"
              >
                {isLive ? <ChevronRight className="h-5 w-5" /> : <SkipForward className="h-4 w-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onInput={(e) => handleVolumeChange(Number((e.target as HTMLInputElement).value))}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              aria-label="Volume"
              className="w-16 sm:w-20 cursor-pointer accent-amber-400"
            />
          </div>

          <div className="relative flex items-center gap-1.5">
            {isPrivateHttpBlocked && primaryDirectHttpUrl && (
              <a
                href={primaryDirectHttpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-pink-600/90 px-2.5 text-xs font-semibold text-white hover:bg-pink-500"
                title="Open direct BDIX HTTP stream"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Direct Play</span>
              </a>
            )}

            {((isLive && orderedStreams.length >= 1) || orderedStreams.length > 1) && (
              <button
                type="button"
                onClick={() => setSettingsMenu(settingsMenu === 'source' ? 'none' : 'source')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/10 px-2.5 text-xs font-medium text-white hover:bg-white/20"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sources ({orderedStreams.length})</span>
              </button>
            )}

            {audioTracks.length > 1 && (
              <button
                type="button"
                onClick={() => setSettingsMenu(settingsMenu === 'audio' ? 'none' : 'audio')}
                aria-label="Audio tracks"
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-white/10 px-2.5 text-xs font-medium text-white hover:bg-white/20"
              >
                <Languages className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Audio</span>
              </button>
            )}

            {subtitleTracks.length > 0 && (
              <button
                type="button"
                onClick={() => setSettingsMenu(settingsMenu === 'subs' ? 'none' : 'subs')}
                aria-label="Subtitles"
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-white/10 px-2.5 text-xs font-medium text-white hover:bg-white/20"
              >
                <Captions className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">CC</span>
              </button>
            )}

            {qualityLevels.length > 0 && (
              <button
                type="button"
                onClick={() => setSettingsMenu(settingsMenu === 'quality' ? 'none' : 'quality')}
                aria-label="Quality selection"
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-white/10 px-2.5 text-xs font-medium text-white hover:bg-white/20"
              >
                <Settings2 className="h-3.5 w-3.5" />
                <span className="font-mono-num">
                  {activeQuality === -1
                    ? 'Auto'
                    : qualityLevels.find((q) => q.index === activeQuality)?.label || 'Auto'}
                </span>
              </button>
            )}

            {onToggleChannelList && (
              <button
                type="button"
                onClick={onToggleChannelList}
                aria-label={channelListLabel}
                aria-expanded={channelListOpen}
                title={channelListLabel}
                className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                  channelListOpen
                    ? 'bg-pink-600 text-white'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="Toggle fullscreen"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-white/10"
            >
              {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            </button>

            {settingsMenu !== 'none' && (
              <div
                role="dialog"
                aria-label="Player settings"
                data-tv-trap="true"
                className={`absolute bottom-full right-0 z-30 mb-2 rounded-xl border border-white/15 bg-[#0F131C]/95 p-1.5 shadow-2xl backdrop-blur-md ${
                  settingsMenu === 'source' ? 'w-64' : 'w-56'
                }`}
              >
                {settingsMenu === 'quality' && (
                  <>
                    <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Video Quality
                    </div>
                    <button
                      type="button"
                      onClick={() => selectQuality(-1)}
                      className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs ${
                        activeQuality === -1 ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      Auto (Adaptive ABR)
                    </button>
                    {qualityLevels.map((lvl) => (
                      <button
                        key={lvl.index}
                        type="button"
                        onClick={() => selectQuality(lvl.index)}
                        className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-mono-num ${
                          activeQuality === lvl.index
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </>
                )}

                {settingsMenu === 'audio' && (
                  <>
                    <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Audio Language
                    </div>
                    {audioTracks.map((t) => (
                      <button
                        key={t.index}
                        type="button"
                        onClick={() => selectAudio(t.index)}
                        className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs ${
                          activeAudio === t.index ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </>
                )}

                {settingsMenu === 'subs' && (
                  <>
                    <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Subtitles / CC
                    </div>
                    <button
                      type="button"
                      onClick={() => selectSubtitle(-1)}
                      className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs ${
                        activeSubtitle === -1 ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      Off
                    </button>
                    {subtitleTracks.map((t) => (
                      <button
                        key={t.index}
                        type="button"
                        onClick={() => selectSubtitle(t.index)}
                        className={`w-full rounded-lg px-2.5 py-1.5 text-left text-xs ${
                          activeSubtitle === t.index
                            ? 'bg-amber-500 text-slate-950 font-semibold'
                            : 'text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </>
                )}

                {settingsMenu === 'source' && (
                  <>
                    <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {isLive ? 'Stream Sources' : 'Failover Stream Priority'}
                    </div>
                    {orderedStreams.map((s, idx) => {
                      const badge = isLive ? getLivePriorityBadge(s) : null;
                      const labelText = isLive
                        ? getLiveSourceDisplayName(title, s, idx + 1)
                        : s.label;
                      const isCurrent = streamIndex === idx;
                      return (
                        <button
                          key={s.id || idx}
                          type="button"
                          onClick={() => {
                            clearStreamRecentlyFailed(s.id);
                            failedStreamIdsRef.current.ids.delete(s.id);
                            setFatalError(null);
                            setSelectedStreamId(s.id);
                            setRetryNonce((n) => n + 1);
                            setSettingsMenu('none');
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs ${
                            isCurrent
                              ? 'bg-amber-500 text-slate-950 font-semibold'
                              : 'text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-1.5">
                            <span className="truncate">{labelText}</span>
                            {isCurrent && (
                              <span className="shrink-0 rounded bg-slate-950/20 px-1 py-0.5 text-[9px] font-extrabold uppercase tracking-wider">
                                Active
                              </span>
                            )}
                          </span>
                          {isLive && badge ? (
                            <span className="inline-flex shrink-0 items-center gap-1.5 font-mono-num text-[10px]">
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  isCurrent ? 'bg-slate-950' : badge.dotClass
                                }`}
                              />
                              <span className={isCurrent ? 'text-slate-950' : badge.badgeClass}>
                                {badge.text}
                              </span>
                            </span>
                          ) : (
                            <span className="font-mono-num text-[10px] opacity-80">P{s.priority}</span>
                          )}
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Desktop/Web/TV Fullscreen List View Drawer */}
      {!isMobileOverlayActive && isFullscreen && canShowChannelList ? fullscreenDrawer : null}
    </div>
  );
}
