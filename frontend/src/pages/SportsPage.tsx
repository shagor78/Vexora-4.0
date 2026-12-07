import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ChevronUp, Heart, List, Play, Radio, Signal, Trophy } from 'lucide-react';
import { ChannelPlaylistDrawer } from '../components/ChannelPlaylistDrawer.tsx';
import { HeroSlider } from '../components/HeroSlider.tsx';
import { HlsPlayer } from '../components/HlsPlayer.tsx';
import { LiveChannelCard } from '../components/LiveChannelCard.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch } from '../services/api.ts';
import {
  fetchCatalogWithCache,
  getCachedCatalog,
} from '../services/catalogCache.ts';
import { ContentItem, HeroSlide, LiveChannel, PageHeroSlider } from '../types/platform.ts';
import { useMobileDeviceViewport } from '../utils/mobileViewport.ts';

interface SportsPageProps {
  navigate: (path: string) => void;
}

function isSportsChannel(ch: LiveChannel): boolean {
  const hasSportsCategory = (ch.categories || []).some(
    (c) =>
      c.slug === 'sports-channels' ||
      c.slug === 'sports-live' ||
      /sport/i.test(c.slug) ||
      /sport/i.test(c.name)
  );
  if (hasSportsCategory) return true;

  const hasSportsPlacement = (ch.placements || []).some(
    (p) => p === 'sports_bar' || p === 'sports_spotlight' || /sport/i.test(p)
  );
  if (hasSportsPlacement) return true;

  return /\b(sport|sports|cricket|football|soccer|espn|tsports|gtv|ten\s*\d*|eurosport|bein|arena|motorsport)\b/i.test(
    `${ch.name} ${ch.description || ''}`
  );
}

type ActiveStreamState =
  | { kind: 'channel'; channel: LiveChannel }
  | { kind: 'match'; match: ContentItem }
  | null;

