import { useEffect, useState } from 'react';
import { detectPlatform } from '../platform/detectPlatform.ts';

export const MOBILE_MEDIA_QUERY =
  '(max-width: 1279px), (pointer: coarse) and (max-width: 1366px)';

export function isMobileDeviceViewport(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  if (detectPlatform().capabilities.isTv) return false;
  return window.matchMedia(MOBILE_MEDIA_QUERY).matches;
}

export function useMobileDeviceViewport() {
  const [state, setState] = useState(() => {
    if (typeof window === 'undefined') {
      return {
        isMobileViewport: false,
        viewportWidth: 1280,
        viewportHeight: 800,
        isPortrait: false,
      };
    }
    const w = window.innerWidth;
    const h = window.innerHeight;
    return {
      isMobileViewport: isMobileDeviceViewport(),
      viewportWidth: w,
      viewportHeight: h,
      isPortrait: h > w,
    };
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia ? window.matchMedia(MOBILE_MEDIA_QUERY) : null;
    const update = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isTv = detectPlatform().capabilities.isTv;
      setState({
        isMobileViewport: isTv ? false : mq ? mq.matches : w < 1280,
        viewportWidth: w,
        viewportHeight: h,
        isPortrait: h > w,
      });
    };

    update();
    mq?.addEventListener('change', update);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      mq?.removeEventListener('change', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return state;
}
