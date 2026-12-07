import type { PlaybackEngineName } from '../platform/detectPlatform.ts';

export interface PlaybackQualityLevel {
  index: number;
  label: string;
}

export interface PlaybackTrackOption {
  index: number;
  label: string;
}

export type PlaybackState =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'buffering'
  | 'ended'
  | 'error';

export interface PlaybackLoadRequest {
  url: string;
  isLive: boolean;
  initialTimeSeconds?: number;
  shouldAutoPlay: boolean;
  volume: number;
  muted: boolean;
  lowMemoryMode?: boolean;
  switchSeq: number;
}

export interface PlaybackErrorEvent {
  reason: string;
  fatal: boolean;
  isStartupFailure?: boolean;
}

export interface NativeViewportRect {
  x: number;
  y: number;
  width: number;
  height: number;
  viewportWidth: number;
  viewportHeight: number;
  devicePixelRatio: number;
  visible: boolean;
}

export interface PlaybackAdapterCallbacks {
  onManifestParsed: (info: {
    levels: PlaybackQualityLevel[];
    reusedInstance: boolean;
    switchSeq: number;
  }) => void;
  onFragLoaded?: (switchSeq: number) => void;
  onFragBuffered?: (switchSeq: number) => void;
  onAudioTracksUpdated: (tracks: PlaybackTrackOption[], activeIndex: number) => void;
  onSubtitleTracksUpdated: (tracks: PlaybackTrackOption[], activeIndex: number) => void;
  onAutoplayMuted?: () => void;
  onRecoveringMedia?: (message: string) => void;
  onInstanceCreated?: () => void;
  onInstanceReused?: () => void;
  onStateChange?: (state: PlaybackState, switchSeq: number) => void;
  onProgress?: (info: { currentTime: number; duration: number; switchSeq: number }) => void;
  onEnded?: (switchSeq: number) => void;
  onError: (err: PlaybackErrorEvent) => void;
}

export interface PlaybackAdapter {
  readonly engineName: PlaybackEngineName;
  initialize(video: HTMLVideoElement, callbacks: PlaybackAdapterCallbacks): void;
  load(request: PlaybackLoadRequest): void;
  play(): void;
  pause(): void;
  stop(): void;
  seek(timeSeconds: number): void;
  setVolume(volume: number): void;
  setMuted(muted: boolean): void;
  setQualityLevel(levelIndex: number): void;
  setAudioTrack(trackIndex: number): void;
  setSubtitleTrack(trackIndex: number): void;
  setVideoFit?(fit: 'contain' | 'cover'): void;
  syncViewportRect?(rect?: NativeViewportRect): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlaybackState(): PlaybackState;
  destroy(): void;
}

export function attemptVideoAutoPlay(
  video: HTMLVideoElement,
  isStale: () => boolean,
  volume: number,
  muted: boolean,
  onAutoplayMuted?: () => void
): void {
  if (isStale() || !video.paused) return;
  video.volume = Math.min(1, Math.max(0, Number.isFinite(volume) ? volume : 0.9));
  video.muted = muted;
  const playPromise = video.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch((err) => {
      if (isStale()) return;
      if (err?.name === 'NotAllowedError' && !video.muted) {
        video.muted = true;
        onAutoplayMuted?.();
        video.play().catch(() => {});
      }
    });
  }
}
