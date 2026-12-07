import { Capacitor, registerPlugin } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';
import type { PlaybackEngineName } from '../platform/detectPlatform.ts';
import { getSessionToken, resolveApiUrl } from '../services/api.ts';
import type {
  NativeViewportRect,
  PlaybackAdapter,
  PlaybackAdapterCallbacks,
  PlaybackLoadRequest,
  PlaybackQualityLevel,
  PlaybackState,
  PlaybackTrackOption,
} from './PlaybackAdapter.ts';

export interface VexoraNativePlayerPlugin {
  load(options: {
    url: string;
    isLive: boolean;
    initialTimeSeconds?: number;
    shouldAutoPlay: boolean;
    volume: number;
    muted: boolean;
    lowMemoryMode?: boolean;
    switchSeq: number;
    headers?: Record<string, string>;
    videoFit?: 'contain' | 'cover';
  }): Promise<{ reusedInstance?: boolean }>;
  play(): Promise<void>;
  pause(): Promise<void>;
  stop(): Promise<void>;
  seek(options: { timeSeconds: number }): Promise<void>;
  setVolume(options: { volume: number }): Promise<void>;
  setMuted(options: { muted: boolean }): Promise<void>;
  setQualityLevel(options: { levelIndex: number }): Promise<void>;
  setAudioTrack(options: { trackIndex: number }): Promise<void>;
  setSubtitleTrack(options: { trackIndex: number }): Promise<void>;
  setVideoFit(options: { fit: 'contain' | 'cover' }): Promise<void>;
  setViewportRect(options: NativeViewportRect): Promise<void>;
  destroy(): Promise<void>;
  addListener(
    eventName: string,
    listenerFunc: (data: any) => void
  ): Promise<PluginListenerHandle>;
}

const VexoraNativePlayer = registerPlugin<VexoraNativePlayerPlugin>('VexoraNativePlayer');

function setNativeVideoActiveDomFlag(active: boolean): void {
  if (typeof document === 'undefined') return;
  if (active) {
    document.documentElement.setAttribute('data-native-video-active', 'true');
  } else {
    document.documentElement.removeAttribute('data-native-video-active');
  }
}

