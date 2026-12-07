import Hls from 'hls.js';
import {
  attemptVideoAutoPlay,
  type PlaybackAdapter,
  type PlaybackAdapterCallbacks,
  type PlaybackLoadRequest,
  type PlaybackState,
} from './PlaybackAdapter.ts';

export class HlsJsAdapter implements PlaybackAdapter {
  readonly engineName = 'hlsjs' as const;

  private video: HTMLVideoElement | null = null;
  private callbacks: PlaybackAdapterCallbacks | null = null;
  private hls: Hls | null = null;
  private hlsLiveMode: boolean | null = null;
  private currentSeq = 0;
  private activeLoadUrl = '';
  private currentRequest: PlaybackLoadRequest | null = null;
  private networkRecoverAttempts = 0;
  private mediaRecoverAttempts = 0;

  private hasFallbackSource: () => boolean;
  private isPlayingNow: () => boolean;

  constructor(options?: {
    hasFallbackSource?: () => boolean;
    isPlayingNow?: () => boolean;
  }) {
    this.hasFallbackSource = options?.hasFallbackSource || (() => false);
    this.isPlayingNow = options?.isPlayingNow || (() => false);
  }

  static isSupported(): boolean {
    return Hls.isSupported();
  }

  initialize(video: HTMLVideoElement, callbacks: PlaybackAdapterCallbacks): void {
    this.video = video;
    this.callbacks = callbacks;
  }

  private isStaleHlsEvent(hlsInstance: Hls, expectedSeq?: number): boolean {
    if (this.hls !== hlsInstance) return true;
    if (expectedSeq !== undefined && this.currentSeq !== expectedSeq) return true;
    if (this.activeLoadUrl && hlsInstance.url && hlsInstance.url !== this.activeLoadUrl) return true;
    return false;
  }

