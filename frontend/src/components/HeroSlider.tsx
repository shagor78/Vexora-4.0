import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Info, Play, Radio } from 'lucide-react';
import { HeroSlide, PageHeroSlider } from '../types/platform.ts';

interface HeroSliderProps {
  slides: HeroSlide[];
  slider?: Partial<PageHeroSlider> | null;
  navigate: (path: string) => void;
  onWatchLiveChannel?: (channelSlug: string) => void;
  heightClass?: string;
}

const FALLBACK_HERO_IMAGE = '/src/assets/images/hero_midnight_meridian_1794748093840.jpg';

export function HeroSlider({
  slides,
  slider,
  navigate,
  onWatchLiveChannel,
  heightClass = 'xl:h-screen xl:min-h-[600px]',
}: HeroSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const touchStartX = useRef<number | null>(null);

  const safeIndex = slides.length > 0 ? activeIndex % slides.length : 0;
  const current = slides[safeIndex];

  const resolveSlideSrc = (raw?: string | null) => {
    const clean = (raw || '').trim();
    if (!clean || failedUrls[clean]) return FALLBACK_HERO_IMAGE;
    return clean;
  };

  const markFailedUrl = (raw?: string | null) => {
    const clean = (raw || '').trim();
    if (!clean || clean === FALLBACK_HERO_IMAGE) return;
    setFailedUrls((prev) => (prev[clean] ? prev : { ...prev, [clean]: true }));
  };

  useEffect(() => {
    setActiveIndex(0);
  }, [slides.length]);

  const autoplayEnabled = slider?.autoplay !== false;
  const durationMs = Math.max(2000, slider?.slideDurationMs || 3000);

  useEffect(() => {
    if (!autoplayEnabled || paused || slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, durationMs);
    return () => clearInterval(timer);
  }, [autoplayEnabled, paused, slides.length, durationMs, activeIndex]);

  if (!slides || slides.length === 0 || !current) return null;

  const isLiveSlide =
    Boolean(current.channelId) ||
    (current.badgeText || '').toUpperCase().includes('LIVE') ||
    (current.ctaLabel || '').toLowerCase().includes('live');

  const handlePrimaryAction = () => {
    if (isLiveSlide && current.channelSlug && onWatchLiveChannel) {
      onWatchLiveChannel(current.channelSlug);
      return;
    }
    navigate(current.ctaLink || (current.channelSlug ? `/live-tv?channel=${current.channelSlug}` : '/movies'));
  };

  const handleInfoAction = () => {
    if (current.secondaryCtaLink) {
      navigate(current.secondaryCtaLink);
      return;
    }
    handlePrimaryAction();
  };

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label={slider?.name || 'Featured spotlight'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft' && slides.length > 1) {
          e.preventDefault();
          handlePrev();
        } else if (e.key === 'ArrowRight' && slides.length > 1) {
          e.preventDefault();
          handleNext();
        }
      }}
      className="relative w-full"
    >
      {/* Mobile & Tablet Full-Bleed Spotlight under Overlay Navbar */}
      <div
        className="xl:hidden"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null || slides.length <= 1) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
          const dx = endX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(dx) >= 40) {
            if (dx > 0) handlePrev();
            else handleNext();
          }
        }}
      >
        <div className="relative h-[435px] sm:h-[470px] w-full overflow-hidden bg-[#06050B]">
          <div className="hero-ken-burns pointer-events-none absolute inset-0 h-full w-full">
            {slides.map((slide, idx) => {
              const isActive = idx === safeIndex;
              const isAdjacent =
                slides.length <= 3 ||
                isActive ||
                idx === (safeIndex + 1) % slides.length ||
                idx === (safeIndex - 1 + slides.length) % slides.length;
              const isMoviePoster =
                Boolean(slide.imageUrl?.startsWith('/assets/movie-posters/')) &&
                !failedUrls[slide.imageUrl!];

              return (
                <div
                  key={`mob-slide-${slide.id || idx}`}
                  aria-hidden={!isActive}
                  className={`absolute inset-0 h-full w-full transition-opacity duration-700 ease-in-out ${
                    isActive ? 'z-[1] opacity-100' : 'z-0 opacity-0'
                  }`}
                >
                  {isMoviePoster ? (
                    <>
                      <img
                        src={resolveSlideSrc(slide.imageUrl)}
                        alt=""
                        aria-hidden="true"
                        loading={isAdjacent ? 'eager' : 'lazy'}
                        referrerPolicy="no-referrer"
                        onError={() => markFailedUrl(slide.imageUrl)}
                        className="absolute inset-0 h-full w-full scale-110 object-cover object-center blur-xl opacity-60 brightness-75"
                      />
                      <img
                        src={resolveSlideSrc(slide.imageUrl)}
                        alt={isActive ? slide.title : ''}
                        loading={isAdjacent ? 'eager' : 'lazy'}
                        referrerPolicy="no-referrer"
                        onError={() => markFailedUrl(slide.imageUrl)}
                        className="relative z-[1] mx-auto h-full w-full object-cover object-top sm:object-contain"
                      />
                    </>
                  ) : (
                    <picture className="block h-full w-full">
                      {slide.mobileImageUrl && !failedUrls[slide.mobileImageUrl] && (
                        <source media="(max-width: 639px)" srcSet={slide.mobileImageUrl} />
                      )}
                      <img
                        src={resolveSlideSrc(slide.imageUrl)}
                        alt={isActive ? slide.title : ''}
                        loading={isAdjacent ? 'eager' : 'lazy'}
                        referrerPolicy="no-referrer"
                        onError={() => markFailedUrl(slide.imageUrl)}
                        className="h-full w-full object-cover object-center"
                      />
                    </picture>
                  )}
                </div>
              );
            })}
          </div>

          <div className="absolute inset-x-0 bottom-0 z-10 px-3.5 pb-3">
            <h1
              className="font-display line-clamp-1 max-w-full text-2xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.92)]"
              style={{ textWrap: 'balance' }}
            >
              {current.title}
            </h1>

            <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-200">
              {isLiveSlide ? (
                <span className="inline-flex items-center gap-1 rounded bg-[#E50914] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                  <span>LIVE</span>
                </span>
              ) : (current.badgeText || current.categoryLabel) ? (
                <span className="rounded border border-white/30 bg-black/40 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {current.categoryLabel || current.badgeText}
                </span>
              ) : null}
              {current.languageLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-slate-200">{current.languageLabel}</span>
                </>
              )}
            </div>

            <div className="mt-3 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (isLiveSlide && current.channelSlug && onWatchLiveChannel) {
                    onWatchLiveChannel(current.channelSlug);
                    return;
                  }
                  const target =
                    current.ctaLink ||
                    (current.channelSlug ? `/live-tv?channel=${current.channelSlug}` : '/movies');
                  if (target.startsWith('/title/')) {
                    const sep = target.includes('?') ? '&' : '?';
                    navigate(`${target}${sep}autoplay=1`);
                    return;
                  }
                  navigate(target);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#E50914] px-5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(229,9,20,0.4)] active:scale-95 transition-transform"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>{current.ctaLabel || (isLiveSlide ? 'Watch Live' : 'Play')}</span>
              </button>

              <button
                type="button"
                onClick={handleInfoAction}
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-white/20 bg-white/15 px-4 text-xs font-semibold text-white backdrop-blur-md active:scale-95 transition-transform"
              >
                <Info className="h-3.5 w-3.5" />
                <span>More info</span>
              </button>
            </div>

            {slides.length > 1 && (
              <div className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {slides.map((s, idx) => (
                  <button
                    key={s.id || idx}
                    type="button"
                    aria-label={`View slide ${idx + 1}: ${s.title}`}
                    aria-current={idx === safeIndex ? 'true' : undefined}
                    onClick={() => setActiveIndex(idx)}
                    className={`relative h-9 w-16 shrink-0 overflow-hidden rounded-[4px] bg-[#141720] transition-all ${
                      idx === safeIndex
                        ? 'ring-2 ring-[#E50914] opacity-100'
                        : 'ring-1 ring-white/25 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={resolveSlideSrc(s.mobileImageUrl && !failedUrls[s.mobileImageUrl] ? s.mobileImageUrl : s.imageUrl)}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      onError={() => markFailedUrl(s.mobileImageUrl || s.imageUrl)}
                      className="h-full w-full object-cover object-center"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Desktop & Smart TV Full-Bleed Hero Slider */}
      <div className={`group/hero relative hidden w-full overflow-hidden bg-[#0A0A0D] xl:block ${heightClass}`}>
        <div className="hero-ken-burns pointer-events-none absolute inset-0 h-full w-full">
          {slides.map((slide, idx) => {
            const isActive = idx === safeIndex;
            const isAdjacent =
              slides.length <= 3 ||
              isActive ||
              idx === (safeIndex + 1) % slides.length ||
              idx === (safeIndex - 1 + slides.length) % slides.length;
            const isMoviePoster =
              Boolean(slide.imageUrl?.startsWith('/assets/movie-posters/')) &&
              !failedUrls[slide.imageUrl!];

            return (
              <div
                key={`desk-slide-${slide.id || idx}`}
                aria-hidden={!isActive}
                className={`absolute inset-0 h-full w-full transition-opacity duration-700 ease-in-out ${
                  isActive ? 'z-[1] opacity-100' : 'z-0 opacity-0'
                }`}
              >
                {isMoviePoster ? (
                  <>
                    <img
                      src={resolveSlideSrc(slide.imageUrl)}
                      alt=""
                      aria-hidden="true"
                      loading={isAdjacent ? 'eager' : 'lazy'}
                      referrerPolicy="no-referrer"
                      onError={() => markFailedUrl(slide.imageUrl)}
                      className="absolute inset-0 h-full w-full scale-110 object-cover object-center blur-2xl opacity-55 brightness-75"
                    />
                    <div className="absolute inset-y-0 right-0 w-[66%] lg:w-[52%] overflow-hidden">
                      <img
                        src={resolveSlideSrc(slide.imageUrl)}
                        alt={isActive ? slide.title : ''}
                        loading={isAdjacent ? 'eager' : 'lazy'}
                        referrerPolicy="no-referrer"
                        onError={() => markFailedUrl(slide.imageUrl)}
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                  </>
                ) : (
                  <picture className="block h-full w-full">
                    {slide.tabletImageUrl && !failedUrls[slide.tabletImageUrl] && (
                      <source media="(max-width: 1023px)" srcSet={slide.tabletImageUrl} />
                    )}
                    <img
                      src={resolveSlideSrc(slide.imageUrl)}
                      alt={isActive ? slide.title : ''}
                      loading={isAdjacent ? 'eager' : 'lazy'}
                      referrerPolicy="no-referrer"
                      onError={() => markFailedUrl(slide.imageUrl)}
                      className="h-full w-full object-cover object-center"
                    />
                  </picture>
                )}
              </div>
            );
          })}
        </div>

        <div className="absolute inset-0 z-10 flex w-full flex-col justify-end px-6 pb-10 lg:px-10 lg:pb-12">
          <div className="max-w-2xl space-y-3.5 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.14em]">
              {isLiveSlide ? (
                <span className="inline-flex items-center gap-1.5 rounded bg-red-600 px-2 py-0.5 text-[11px] font-bold tracking-wider text-white">
                  <Radio className="h-3 w-3" />
                  <span>LIVE</span>
                </span>
              ) : current.badgeText ? (
                <span className="text-pink-400">{current.badgeText}</span>
              ) : null}

              {(current.categoryLabel || current.languageLabel) && (
                <span className="flex items-center gap-2 text-slate-100 font-medium tracking-wider">
                  {current.badgeText || isLiveSlide ? <span aria-hidden="true">·</span> : null}
                  {current.categoryLabel && <span>{current.categoryLabel}</span>}
                  {current.categoryLabel && current.languageLabel && <span aria-hidden="true">·</span>}
                  {current.languageLabel && <span>{current.languageLabel}</span>}
                </span>
              )}
            </div>

            <h1
              className="font-display text-5xl font-extrabold tracking-tight text-white lg:text-[52px] lg:leading-[1.08]"
              style={{ textWrap: 'balance' }}
            >
              {current.title}
            </h1>

            {current.subtitle && (
              <p className="line-clamp-2 max-w-xl text-base leading-relaxed text-slate-100">
                {current.subtitle}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="tv-focusable inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-[#9333EA] to-[#EC4899] px-6 text-sm font-semibold text-white shadow-lg shadow-pink-500/20 hover:brightness-110 transition-all"
              >
                {isLiveSlide ? <Radio className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
                <span>{current.ctaLabel || (isLiveSlide ? 'Watch Live' : 'Watch Now')}</span>
              </button>

              {current.secondaryCtaLabel && current.secondaryCtaLink && (
                <button
                  type="button"
                  onClick={() => navigate(current.secondaryCtaLink!)}
                  className="tv-focusable inline-flex h-11 items-center gap-2 rounded-full border border-white/40 bg-black/45 px-5 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white hover:text-black transition-all"
                >
                  <Info className="h-4 w-4" />
                  <span>{current.secondaryCtaLabel}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous hero slide"
              className="tv-focusable absolute left-5 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white opacity-70 backdrop-blur-sm transition-all hover:opacity-100 hover:bg-white hover:text-black lg:opacity-0 lg:group-hover/hero:opacity-100 lg:focus:opacity-100 lg:focus-visible:opacity-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next hero slide"
              className="tv-focusable absolute right-5 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white opacity-70 backdrop-blur-sm transition-all hover:opacity-100 hover:bg-white hover:text-black lg:opacity-0 lg:group-hover/hero:opacity-100 lg:focus:opacity-100 lg:focus-visible:opacity-100"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {slides.length > 1 && (
          <div className="absolute bottom-8 right-10 z-20 flex items-center gap-1.5">
            {slides.map((s, idx) => (
              <button
                key={s.id || idx}
                type="button"
                aria-label={`View slide ${idx + 1}: ${s.title}`}
                aria-current={idx === safeIndex ? 'true' : undefined}
                onClick={() => setActiveIndex(idx)}
                className={`tv-focusable h-2 rounded-full transition-all ${
                  idx === safeIndex ? 'w-7 bg-white' : 'w-2 bg-white/40 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