export function SportsPage({ navigate }: SportsPageProps) {
  const { user } = useAuth();
  const { isMobileViewport } = useMobileDeviceViewport();
  const [heroSlider, setHeroSlider] = useState<PageHeroSlider | null>(null);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>([]);
  const [sportsChannels, setSportsChannels] = useState<LiveChannel[]>([]);
  const [liveMatches, setLiveMatches] = useState<ContentItem[]>([]);
  const [activeStream, setActiveStream] = useState<ActiveStreamState>(null);
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [favoriteChannelIds, setFavoriteChannelIds] = useState<Set<number>>(new Set());
  const [favoriteContentIds, setFavoriteContentIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const playerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);

    const applySports = (channelRes: any, contentRes: any, heroRes: any) => {
      const allChannels: LiveChannel[] = channelRes?.channels || [];
      const matchedChannels = allChannels
        .filter(isSportsChannel)
        .sort(
          (a, b) =>
            (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) ||
            a.channelNumber - b.channelNumber ||
            a.id - b.id
        );
      setSportsChannels(matchedChannels);
      if (contentRes) setLiveMatches(contentRes.items || []);
      if (heroRes) {
        setHeroSlider(heroRes.slider || null);
        setHeroSlides(heroRes.slides || []);
      }
    };

    const cachedCh =
      reloadNonce === 0 ? getCachedCatalog<any>('/api/channels?includeHidden=true') : null;
    const cachedMatches =
      reloadNonce === 0 ? getCachedCatalog<any>('/api/contents?type=sports') : null;
    const cachedHero =
      reloadNonce === 0 ? getCachedCatalog<any>('/api/hero-sliders/sports') : null;

    if (cachedCh?.channels) {
      applySports(cachedCh, cachedMatches, cachedHero);
      setLoading(false);
    } else {
      setLoading(true);
    }

    Promise.all([
      fetchCatalogWithCache<any>('/api/channels?includeHidden=true'),
      fetchCatalogWithCache<any>('/api/contents?type=sports'),
      fetchCatalogWithCache<any>('/api/hero-sliders/sports').catch(() => ({
        slider: null,
        slides: [],
      })),
    ])
      .then(([channelRes, contentRes, heroRes]) => {
        if (cancelled) return;
        applySports(channelRes, contentRes, heroRes);
      })
      .catch((err) => {
        if (cancelled || cachedCh?.channels) return;
        setError(err?.message || 'Failed to load sports section');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadNonce]);

  useEffect(() => {
    if (!user) {
      setFavoriteChannelIds(new Set());
      setFavoriteContentIds(new Set());
      return;
    }
    apiFetch('/api/favorites')
      .then((data) => {
        const chIds = new Set<number>();
        const coIds = new Set<number>();
        for (const row of data.favorites || []) {
          if (row.favorite?.channelId) chIds.add(Number(row.favorite.channelId));
          if (row.favorite?.contentId) coIds.add(Number(row.favorite.contentId));
        }
        setFavoriteChannelIds(chIds);
        setFavoriteContentIds(coIds);
      })
      .catch(() => {});
  }, [user?.id]);

  const effectiveHeroSlides = useMemo<HeroSlide[]>(() => {
    if (heroSlides.length > 0) return heroSlides;
    return liveMatches.slice(0, 4).map((item, idx) => ({
      id: item.id,
      pageKey: 'sports',
      title: item.title,
      subtitle: item.synopsis,
      badgeText: 'Live Sports',
      categoryLabel: 'Live Sports',
      languageLabel: item.language,
      imageUrl: item.backdropUrl || item.posterUrl,
      ctaLabel: 'Watch Live',
      ctaLink: `/title/${item.slug}`,
      secondaryCtaLabel: '',
      secondaryCtaLink: '',
      contentId: item.id,
      channelId: null,
      sortOrder: idx + 1,
      isActive: true,
    }));
  }, [heroSlides, liveMatches]);

  const scrollToPlayer = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
  }, []);

  const playChannel = useCallback(
    (ch: LiveChannel) => {
      setActiveStream({ kind: 'channel', channel: ch });
      scrollToPlayer();
    },
    [scrollToPlayer]
  );

  const playMatch = useCallback(
    (match: ContentItem) => {
      if (match.hlsUrl) {
        setPlaylistOpen(false);
        setActiveStream({ kind: 'match', match });
        scrollToPlayer();
      } else {
        navigate(`/title/${match.slug}`);
      }
    },
    [navigate, scrollToPlayer]
  );

  const handleHeroWatchLiveChannel = (channelSlug: string) => {
    const found = sportsChannels.find((c) => c.slug === channelSlug);
    if (found) {
      playChannel(found);
    } else {
      navigate(`/live-tv?channel=${channelSlug}`);
    }
  };

  const toggleFavoriteChannel = useCallback(
    async (channelId: number) => {
      if (!user) {
        navigate('/login');
        return;
      }
      const res = await apiFetch('/api/favorites/toggle', {
        method: 'POST',
        body: JSON.stringify({ channelId }),
      });
      setFavoriteChannelIds((prev) => {
        const next = new Set(prev);
        if (res.favorited) next.add(channelId);
        else next.delete(channelId);
        return next;
      });
    },
    [user, navigate]
  );

  const toggleFavoriteMatch = async (contentId: number) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await apiFetch('/api/favorites/toggle', {
      method: 'POST',
      body: JSON.stringify({ contentId }),
    });
    setFavoriteContentIds((prev) => {
      const next = new Set(prev);
      if (res.favorited) next.add(contentId);
      else next.delete(contentId);
      return next;
    });
  };

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-32 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
        <p className="mt-3 font-display text-xl font-bold text-white">Failed to Load Sports</p>
        <p className="mt-2 text-sm text-slate-400">{error}</p>
        <button
          type="button"
          onClick={() => setReloadNonce((n) => n + 1)}
          className="mt-5 rounded-full bg-gradient-to-r from-[#9333EA] to-[#EC4899] px-6 py-2.5 text-sm font-semibold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  const activeChannelIdx =
    activeStream?.kind === 'channel'
      ? sportsChannels.findIndex((c) => c.id === activeStream.channel.id)
      : -1;

  const activeMatchIdx =
    activeStream?.kind === 'match'
      ? liveMatches.findIndex((m) => m.id === activeStream.match.id)
      : -1;

  return (
    <div className="pb-16">
      {loading && !activeStream && (
        <>
          <div className="xl:hidden h-[435px] sm:h-[470px] w-full skeleton-shimmer" />
          <div className="hidden xl:block xl:h-screen xl:min-h-[600px] w-full skeleton-shimmer" />
        </>
      )}

      {!activeStream && !loading && effectiveHeroSlides.length > 0 && (
        <HeroSlider
          slides={effectiveHeroSlides}
          slider={heroSlider}
          navigate={(path) => {
            if (path.startsWith('/title/')) {
              const slug = decodeURIComponent(path.slice('/title/'.length));
              const matched = liveMatches.find((m) => m.slug === slug);
              if (matched) {
                playMatch(matched);
                return;
              }
            }
            navigate(path);
          }}
          onWatchLiveChannel={handleHeroWatchLiveChannel}
        />
      )}

      <div
        ref={playerRef}
        className={`w-full space-y-10 xl:space-y-12 px-3 sm:px-6 lg:px-8 ${
          activeStream || (!loading && effectiveHeroSlides.length === 0) ? 'pt-24' : 'pt-2 xl:-mt-4 relative z-10'
        }`}
      >
        {activeStream && (
          <section
            className={`transition-[padding] duration-200 ${
              activeStream.kind === 'channel' && playlistOpen ? 'lg:pr-[380px]' : ''
            }`}
          >
            {activeStream.kind === 'channel' ? (
              <div className="mx-auto max-w-5xl space-y-4">
                <HlsPlayer
                  title={activeStream.channel.name}
                  subtitle={`CH ${activeStream.channel.channelNumber} · ${activeStream.channel.country} · ${activeStream.channel.language}`}
                  channelLogoUrl={activeStream.channel.logoUrl}
                  channelCategory={
                    activeStream.channel.categories?.map((c) => c.name).slice(0, 2).join(' · ') ||
                    'Sports'
                  }
                  channelDescription={activeStream.channel.description}
                  isLive
                  channelId={activeStream.channel.id}
                  activeStreamId={activeStream.channel.activeStreamId}
                  streams={activeStream.channel.streams}
                  prefetchChannelIds={
                    activeChannelIdx >= 0
                      ? [
                          sportsChannels[activeChannelIdx + 1]?.id,
                          sportsChannels[activeChannelIdx - 1]?.id,
                        ].filter((id): id is number => Boolean(id))
                      : undefined
                  }
                  onToggleChannelList={() => setPlaylistOpen((prev) => !prev)}
                  channelListOpen={playlistOpen}
                  channelListLabel="Toggle Sports Channels playlist"
                  mobileChannelDrawer={
                    isMobileViewport ? (
                      <ChannelPlaylistDrawer
                        embeddedInPlayer
                        open={playlistOpen}
                        onClose={() => setPlaylistOpen(false)}
                        channels={sportsChannels}
                        activeChannelId={activeStream.channel.id}
                        onSelectChannel={(ch) => playChannel(ch)}
                        categoryOptions={[
                          {
                            key: 'sports-channels',
                            label: 'Sports Channels',
                            count: sportsChannels.length,
                          },
                        ]}
                        selectedCategoryKey="sports-channels"
                        onChangeCategory={() => {}}
                      />
                    ) : undefined
                  }
                  hasPrevious={activeChannelIdx > 0}
                  hasNext={activeChannelIdx >= 0 && activeChannelIdx < sportsChannels.length - 1}
                  onBack={() => {
                    setPlaylistOpen(false);
                    setActiveStream(null);
                  }}
                  onPrevious={() => {
                    if (activeChannelIdx > 0) {
                      playChannel(sportsChannels[activeChannelIdx - 1]);
                    }
                  }}
                  onNext={() => {
                    if (activeChannelIdx >= 0 && activeChannelIdx < sportsChannels.length - 1) {
                      playChannel(sportsChannels[activeChannelIdx + 1]);
                    }
                  }}
                />

                <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#141722] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-white ring-2 ring-pink-500/70">
                      <img
                        src={activeStream.channel.logoUrl}
                        alt={activeStream.channel.name}
                        className="h-full w-full object-cover scale-[1.05]"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate font-display text-lg font-bold text-white sm:text-xl">
                          {activeStream.channel.name}
                        </h2>
                        <span className="inline-flex items-center gap-1 rounded bg-red-600/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                          <Radio className="h-2.5 w-2.5" />
                          <span>LIVE</span>
                        </span>
                      </div>
                      <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="font-mono-num text-slate-300">CH {activeStream.channel.channelNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeStream.channel.language}</span>
                        <span aria-hidden="true">·</span>
                        {(() => {
                          const totalSources = activeStream.channel.streams.length;
                          if (totalSources === 0) {
                            return <span className="text-amber-400">Stream URL Pending</span>;
                          }
                          return (
                            <span className="inline-flex items-center gap-1 text-emerald-400">
                              <Signal className="h-3 w-3" />
                              <span>
                                {totalSources} HLS {totalSources === 1 ? 'Source' : 'Sources'}
                              </span>
                            </span>
                          );
                        })()}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPlaylistOpen((prev) => !prev)}
                      className={`tv-focusable inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                        playlistOpen
                          ? 'border-pink-500 bg-pink-600 text-white'
                          : 'border-white/15 bg-white/5 text-white hover:bg-white/10'
                      }`}
                    >
                      <List className="h-3.5 w-3.5" />
                      <span>Channels ({sportsChannels.length})</span>
                    </button>
                    <button
                      type="button"
                      disabled={activeChannelIdx <= 0}
                      onClick={() => {
                        if (activeChannelIdx > 0) playChannel(sportsChannels[activeChannelIdx - 1]);
                      }}
                      className="tv-focusable h-9 rounded-full border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      disabled={activeChannelIdx < 0 || activeChannelIdx >= sportsChannels.length - 1}
                      onClick={() => {
                        if (activeChannelIdx >= 0 && activeChannelIdx < sportsChannels.length - 1) {
                          playChannel(sportsChannels[activeChannelIdx + 1]);
                        }
                      }}
                      className="tv-focusable h-9 rounded-full border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40"
                    >
                      Next
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteChannel(activeStream.channel.id)}
                      aria-label="Toggle favorite channel"
                      className={`tv-focusable inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                        favoriteChannelIds.has(activeStream.channel.id)
                          ? 'border-pink-500/60 bg-pink-500/20 text-pink-300'
                          : 'border-white/20 bg-white/5 text-white hover:bg-white/10'
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          favoriteChannelIds.has(activeStream.channel.id) ? 'fill-current' : ''
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPlaylistOpen(false);
                        setActiveStream(null);
                      }}
                      className="tv-focusable inline-flex h-9 items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                      <span>Close Player</span>
                    </button>
                  </div>
                </div>

                {!isMobileViewport && (
                  <ChannelPlaylistDrawer
                    open={playlistOpen}
                    onClose={() => setPlaylistOpen(false)}
                    channels={sportsChannels}
                    activeChannelId={activeStream.channel.id}
                    onSelectChannel={(ch) => playChannel(ch)}
                    categoryOptions={[
                      {
                        key: 'sports-channels',
                        label: 'Sports Channels',
                        count: sportsChannels.length,
                      },
                    ]}
                    selectedCategoryKey="sports-channels"
                    onChangeCategory={() => {}}
                  />
                )}
              </div>
            ) : (
              <div className="mx-auto max-w-5xl space-y-4">
                <HlsPlayer
                  title={activeStream.match.title}
                  subtitle={`Live Sports · ${activeStream.match.language} · ${activeStream.match.releaseYear}`}
                  channelLogoUrl={activeStream.match.posterUrl || activeStream.match.backdropUrl}
                  channelCategory="Live Sports"
                  channelDescription={activeStream.match.synopsis}
                  posterUrl={activeStream.match.backdropUrl || activeStream.match.posterUrl}
                  hlsUrl={activeStream.match.hlsUrl}
                  isLive
                  contentId={activeStream.match.id}
                  hasPrevious={activeMatchIdx > 0}
                  hasNext={activeMatchIdx >= 0 && activeMatchIdx < liveMatches.length - 1}
                  onBack={() => setActiveStream(null)}
                  onPrevious={() => {
                    if (activeMatchIdx > 0) playMatch(liveMatches[activeMatchIdx - 1]);
                  }}
                  onNext={() => {
                    if (activeMatchIdx >= 0 && activeMatchIdx < liveMatches.length - 1) {
                      playMatch(liveMatches[activeMatchIdx + 1]);
                    }
                  }}
                />

                <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#141722] p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-xl font-bold text-white">
                      {activeStream.match.title}
                    </h2>
                    <p className="mt-1 text-xs text-slate-400">
                      {activeStream.match.releaseYear} · {activeStream.match.language} · Live Sports
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleFavoriteMatch(activeStream.match.id)}
                      aria-label="Toggle favorite match"
                      className={`tv-focusable inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                        favoriteContentIds.has(activeStream.match.id)
                          ? 'border-pink-500/60 bg-pink-500/20 text-pink-300'
                          : 'border-white/20 bg-white/5 text-white hover:bg-white/10'
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          favoriteContentIds.has(activeStream.match.id) ? 'fill-current' : ''
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveStream(null)}
                      className="tv-focusable inline-flex h-9 items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                      <span>Close Player</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Category 1 (Always 1st Position): Live Sports / Live Events */}
        <section>
          <div className="mb-5 flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-5 w-[3px] rounded-full bg-gradient-to-b from-[#9333EA] to-[#EC4899]"
            />
            <h2 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
              Live Sports
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500" />
              <span>LIVE</span>
            </span>
            {!loading && (
              <span className="font-mono-num text-xs text-slate-400">
                ({liveMatches.length})
              </span>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton-shimmer aspect-video rounded-lg" />
              ))}
            </div>
          ) : liveMatches.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#12141C] py-14 text-center">
              <Trophy className="mx-auto h-10 w-10 text-slate-500" />
              <p className="mt-3 font-display text-lg font-semibold text-white">
                No Live Sports Matches Available
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Check back soon for upcoming live games and tournaments.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
              {liveMatches.map((match) => {
                const isActive =
                  activeStream?.kind === 'match' && activeStream.match.id === match.id;
                const imageSrc = match.backdropUrl || match.posterUrl;
                return (
                  <button
                    key={match.id}
                    type="button"
                    onClick={() => playMatch(match)}
                    title={`Watch ${match.title} live`}
                    className="tv-focusable group relative flex w-full flex-col rounded-lg text-left focus:outline-none"
                  >
                    <div
                      className={`relative aspect-video w-full overflow-hidden rounded-lg bg-[#141720] transition-all duration-200 ${
                        isActive
                          ? 'ring-2 ring-pink-500 shadow-[0_0_24px_rgba(236,72,153,0.35)]'
                          : 'ring-1 ring-white/10 group-hover:ring-pink-500/70'
                      }`}
                    >
                      {imageSrc ? (
                        <img
                          src={imageSrc}
                          alt={match.title}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          className="block h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#181C28] to-[#0B0D13]">
                          <Trophy className="h-8 w-8 text-slate-500" />
                        </div>
                      )}

                      <span className="absolute left-2 top-2 z-10 inline-flex items-center gap-1 rounded bg-rose-600/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                        <span>{isActive ? 'PLAYING' : 'LIVE'}</span>
                      </span>

                      <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-slate-950 shadow-xl">
                          <Play className="ml-0.5 h-5 w-5 fill-current" />
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 px-0.5">
                      <p
                        className={`line-clamp-1 text-sm font-semibold transition-colors ${
                          isActive
                            ? 'text-pink-400'
                            : 'text-slate-100 group-hover:text-pink-300'
                        }`}
                      >
                        {match.title}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-400">
                        <span>{match.releaseYear}</span>
                        <span aria-hidden="true">·</span>
                        <span>{match.language || 'English'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-rose-400 font-medium">Live Sports</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Category 2 (Always 2nd Position): All Sports Channel */}
        <section>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="h-5 w-[3px] rounded-full bg-gradient-to-b from-[#9333EA] to-[#EC4899]"
              />
              <h2 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
                All Sports Channel
              </h2>
              {!loading && (
                <span className="font-mono-num text-xs text-slate-400">
                  ({sportsChannels.length})
                </span>
              )}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-4 gap-x-2.5 gap-y-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="flex flex-col items-center space-y-1.5">
                  <div className="skeleton-shimmer aspect-square w-full max-w-[104px] rounded-full" />
                  <div className="skeleton-shimmer h-2.5 w-14 rounded" />
                </div>
              ))}
            </div>
          ) : sportsChannels.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#12141C]/60 px-4 py-8 text-center text-sm text-slate-400">
              No sports TV channels available yet.
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-x-2.5 gap-y-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
              {sportsChannels.map((ch) => (
                <LiveChannelCard
                  key={ch.id}
                  channel={ch}
                  isActive={activeStream?.kind === 'channel' && activeStream.channel.id === ch.id}
                  isFavorited={favoriteChannelIds.has(ch.id)}
                  onToggleFavorite={toggleFavoriteChannel}
                  onSelect={playChannel}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