function resolveAbsolutePlaybackUrl(rawUrl: string): string {
  const apiResolved = resolveApiUrl(rawUrl);
  if (/^https?:\/\//i.test(apiResolved)) return apiResolved;
  if (typeof window !== 'undefined') {
    try {
      return new URL(apiResolved, window.location.origin).toString();
    } catch {
      return apiResolved;
    }
  }
  return apiResolved;
}

export class AndroidMedia3Adapter implements PlaybackAdapter {
  readonly engineName: PlaybackEngineName = 'android-media3';

  private video: HTMLVideoElement | null = null;
  private callbacks: PlaybackAdapterCallbacks | null = null;
  private state: PlaybackState = 'idle';
  private currentTime = 0;
  private duration = 0;
  private activeSeq = 0;
  private destroyed = false;
  private hasInitializedOnce = false;
  private listenersAttached = false;
  private listenerHandles: PluginListenerHandle[] = [];
  private resizeObserver: ResizeObserver | null = null;
  private domListenersAttached = false;
  private lastViewportKey = '';
  private rafSyncId: number | null = null;
  private videoFit: 'contain' | 'cover' = 'contain';
  private pluginOverride: VexoraNativePlayerPlugin | null = null;

  constructor(options?: { plugin?: VexoraNativePlayerPlugin }) {
    if (options?.plugin) {
      this.pluginOverride = options.plugin;
    }
  }

  static isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
      return Capacitor.isPluginAvailable('VexoraNativePlayer');
    }
    return Boolean((window as any).Capacitor?.Plugins?.VexoraNativePlayer);
  }

  private getPlugin(): VexoraNativePlayerPlugin {
    return this.pluginOverride || VexoraNativePlayer;
  }

  initialize(video: HTMLVideoElement, callbacks: PlaybackAdapterCallbacks): void {
    this.video = video;
    this.callbacks = callbacks;
    this.destroyed = false;
    this.attachPluginListeners();
    this.attachViewportObservers();
  }

  load(request: PlaybackLoadRequest): void {
    if (this.destroyed || !this.video) return;
    this.activeSeq = request.switchSeq;
    this.state = 'loading';
    this.currentTime = Math.max(0, request.initialTimeSeconds || 0);
    this.duration = 0;
    this.callbacks?.onStateChange?.('loading', request.switchSeq);

    setNativeVideoActiveDomFlag(true);
    this.syncViewportRect();

    const absoluteUrl = resolveAbsolutePlaybackUrl(request.url);
    const token = getSessionToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const reusedInstance = this.hasInitializedOnce;
    this.hasInitializedOnce = true;

    this.getPlugin()
      .load({
        url: absoluteUrl,
        isLive: request.isLive,
        initialTimeSeconds: request.initialTimeSeconds,
        shouldAutoPlay: request.shouldAutoPlay,
        volume: request.volume,
        muted: request.muted,
        lowMemoryMode: Boolean(request.lowMemoryMode),
        switchSeq: request.switchSeq,
        headers,
        videoFit: this.videoFit,
      })
      .then((res) => {
        if (this.destroyed || this.activeSeq !== request.switchSeq) return;
        const reused = typeof res?.reusedInstance === 'boolean' ? res.reusedInstance : reusedInstance;
        if (reused) {
          this.callbacks?.onInstanceReused?.();
        } else {
          this.callbacks?.onInstanceCreated?.();
        }
        this.syncViewportRect();
      })
      .catch((err: any) => {
        if (this.destroyed || this.activeSeq !== request.switchSeq) return;
        this.state = 'error';
        setNativeVideoActiveDomFlag(false);
        this.callbacks?.onError({
          reason: err?.message || 'Android Media3 player initialization failed',
          fatal: true,
          isStartupFailure: true,
        });
      });
  }

  play(): void {
    if (this.destroyed) return;
    this.getPlugin().play().catch(() => {});
  }

  pause(): void {
    if (this.destroyed) return;
    this.getPlugin().pause().catch(() => {});
  }

  stop(): void {
    if (this.destroyed) return;
    this.state = 'idle';
    setNativeVideoActiveDomFlag(false);
    this.lastViewportKey = '';
    this.getPlugin().stop().catch(() => {});
  }

  seek(timeSeconds: number): void {
    if (this.destroyed || !Number.isFinite(timeSeconds)) return;
    const clamped = Math.max(0, timeSeconds);
    this.currentTime = clamped;
    this.getPlugin().seek({ timeSeconds: clamped }).catch(() => {});
  }

  setVolume(volume: number): void {
    if (this.destroyed) return;
    const clamped = Math.min(1, Math.max(0, Number.isFinite(volume) ? volume : 0.9));
    this.getPlugin().setVolume({ volume: clamped }).catch(() => {});
  }

  setMuted(muted: boolean): void {
    if (this.destroyed) return;
    this.getPlugin().setMuted({ muted: Boolean(muted) }).catch(() => {});
  }

  setQualityLevel(levelIndex: number): void {
    if (this.destroyed) return;
    this.getPlugin().setQualityLevel({ levelIndex }).catch(() => {});
  }

  setAudioTrack(trackIndex: number): void {
    if (this.destroyed) return;
    this.getPlugin().setAudioTrack({ trackIndex }).catch(() => {});
  }

  setSubtitleTrack(trackIndex: number): void {
    if (this.destroyed) return;
    this.getPlugin().setSubtitleTrack({ trackIndex }).catch(() => {});
  }

  setVideoFit(fit: 'contain' | 'cover'): void {
    this.videoFit = fit;
    if (this.destroyed) return;
    this.getPlugin().setVideoFit({ fit }).catch(() => {});
  }

  syncViewportRect(explicitRect?: NativeViewportRect): void {
    if (this.destroyed) return;
    let rect: NativeViewportRect | null = explicitRect || null;
    if (!rect && this.video && typeof window !== 'undefined') {
      const box = this.video.getBoundingClientRect();
      rect = {
        x: Math.round(box.left),
        y: Math.round(box.top),
        width: Math.max(0, Math.round(box.width)),
        height: Math.max(0, Math.round(box.height)),
        viewportWidth: Math.max(1, Math.round(window.innerWidth || box.width || 1920)),
        viewportHeight: Math.max(1, Math.round(window.innerHeight || box.height || 1080)),
        devicePixelRatio: window.devicePixelRatio || 1,
        visible: box.width > 0 && box.height > 0,
      };
    }
    if (!rect) return;
    const key = `${rect.x}:${rect.y}:${rect.width}:${rect.height}:${rect.viewportWidth}:${rect.viewportHeight}:${rect.visible}`;
    if (key === this.lastViewportKey) return;
    this.lastViewportKey = key;
    this.getPlugin().setViewportRect(rect).catch(() => {});
  }

  getCurrentTime(): number {
    return this.currentTime;
  }

  getDuration(): number {
    return this.duration;
  }

  getPlaybackState(): PlaybackState {
    return this.state;
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.state = 'idle';
    setNativeVideoActiveDomFlag(false);
    this.detachViewportObservers();
    this.detachPluginListeners();
    this.getPlugin().destroy().catch(() => {});
    this.callbacks = null;
    this.video = null;
  }

  private scheduleViewportSync = (): void => {
    if (this.destroyed || typeof window === 'undefined') return;
    if (this.rafSyncId !== null) return;
    this.rafSyncId = window.requestAnimationFrame(() => {
      this.rafSyncId = null;
      this.syncViewportRect();
    });
  };

  private attachViewportObservers(): void {
    if (typeof window === 'undefined') return;
    if (!this.resizeObserver && typeof ResizeObserver !== 'undefined' && this.video) {
      this.resizeObserver = new ResizeObserver(() => {
        this.scheduleViewportSync();
      });
      this.resizeObserver.observe(this.video);
    }
    if (!this.domListenersAttached) {
      this.domListenersAttached = true;
      window.addEventListener('resize', this.scheduleViewportSync, { passive: true });
      window.addEventListener('scroll', this.scheduleViewportSync, { passive: true, capture: true });
      document.addEventListener('fullscreenchange', this.scheduleViewportSync);
    }
  }

  private detachViewportObservers(): void {
    if (this.rafSyncId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.rafSyncId);
      this.rafSyncId = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.domListenersAttached && typeof window !== 'undefined') {
      this.domListenersAttached = false;
      window.removeEventListener('resize', this.scheduleViewportSync);
      window.removeEventListener('scroll', this.scheduleViewportSync, { capture: true });
      document.removeEventListener('fullscreenchange', this.scheduleViewportSync);
    }
  }

  private attachPluginListeners(): void {
    if (this.listenersAttached) return;
    this.listenersAttached = true;
    const plugin = this.getPlugin();
    if (!plugin || typeof plugin.addListener !== 'function') return;

    const register = (eventName: string, handler: (data: any) => void) => {
      plugin
        .addListener(eventName, handler)
        .then((handle) => {
          if (this.destroyed) {
            handle.remove().catch(() => {});
            return;
          }
          this.listenerHandles.push(handle);
        })
        .catch(() => {});
    };

    register('onReady', (data: any) => {
      const seq = Number(data?.switchSeq ?? this.activeSeq);
      if (this.destroyed || seq !== this.activeSeq) return;
      const levels: PlaybackQualityLevel[] = Array.isArray(data?.levels) ? data.levels : [];
      if (Number.isFinite(data?.duration)) {
        this.duration = Math.max(0, Number(data.duration));
      }
      this.callbacks?.onManifestParsed({
        levels,
        reusedInstance: Boolean(data?.reusedInstance),
        switchSeq: seq,
      });
      this.callbacks?.onFragBuffered?.(seq);
    });

    register('onTracksChanged', (data: any) => {
      const seq = Number(data?.switchSeq ?? this.activeSeq);
      if (this.destroyed || seq !== this.activeSeq) return;
      if (Array.isArray(data?.levels)) {
        this.callbacks?.onManifestParsed({
          levels: data.levels,
          reusedInstance: Boolean(data?.reusedInstance),
          switchSeq: seq,
        });
      }
      if (Array.isArray(data?.audioTracks)) {
        this.callbacks?.onAudioTracksUpdated(
          data.audioTracks as PlaybackTrackOption[],
          Number(data.activeAudioIndex ?? 0)
        );
      }
      if (Array.isArray(data?.subtitleTracks)) {
        this.callbacks?.onSubtitleTracksUpdated(
          data.subtitleTracks as PlaybackTrackOption[],
          Number(data.activeSubtitleIndex ?? -1)
        );
      }
    });

    register('onPlaybackStateChanged', (data: any) => {
      const seq = Number(data?.switchSeq ?? this.activeSeq);
      if (this.destroyed || seq !== this.activeSeq) return;
      const nextState = (data?.state as PlaybackState) || 'idle';
      this.state = nextState;
      this.callbacks?.onStateChange?.(nextState, seq);
      if (nextState === 'ended') {
        this.callbacks?.onEnded?.(seq);
      }
    });

    register('onProgress', (data: any) => {
      const seq = Number(data?.switchSeq ?? this.activeSeq);
      if (this.destroyed || seq !== this.activeSeq) return;
      const currentTime = Math.max(0, Number(data?.currentTime ?? this.currentTime));
      const duration = Math.max(0, Number(data?.duration ?? this.duration));
      this.currentTime = currentTime;
      this.duration = duration;
      this.callbacks?.onProgress?.({ currentTime, duration, switchSeq: seq });
    });

    register('onEnded', (data: any) => {
      const seq = Number(data?.switchSeq ?? this.activeSeq);
      if (this.destroyed || seq !== this.activeSeq) return;
      this.state = 'ended';
      this.callbacks?.onStateChange?.('ended', seq);
      this.callbacks?.onEnded?.(seq);
    });

    register('onError', (data: any) => {
      const seq = Number(data?.switchSeq ?? this.activeSeq);
      if (this.destroyed || seq !== this.activeSeq) return;
      this.state = 'error';
      const isStartupFailure = Boolean(data?.isStartupFailure);
      this.callbacks?.onError({
        reason: String(data?.reason || 'Native Media3 playback error'),
        fatal: data?.fatal !== false,
        isStartupFailure,
      });
    });
  }

  private detachPluginListeners(): void {
    this.listenersAttached = false;
    for (const handle of this.listenerHandles) {
      handle.remove().catch(() => {});
    }
    this.listenerHandles = [];
  }
}
