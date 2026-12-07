export type PlatformTarget =
  | 'web-desktop'
  | 'web-mobile'
  | 'capacitor-android'
  | 'capacitor-ios'
  | 'android-tv'
  | 'fire-tv'
  | 'tizen'
  | 'webos'
  | 'vidaa';

export type PlaybackEngineName =
  | 'hlsjs'
  | 'native-hls'
  | 'tizen-avplay'
  | 'android-media3';

export interface PlatformCapabilities {
  isTv: boolean;
  isMobileDevice: boolean;
  isNativeWrapper: boolean;
  hasGms: boolean;
  useHashRouting: boolean;
  lowMemoryMode: boolean;
  supportsMse: boolean;
  supportsNativeHls: boolean;
  supportsHevc: boolean;
  preferredPlaybackEngine: PlaybackEngineName;
  tvResolutionTier: '720p' | '1080p' | '4k' | 'standard';
}

export interface PlatformInfo {
  target: PlatformTarget;
  deviceName: string;
  platformLabel: string;
  userAgent: string;
  capabilities: PlatformCapabilities;
}

const VALID_OVERRIDE_TARGETS = new Set<PlatformTarget>([
  'web-desktop',
  'web-mobile',
  'capacitor-android',
  'capacitor-ios',
  'android-tv',
  'fire-tv',
  'tizen',
  'webos',
  'vidaa',
]);

function readPlatformQueryOverride(): PlatformTarget | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const forced = params.get('platform')?.trim().toLowerCase() as PlatformTarget | undefined;
    if (forced && VALID_OVERRIDE_TARGETS.has(forced)) {
      return forced;
    }
    if (params.get('tv') === '1') {
      return 'android-tv';
    }
  } catch {
    // ignore malformed query strings
  }
  return null;
}

function detectHevcSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const ms = typeof window !== 'undefined' ? (window as any).MediaSource : undefined;
    if (ms && typeof ms.isTypeSupported === 'function') {
      if (
        ms.isTypeSupported('video/mp4; codecs="hvc1.1.6.L120.90"') ||
        ms.isTypeSupported('video/mp4; codecs="hev1.1.6.L120.90"')
      ) {
        return true;
      }
    }
    const v = document.createElement('video');
    if (typeof v.canPlayType === 'function') {
      const hvc = v.canPlayType('video/mp4; codecs="hvc1.1.6.L120.90"');
      const hev = v.canPlayType('video/mp4; codecs="hev1.1.6.L120.90"');
      if (hvc === 'probably' || hvc === 'maybe' || hev === 'probably' || hev === 'maybe') {
        return true;
      }
    }
  } catch {
    // ignore capability check failure
  }
  return false;
}

function detectMseSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const ms = (window as any).MediaSource || (window as any).WebKitMediaSource;
    return Boolean(ms && typeof ms.isTypeSupported === 'function');
  } catch {
    return false;
  }
}

function detectNativeHlsSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const v = document.createElement('video');
    return Boolean(v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl'));
  } catch {
    return false;
  }
}

function detectTvResolutionTier(isTv: boolean): '720p' | '1080p' | '4k' | 'standard' {
  if (!isTv || typeof window === 'undefined') return 'standard';
  const w = Math.max(window.innerWidth || 0, window.screen?.width || 0);
  if (w >= 3840) return '4k';
  if (w >= 1920) return '1080p';
  return '720p';
}

export function isTvTarget(target: PlatformTarget): boolean {
  return (
    target === 'android-tv' ||
    target === 'fire-tv' ||
    target === 'tizen' ||
    target === 'webos' ||
    target === 'vidaa'
  );
}