  private createHlsInstance(video: HTMLVideoElement, liveMode: boolean, lowMemoryMode: boolean): Hls {
    // Keep exact desktop/mobile buffer parameters unless running on a constrained Smart TV engine
    const maxBufferLength = liveMode ? (lowMemoryMode ? 8 : 10) : lowMemoryMode ? 18 : 30;
    const maxMaxBufferLength = liveMode ? (lowMemoryMode ? 14 : 20) : lowMemoryMode ? 32 : 60;
    const backBufferLength = liveMode ? (lowMemoryMode ? 4 : 8) : lowMemoryMode ? 12 : 25;

    const hls = new Hls({
      enableWorker: true,
      lowLatencyMode: false,
      startFragPrefetch: true,
      capLevelToPlayerSize: true,
      liveSyncDurationCount: liveMode ? 1 : 3,
      liveMaxLatencyDurationCount: liveMode ? 6 : 10,
      maxBufferLength,
      maxMaxBufferLength,
      backBufferLength,
      maxBufferHole: 0.8,
      nudgeOffset: 0.2,
      nudgeMaxRetry: 8,
      abrEwmaDefaultEstimate: 1_500_000,
      manifestLoadingTimeOut: liveMode ? 4800 : 12000,
      manifestLoadingMaxRetry: liveMode ? 0 : 3,
      manifestLoadingRetryDelay: liveMode ? 200 : 800,
      levelLoadingTimeOut: liveMode ? 5500 : 12000,
      levelLoadingMaxRetry: liveMode ? 1 : 3,
      levelLoadingRetryDelay: liveMode ? 200 : 800,
      fragLoadingTimeOut: liveMode ? 8500 : 20000,
      fragLoadingMaxRetry: liveMode ? 1 : 3,
      fragLoadingRetryDelay: liveMode ? 200 : 800,
    });

    hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
      const seq = this.currentSeq;
      if (this.isStaleHlsEvent(hls, seq)) return;

      const levels = data.levels.map((lvl, idx) => ({
        index: idx,
        label: lvl.height ? `${lvl.height}p` : `${Math.round(lvl.bitrate / 1000)} kbps`,
      }));

      const req = this.currentRequest;
      if (req && !req.isLive && req.initialTimeSeconds && req.initialTimeSeconds > 5 && Number.isFinite(req.initialTimeSeconds)) {
        video.currentTime = req.initialTimeSeconds;
      }

      this.callbacks?.onManifestParsed({
        levels,
        reusedInstance: false,
        switchSeq: seq,
      });

      if (req && req.shouldAutoPlay) {
        attemptVideoAutoPlay(
          video,
          () => this.isStaleHlsEvent(hls, seq),
          req.volume,
          req.muted,
          this.callbacks?.onAutoplayMuted
        );
      }
    });

    hls.on(Hls.Events.FRAG_LOADED, () => {
      const seq = this.currentSeq;
      if (this.isStaleHlsEvent(hls, seq)) return;
      this.callbacks?.onFragLoaded?.(seq);
    });

    hls.on(Hls.Events.FRAG_BUFFERED, () => {
      const seq = this.currentSeq;
      if (this.isStaleHlsEvent(hls, seq)) return;
      this.networkRecoverAttempts = 0;
      this.mediaRecoverAttempts = 0;
      this.callbacks?.onFragBuffered?.(seq);
      const req = this.currentRequest;
      if (req && req.shouldAutoPlay && video.paused) {
        attemptVideoAutoPlay(
          video,
          () => this.isStaleHlsEvent(hls, seq),
          req.volume,
          req.muted,
          this.callbacks?.onAutoplayMuted
        );
      }
    });

    hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_event, data) => {
      if (this.isStaleHlsEvent(hls)) return;
      this.callbacks?.onAudioTracksUpdated(
        data.audioTracks.map((t, idx) => ({
          index: idx,
          label: t.name || t.lang || `Audio ${idx + 1}`,
        })),
        hls.audioTrack
      );
    });

    hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, (_event, data) => {
      if (this.isStaleHlsEvent(hls)) return;
      this.callbacks?.onSubtitleTracksUpdated(
        data.subtitleTracks.map((t, idx) => ({
          index: idx,
          label: t.name || t.lang || `Track ${idx + 1}`,
        })),
        hls.subtitleTrack
      );
    });

    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (!data.fatal || this.isStaleHlsEvent(hls)) return;
      const req = this.currentRequest;
      const liveModeNow = Boolean(req?.isLive);

      if (liveModeNow && data.type === Hls.ErrorTypes.NETWORK_ERROR) {
        const isStartupManifestFailure =
          data.details === Hls.ErrorDetails.MANIFEST_LOAD_ERROR ||
          data.details === Hls.ErrorDetails.MANIFEST_LOAD_TIMEOUT ||
          data.details === Hls.ErrorDetails.MANIFEST_PARSING_ERROR ||
          data.details === Hls.ErrorDetails.LEVEL_LOAD_ERROR ||
          data.details === Hls.ErrorDetails.LEVEL_LOAD_TIMEOUT;

        if (isStartupManifestFailure && (this.hasFallbackSource() || !this.isPlayingNow())) {
          this.callbacks?.onError({
            reason: `Fatal ${data.type}: ${data.details}`,
            fatal: true,
            isStartupFailure: true,
          });
          return;
        }
        if (this.networkRecoverAttempts < 1) {
          this.networkRecoverAttempts += 1;
          hls.startLoad();
          return;
        }
      } else if (!liveModeNow && data.type === Hls.ErrorTypes.NETWORK_ERROR && this.networkRecoverAttempts < 3) {
        this.networkRecoverAttempts += 1;
        hls.startLoad();
        return;
      }

      if (data.type === Hls.ErrorTypes.MEDIA_ERROR && this.mediaRecoverAttempts < 2) {
        this.mediaRecoverAttempts += 1;
        this.callbacks?.onRecoveringMedia?.('Recovering media pipeline...');
        hls.recoverMediaError();
        return;
      }

      this.callbacks?.onError({
        reason: `Fatal ${data.type}: ${data.details}`,
        fatal: true,
      });
    });

    this.hls = hls;
    this.hlsLiveMode = liveMode;
    this.callbacks?.onInstanceCreated?.();
    return hls;
  }

  load(request: PlaybackLoadRequest): void {
    const video = this.video;
    if (!video) return;

    this.currentRequest = request;
    this.currentSeq = request.switchSeq;
    this.networkRecoverAttempts = 0;
    this.mediaRecoverAttempts = 0;

    let normalizedUrl = request.url;
    try {
      normalizedUrl = new URL(request.url, window.location.href).href;
    } catch {
      // keep raw URL if relative URL resolution fails
    }
    this.activeLoadUrl = normalizedUrl;

    video.volume = Math.min(1, Math.max(0, request.volume));
    video.muted = request.muted;

    if (this.hls && this.hlsLiveMode === request.isLive) {
      this.callbacks?.onInstanceReused?.();
      if (this.hls.media !== video) {
        this.hls.attachMedia(video);
      }
      this.hls.loadSource(request.url);
    } else {
      if (this.hls) {
        this.hls.destroy();
        this.hls = null;
      }
      const hls = this.createHlsInstance(video, request.isLive, Boolean(request.lowMemoryMode));
      hls.attachMedia(video);
      hls.loadSource(request.url);
    }
  }

  play(): void {
    this.video?.play().catch(() => {});
  }

  pause(): void {
    this.video?.pause();
  }

  stop(): void {
    this.activeLoadUrl = '';
    if (this.hls) {
      try {
        this.hls.stopLoad();
      } catch {
        // ignore
      }
    }
  }

  detach(): void {
    this.activeLoadUrl = '';
    if (this.hls) {
      try {
        this.hls.stopLoad();
        this.hls.detachMedia();
      } catch {
        // ignore
      }
    }
  }

  seek(timeSeconds: number): void {
    if (this.video && Number.isFinite(timeSeconds)) {
      this.video.currentTime = Math.max(0, timeSeconds);
    }
  }

  setVolume(volume: number): void {
    if (this.video) {
      this.video.volume = Math.min(1, Math.max(0, volume));
    }
  }

  setMuted(muted: boolean): void {
    if (this.video) {
      this.video.muted = muted;
    }
  }

  setQualityLevel(levelIndex: number): void {
    if (this.hls) {
      this.hls.currentLevel = levelIndex;
    }
  }

  setAudioTrack(trackIndex: number): void {
    if (this.hls) {
      this.hls.audioTrack = trackIndex;
    }
  }

  setSubtitleTrack(trackIndex: number): void {
    if (this.hls) {
      this.hls.subtitleTrack = trackIndex;
      this.hls.subtitleDisplay = trackIndex >= 0;
    }
  }

  getCurrentTime(): number {
    return this.video?.currentTime || 0;
  }

  getDuration(): number {
    return this.video?.duration || 0;
  }

  getPlaybackState(): PlaybackState {
    const v = this.video;
    if (!v) return 'idle';
    if (v.error) return 'error';
    if (v.ended) return 'ended';
    if (v.paused) return 'paused';
    if (v.readyState < 3) return 'buffering';
    return 'playing';
  }

  destroy(): void {
    this.activeLoadUrl = '';
    this.currentRequest = null;
    if (this.hls) {
      this.hls.destroy();
      this.hls = null;
    }
    this.hlsLiveMode = null;
  }
}
