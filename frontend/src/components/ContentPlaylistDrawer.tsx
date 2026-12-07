import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Film, Play, X } from 'lucide-react';
import { formatDuration } from '../services/api.ts';
import {
  ContentCategory,
  ContentItem,
  EpisodeItem,
  SeasonItem,
} from '../types/platform.ts';

interface ContentPlaylistDrawerProps {
  open: boolean;
  onClose: () => void;
  currentContent: ContentItem;
  items: ContentItem[];
  categories: ContentCategory[];
  onSelectContent: (item: ContentItem) => void;
  seasons?: SeasonItem[];
  activeEpisodeId?: number | null;
  onSelectEpisode?: (episode: EpisodeItem, seasonId: number) => void;
  embeddedInPlayer?: boolean;
  fullscreenInPlayer?: boolean;
  drawerTitle?: string;
}

type SortMode = 'recommended' | 'newest' | 'popular' | 'title';

const DRAWER_BATCH_SIZE = 50;

export function ContentPlaylistDrawer({
  open,
  onClose,
  currentContent,
  items,
  categories,
  onSelectContent,
  seasons = [],
  activeEpisodeId,
  onSelectEpisode,
  embeddedInPlayer = false,
  fullscreenInPlayer = false,
  drawerTitle = 'More Like This',
}: ContentPlaylistDrawerProps) {
  const hasEpisodes = seasons.some((s) => (s.episodes?.length || 0) > 0);
  const [activeTab, setActiveTab] = useState<'related' | 'episodes'>('related');
  const [sortMode, setSortMode] = useState<SortMode>('recommended');
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [selectedSeasonId, setSelectedSeasonId] = useState<number | null>(
    () => seasons[0]?.id ?? null
  );
  const [renderLimit, setRenderLimit] = useState(DRAWER_BATCH_SIZE);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSelectedGenre('all');
    setSortMode('recommended');
    setActiveTab('related');
    setSelectedSeasonId(seasons[0]?.id ?? null);
  }, [currentContent.id]);

  useEffect(() => {
    if (seasons.length > 0 && !seasons.some((s) => s.id === selectedSeasonId)) {
      setSelectedSeasonId(seasons[0].id);
    }
  }, [seasons, selectedSeasonId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const genreOptions = useMemo(() => {
    const counts = new Map<string, { slug: string; name: string; count: number }>();
    for (const cat of categories) {
      counts.set(cat.slug, { slug: cat.slug, name: cat.name, count: 0 });
    }
    for (const item of items) {
      for (const cat of item.categories || []) {
        const existing = counts.get(cat.slug);
        if (existing) {
          existing.count += 1;
        } else {
          counts.set(cat.slug, { slug: cat.slug, name: cat.name, count: 1 });
        }
      }
    }
    return Array.from(counts.values()).filter((g) => g.count > 0);
  }, [categories, items]);

  const currentCatIds = useMemo(
    () => new Set((currentContent.categories || []).map((c) => c.id)),
    [currentContent.categories]
  );

  const filteredItems = useMemo(() => {
    const basePool = items.some((i) => i.id === currentContent.id)
      ? items
      : [currentContent, ...items];

    const byGenre =
      selectedGenre === 'all'
        ? basePool
        : basePool.filter((item) =>
            (item.categories || []).some((c) => c.slug === selectedGenre)
          );

    const sorted = [...byGenre];
    if (sortMode === 'newest') {
      sorted.sort(
        (a, b) =>
          (b.releaseYear || 0) - (a.releaseYear || 0) ||
          (b.viewCount || 0) - (a.viewCount || 0)
      );
    } else if (sortMode === 'popular') {
      sorted.sort(
        (a, b) =>
          (b.viewCount || 0) - (a.viewCount || 0) ||
          (b.releaseYear || 0) - (a.releaseYear || 0)
      );
    } else if (sortMode === 'title') {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    } else {
      sorted.sort((a, b) => {
        if (a.id === currentContent.id) return -1;
        if (b.id === currentContent.id) return 1;
        const aShared = (a.categories || []).filter((c) => currentCatIds.has(c.id)).length;
        const bShared = (b.categories || []).filter((c) => currentCatIds.has(c.id)).length;
        if (bShared !== aShared) return bShared - aShared;
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return (b.viewCount || 0) - (a.viewCount || 0) || (b.releaseYear || 0) - (a.releaseYear || 0);
      });
    }

    return sorted;
  }, [items, currentContent, selectedGenre, sortMode, currentCatIds]);

  const activeIdx = filteredItems.findIndex((item) => item.id === currentContent.id);

  useEffect(() => {
    const needed = activeIdx >= 0 ? Math.max(DRAWER_BATCH_SIZE, activeIdx + 15) : DRAWER_BATCH_SIZE;
    setRenderLimit(needed);
  }, [selectedGenre, sortMode, filteredItems.length, activeIdx, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isOverlayMode = embeddedInPlayer || fullscreenInPlayer;
  const visibleItems = filteredItems.slice(0, renderLimit);
  const hasMore = renderLimit < filteredItems.length;
  const activeSeason = seasons.find((s) => s.id === selectedSeasonId) || seasons[0];

  const backdropClass = embeddedInPlayer
    ? 'absolute inset-0 z-[80] bg-transparent'
    : fullscreenInPlayer
      ? 'absolute inset-0 z-[80] bg-black/45'
      : 'fixed inset-0 z-[80] bg-black/60 backdrop-blur-[2px] lg:bg-transparent lg:backdrop-blur-none';

  const asideClass = embeddedInPlayer
    ? 'absolute inset-y-0 right-0 z-[90] flex w-[255px] max-w-[60%] sm:w-[285px] flex-col border-l border-white/15 bg-black/55 text-white shadow-2xl backdrop-blur-md'
    : fullscreenInPlayer
      ? 'absolute inset-y-0 right-0 z-[90] flex w-[340px] max-w-[85%] sm:w-[380px] flex-col border-l border-white/10 bg-[#141417]/96 text-white shadow-2xl backdrop-blur-xl'
      : 'fixed inset-y-0 right-0 z-[90] flex w-full max-w-[380px] flex-col border-l border-white/10 bg-[#141417]/98 text-white shadow-2xl backdrop-blur-xl';

  return (
    <>
      <div aria-hidden="true" onClick={onClose} className={backdropClass} />

      <aside aria-label={drawerTitle} data-tv-trap="true" className={asideClass}>
        <div
          className={`flex items-center justify-between border-b border-white/10 ${
            embeddedInPlayer ? 'px-3 py-1.5' : 'px-4 py-3.5'
          }`}
        >
          <h3
            className={`font-display font-semibold tracking-tight text-white ${
              embeddedInPlayer ? 'text-xs' : 'text-sm'
            }`}
          >
            {activeTab === 'episodes' && hasEpisodes ? 'Episodes' : drawerTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${drawerTitle}`}
            className={`inline-flex items-center justify-center text-slate-300 transition-colors hover:bg-white/10 hover:text-white ${
              embeddedInPlayer ? 'h-6 w-6 rounded-md' : 'h-8 w-8 rounded-lg text-slate-400'
            }`}
          >
            <X className={embeddedInPlayer ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
          </button>
        </div>

        {hasEpisodes && (
          <div
            className={`flex items-center gap-1 border-b border-white/10 ${
              embeddedInPlayer ? 'px-2.5 py-1.5' : 'px-4 py-2'
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveTab('related')}
              className={`flex-1 rounded-md py-1 text-[11px] font-semibold transition-colors ${
                activeTab === 'related'
                  ? 'bg-red-600 text-white'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              More Like This
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('episodes')}
              className={`flex-1 rounded-md py-1 text-[11px] font-semibold transition-colors ${
                activeTab === 'episodes'
                  ? 'bg-red-600 text-white'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              Episodes
            </button>
          </div>
        )}

        {activeTab === 'related' && !embeddedInPlayer && (
          <div className="grid grid-cols-2 gap-2 border-b border-white/10 px-4 py-3">
            <div className="relative inline-flex w-full items-center rounded-lg border border-white/15 bg-[#1C1D22] px-2.5 py-2">
              <span className="mr-1.5 shrink-0 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                SORT
              </span>
              <select
                aria-label="Sort titles"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="w-full min-w-0 appearance-none bg-transparent pr-5 text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                <option value="recommended" className="bg-[#18181B] text-white">
                  Recommended
                </option>
                <option value="newest" className="bg-[#18181B] text-white">
                  Newest
                </option>
                <option value="popular" className="bg-[#18181B] text-white">
                  Popular
                </option>
                <option value="title" className="bg-[#18181B] text-white">
                  Title A–Z
                </option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-slate-400" />
            </div>

            <div className="relative inline-flex w-full items-center rounded-lg border border-white/15 bg-[#1C1D22] px-2.5 py-2">
              <span className="mr-1.5 shrink-0 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                GENRE
              </span>
              <select
                aria-label="Filter by genre"
                value={selectedGenre}
                onChange={(e) => setSelectedGenre(e.target.value)}
                className="w-full min-w-0 appearance-none bg-transparent pr-5 text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                <option value="all" className="bg-[#18181B] text-white">
                  All ({items.length})
                </option>
                {genreOptions.map((g) => (
                  <option key={g.slug} value={g.slug} className="bg-[#18181B] text-white">
                    {g.name} ({g.count})
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-slate-400" />
            </div>
          </div>
        )}

        {activeTab === 'episodes' && hasEpisodes ? (
          <div className={`flex-1 overflow-y-auto ${embeddedInPlayer ? 'space-y-1.5 px-2.5 py-2' : 'space-y-2 p-3'}`}>
            {seasons.length > 1 && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {seasons.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedSeasonId(s.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold tabular-nums transition-colors ${
                      activeSeason?.id === s.id
                        ? 'bg-red-600 text-white'
                        : 'bg-white/10 text-slate-300 hover:bg-white/15'
                    }`}
                  >
                    S{String(s.seasonNumber).padStart(2, '0')}
                  </button>
                ))}
              </div>
            )}

            {(activeSeason?.episodes || []).map((ep) => {
              const isPlayingEp = ep.id === activeEpisodeId;
              const thumb = ep.thumbnailUrl || currentContent.backdropUrl || currentContent.posterUrl;
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => onSelectEpisode?.(ep, activeSeason.id)}
                  className={`tv-focusable flex w-full rounded-lg text-left transition-colors ${
                    embeddedInPlayer ? 'items-center gap-2.5 px-2 py-1.5' : 'items-start gap-3 p-2.5'
                  } ${
                    isPlayingEp
                      ? 'border border-red-500/85 bg-white/[0.10]'
                      : embeddedInPlayer
                        ? 'border border-transparent bg-white/[0.04] hover:bg-white/[0.08]'
                        : 'border border-transparent hover:bg-white/[0.05]'
                  }`}
                >
                  <div
                    className={`relative shrink-0 overflow-hidden rounded bg-[#181B26] ${
                      embeddedInPlayer ? 'h-[58px] w-[92px]' : 'h-16 w-28'
                    }`}
                  >
                    {thumb && !failedUrls[thumb] ? (
                      <img
                        src={thumb}
                        alt={ep.title}
                        referrerPolicy="no-referrer"
                        decoding="async"
                        onError={() =>
                          setFailedUrls((prev) => (prev[thumb] ? prev : { ...prev, [thumb]: true }))
                        }
                        className="h-full w-full object-cover object-[center_22%]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Film className="h-4 w-4 text-slate-500" />
                      </div>
                    )}
                    {isPlayingEp && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                        <span
                          className={`flex items-center justify-center rounded-full bg-red-600 text-white shadow-md ${
                            embeddedInPlayer ? 'h-6 w-6' : 'h-7 w-7'
                          }`}
                        >
                          <Play
                            className={`ml-0.5 fill-current ${
                              embeddedInPlayer ? 'h-3 w-3' : 'h-3.5 w-3.5'
                            }`}
                          />
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    {isPlayingEp && (
                      <span
                        className={`block font-bold uppercase tracking-wider text-red-500 ${
                          embeddedInPlayer ? 'mb-0.5 text-[9px] leading-none' : 'mb-0.5 text-[10px]'
                        }`}
                      >
                        NOW PLAYING
                      </span>
                    )}
                    <p
                      className={`truncate font-semibold text-white ${
                        embeddedInPlayer ? 'text-xs leading-tight' : 'text-sm'
                      }`}
                    >
                      E{String(ep.episodeNumber).padStart(2, '0')} · {ep.title}
                    </p>
                    <p
                      className={`truncate font-mono-num ${
                        embeddedInPlayer
                          ? 'mt-0.5 text-[10px] leading-tight text-slate-300'
                          : 'mt-0.5 text-[11px] text-slate-400'
                      }`}
                    >
                      S{String(activeSeason?.seasonNumber || 1).padStart(2, '0')} ·{' '}
                      {formatDuration(ep.durationMinutes)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div
            className={`flex-1 overflow-y-auto ${
              embeddedInPlayer ? 'space-y-1.5 px-2.5 py-2' : 'space-y-2 p-3'
            }`}
            onScroll={(e) => {
              if (!hasMore) return;
              const el = e.currentTarget;
              if (el.scrollTop + el.clientHeight >= el.scrollHeight - 280) {
                setRenderLimit((prev) => Math.min(filteredItems.length, prev + DRAWER_BATCH_SIZE));
              }
            }}
          >
            {filteredItems.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No matching titles found.
              </div>
            ) : (
              <>
                {visibleItems.map((item, idx) => {
                  const isNowPlaying = item.id === currentContent.id;
                  const primaryThumb = item.backdropUrl || '';
                  const secondaryThumb = item.posterUrl || '';
                  const thumbSrc =
                    primaryThumb && !failedUrls[primaryThumb]
                      ? primaryThumb
                      : secondaryThumb && !failedUrls[secondaryThumb]
                        ? secondaryThumb
                        : '';
                  const metaLine = [
                    item.rating || item.language,
                    item.seasonCount && item.seasonCount > 0
                      ? `${item.seasonCount} ${item.seasonCount === 1 ? 'Season' : 'Seasons'}`
                      : item.durationMinutes > 0
                        ? formatDuration(item.durationMinutes)
                        : String(item.releaseYear),
                  ]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectContent(item)}
                      className={`tv-focusable flex w-full rounded-lg text-left transition-colors ${
                        embeddedInPlayer
                          ? 'items-center gap-2.5 px-2 py-1.5'
                          : 'items-start gap-3 p-2.5'
                      } ${
                        isNowPlaying
                          ? 'border border-red-500/85 bg-white/[0.10]'
                          : embeddedInPlayer
                            ? 'border border-transparent bg-white/[0.04] hover:bg-white/[0.08]'
                            : 'border border-transparent hover:bg-white/[0.05]'
                      }`}
                    >
                      <div
                        className={`relative shrink-0 overflow-hidden rounded bg-[#181B26] ${
                          embeddedInPlayer ? 'h-[58px] w-[92px]' : 'h-16 w-28'
                        }`}
                      >
                        {thumbSrc ? (
                          <img
                            src={thumbSrc}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            loading={idx < 12 ? 'eager' : 'lazy'}
                            decoding="async"
                            onError={() =>
                              setFailedUrls((prev) =>
                                prev[thumbSrc] ? prev : { ...prev, [thumbSrc]: true }
                              )
                            }
                            className="h-full w-full object-cover object-[center_22%]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Film className="h-4 w-4 text-slate-500" />
                          </div>
                        )}

                        {isNowPlaying && (
                          <div className="absolute inset-0 z-[2] flex items-center justify-center bg-black/45">
                            <span
                              className={`flex items-center justify-center rounded-full bg-red-600 text-white shadow-md ${
                                embeddedInPlayer ? 'h-6 w-6' : 'h-7 w-7'
                              }`}
                            >
                              <Play
                                className={`ml-0.5 fill-current ${
                                  embeddedInPlayer ? 'h-3 w-3' : 'h-3.5 w-3.5'
                                }`}
                              />
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        {isNowPlaying && (
                          <span
                            className={`block font-bold uppercase tracking-wider text-red-500 ${
                              embeddedInPlayer ? 'mb-0.5 text-[9px] leading-none' : 'mb-0.5 text-[10px]'
                            }`}
                          >
                            NOW PLAYING
                          </span>
                        )}
                        <p
                          className={`truncate font-semibold text-white ${
                            embeddedInPlayer ? 'text-xs leading-tight' : 'text-sm'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p
                          className={`truncate font-mono-num ${
                            embeddedInPlayer
                              ? 'mt-0.5 text-[10px] leading-tight text-slate-300'
                              : 'mt-0.5 text-[11px] text-slate-400'
                          }`}
                        >
                          {metaLine}
                        </p>
                        {!isOverlayMode && item.synopsis && (
                          <p className="mt-1 line-clamp-1 text-[11px] leading-snug text-slate-400">
                            {item.synopsis}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}

                {hasMore && (
                  <button
                    type="button"
                    onClick={() =>
                      setRenderLimit((prev) =>
                        Math.min(filteredItems.length, prev + DRAWER_BATCH_SIZE)
                      )
                    }
                    className="w-full rounded-lg border border-white/10 bg-white/5 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
                  >
                    Show More ({filteredItems.length - renderLimit} remaining)
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