export function detectPlatform(): PlatformInfo {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      target: 'web-desktop',
      deviceName: 'Web Client',
      platformLabel: 'Web',
      userAgent: '',
      capabilities: {
        isTv: false,
        isMobileDevice: false,
        isNativeWrapper: false,
        hasGms: true,
        useHashRouting: false,
        lowMemoryMode: false,
        supportsMse: true,
        supportsNativeHls: false,
        supportsHevc: false,
        preferredPlaybackEngine: 'hlsjs',
        tvResolutionTier: 'standard',
      },
    };
  }

  const ua = navigator.userAgent || '';
  const winAny = window as any;
  const capacitor = winAny.Capacitor;
  const isCapacitor = Boolean(capacitor && typeof capacitor.isNativePlatform === 'function' && capacitor.isNativePlatform());
  const capPlatform = isCapacitor && typeof capacitor.getPlatform === 'function' ? String(capacitor.getPlatform()) : '';
  const override = readPlatformQueryOverride();

  let target: PlatformTarget = 'web-desktop';

  if (override) {
    target = override;
  } else if (winAny.tizen || /Tizen/i.test(ua)) {
    target = 'tizen';
  } else if (winAny.webOS || /Web0S|webOS/i.test(ua)) {
    target = 'webos';
  } else if (/VIDAA|Hisense/i.test(ua)) {
    target = 'vidaa';
  } else if (/\bAFT[A-Z0-9]*\b|AmazonWebAppPlatform|FireTV/i.test(ua)) {
    target = 'fire-tv';
  } else if (
    winAny.__VEXORA_NATIVE_TV__ === true ||
    /Android TV|BRAVIA|GoogleTV|SMART-TV.*Android|SHIELD Android TV|MiBOX|MiTV|Chromecast|sdk_google_atv/i.test(
      ua
    )
  ) {
    target = 'android-tv';
  } else if (isCapacitor && capPlatform === 'ios') {
    target = 'capacitor-ios';
  } else if (isCapacitor && capPlatform === 'android') {
    target = 'capacitor-android';
  } else if (/iPhone|iPad|iPod|Android|Mobile|Silk/i.test(ua)) {
    target = 'web-mobile';
  }

  const isTv = isTvTarget(target);
  const isMobileDevice =
    !isTv && (target === 'web-mobile' || target === 'capacitor-android' || target === 'capacitor-ios');
  const isNativeWrapper =
    isCapacitor || target === 'tizen' || target === 'webos';

  const supportsMse = detectMseSupport();
  const supportsNativeHls = detectNativeHlsSupport();
  const supportsHevc = detectHevcSupport();

  const hasAndroidMedia3Plugin = Boolean(
    isCapacitor &&
      capPlatform === 'android' &&
      (winAny.Capacitor?.Plugins?.VexoraNativePlayer ||
        (typeof winAny.Capacitor?.isPluginAvailable === 'function' &&
          winAny.Capacitor.isPluginAvailable('VexoraNativePlayer')))
  );

  let preferredPlaybackEngine: PlaybackEngineName = 'hlsjs';
  if (target === 'tizen' && winAny.webapis?.avplay) {
    preferredPlaybackEngine = 'tizen-avplay';
  } else if ((target === 'android-tv' || target === 'fire-tv') && hasAndroidMedia3Plugin) {
    preferredPlaybackEngine = 'android-media3';
  } else if (!supportsMse && supportsNativeHls) {
    preferredPlaybackEngine = 'native-hls';
  }

  let deviceName = 'Web Browser';
  let platformLabel = 'Web';

  switch (target) {
    case 'tizen':
      deviceName = 'Samsung Smart TV';
      platformLabel = 'Samsung Tizen';
      break;
    case 'webos':
      deviceName = 'LG webOS TV';
      platformLabel = 'LG webOS';
      break;
    case 'vidaa':
      deviceName = 'Hisense VIDAA TV';
      platformLabel = 'Hisense VIDAA';
      break;
    case 'fire-tv':
      deviceName = 'Amazon Fire TV';
      platformLabel = 'Amazon Fire TV';
      break;
    case 'android-tv':
      deviceName = 'Android TV';
      platformLabel = 'Android TV';
      break;
    case 'capacitor-android':
      deviceName = 'Android App';
      platformLabel = 'Android';
      break;
    case 'capacitor-ios':
      deviceName = 'iOS App';
      platformLabel = 'iOS';
      break;
    case 'web-mobile':
      if (/iPhone|iPad|iPod/i.test(ua)) {
        deviceName = 'Apple iOS Device';
        platformLabel = 'iOS';
      } else {
        deviceName = 'Android Mobile';
        platformLabel = 'Android';
      }
      break;
    default:
      if (/Windows/i.test(ua)) {
        deviceName = 'Windows Desktop';
        platformLabel = 'Windows';
      } else if (/Macintosh|Mac OS X/i.test(ua)) {
        deviceName = 'macOS Desktop';
        platformLabel = 'macOS';
      } else if (/Linux/i.test(ua)) {
        deviceName = 'Linux Desktop';
        platformLabel = 'Linux';
      }
      break;
  }

  const useHashRouting =
    typeof window !== 'undefined' && window.location.protocol === 'file:';

  const hasGms =
    target !== 'fire-tv' &&
    target !== 'tizen' &&
    target !== 'webos' &&
    target !== 'vidaa' &&
    target !== 'capacitor-ios';

  const lowMemoryMode =
    target === 'tizen' ||
    target === 'webos' ||
    target === 'fire-tv' ||
    target === 'vidaa';

  return {
    target,
    deviceName,
    platformLabel,
    userAgent: ua,
    capabilities: {
      isTv,
      isMobileDevice,
      isNativeWrapper,
      hasGms,
      useHashRouting,
      lowMemoryMode,
      supportsMse,
      supportsNativeHls,
      supportsHevc,
      preferredPlaybackEngine,
      tvResolutionTier: detectTvResolutionTier(isTv),
    },
  };
}
