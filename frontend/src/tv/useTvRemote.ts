export type TvRemoteAction =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'ok'
  | 'back'
  | 'home'
  | 'channel_up'
  | 'channel_down'
  | 'play_pause'
  | 'play'
  | 'pause'
  | 'fast_forward'
  | 'rewind'
  | 'stop';

export function resolveTvRemoteAction(e: KeyboardEvent): TvRemoteAction | null {
  const key = e.key;
  const code = e.code;
  const keyCode = e.keyCode || e.which;

  // Directional D-Pad
  if (key === 'ArrowUp' || key === 'Up' || keyCode === 38) return 'up';
  if (key === 'ArrowDown' || key === 'Down' || keyCode === 40) return 'down';
  if (key === 'ArrowLeft' || key === 'Left' || keyCode === 37) return 'left';
  if (key === 'ArrowRight' || key === 'Right' || keyCode === 39) return 'right';

  // OK / Select / Enter
  if (
    key === 'Enter' ||
    key === 'Select' ||
    key === 'Accept' ||
    code === 'NumpadEnter' ||
    keyCode === 13 ||
    keyCode === 23 // Android DPAD_CENTER
  ) {
    return 'ok';
  }

  // Back / Return across Android TV, Fire TV, Samsung Tizen (10009), LG webOS (461), VIDAA, Browser
  if (
    key === 'Escape' ||
    key === 'GoBack' ||
    key === 'BrowserBack' ||
    key === 'XF86Back' ||
    key === 'Return' ||
    keyCode === 10009 || // Samsung Tizen Return
    keyCode === 461 || // LG webOS Back
    keyCode === 4 // Android KEYCODE_BACK
  ) {
    return 'back';
  }

  if (key === 'Backspace' || keyCode === 8) {
    return 'back';
  }

  // Home
  if (key === 'Home' || key === 'BrowserHome' || keyCode === 3) {
    return 'home';
  }

  // Channel Up / Down
  if (key === 'ChannelUp' || key === 'PageUp' || keyCode === 427 || keyCode === 33) {
    return 'channel_up';
  }
  if (key === 'ChannelDown' || key === 'PageDown' || keyCode === 428 || keyCode === 34) {
    return 'channel_down';
  }

  // Media Playback keys (Samsung Tizen, LG webOS, Android TV, Fire TV)
  if (key === 'MediaPlayPause' || keyCode === 10252 || keyCode === 179) return 'play_pause';
  if (key === 'MediaPlay' || keyCode === 415) return 'play';
  if (key === 'MediaPause' || keyCode === 19) return 'pause';
  if (key === 'MediaFastForward' || key === 'FastForward' || keyCode === 417) return 'fast_forward';
  if (key === 'MediaRewind' || key === 'Rewind' || keyCode === 412) return 'rewind';
  if (key === 'MediaStop' || keyCode === 413) return 'stop';

  return null;
}

const TIZEN_KEYS_TO_REGISTER = [
  'MediaPlayPause',
  'MediaPlay',
  'MediaPause',
  'MediaFastForward',
  'MediaRewind',
  'MediaStop',
  'ChannelUp',
  'ChannelDown',
  '0',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
];

export function registerPlatformRemoteKeys(platformTarget: string): void {
  if (typeof window === 'undefined') return;
  const winAny = window as any;

  if (platformTarget === 'tizen' && winAny.tizen?.tvinputdevice) {
    try {
      const dev = winAny.tizen.tvinputdevice;
      if (typeof dev.registerKeyBatch === 'function') {
        dev.registerKeyBatch(TIZEN_KEYS_TO_REGISTER);
      } else if (typeof dev.registerKey === 'function') {
        for (const k of TIZEN_KEYS_TO_REGISTER) {
          try {
            dev.registerKey(k);
          } catch {
            // ignore unsupported individual key
          }
        }
      }
    } catch {
      // ignore if outside physical Tizen runtime
    }
  }
}

export function triggerPlatformExitOrBack(platformTarget: string): boolean {
  if (typeof window === 'undefined') return false;
  const winAny = window as any;

  if (platformTarget === 'webos' && typeof winAny.webOS?.platformBack === 'function') {
    try {
      winAny.webOS.platformBack();
      return true;
    } catch {
      // fallback below
    }
  }

  if (platformTarget === 'tizen' && typeof winAny.tizen?.application?.getCurrentApplication === 'function') {
    try {
      winAny.tizen.application.getCurrentApplication().exit();
      return true;
    } catch {
      // fallback below
    }
  }

  if (platformTarget === 'vidaa') {
    try {
      window.close();
      return true;
    } catch {
      // fallback below
    }
  }

  return false;
}
