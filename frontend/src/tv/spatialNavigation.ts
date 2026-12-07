export type SpatialDirection = 'up' | 'down' | 'left' | 'right';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[role="button"]:not([aria-disabled="true"])',
].join(',');

export function isElementVisibleAndFocusable(el: HTMLElement): boolean {
  if (!el || !el.isConnected) return false;
  if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return false;
  if (el.getAttribute('data-tv-skip') === 'true') return false;
  if (el.closest('[aria-hidden="true"], [data-tv-skip="true"]')) return false;

  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  if (parseFloat(style.opacity || '1') === 0 && !el.closest('.group\\/hero')) return false;

  const rect = el.getBoundingClientRect();
  if (rect.width <= 1 || rect.height <= 1) return false;

  return true;
}

export function getActiveFocusTrapScope(): HTMLElement | null {
  if (typeof document === 'undefined') return null;

  const trapSelectors = [
    '[data-tv-trap="true"]',
    '[role="dialog"]',
    '[aria-modal="true"]',
    'aside[aria-label]',
  ].join(',');

  const candidates = Array.from(document.querySelectorAll<HTMLElement>(trapSelectors)).filter((node) => {
    const style = window.getComputedStyle(node);
    if (style.display === 'none' || style.visibility === 'hidden') return false;
    const rect = node.getBoundingClientRect();
    return rect.width > 10 && rect.height > 10;
  });

  if (candidates.length === 0) return null;

  // Prefer the topmost visible overlay (highest z-index or latest in DOM)
  let best = candidates[candidates.length - 1];
  let bestZ = Number(window.getComputedStyle(best).zIndex) || 0;
  for (const node of candidates) {
    const z = Number(window.getComputedStyle(node).zIndex) || 0;
    if (z >= bestZ) {
      bestZ = z;
      best = node;
    }
  }
  return best;
}

export function collectFocusableElements(scope?: HTMLElement | null): HTMLElement[] {
  if (typeof document === 'undefined') return [];
  const root = scope ?? getActiveFocusTrapScope() ?? document.body;
  const raw = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));

  // If the full page is active, ensure fullscreen overlays or fixed modals stay prioritized cleanly
  return raw.filter((el) => isElementVisibleAndFocusable(el));
}

function getCenter(rect: DOMRect) {
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
}

function getHorizontalOverlap(a: DOMRect, b: DOMRect): number {
  return Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
}

function getVerticalOverlap(a: DOMRect, b: DOMRect): number {
  return Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
}

export function findBestNextElement(
  current: HTMLElement | null,
  direction: SpatialDirection,
  candidates: HTMLElement[]
): HTMLElement | null {
  if (candidates.length === 0) return null;
  if (!current || !current.isConnected || !candidates.includes(current)) {
    return candidates[0];
  }

  const curRect = current.getBoundingClientRect();
  const curCenter = getCenter(curRect);
  const curSection = current.closest('[data-tv-section], section, header, aside, nav, form');
  const curRail = current.closest('.rail-scroll');

  let bestEl: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const cand of candidates) {
    if (cand === current) continue;
    const rect = cand.getBoundingClientRect();
    const center = getCenter(rect);

    const dx = center.x - curCenter.x;
    const dy = center.y - curCenter.y;

    let primaryDist = 0;
    let secondaryDist = 0;
    let overlapBonus = 0;

    if (direction === 'right') {
      if (dx <= 4) continue;
      const vOverlap = getVerticalOverlap(curRect, rect);
      // Strongly constrain horizontal moves so cards stay on the same row/rail unless none exist
      if (vOverlap <= 0 && Math.abs(dy) > Math.max(curRect.height, rect.height) * 0.9) continue;
      primaryDist = dx;
      secondaryDist = Math.abs(dy) * 3.5;
      overlapBonus = vOverlap > 0 ? -120 : 0;
    } else if (direction === 'left') {
      if (dx >= -4) continue;
      const vOverlap = getVerticalOverlap(curRect, rect);
      if (vOverlap <= 0 && Math.abs(dy) > Math.max(curRect.height, rect.height) * 0.9) continue;
      primaryDist = -dx;
      secondaryDist = Math.abs(dy) * 3.5;
      overlapBonus = vOverlap > 0 ? -120 : 0;
    } else if (direction === 'down') {
      if (dy <= 4) continue;
      const hOverlap = getHorizontalOverlap(curRect, rect);
      primaryDist = dy;
      secondaryDist = Math.abs(dx) * 1.4;
      overlapBonus = hOverlap > 0 ? -140 : 0;
    } else if (direction === 'up') {
      if (dy >= -4) continue;
      const hOverlap = getHorizontalOverlap(curRect, rect);
      primaryDist = -dy;
      secondaryDist = Math.abs(dx) * 1.4;
      overlapBonus = hOverlap > 0 ? -140 : 0;
    }

    let contextBonus = 0;
    if ((direction === 'left' || direction === 'right') && curRail && cand.closest('.rail-scroll') === curRail) {
      contextBonus -= 180;
    } else if (
      (direction === 'left' || direction === 'right') &&
      curSection &&
      cand.closest('[data-tv-section], section, header, aside, nav, form') === curSection
    ) {
      contextBonus -= 60;
    }

    const score = primaryDist + secondaryDist + overlapBonus + contextBonus;
    if (score < bestScore) {
      bestScore = score;
      bestEl = cand;
    }
  }

  // Fallback for left/right when moving across slightly staggered rows inside same band
  if (!bestEl && (direction === 'left' || direction === 'right')) {
    let fallbackScore = Infinity;
    for (const cand of candidates) {
      if (cand === current) continue;
      const rect = cand.getBoundingClientRect();
      const center = getCenter(rect);
      const dx = center.x - curCenter.x;
      const dy = center.y - curCenter.y;
      if (direction === 'right' && dx <= 6) continue;
      if (direction === 'left' && dx >= -6) continue;
      if (Math.abs(dy) > 160) continue;
      const score = Math.abs(dx) + Math.abs(dy) * 4;
      if (score < fallbackScore) {
        fallbackScore = score;
        bestEl = cand;
      }
    }
  }

  return bestEl;
}

export function scrollElementIntoTvView(el: HTMLElement): void {
  if (!el || typeof window === 'undefined') return;
  try {
    el.scrollIntoView({
      behavior: 'auto',
      block: 'nearest',
      inline: 'nearest',
    });

    // Ensure fixed top floating navbar on TV (>=1280px) never overlaps the newly focused element
    const rect = el.getBoundingClientRect();
    const isInHeader = Boolean(el.closest('header'));
    if (!isInHeader && rect.top < 84) {
      window.scrollBy({ top: rect.top - 92, behavior: 'auto' });
    } else if (!isInHeader && rect.bottom > window.innerHeight - 28) {
      window.scrollBy({ top: rect.bottom - window.innerHeight + 36, behavior: 'auto' });
    }
  } catch {
    // fallback for older engines without object options
    try {
      el.scrollIntoView(false);
    } catch {
      // ignore
    }
  }
}

export function buildFocusSignature(el: HTMLElement): string {
  const aria = el.getAttribute('aria-label') || '';
  const href = el.getAttribute('href') || '';
  const name = el.getAttribute('name') || '';
  const text = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 48);
  return `${el.tagName.toLowerCase()}|${href}|${name}|${aria}|${text}`;
}

export function findElementBySignature(signature: string, candidates: HTMLElement[]): HTMLElement | null {
  if (!signature) return null;
  return candidates.find((el) => buildFocusSignature(el) === signature) || null;
}
