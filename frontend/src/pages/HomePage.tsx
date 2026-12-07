import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Film,
  Flame,
  History,
  Sparkles,
  Trophy,
  Tv,
  Users,
} from 'lucide-react';
import { HeroSlider } from '../components/HeroSlider.tsx';
import { PosterCard } from '../components/PosterCard.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { usePlatform } from '../platform/PlatformContext.tsx';
import { apiFetch, formatTimecode } from '../services/api.ts';
import {
  fetchCatalogWithCache,
  getCachedCatalog,
  setCachedCatalog,
} from '../services/catalogCache.ts';
import {
  ContentItem,
  HeroSlide,
  HomepageSection,
  LiveChannel,
  PageHeroSlider,
} from '../types/platform.ts';
import { useMobileDeviceViewport } from '../utils/mobileViewport.ts';

interface HomePageProps {
  navigate: (path: string) => void;
}

function getSectionIcon(sectionType?: string, categoryFilter?: string) {
  if (categoryFilter === 'horror-thriller') {
    return <Flame className="h-5 w-5 text-[#EF4444]" />;
  }
  if (categoryFilter === 'classic-cinema') {
    return <Film className="h-5 w-5 text-[#F59E0B]" />;
  }
  if (categoryFilter === 'anime-movies') {
    return <Sparkles className="h-5 w-5 text-[#EC4899]" />;
  }
  switch (sectionType) {
    case 'movies':
      return <Clapperboard className="h-5 w-5 text-[#C084FC]" />;
    case 'drama':
      return <Film className="h-5 w-5 text-[#EC4899]" />;
    case 'series':
      return <Tv className="h-5 w-5 text-[#C084FC]" />;
    case 'sports':
      return <Trophy className="h-5 w-5 text-[#F59E0B]" />;
    case 'kids_family':
      return <Users className="h-5 w-5 text-[#38BDF8]" />;
    case 'recommended':
      return <Sparkles className="h-5 w-5 text-[#A855F7]" />;
    case 'continue_watching':
      return <History className="h-5 w-5 text-[#C084FC]" />;
    default:
      return <Flame className="h-5 w-5 text-[#C084FC]" />;
  }
}

