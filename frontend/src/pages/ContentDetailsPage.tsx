import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronUp, List, Play, Plus } from 'lucide-react';
import { ContentPlaylistDrawer } from '../components/ContentPlaylistDrawer.tsx';
import { HlsPlayer, isPrivateNetworkHttpUrl, normalizeStreamUrl } from '../components/HlsPlayer.tsx';
import { PosterCard } from '../components/PosterCard.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch, formatDuration } from '../services/api.ts';
import { fetchCatalogWithCache } from '../services/catalogCache.ts';
import { ContentCategory, ContentItem, EpisodeItem, SeasonItem } from '../types/platform.ts';
import { useMobileDeviceViewport } from '../utils/mobileViewport.ts';

interface ContentDetailsPageProps {
  slug: string;
  navigate: (path: string) => void;
}

export function ContentDetailsPage({ slug, navigate }: ContentDetailsPageProps) {
  const { user } = useAuth();
  const { isMobileViewport } = useMobileDeviceViewport();
  const [content, setContent] = useState<ContentItem | null>(null);
  const [seasons, setSeasons] = useState<SeasonItem[]>([]);
  const [related, setRelated] = useState<ContentItem[]>([]);
  const [catalogItems, setCatalogItems] = useState<ContentItem[]>([]);
  const [catalogCategories, setCatalogCategories] = useState<ContentCategory[]>([]);
  const [selectedSeasonId, setSelectedSeasonId] = useState<number | null>(null);
  const [activeEpisode, setActiveEpisode] = useState<EpisodeItem | null>(null);
  const [isPlayingInline, setIsPlayingInline] = useState(false);
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);
  const [resumeSeconds, setResumeSeconds] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const wantsAutoplay = params?.get('autoplay') === '1';
    const wantsListOpen = params?.get('list') === '1';
    setLoading(true);
    setError(null);
    setIsPlayingInline(false);
    setPlaylistOpen(false);
    setActiveEpisode(null);
    apiFetch(`/api/contents/${slug}`)
      .then((data) => {
        if (cancelled) return;
        setContent(data.content);
        const sList: SeasonItem[] = data.seasons || [];
        setSeasons(sList);
        let firstEpUrl = '';
        if (sList.length > 0) {
          setSelectedSeasonId(sList[0].id);
          if (sList[0].episodes?.length > 0) {
            setActiveEpisode(sList[0].episodes[0]);
            firstEpUrl = sList[0].episodes[0].hlsUrl || '';
          }
        }
        const canAutoplay = Boolean(wantsAutoplay && (firstEpUrl || data.content?.hlsUrl));
        if (canAutoplay) {
          setIsPlayingInline(true);
        }
        setRelated(data.related || []);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Content not found');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, reloadNonce, isMobileViewport]);

  useEffect(() => {
    if (!content) return;
    let cancelled = false;
    const endpoint =
      content.contentType === 'drama' && (content.language || '').toLowerCase() === 'bangla'
        ? '/api/contents?type=drama&language=Bangla'
        : `/api/contents?type=${encodeURIComponent(content.contentType)}`;

    fetchCatalogWithCache<{ items?: ContentItem[]; categories?: ContentCategory[] }>(endpoint)
      .then((res) => {
        if (cancelled) return;
        setCatalogItems(Array.isArray(res?.items) ? res.items : []);
        setCatalogCategories(Array.isArray(res?.categories) ? res.categories : []);
      })
      .catch(() => {
        if (!cancelled) {
          setCatalogItems([]);
          setCatalogCategories([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [content?.contentType, content?.language]);

  useEffect(() => {
    if (!user || !content) return;
    apiFetch('/api/favorites')
      .then((data) => {
        const found = (data.favorites || []).some(
          (f: any) => f.favorite.contentId === content.id
        );
        setIsFavorited(found);
      })
      .catch(() => {});

    apiFetch('/api/watch-history')
      .then((data) => {
        const match = (data.history || []).find(
          (h: any) => h.history.contentId === content.id && !h.history.completed
        );
        if (match) {
          setResumeSeconds(match.history.positionSeconds || 0);
        }
      })
      .catch(() => {});
  }, [user, content]);

  const allEpisodesFlat = useMemo(() => {
    return seasons.flatMap((s) => s.episodes || []);
  }, [seasons]);

  const currentEpisodeIdx = activeEpisode
    ? allEpisodesFlat.findIndex((e) => e.id === activeEpisode.id)
    : -1;

  const selectedSeason = seasons.find((s) => s.id === selectedSeasonId) || seasons[0];

  const drawerItems = useMemo(() => {
    if (catalogItems.length > 0) return catalogItems;
    if (content) return [content, ...related.filter((r) => r.id !== content.id)];
    return related;
  }, [catalogItems, content, related]);

  const handleSelectFromDrawer = (nextItem: ContentItem) => {
    if (!content) return;
    if (nextItem.id === content.id) {
      setPlaylistOpen(false);
      return;
    }
    setPlaylistOpen(false);
    navigate(`/title/${nextItem.slug}?autoplay=1`);
  };

  const handleToggleFavorite = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!content) return;
    const res = await apiFetch('/api/favorites/toggle', {
      method: 'POST',
      body: JSON.stringify({ contentId: content.id }),
    });
    setIsFavorited(Boolean(res.favorited));
  };

  if (loading) {
    return (
      <div className="space-y-8 pb-16">
        <div className="skeleton-shimmer h-60 xl:h-[76vh] xl:min-h-[500px] w-full" />
        <div className="w-full px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton-shimmer aspect-video rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="mx-auto max-w-lg px-4 py-32 text-center">
        <p className="font-display text-xl font-bold text-white">Title Not Available</p>
        <p className="mt-2 text-sm text-slate-400">{error}</p>
        <div className="mt-5 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="rounded-full bg-gradient-to-r from-[#9333EA] to-[#EC4899] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Retry
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/10"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const playableHlsUrl = activeEpisode ? activeEpisode.hlsUrl : content.hlsUrl;
  const normalizedPlayableUrl = normalizeStreamUrl(playableHlsUrl);
  const isDirectBdixOnHttps = Boolean(
    typeof window !== 'undefined' &&
      window.location.protocol === 'https:' &&
      normalizedPlayableUrl &&
      isPrivateNetworkHttpUrl(normalizedPlayableUrl)
  );
  const typeLabel =
    content.contentType === 'series'
      ? 'Web Series'
      : content.contentType.charAt(0).toUpperCase() + content.contentType.slice(1);

  const isWebSeriesLayout = content.contentType === 'series' && seasons.length > 0;

  if (isWebSeriesLayout) {
    const activeSeasonNumber = selectedSeason?.seasonNumber ?? 1;
    const activeEpLabel = activeEpisode
      ? `S${String(activeSeasonNumber).padStart(2, '0')}E${String(activeEpisode.episodeNumber).padStart(2, '0')}`
      : 'Episode';

    return (
      <div className="pb-16">
        <div
          className={`w-full px-3 pt-4 sm:px-6 xl:pt-24 lg:px-8 transition-[padding] duration-200 ${
            playlistOpen ? 'xl:pr-[396px]' : ''
          }`}
        >
          {/* Header Row matching reference screenshot */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
              {content.title} [{content.language || 'Hindi'}]
            </h1>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPlaylistOpen((prev) => !prev)}
                className={`tv-focusable inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  playlistOpen
                    ? 'border-pink-500 bg-pink-600 text-white'
                    : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span>More Like This ({drawerItems.length})</span>
              </button>

              <button
                type="button"
                onClick={handleToggleFavorite}
                aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                className={`tv-focusable inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isFavorited
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                }`}
              >
                {isFavorited ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                <span>{isFavorited ? 'In Favorites' : 'Favorite'}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/series')}
                className="tv-focusable inline-flex h-9 items-center rounded-lg border border-white/15 bg-white/5 px-3 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                All Web Series
              </button>
            </div>
          </div>

          {/* Side-by-side Player + Resources Episode Selector */}
          <div
            data-native-transparent="true"
            className="grid grid-cols-1 overflow-hidden rounded-xl border border-white/10 bg-[#1B1E26] lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]"
          >
            <div data-native-transparent="true" className="min-w-0 bg-black">
              <HlsPlayer
                embedded
                mobileFullscreen={isPlayingInline}
                onBack={() => {
                  setPlaylistOpen(false);
                  setIsPlayingInline(false);
                  if (typeof window !== 'undefined' && window.location.search.includes('autoplay=')) {
                    window.history.replaceState({}, '', window.location.pathname);
                  }
                }}
                title={
                  activeEpisode
                    ? `${content.title} — ${activeEpLabel}`
                    : content.title
                }
                subtitle={`${selectedSeason?.title || `Season ${String(activeSeasonNumber).padStart(2, '0')}`} · ${content.language || 'Hindi'}`}
                posterUrl={activeEpisode?.thumbnailUrl || content.backdropUrl || content.posterUrl}
                hlsUrl={playableHlsUrl}
                contentId={content.id}
                episodeId={activeEpisode?.id}
                initialTimeSeconds={resumeSeconds}
                onToggleChannelList={() => setPlaylistOpen((prev) => !prev)}
                channelListOpen={playlistOpen}
                channelListLabel="Toggle More Like This list"
                mobileChannelDrawer={
                  isMobileViewport ? (
                    <ContentPlaylistDrawer
                      embeddedInPlayer
                      open={playlistOpen}
                      onClose={() => setPlaylistOpen(false)}
                      currentContent={content}
                      items={drawerItems}
                      categories={catalogCategories}
                      onSelectContent={handleSelectFromDrawer}
                      seasons={seasons}
                      activeEpisodeId={activeEpisode?.id ?? null}
                      onSelectEpisode={(ep, seasonId) => {
                        setSelectedSeasonId(seasonId);
                        setActiveEpisode(ep);
                        setPlaylistOpen(false);
                      }}
                    />
                  ) : undefined
                }
                fullscreenDrawer={
                  !isMobileViewport ? (
                    <ContentPlaylistDrawer
                      fullscreenInPlayer
                      open={playlistOpen}
                      onClose={() => setPlaylistOpen(false)}
                      currentContent={content}
                      items={drawerItems}
                      categories={catalogCategories}
                      onSelectContent={handleSelectFromDrawer}
                      seasons={seasons}
                      activeEpisodeId={activeEpisode?.id ?? null}
                      onSelectEpisode={(ep, seasonId) => {
                        setSelectedSeasonId(seasonId);
                        setActiveEpisode(ep);
                      }}
                    />
                  ) : undefined
                }
                hasPrevious={currentEpisodeIdx > 0}
                hasNext={currentEpisodeIdx >= 0 && currentEpisodeIdx < allEpisodesFlat.length - 1}
                onPrevious={() => {
                  if (currentEpisodeIdx > 0) {
                    const prevEp = allEpisodesFlat[currentEpisodeIdx - 1];
                    setActiveEpisode(prevEp);
                    setSelectedSeasonId(prevEp.seasonId);
                  }
                }}
                onNext={() => {
                  if (currentEpisodeIdx >= 0 && currentEpisodeIdx < allEpisodesFlat.length - 1) {
                    const nextEp = allEpisodesFlat[currentEpisodeIdx + 1];
                    setActiveEpisode(nextEp);
                    setSelectedSeasonId(nextEp.seasonId);
                  }
                }}
                autoPlayNext
              />
            </div>

            <aside className="flex flex-col justify-between border-t border-white/10 bg-[#1D2028] p-5 lg:border-l lg:border-t-0">
              <div>
                <h2 className="font-display text-base font-bold text-white">Resources</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Source: AynaOTT <span aria-hidden="true">|</span> {content.language || 'Hindi'}{' '}
                  <span aria-hidden="true">·</span> {content.releaseYear}
                </p>

                {/* Season tabs (S01, S02, S03...) */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {seasons.map((s) => {
                    const isSeasonActive = selectedSeason?.id === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setSelectedSeasonId(s.id);
                          if (s.episodes?.length > 0 && activeEpisode?.seasonId !== s.id) {
                            setActiveEpisode(s.episodes[0]);
                          }
                        }}
                        className={`tv-focusable h-8 rounded px-3.5 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                          isSeasonActive
                            ? 'border border-emerald-500/35 bg-[#23322B] text-emerald-400'
                            : 'border border-transparent bg-[#2B2F3A] text-slate-300 hover:bg-[#353A47]'
                        }`}
                      >
                        S{String(s.seasonNumber).padStart(2, '0')}
                      </button>
                    );
                  })}
                </div>

                {/* Numbered Episode Buttons Grid (01, 02, 03...) */}
                <div className="mt-3 grid grid-cols-5 gap-2">
                  {(selectedSeason?.episodes || []).map((ep) => {
                    const isActiveEp = activeEpisode?.id === ep.id;
                    const epLabel = String(ep.episodeNumber).padStart(2, '0');
                    return (
                      <button
                        key={ep.id}
                        type="button"
                        onClick={() => {
                          setActiveEpisode(ep);
                          setIsPlayingInline(true);
                        }}
                        aria-label={`Play Episode ${epLabel}: ${ep.title}`}
                        title={ep.title}
                        className={`tv-focusable flex h-10 items-center justify-center rounded text-xs font-semibold tabular-nums transition-colors ${
                          isActiveEp
                            ? 'border border-emerald-500/45 bg-[#0B4F30] text-emerald-300'
                            : 'border border-white/5 bg-[#313541] text-slate-200 hover:bg-[#3D4250]'
                        }`}
                      >
                        {isActiveEp ? (
                          <span className="inline-flex items-end gap-[2.5px] h-3.5" aria-hidden="true">
                            <span className="w-[2.5px] h-2 rounded-full bg-emerald-400" />
                            <span className="w-[2.5px] h-3.5 rounded-full bg-emerald-400" />
                            <span className="w-[2.5px] h-2.5 rounded-full bg-emerald-400" />
                          </span>
                        ) : (
                          epLabel
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeEpisode && (
                <div className="mt-6 border-t border-white/10 pt-3.5 text-xs text-slate-400">
                  <p className="truncate font-medium text-slate-200">
                    Playing: {activeEpLabel} · {activeEpisode.title}
                  </p>
                  <p className="mt-1 text-slate-400">
                    {(selectedSeason?.episodes || []).length} Episodes available in{' '}
                    {selectedSeason?.title || `Season ${activeSeasonNumber}`}
                  </p>
                </div>
              )}
            </aside>
          </div>

          {/* Series Summary & Related Titles */}
          <div className="mt-8 space-y-10">
            <section className="max-w-3xl space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span>{typeLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{content.language}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{content.releaseYear}</span>
                {content.rating && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{content.rating}</span>
                  </>
                )}
              </div>
              {content.synopsis && (
                <p className="text-sm leading-relaxed text-slate-300">{content.synopsis}</p>
              )}
            </section>

            {related.length > 0 && (
              <section>
                <h2 className="mb-4 font-display text-xl font-bold text-white">More Like This</h2>
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
                  {related.map((item) => (
                    <PosterCard
                      key={item.id}
                      item={item}
                      variant="landscape"
                      onSelect={(nextSlug) => navigate(`/title/${nextSlug}`)}
                    />
                  ))}
                </div>
              </section>
            )}
            {!isMobileViewport && (
              <ContentPlaylistDrawer
                open={playlistOpen}
                onClose={() => setPlaylistOpen(false)}
                currentContent={content}
                items={drawerItems}
                categories={catalogCategories}
                onSelectContent={handleSelectFromDrawer}
                seasons={seasons}
                activeEpisodeId={activeEpisode?.id ?? null}
                onSelectEpisode={(ep, seasonId) => {
                  setSelectedSeasonId(seasonId);
                  setActiveEpisode(ep);
                }}
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-16">
      {isPlayingInline && playableHlsUrl ? (
        <div
          className={`w-full px-3 pt-4 pb-8 sm:px-6 xl:pt-24 lg:px-8 transition-[padding] duration-200 ${
            playlistOpen ? 'xl:pr-[396px]' : ''
          }`}
        >
          <div className="mx-auto max-w-5xl space-y-4">
            <HlsPlayer
              title={
                activeEpisode
                  ? `${content.title} — E${activeEpisode.episodeNumber}: ${activeEpisode.title}`
                  : content.title
              }
              subtitle={
                activeEpisode
                  ? `${selectedSeason?.title || 'Season'} · ${formatDuration(activeEpisode.durationMinutes)}`
                  : `${typeLabel} · ${content.releaseYear}`
              }
              posterUrl={
                activeEpisode?.thumbnailUrl ||
                (content.contentType === 'movie'
                  ? content.posterUrl || content.backdropUrl
                  : content.backdropUrl || content.posterUrl)
              }
              hlsUrl={playableHlsUrl}
              contentId={content.id}
              episodeId={activeEpisode?.id}
              initialTimeSeconds={resumeSeconds}
              onToggleChannelList={() => setPlaylistOpen((prev) => !prev)}
              channelListOpen={playlistOpen}
              channelListLabel="Toggle More Like This list"
              mobileChannelDrawer={
                isMobileViewport ? (
                  <ContentPlaylistDrawer
                    embeddedInPlayer
                    open={playlistOpen}
                    onClose={() => setPlaylistOpen(false)}
                    currentContent={content}
                    items={drawerItems}
                    categories={catalogCategories}
                    onSelectContent={handleSelectFromDrawer}
                    seasons={seasons}
                    activeEpisodeId={activeEpisode?.id ?? null}
                    onSelectEpisode={(ep, seasonId) => {
                      setSelectedSeasonId(seasonId);
                      setActiveEpisode(ep);
                      setPlaylistOpen(false);
                    }}
                  />
                ) : undefined
              }
              fullscreenDrawer={
                !isMobileViewport ? (
                  <ContentPlaylistDrawer
                    fullscreenInPlayer
                    open={playlistOpen}
                    onClose={() => setPlaylistOpen(false)}
                    currentContent={content}
                    items={drawerItems}
                    categories={catalogCategories}
                    onSelectContent={handleSelectFromDrawer}
                    seasons={seasons}
                    activeEpisodeId={activeEpisode?.id ?? null}
                    onSelectEpisode={(ep, seasonId) => {
                      setSelectedSeasonId(seasonId);
                      setActiveEpisode(ep);
                    }}
                  />
                ) : undefined
              }
              hasPrevious={currentEpisodeIdx > 0}
              hasNext={currentEpisodeIdx >= 0 && currentEpisodeIdx < allEpisodesFlat.length - 1}
              onBack={() => {
                setPlaylistOpen(false);
                setIsPlayingInline(false);
                if (typeof window !== 'undefined' && window.location.search.includes('autoplay=')) {
                  window.history.replaceState({}, '', window.location.pathname);
                }
              }}
              onPrevious={() => {
                if (currentEpisodeIdx > 0) {
                  const prevEp = allEpisodesFlat[currentEpisodeIdx - 1];
                  setActiveEpisode(prevEp);
                  setSelectedSeasonId(prevEp.seasonId);
                }
              }}
              onNext={() => {
                if (currentEpisodeIdx >= 0 && currentEpisodeIdx < allEpisodesFlat.length - 1) {
                  const nextEp = allEpisodesFlat[currentEpisodeIdx + 1];
                  setActiveEpisode(nextEp);
                  setSelectedSeasonId(nextEp.seasonId);
                }
              }}
              autoPlayNext
            />

            <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-[#141722] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h1 className="truncate font-display text-lg font-bold text-white sm:text-xl">
                  {content.title}
                </h1>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span>{typeLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{content.releaseYear}</span>
                  {content.language && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{content.language}</span>
                    </>
                  )}
                  {content.durationMinutes > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{formatDuration(content.durationMinutes)}</span>
                    </>
                  )}
                </p>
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
                  <span>More Like This ({drawerItems.length})</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleFavorite}
                  aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                  className={`tv-focusable inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                    isFavorited
                      ? 'border-pink-500/60 bg-pink-500/20 text-pink-300'
                      : 'border-white/15 bg-white/5 text-white hover:bg-white/10'
                  }`}
                >
                  {isFavorited ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  <span>{isFavorited ? 'In Favorites' : 'Favorite'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPlaylistOpen(false);
                    setIsPlayingInline(false);
                    if (typeof window !== 'undefined' && window.location.search.includes('autoplay=')) {
                      window.history.replaceState({}, '', window.location.pathname);
                    }
                  }}
                  className="tv-focusable inline-flex h-9 items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span>Close Player</span>
                </button>
              </div>
            </div>
          </div>

          {!isMobileViewport && (
            <ContentPlaylistDrawer
              open={playlistOpen}
              onClose={() => setPlaylistOpen(false)}
              currentContent={content}
              items={drawerItems}
              categories={catalogCategories}
              onSelectContent={handleSelectFromDrawer}
              seasons={seasons}
              activeEpisodeId={activeEpisode?.id ?? null}
              onSelectEpisode={(ep, seasonId) => {
                setSelectedSeasonId(seasonId);
                setActiveEpisode(ep);
              }}
            />
          )}
        </div>
      ) : (
        <section className="relative h-[76vh] min-h-[500px] max-h-[760px] w-full overflow-hidden bg-[#0A0A0D]">
          {(() => {
            const bgSrc =
              content.contentType === 'movie' && content.posterUrl
                ? content.posterUrl
                : content.backdropUrl || content.posterUrl;
            const isPortraitPosterBg =
              content.contentType === 'movie' ||
              bgSrc.startsWith('/assets/movie-posters/') ||
              bgSrc.startsWith('/assets/posters/');

            if (isPortraitPosterBg && bgSrc) {
              return (
                <>
                  <img
                    src={bgSrc}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 block h-full w-full scale-110 object-cover object-center blur-2xl opacity-55 brightness-75"
                  />
                  <div className="absolute inset-y-0 right-0 w-full sm:w-[68%] lg:w-[56%] overflow-hidden">
                    <img
                      src={bgSrc}
                      alt={content.title}
                      referrerPolicy="no-referrer"
                      className="block h-full w-full object-cover object-top opacity-85"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0D] via-[#0A0A0D]/35 to-transparent" />
                  </div>
                </>
              );
            }

            return (
              <img
                src={bgSrc}
                alt={content.title}
                referrerPolicy="no-referrer"
                className="block h-full w-full object-cover object-center"
              />
            );
          })()}

          <div className="absolute inset-0 bg-gradient-to-r from-[#0A0A0D]/95 via-[#0A0A0D]/50 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0D] via-[#0A0A0D]/30 to-black/30" />

          <div className="absolute inset-x-0 bottom-0 pb-12 sm:pb-16">
            <div className="w-full px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:gap-6">
                {content.contentType === 'movie' && content.posterUrl && (
                  <div className="w-28 sm:w-36 md:w-44 shrink-0 overflow-hidden rounded-xl bg-[#141720] ring-1 ring-white/25 shadow-2xl">
                    <img
                      src={content.posterUrl}
                      alt={content.title}
                      referrerPolicy="no-referrer"
                      className="block aspect-[2/3] w-full object-cover"
                    />
                  </div>
                )}
                <div className="max-w-2xl space-y-3">
                  <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
                    {content.title}
                  </h1>

                <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-200">
                  <span>{typeLabel}</span>
                  {content.rating && (
                    <>
                      <span aria-hidden="true" className="text-slate-400">
                        •
                      </span>
                      <span className="rounded border border-white/25 px-1.5 py-0.5 text-xs">
                        {content.rating}
                      </span>
                    </>
                  )}
                  <span aria-hidden="true" className="text-slate-400">
                    •
                  </span>
                  <span className="font-mono-num">{content.releaseYear}</span>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  {isDirectBdixOnHttps ? (
                    <a
                      href={normalizedPlayableUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setIsPlayingInline(true)}
                      className="tv-focusable inline-flex h-11 items-center gap-2 rounded-full border border-white/75 bg-black/35 px-6 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-black"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>Watch Now</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setIsPlayingInline(true);
                      }}
                      className="tv-focusable inline-flex h-11 items-center gap-2 rounded-full border border-white/75 bg-black/35 px-6 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white hover:text-black"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>Watch Now</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleFavorite}
                    aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                    title={isFavorited ? 'In Favorites' : 'Add to Favorites'}
                    className={`tv-focusable inline-flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-sm transition-colors ${
                      isFavorited
                        ? 'border-pink-400 bg-pink-500/25 text-pink-200'
                        : 'border-white/60 bg-black/35 text-white hover:border-white hover:bg-white/15'
                    }`}
                  >
                    {isFavorited ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                  </button>
                </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="w-full space-y-12 px-4 pt-8 sm:px-6 lg:px-8">
        {seasons.length > 0 && (
          <section>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-white">Episodes</h2>
              <div className="flex items-center gap-2">
                {seasons.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSeasonId(s.id)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                      selectedSeason?.id === s.id
                        ? 'bg-gradient-to-r from-[#9333EA] to-[#EC4899] text-white'
                        : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {s.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(selectedSeason?.episodes || []).map((ep) => {
                const isSelected = activeEpisode?.id === ep.id && isPlayingInline;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => {
                      setActiveEpisode(ep);
                      setIsPlayingInline(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`flex items-center gap-4 rounded-xl border p-3 text-left transition-colors ${
                      isSelected
                        ? 'border-pink-500/60 bg-pink-500/10'
                        : 'border-white/10 bg-[#121621] hover:border-white/25'
                    }`}
                  >
                    <div className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-lg bg-black">
                      <img
                        src={ep.thumbnailUrl || content.backdropUrl}
                        alt={ep.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/35">
                        <Play className="h-5 w-5 fill-white text-white" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs text-slate-400 font-mono-num">
                        <span>EP {ep.episodeNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ep.durationMinutes}m</span>
                      </div>
                      <p className="mt-0.5 truncate font-display text-sm font-bold text-white">
                        {ep.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section>
            <h2 className="mb-4 font-display text-xl font-bold text-white">More Like This</h2>
            <div
              className={
                content.contentType === 'movie'
                  ? 'grid grid-cols-2 gap-3.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6'
                  : 'grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5'
              }
            >
              {related.map((item) => (
                <PosterCard
                  key={item.id}
                  item={item}
                  variant={item.contentType === 'movie' ? 'poster' : 'landscape'}
                  onSelect={(nextSlug) => navigate(`/title/${nextSlug}`)}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
