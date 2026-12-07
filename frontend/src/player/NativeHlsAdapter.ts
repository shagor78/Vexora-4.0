import {
  attemptVideoAutoPlay,
  type PlaybackAdapter,
  type PlaybackAdapterCallbacks,
  type PlaybackLoadRequest,
  type PlaybackState,
  type PlaybackTrackOption,
} from './PlaybackAdapter.ts';

export class NativeHlsAdapter implements PlaybackAdapter {
  readonly engineName = 'native-hls' as const;

  private video: HTMLVideoElement | null = null;
  private callbacks: PlaybackAdapterCallbacks | null = null;
  private activeSeq = 0;
  private cleanupListeners: (() => void) | null = null;
  private isDirectMode = false;

  initialize(video: HTMLVideoElement, callbacks: PlaybackAdapterCallbacks): void {
    this.video = video;
    this.callbacks = callbacks;
  }

  private syncNativeTracks(video: HTMLVideoElement): void {
    const callbacks = this.callbacks;
    if (!callbacks) return;

    const audioList = (video as any).audioTracks;
    if (audioList && typeof audioList.length === 'number' && audioList.length > 0) {
      const tracks: PlaybackTrackOption[] = [];
      let activeIdx = 0;
      for (let i = 0; i < audioList.length; i++) {
        const t = audioList[i];
        tracks.push({
          index: i,
          label: t.label || t.language || `Audio ${i + 1}`,
        });
        if (t.enabled) activeIdx = i;
      }
      callbacks.onAudioTracksUpdated(tracks, activeIdx);
    }

    const textList = video.textTracks;
    if (textList && textList.length > 0) {
      const subs: PlaybackTrackOption[] = [];
      let activeSub = -1;
      for (let i = 0; i < textList.length; i++) {
        const t = textList[i];
        if (t.kind !== 'subtitles' && t.kind !== 'captions') continue;
        subs.push({
          index: i,
          label: t.label || t.language || `Track ${i + 1}`,
        });
        if (t.mode === 'showing') activeSub = i;
      }
      callbacks.onSubtitleTracksUpdated(subs, activeSub);
    }
  }

  load(request: PlaybackLoadRequest, options?: { directMedia?: boolean }): void {
    const video = this.video;
    if (!video) return;

    this.cleanupActiveListeners();
    this.activeSeq = request.switchSeq;
    this.isDirectMode = Boolean(options?.directMedia);

    const expectedSeq = request.switchSeq;
    let cleanedUp = false;
    const isStale = () => cleanedUp || this.activeSeq !== expectedSeq;

    video.volume = Math.min(1, Math.max(0, request.volume));
    video.muted = request.muted;

    const onLoadedMetadata = () => {
      if (isStale()) return;
      if (
        !request.isLive &&
        request.initialTimeSeconds &&
        request.initialTimeSeconds > 5 &&
        Number.isFinite(request.initialTimeSeconds)
      ) {
        video.currentTime = request.initialTimeSeconds;
      }
      this.syncNativeTracks(video);
      this.callbacks?.onManifestParsed({
        levels: [],
        reusedInstance: false,
        switchSeq: expectedSeq,
      });
      if (request.shouldAutoPlay) {
        attemptVideoAutoPlay(
          video,
          isStale,
          request.volume,
          request.muted,
          this.callbacks?.onAutoplayMuted
        );
      }
    };

    const onLoadedData = () => {
      if (isStale()) return;
      this.callbacks?.onFragBuffered?.(expectedSeq);
    };

    const onCanPlay = () => {
      if (isStale()) return;
      this.callbacks?.onFragBuffered?.(expectedSeq);
      if (request.shouldAutoPlay && video.paused) {
        attemptVideoAutoPlay(
          video,
          isStale,
          request.volume,
          request.muted,
          this.callbacks?.onAutoplayMuted
        );
      }
    };

    const onNativeError = () => {
      if (isStale()) return;
      this.callbacks?.onError({
        reason: this.isDirectMode
          ? 'Direct media stream failed to load'
          : 'Native HLS playback error',
        fatal: true,
      });
    };

    const onTracksChange = () => {
      if (isStale()) return;
      this.syncNativeTracks(video);
    };

    video.addEventListener('loadedmetadata', onLoadedMetadata, { once: true });
    video.addEventListener('loadeddata', onLoadedData, { once: true });
    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('error', onNativeError, { once: true });
    (video as any).audioTracks?.addEventListener?.('addtrack', onTracksChange);
    video.textTracks?.addEventListener?.('addtrack', onTracksChange);

    this.cleanupListeners = () => {
      cleanedUp = true;
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('loadeddata', onLoadedData);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('error', onNativeError);
      (video as any).audioTracks?.removeEventListener?.('addtrack', onTracksChange);
      video.textTracks?.removeEventListener?.('addtrack', onTracksChange);
    };

    video.src = request.url;
    if (this.isDirectMode) {
      video.load();
    }
    if (request.shouldAutoPlay) {
      attemptVideoAutoPlay(
        video,
        isStale,
        request.volume,
        request.muted,
        this.callbacks?.onAutoplayMuted
      );
    }
  }

  private cleanupActiveListeners(): void {
    if (this.cleanupListeners) {
      this.cleanupListeners();
      this.cleanupListeners = null;
    }
  }

  play(): void {
    this.video?.play().catch(() => {});
  }

  pause(): void {
    this.video?.pause();
  }

  stop(): void {
    this.cleanupActiveListeners();
    if (this.video) {
      this.video.pause();
      this.video.removeAttribute('src');
      this.video.load();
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

  setQualityLevel(_levelIndex: number): void {
    // Native HLS handles ABR automatically in WebKit/AVPlayer
  }

  setAudioTrack(trackIndex: number): void {
    const audioList = (this.video as any)?.audioTracks;
    if (!audioList || typeof audioList.length !== 'number') return;
    for (let i = 0; i < audioList.length; i++) {
      audioList[i].enabled = i === trackIndex;
    }
  }

  setSubtitleTrack(trackIndex: number): void {
    const textList = this.video?.textTracks;
    if (!textList) return;
    for (let i = 0; i < textList.length; i++) {
      const t = textList[i];
      if (t.kind !== 'subtitles' && t.kind !== 'captions') continue;
      t.mode = i === trackIndex ? 'showing' : 'disabled';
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
    this.stop();
  }
}