export function HomePage({ navigate }: HomePageProps) {
  const { user } = useAuth();
  const { capabilities: platformCaps } = usePlatform();
  const { isMobileViewport } = useMobileDeviceViewport();
  const [heroSlider, setHeroSlider] = useState<PageHeroSlider | null>(null);
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [sections, setSections] = useState<HomepageSection[]>([]);
  const [liveChannels, setLiveChannels] = useState<LiveChannel[]>([]);
  const [visibleLiveCount, setVisibleLiveCount] = useState(24);
  const liveScrollRef = useRef<HTMLDivElement>(null);
  const [banglaFilter, setBanglaFilter] = useState<'all' | 'movie' | 'drama' | 'series'>('all');
  const [intlFilter, setIntlFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const sectionsContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    const homeCacheKey = `/api/home:${user?.id || 'guest'}`;

    const applyHome = (data: any, chData?: any) => {
      setHeroSlider(data.heroSlider || null);
      setSlides(data.heroSlides || []);
      setSections(data.sections || []);
      if (chData?.channels) {
        const orderedChannels: LiveChannel[] = [...chData.channels].sort(
          (a, b) =>
            (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) ||
            a.channelNumber - b.channelNumber ||
            a.id - b.id
        );
        setLiveChannels(orderedChannels);
        setVisibleLiveCount(24);
      }
      setError(null);
    };

    const cachedHome = reloadNonce === 0 ? getCachedCatalog<any>(homeCacheKey) : null;
    const cachedCh = reloadNonce === 0 ? getCachedCatalog<any>('/api/channels') : null;
    if (cachedHome) {
      applyHome(cachedHome, cachedCh);
      setLoading(false);
    } else {
      setLoading(true);
    }

    Promise.all([
      apiFetch('/api/home').then((homeData) => {
        setCachedCatalog(homeCacheKey, homeData);
        return homeData;
      }),
      fetchCatalogWithCache<any>('/api/channels').catch(() => ({ channels: [] })),
    ])
      .then(([data, chData]) => {
        if (!mounted) return;
        applyHome(data, chData);
      })
      .catch((err) => {
        if (!mounted || cachedHome) return;
        setError(err.message || 'Unable to load catalog');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [user?.id, reloadNonce]);

  const handleSectionsKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (platformCaps.isTv) return;
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    const target = e.target as HTMLElement;
    const currentSection = target.closest('[data-tv-section]');
    if (!currentSection || !sectionsContainerRef.current) return;

    const allSections = Array.from(
      sectionsContainerRef.current.querySelectorAll<HTMLElement>('[data-tv-section]')
    );
    const idx = allSections.indexOf(currentSection as HTMLElement);
    if (idx < 0) return;

    const nextIdx = e.key === 'ArrowDown' ? idx + 1 : idx - 1;
    if (nextIdx >= 0 && nextIdx < allSections.length) {
      const focusable = allSections[nextIdx].querySelector<HTMLElement>(
        'button:not([disabled]), a[href], [tabindex="0"]'
      );
      if (focusable) {
        e.preventDefault();
        focusable.focus();
      }
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 xl:space-y-10 pb-12">
        <div>
          <div className="xl:hidden h-[435px] sm:h-[470px] w-full skeleton-shimmer" />
          <div className="hidden xl:block xl:h-screen xl:min-h-[600px] w-full skeleton-shimmer" />
        </div>
        <div className="w-full px-3 sm:px-6 lg:px-8">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton-shimmer aspect-[2/3] rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 md:py-32 text-center">
        <p className="font-display text-xl font-bold text-white">Catalog Unavailable</p>
        <p className="mt-2 text-sm text-slate-400">{error}</p>
        <button
          type="button"
          onClick={() => setReloadNonce((n) => n + 1)}
          className="mt-5 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899] px-6 py-2.5 text-sm font-semibold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="pb-10 xl:pb-16">
      <HeroSlider slides={slides} slider={heroSlider} navigate={navigate} />

      <div
        ref={sectionsContainerRef}
        onKeyDown={handleSectionsKeyDown}
        className="mt-4 xl:mt-8 w-full space-y-7 xl:space-y-11 px-3 sm:px-6 lg:px-8"
      >
        {liveChannels.length > 0 && (
          <section data-tv-section className="xl:hidden">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Tv className="h-5 w-5 text-[#C084FC]" />
                <h2 className="font-display text-base font-bold tracking-tight text-white sm:text-xl">
                  Live TV
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/live-tv')}
                className="tv-focusable inline-flex items-center gap-1 text-xs font-semibold text-[#C084FC] hover:text-white transition-colors"
              >
                <span>See All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="relative group/rail">
              <button
                type="button"
                aria-label="Scroll Live TV left"
                onClick={() =>
                  liveScrollRef.current?.scrollBy({
                    left: -Math.max(260, Math.floor((liveScrollRef.current?.clientWidth || 320) * 0.8)),
                    behavior: 'smooth',
                  })
                }
                className="tv-focusable flex absolute -left-1 top-[36%] z-20 h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/80 text-white shadow-xl backdrop-blur-sm hover:bg-white hover:text-black"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Scroll Live TV right"
                onClick={() => {
                  const el = liveScrollRef.current;
                  if (visibleLiveCount < liveChannels.length) {
                    setVisibleLiveCount((c) => Math.min(liveChannels.length, c + 24));
                  }
                  if (el) {
                    requestAnimationFrame(() => {
                      el.scrollBy({
                        left: Math.max(260, Math.floor((el.clientWidth || 320) * 0.8)),
                        behavior: 'smooth',
                      });
                    });
                  }
                }}
                className="tv-focusable flex absolute -right-1 top-[36%] z-20 h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/80 text-white shadow-xl backdrop-blur-sm hover:bg-white hover:text-black"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <div
                ref={liveScrollRef}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  if (
                    visibleLiveCount < liveChannels.length &&
                    el.scrollLeft + el.clientWidth >= el.scrollWidth - 360
                  ) {
                    setVisibleLiveCount((c) => Math.min(liveChannels.length, c + 24));
                  }
                }}
                className="rail-scroll flex items-start gap-2.5 sm:gap-3.5 overflow-x-auto pb-1"
              >
                {liveChannels.slice(0, visibleLiveCount).map((ch) => (
                  <HomeLiveTile
                    key={ch.id}
                    channel={ch}
                    onSelect={(selected) =>
                      navigate(`/live-tv?channel=${encodeURIComponent(selected.slug)}`)
                    }
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {sections.map((section: any) => {
          if (section.sectionType === 'live_channels' || section.sectionType === 'news_channels') {
            return null;
          }

          if (section.sectionType === 'continue_watching') {
            const cwItems = section.items || [];
            if (cwItems.length === 0) return null;
            return (
              <section key={section.id} data-tv-section>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 xl:gap-3">
                      <span className="xl:hidden">{getSectionIcon('continue_watching')}</span>
                      <h2 className="font-display text-base font-bold tracking-tight text-white sm:text-xl">
                        {section.title}
                      </h2>
                      <button
                        type="button"
                        onClick={() => navigate(section.viewAllLink || '/history')}
                        className="tv-focusable hidden xl:inline-flex items-center gap-0.5 text-xs font-medium text-slate-300 hover:text-white"
                      >
                        <span>View All</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {section.subtitle && (
                      <p className="mt-0.5 hidden text-xs text-slate-400 xl:block">{section.subtitle}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(section.viewAllLink || '/history')}
                    className="tv-focusable inline-flex xl:hidden items-center gap-1 text-xs font-semibold text-[#C084FC] hover:text-white"
                  >
                    <span>See All</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="rail-scroll grid grid-flow-col auto-cols-[54%] sm:auto-cols-[34%] xl:grid-flow-row xl:auto-cols-auto xl:grid-cols-5 gap-3 overflow-x-auto pb-1">
                  {cwItems.map((row: any) => {
                    const hist = row.history || {};
                    const pct = hist.durationSeconds
                      ? Math.min(100, Math.round((hist.positionSeconds / hist.durationSeconds) * 100))
                      : 25;
                    return (
                      <button
                        key={hist.id || row.id}
                        type="button"
                        onClick={() =>
                          navigate(isMobileViewport ? `/title/${row.slug}?autoplay=1` : `/title/${row.slug}`)
                        }
                        className="tv-focusable group rounded-xl text-left focus:outline-none"
                      >
                        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-[#141720] ring-1 ring-white/10 group-hover:ring-pink-500/70">
                          <img
                            src={row.backdropUrl || row.posterUrl}
                            alt={row.title}
                            referrerPolicy="no-referrer"
                            className="block h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                          <div className="absolute bottom-0 inset-x-0 h-1 bg-white/20">
                            <div
                              className="h-full bg-gradient-to-r from-[#7C3AED] to-[#EC4899]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        <p className="mt-1.5 truncate text-xs sm:text-sm font-semibold text-white">
                          {row.title}
                        </p>
                        <p className="mt-0.5 font-mono-num text-[11px] sm:text-xs text-slate-400">
                          Resume at {formatTimecode(hist.positionSeconds || 0)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          }

          if (section.sectionType === 'bangla_entertainment') {
            const banglaItems: ContentItem[] = (section.items || []).filter((item: ContentItem) =>
              banglaFilter === 'all' ? true : item.contentType === banglaFilter
            );
            if ((section.items || []).length === 0) return null;

            return (
              <section key={section.id} data-tv-section>
                <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 xl:gap-3">
                        <span className="xl:hidden">{getSectionIcon('drama')}</span>
                        <h2 className="font-display text-base font-bold tracking-tight text-white sm:text-xl">
                          {section.title}
                        </h2>
                        <button
                          type="button"
                          onClick={() => navigate(section.viewAllLink || '/drama')}
                          className="tv-focusable hidden xl:inline-flex items-center gap-0.5 text-xs font-medium text-slate-300 hover:text-white"
                        >
                          <span>View All</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {section.subtitle && (
                        <p className="mt-0.5 hidden text-xs text-slate-400 xl:block">{section.subtitle}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(section.viewAllLink || '/drama')}
                      className="tv-focusable inline-flex xl:hidden items-center gap-1 text-xs font-semibold text-[#C084FC] hover:text-white"
                    >
                      <span>See All</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
                    {[
                      { key: 'all', label: 'All Bangla' },
                      { key: 'movie', label: 'Movies' },
                      { key: 'drama', label: 'Drama' },
                      { key: 'series', label: 'Web Series' },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setBanglaFilter(tab.key as any)}
                        className={`tv-focusable shrink-0 rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                          banglaFilter === tab.key
                            ? 'bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white'
                            : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <WidescreenRailTrack
                  title={section.title}
                  items={banglaItems.length > 0 ? banglaItems : section.items}
                  showRibbon={section.showRecentlyAddedRibbon}
                  onSelect={(slug) =>
                    navigate(isMobileViewport ? `/title/${slug}?autoplay=1` : `/title/${slug}`)
                  }
                />
              </section>
            );
          }

          if (section.sectionType === 'international_entertainment') {
            const allIntl: ContentItem[] = section.items || [];
            if (allIntl.length === 0) return null;
            const availableLangs = Array.from(
              new Set(allIntl.map((i) => i.language).filter(Boolean))
            );
            const filteredIntl =
              intlFilter === 'all'
                ? allIntl
                : allIntl.filter((i) => i.language.toLowerCase() === intlFilter.toLowerCase());

            return (
              <section key={section.id} data-tv-section>
                <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 xl:gap-3">
                        <span className="xl:hidden">{getSectionIcon('series')}</span>
                        <h2 className="font-display text-base font-bold tracking-tight text-white sm:text-xl">
                          {section.title}
                        </h2>
                        <button
                          type="button"
                          onClick={() => navigate(section.viewAllLink || '/series')}
                          className="tv-focusable hidden xl:inline-flex items-center gap-0.5 text-xs font-medium text-slate-300 hover:text-white"
                        >
                          <span>View All</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {section.subtitle && (
                        <p className="mt-0.5 hidden text-xs text-slate-400 xl:block">{section.subtitle}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(section.viewAllLink || '/series')}
                      className="tv-focusable inline-flex xl:hidden items-center gap-1 text-xs font-semibold text-[#C084FC] hover:text-white"
                    >
                      <span>See All</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={() => setIntlFilter('all')}
                      className={`tv-focusable shrink-0 rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                        intlFilter === 'all'
                          ? 'bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white'
                          : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      All International
                    </button>
                    {availableLangs.map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setIntlFilter(lang)}
                        className={`tv-focusable shrink-0 rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                          intlFilter === lang
                            ? 'bg-gradient-to-r from-[#7C3AED] to-[#EC4899] text-white'
                            : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {lang}
                      </button>
                    ))}
                  </div>
                </div>

                <WidescreenRailTrack
                  title={section.title}
                  items={filteredIntl.length > 0 ? filteredIntl : allIntl}
                  showRibbon={section.showRecentlyAddedRibbon}
                  onSelect={(slug) =>
                    navigate(isMobileViewport ? `/title/${slug}?autoplay=1` : `/title/${slug}`)
                  }
                />
              </section>
            );
          }

          const routeMap: Record<string, string> = {
            latest_content: '/movies',
            movies: '/movies',
            drama: '/drama',
            series: '/series',
            sports: '/sports',
            kids_family: '/movies',
            recently_added: '/movies',
          };
          const viewAllTarget = section.viewAllLink || routeMap[section.sectionType];
          const sectionItems: any[] = (section.items || []).filter(
            (i: any) => i.itemKind !== 'channel' && !Array.isArray(i.streams)
          );

          const isExplicitMovieCategorySection =
            section.sectionType === 'movies' && Boolean(section.categoryFilter);

          if (sectionItems.length === 0 && !isExplicitMovieCategorySection) return null;

          if (sectionItems.length === 0 && isExplicitMovieCategorySection) {
            return (
              <section key={section.id} data-tv-section className="relative">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 xl:gap-3">
                      <span className="xl:hidden">
                        {getSectionIcon(section.sectionType, section.categoryFilter)}
                      </span>
                      <h2 className="font-display text-base font-bold tracking-tight text-white sm:text-xl">
                        {section.title}
                      </h2>
                      {viewAllTarget && (
                        <button
                          type="button"
                          onClick={() => navigate(viewAllTarget)}
                          className="tv-focusable hidden xl:inline-flex items-center gap-0.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                        >
                          <span>View All</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    {section.subtitle && (
                      <p className="mt-0.5 hidden text-xs text-slate-400 xl:block">
                        {section.subtitle}
                      </p>
                    )}
                  </div>
                  {viewAllTarget && (
                    <button
                      type="button"
                      onClick={() => navigate(viewAllTarget)}
                      className="tv-focusable inline-flex xl:hidden items-center gap-1 text-xs font-semibold text-[#C084FC] hover:text-white transition-colors shrink-0"
                    >
                      <span>See All</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-white/10 bg-[#12141C]/80 px-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/5 border border-white/10">
                      {getSectionIcon(section.sectionType, section.categoryFilter)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        {section.title} Collection Ready
                      </p>
                      <p className="text-xs text-slate-400">
                        Add {section.title} via Admin Console or catalog import to feature titles here.
                      </p>
                    </div>
                  </div>
                  {viewAllTarget && (
                    <button
                      type="button"
                      onClick={() => navigate(viewAllTarget)}
                      className="tv-focusable shrink-0 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition-colors self-start sm:self-center"
                    >
                      Open Category
                    </button>
                  )}
                </div>
              </section>
            );
          }

          const usePosterCards =
            section.sectionType === 'movies' ||
            sectionItems.every((i: any) => i.contentType === 'movie');

          const sectionTypeForFetch =
            section.contentTypeFilter && section.contentTypeFilter !== 'all'
              ? section.contentTypeFilter
              : section.sectionType === 'movies'
              ? 'movie'
              : section.sectionType === 'drama'
              ? 'drama'
              : section.sectionType === 'series'
              ? 'series'
              : section.sectionType === 'sports'
              ? 'sports'
              : 'all';

          const fetchMoreQuery = {
            type: sectionTypeForFetch,
            category:
              section.categoryFilter ||
              (section.sectionType === 'kids_family' ? 'kids-family' : undefined),
            language:
              section.languageFilter &&
              section.languageFilter !== 'All' &&
              section.languageFilter !== 'International'
                ? section.languageFilter
                : section.slug === 'latest-drama'
                ? 'Bangla'
                : undefined,
            sort: section.placementKey === 'trending' ? 'trending' : 'newest',
          };

          return (
            <div key={section.id} data-tv-section>
              <WidescreenContentRail
                title={section.title}
                subtitle={section.subtitle}
                sectionType={section.sectionType}
                categoryFilter={section.categoryFilter}
                items={sectionItems as ContentItem[]}
                totalCount={section.totalCount}
                fetchMoreQuery={fetchMoreQuery}
                cardVariant={usePosterCards ? 'poster' : 'landscape'}
                showRibbon={section.showRecentlyAddedRibbon}
                onSelect={(slug) =>
                  navigate(isMobileViewport ? `/title/${slug}?autoplay=1` : `/title/${slug}`)
                }
                onViewAll={viewAllTarget ? () => navigate(viewAllTarget) : undefined}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function HomeLiveTile({
  channel,
  onSelect,
}: {
  channel: LiveChannel;
  onSelect: (ch: LiveChannel) => void;
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <button
      type="button"
      onClick={() => onSelect(channel)}
      title={`${channel.channelNumber}. ${channel.name}`}
      className="tv-focusable group flex w-[92px] sm:w-[118px] shrink-0 flex-col items-center text-center focus:outline-none active:scale-95 transition-transform"
    >
      <div className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 shadow-md ring-1 ring-white/20 transition-all group-hover:ring-2 group-hover:ring-[#A855F7]">
        {!imgError && channel.logoUrl ? (
          <img
            src={channel.logoUrl}
            alt={channel.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
            className="h-full w-full object-contain"
          />
        ) : (
          <span className="flex items-center gap-1 text-[10px] font-bold text-slate-800">
            <Tv className="h-3.5 w-3.5 text-purple-600" />
            <span className="line-clamp-1">{channel.name}</span>
          </span>
        )}
      </div>
      <span className="mt-1.5 w-full truncate text-[11px] font-medium text-slate-300 group-hover:text-white">
        {channel.name}
      </span>
    </button>
  );
}

interface RailFetchMoreQuery {
  type?: string;
  category?: string;
  language?: string;
  sort?: string;
}

function WidescreenRailTrack({
  title,
  items,
  onSelect,
  showRibbon,
  cardVariant = 'landscape',
  totalCount,
  fetchMoreQuery,
  hasMore: externalHasMore,
  onLoadMore: externalOnLoadMore,
}: {
  title: string;
  items: ContentItem[];
  onSelect: (slug: string) => void;
  showRibbon?: boolean;
  cardVariant?: 'landscape' | 'poster';
  totalCount?: number;
  fetchMoreQuery?: RailFetchMoreQuery;
  hasMore?: boolean;
  onLoadMore?: () => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [extraItems, setExtraItems] = useState<ContentItem[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [serverExhausted, setServerExhausted] = useState(false);
  const nextPageRef = useRef(1);
  const pendingAdvanceRef = useRef(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const itemsSignature = items.map((i) => i.id).join(',');
  useEffect(() => {
    setExtraItems([]);
    setServerExhausted(false);
    nextPageRef.current = 1;
  }, [itemsSignature, fetchMoreQuery?.type, fetchMoreQuery?.category, fetchMoreQuery?.language]);

  const combinedItems = React.useMemo(() => {
    if (extraItems.length === 0) return items;
    const seen = new Set(items.map((i) => i.id));
    const merged = [...items];
    for (const item of extraItems) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
    return merged;
  }, [items, extraItems]);

  const hasMoreOnServer = Boolean(
    fetchMoreQuery &&
      !serverExhausted &&
      (totalCount === undefined ? combinedItems.length >= 12 : combinedItems.length < totalCount)
  );
  const canLoadMore = Boolean(externalHasMore || hasMoreOnServer);

  const updateScrollEdges = React.useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 12);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 12);
  }, []);

  useEffect(() => {
    updateScrollEdges();
    const onResize = () => updateScrollEdges();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [combinedItems.length, updateScrollEdges]);

  useEffect(() => {
    if (pendingAdvanceRef.current && scrollRef.current) {
      pendingAdvanceRef.current = false;
      const el = scrollRef.current;
      el.scrollBy({
        left: Math.max(480, Math.floor(el.clientWidth * 0.85)),
        behavior: 'smooth',
      });
    }
  }, [combinedItems.length]);

  const loadMoreFromServer = React.useCallback(async () => {
    if (externalOnLoadMore) {
      externalOnLoadMore();
      return;
    }
    if (!fetchMoreQuery || loadingMore || serverExhausted) return;
    setLoadingMore(true);
    try {
      const existingIds = new Set(combinedItems.map((i) => i.id));
      let page = nextPageRef.current;
      let appended: ContentItem[] = [];
      let totalPages = page;

      while (page <= Math.max(page, totalPages) && page <= 50) {
        const params = new URLSearchParams();
        if (fetchMoreQuery.type && fetchMoreQuery.type !== 'all') {
          params.set('type', fetchMoreQuery.type);
        }
        if (fetchMoreQuery.category) params.set('category', fetchMoreQuery.category);
        if (fetchMoreQuery.language) params.set('language', fetchMoreQuery.language);
        if (fetchMoreQuery.sort) params.set('sort', fetchMoreQuery.sort);
        params.set('page', String(page));
        params.set('limit', '24');

        const res = await apiFetch(`/api/contents?${params.toString()}`);
        const pageItems: ContentItem[] = res.items || [];
        totalPages = res.pagination?.totalPages || page;
        const fresh = pageItems.filter((item) => !existingIds.has(item.id));
        page += 1;

        if (fresh.length > 0) {
          appended = fresh;
          break;
        }
        if (page > totalPages) {
          setServerExhausted(true);
          break;
        }
      }

      nextPageRef.current = page;
      if (page > totalPages) {
        setServerExhausted(true);
      }
      if (appended.length > 0) {
        setExtraItems((prev) => [...prev, ...appended]);
      }
    } catch {
      setServerExhausted(true);
    } finally {
      setLoadingMore(false);
    }
  }, [combinedItems, externalOnLoadMore, fetchMoreQuery, loadingMore, serverExhausted]);

  const scrollByAmount = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(420, Math.floor(el.clientWidth * 0.85));
    if (dir === 1) {
      const nearEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - step - 120;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 20;
      if (nearEnd && canLoadMore && !loadingMore) {
        if (atEnd) pendingAdvanceRef.current = true;
        void loadMoreFromServer();
      }
    }
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  const handleTrackScroll = () => {
    updateScrollEdges();
    const el = scrollRef.current;
    if (!el || !canLoadMore || loadingMore) return;
    if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 520) {
      void loadMoreFromServer();
    }
  };

  const showPrev = canScrollLeft;
  const showNext = canScrollRight || canLoadMore || combinedItems.length > (cardVariant === 'poster' ? 6 : 5);

  return (
    <div className="relative group/rail">
      {showPrev && (
        <button
          type="button"
          aria-label={`Scroll ${title} left`}
          onClick={() => scrollByAmount(-1)}
          className="tv-focusable flex absolute -left-2 sm:-left-3 top-[38%] z-20 h-8 w-8 sm:h-9 sm:w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/80 text-white shadow-xl backdrop-blur-sm transition-all hover:bg-white hover:text-black"
        >
          <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>
      )}
      {showNext && (
        <button
          type="button"
          aria-label={`Scroll ${title} right`}
          onClick={() => scrollByAmount(1)}
          className="tv-focusable flex absolute -right-2 sm:-right-3 top-[38%] z-20 h-8 w-8 sm:h-9 sm:w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/80 text-white shadow-xl backdrop-blur-sm transition-all hover:bg-white hover:text-black"
        >
          <ChevronRight className={`h-4 w-4 sm:h-5 sm:w-5 ${loadingMore ? 'animate-pulse text-pink-400' : ''}`} />
        </button>
      )}

      <div
        ref={scrollRef}
        onScroll={handleTrackScroll}
        className={`rail-scroll grid grid-flow-col gap-2.5 sm:gap-3.5 overflow-x-auto pb-1 ${
          cardVariant === 'poster'
            ? 'auto-cols-[30.8%] sm:auto-cols-[calc((100%-42px)/4)] lg:auto-cols-[calc((100%-70px)/6)]'
            : 'auto-cols-[46.5%] sm:auto-cols-[calc((100%-28px)/3)] lg:auto-cols-[calc((100%-56px)/5)]'
        }`}
      >
        {combinedItems.map((item) => (
          <PosterCard
            key={item.id}
            item={item}
            variant={cardVariant}
            showRibbon={showRibbon}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}

export function WidescreenContentRail({
  title,
  subtitle,
  sectionType,
  categoryFilter,
  items,
  totalCount,
  fetchMoreQuery,
  hasMore,
  onLoadMore,
  onSelect,
  onViewAll,
  showRibbon,
  cardVariant = 'landscape',
}: {
  title: string;
  subtitle?: string;
  sectionType?: string;
  categoryFilter?: string;
  items: ContentItem[];
  totalCount?: number;
  fetchMoreQuery?: RailFetchMoreQuery;
  hasMore?: boolean;
  onLoadMore?: () => void;
  onSelect: (slug: string) => void;
  onViewAll?: () => void;
  showRibbon?: boolean;
  cardVariant?: 'landscape' | 'poster';
}) {
  if (!items || items.length === 0) return null;

  return (
    <section className="relative">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 xl:gap-3">
            <span className="xl:hidden">{getSectionIcon(sectionType, categoryFilter)}</span>
            <h2 className="font-display text-base font-bold tracking-tight text-white sm:text-xl">
              {title}
            </h2>
            {onViewAll && (
              <button
                type="button"
                onClick={onViewAll}
                className="tv-focusable hidden xl:inline-flex items-center gap-0.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
              >
                <span>View All</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          {subtitle && <p className="mt-0.5 hidden text-xs text-slate-400 xl:block">{subtitle}</p>}
        </div>
        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="tv-focusable inline-flex xl:hidden items-center gap-1 text-xs font-semibold text-[#C084FC] hover:text-white transition-colors shrink-0"
          >
            <span>See All</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <WidescreenRailTrack
        title={title}
        items={items}
        totalCount={totalCount}
        fetchMoreQuery={fetchMoreQuery}
        hasMore={hasMore}
        onLoadMore={onLoadMore}
        cardVariant={cardVariant}
        showRibbon={showRibbon}
        onSelect={onSelect}
      />
    </section>
  );
}
