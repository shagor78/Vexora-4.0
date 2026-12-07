import React, { useEffect, useRef } from 'react';
import { usePlatform } from '../platform/PlatformContext.tsx';
import {
  buildFocusSignature,
  collectFocusableElements,
  findBestNextElement,
  findElementBySignature,
  getActiveFocusTrapScope,
  scrollElementIntoTvView,
} from './spatialNavigation.ts';
import {
  registerPlatformRemoteKeys,
  resolveTvRemoteAction,
  triggerPlatformExitOrBack,
} from './useTvRemote.ts';

interface TvFocusProviderProps {
  currentPath: string;
  navigate: (path: string) => void;
  children: React.ReactNode;
}

function isEditableTextInput(el: Element | null): el is HTMLInputElement | HTMLTextAreaElement {
  if (!el) return false;
  const tag = el.tagName.toUpperCase();
  if (tag === 'TEXTAREA') return true;
  if (tag !== 'INPUT') return false;
  const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
  return !['button', 'submit', 'reset', 'checkbox', 'radio', 'range', 'file', 'color'].includes(type);
}

export function TvFocusProvider({ currentPath, navigate, children }: TvFocusProviderProps) {
  const { target: platformTarget, capabilities } = usePlatform();
  const isTvActive = capabilities.isTv && !currentPath.startsWith('/admin');

  const routeFocusMemoryRef = useRef<Map<string, string>>(new Map());
  const overlayOpenerRef = useRef<HTMLElement | null>(null);
  const lastTrapScopeRef = useRef<HTMLElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  // Register Smart TV hardware keys once when running on TV platforms (e.g. Samsung Tizen)
  useEffect(() => {
    if (!isTvActive) return;
    registerPlatformRemoteKeys(platformTarget);
  }, [isTvActive, platformTarget]);

  // Track last focused element for focus memory & overlay restoration
  useEffect(() => {
    if (!isTvActive) return;
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || target === document.body) return;
      lastFocusedRef.current = target;
      if (!getActiveFocusTrapScope()) {
        routeFocusMemoryRef.current.set(currentPath, buildFocusSignature(target));
      }
    };
    document.addEventListener('focusin', onFocusIn);
    return () => document.removeEventListener('focusin', onFocusIn);
  }, [isTvActive, currentPath]);

  // Restore focus on route changes & ensure focus never disappears on newly loaded pages
  useEffect(() => {
    if (!isTvActive) return;
    const timer = window.setTimeout(() => {
      const active = document.activeElement as HTMLElement | null;
      if (active && active !== document.body && active !== document.documentElement) {
        return;
      }
      const candidates = collectFocusableElements();
      if (candidates.length === 0) return;

      const savedSig = routeFocusMemoryRef.current.get(currentPath);
      const restored = savedSig ? findElementBySignature(savedSig, candidates) : null;
      const mainFirst =
        restored ||
        candidates.find((c) => !c.closest('header')) ||
        candidates[0];

      if (mainFirst) {
        mainFirst.focus({ preventScroll: true });
        scrollElementIntoTvView(mainFirst);
      }
    }, 120);

    return () => window.clearTimeout(timer);
  }, [isTvActive, currentPath]);

  // Detect modal/drawer opening & closing to isolate and restore focus cleanly
  useEffect(() => {
    if (!isTvActive || typeof MutationObserver === 'undefined') return;

    const syncTrapFocus = () => {
      const activeScope = getActiveFocusTrapScope();
      const prevScope = lastTrapScopeRef.current;

      if (activeScope && activeScope !== prevScope) {
        const curActive = document.activeElement as HTMLElement | null;
        if (curActive && !activeScope.contains(curActive) && curActive !== document.body) {
          overlayOpenerRef.current = curActive;
        }
        lastTrapScopeRef.current = activeScope;

        const scopeItems = collectFocusableElements(activeScope);
        if (scopeItems.length > 0 && (!curActive || !activeScope.contains(curActive))) {
          const preferred =
            scopeItems.find((el) => el.getAttribute('aria-current') === 'true') ||
            scopeItems.find((el) => el.className?.includes('border-red-500')) ||
            scopeItems[0];
          preferred.focus({ preventScroll: true });
          scrollElementIntoTvView(preferred);
        }
      } else if (!activeScope && prevScope) {
        lastTrapScopeRef.current = null;
        const opener = overlayOpenerRef.current;
        overlayOpenerRef.current = null;
        if (opener && opener.isConnected) {
          opener.focus({ preventScroll: true });
          scrollElementIntoTvView(opener);
        } else {
          const candidates = collectFocusableElements();
          const savedSig = routeFocusMemoryRef.current.get(currentPath);
          const fallback = (savedSig && findElementBySignature(savedSig, candidates)) || candidates[0];
          fallback?.focus({ preventScroll: true });
        }
      }
    };

    const observer = new MutationObserver(() => {
      window.requestAnimationFrame(syncTrapFocus);
    });
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    return () => observer.disconnect();
  }, [isTvActive, currentPath]);

  // Unified TV Remote Key Handler
  useEffect(() => {
    if (!isTvActive) return;

    const handleBackNavigation = (sourceKey?: string): boolean => {
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
        return true;
      }

      const trap = getActiveFocusTrapScope();
      if (trap) {
        const closeBtn = trap.querySelector<HTMLElement>(
          'button[aria-label^="Close" i], button[data-tv-close="true"]'
        );
        if (closeBtn) {
          closeBtn.click();
        } else {
          window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        }
        return true;
      }

      if (sourceKey !== 'Escape') {
        const escEvent = new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
          cancelable: true,
        });
        const notCanceled = window.dispatchEvent(escEvent);
        if (!notCanceled) {
          return true;
        }
      }

      if (currentPath !== '/') {
        if (window.history.length > 1 && !capabilities.useHashRouting) {
          window.history.back();
        } else {
          navigate('/');
        }
        return true;
      }

      return false;
    };

    (window as any).__vexoraHandleNativeBack = () => handleBackNavigation();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;

      const action = resolveTvRemoteAction(e);
      if (!action) return;

      const active = document.activeElement as HTMLElement | null;
      const inEditable = isEditableTextInput(active);
      const inSelect = active?.tagName?.toUpperCase() === 'SELECT';

      // Media playback shortcuts work globally whenever user is not typing into a form field
      if (
        !inEditable &&
        (action === 'play_pause' ||
          action === 'play' ||
          action === 'pause' ||
          action === 'fast_forward' ||
          action === 'rewind' ||
          action === 'stop')
      ) {
        if (document.documentElement.getAttribute('data-native-video-active') === 'true') {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent('vexora:media-command', { detail: { action } }));
          return;
        }
        const video = document.querySelector('video');
        if (video) {
          e.preventDefault();
          if (action === 'play') {
            video.play().catch(() => {});
          } else if (action === 'pause' || action === 'stop') {
            video.pause();
          } else if (action === 'play_pause') {
            if (video.paused) video.play().catch(() => {});
            else video.pause();
          } else if (action === 'fast_forward' && Number.isFinite(video.duration)) {
            video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
          } else if (action === 'rewind') {
            video.currentTime = Math.max(0, video.currentTime - 10);
          }
          return;
        }
      }

      // Home remote button -> always navigate cleanly to homepage
      if (action === 'home' && !inEditable) {
        e.preventDefault();
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        }
        navigate('/');
        return;
      }

      // Back / Return key handling
      if (action === 'back') {
        if (inEditable && (e.key === 'Backspace' || e.keyCode === 8)) {
          // Allow Backspace to delete characters inside focused input fields
          return;
        }

        e.preventDefault();
        if (!handleBackNavigation(e.key)) {
          triggerPlatformExitOrBack(platformTarget);
        }
        return;
      }

      // D-Pad Left / Right / Up / Down spatial movement
      if (action === 'up' || action === 'down' || action === 'left' || action === 'right') {
        if (inSelect && (action === 'up' || action === 'down')) {
          return; // let native <select> option list scroll when open
        }

        if (inEditable) {
          const inputEl = active as HTMLInputElement;
          const valLen = inputEl.value?.length || 0;
          const selStart = inputEl.selectionStart ?? 0;
          // Inside text inputs, Left/Right moves the text caret unless at the boundary
          if (action === 'left' && valLen > 0 && selStart > 0) return;
          if (action === 'right' && valLen > 0 && selStart < valLen) return;
        }

        const candidates = collectFocusableElements();
        if (candidates.length === 0) return;

        const currentTarget =
          active && active !== document.body && active !== document.documentElement
            ? active
            : lastFocusedRef.current && candidates.includes(lastFocusedRef.current)
            ? lastFocusedRef.current
            : null;

        const next = findBestNextElement(currentTarget, action, candidates);
        if (next) {
          e.preventDefault();
          next.focus({ preventScroll: true });
          scrollElementIntoTvView(next);
        }
        return;
      }

      // OK / Enter normalization for non-native clickable elements (role="button", etc.)
      if (action === 'ok' && active && active !== document.body) {
        if (active.getAttribute('role') === 'button' && active.tagName !== 'BUTTON' && active.tagName !== 'A') {
          e.preventDefault();
          active.click();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if ((window as any).__vexoraHandleNativeBack) {
        delete (window as any).__vexoraHandleNativeBack;
      }
    };
  }, [isTvActive, currentPath, navigate, platformTarget, capabilities.useHashRouting]);

  return <>{children}</>;
}
