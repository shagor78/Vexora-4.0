import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { detectPlatform, type PlatformInfo } from './detectPlatform.ts';

const PlatformContext = createContext<PlatformInfo | null>(null);

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [platform, setPlatform] = useState<PlatformInfo>(() => detectPlatform());

  useEffect(() => {
    const syncAttributes = (info: PlatformInfo) => {
      if (typeof document === 'undefined') return;
      document.documentElement.dataset.platform = info.target;
      document.documentElement.dataset.tvMode = info.capabilities.isTv ? 'true' : 'false';
    };

    syncAttributes(platform);

    const onResize = () => {
      const next = detectPlatform();
      if (
        next.target !== platform.target ||
        next.capabilities.tvResolutionTier !== platform.capabilities.tvResolutionTier
      ) {
        syncAttributes(next);
        setPlatform(next);
      }
    };

    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [platform.target, platform.capabilities.tvResolutionTier]);

  const value = useMemo(() => platform, [platform]);

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export function usePlatform(): PlatformInfo {
  const ctx = useContext(PlatformContext);
  return useMemo(() => ctx ?? detectPlatform(), [ctx]);
}
