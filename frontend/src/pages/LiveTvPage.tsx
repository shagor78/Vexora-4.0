import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, ChevronLeft, ChevronRight, ChevronUp, Heart, List, Radio, Signal, Tv } from 'lucide-react';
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
import { ChannelCategory, HeroSlide, LiveChannel, PageHeroSlider } from '../types/platform.ts';
import { useMobileDeviceViewport } from '../utils/mobileViewport.ts';

interface LiveTvPageProps {
  initialChannelSlug?: string;
  navigate: (path: string) => void;
}

interface LiveTvSectionGroup {
  key: string;
  title: string;
  channels: LiveChannel[];
  initialLimit: number;
}

const ORDERED_CATEGORY_SPECS: Array<{
  key: string;
  title: string;
  initialLimit: number;
  match: (ch: LiveChannel, catMap: Map<string, ChannelCategory>) => boolean;
}> = [
  {
    key: 'all-channels',
    title: 'All Channels',
    initialLimit: 24,
    match: () => true,
  },
  {
    key: 'bangla-channels',
    title: 'Bangla Channels',
    initialLimit: 24,
    match: (ch) =>
      (ch.language || '').toLowerCase() === 'bangla' ||
      ch.categories.some((c) => c.slug === 'bangla-channels'),
  },
  {
    key: 'hindi-channels',
    title: 'Hindi Channels',
    initialLimit: 24,
    match: (ch) =>
      (ch.language || '').toLowerCase() === 'hindi' ||
      ch.categories.some((c) => c.slug === 'hindi-channels'),
  },
  {
    key: 'news-channels',
    title: 'News Channels',
    initialLimit: 24,
    match: (ch) =>
      ch.categories.some((c) => c.slug === 'news-channels' || c.slug === 'news-world') ||
      /\bnews\b/i.test(ch.name),
  },
  {
    key: 'sports-channels',
    title: 'Sports Channels',
    initialLimit: 24,
    match: (ch) =>
      ch.categories.some((c) => c.slug === 'sports-channels' || c.slug === 'sports-live') ||
      /\b(sport|sports|cricket|football|espn|willow|golf|nba|nfl|tsn|psn|bein|fifa|sportvei)\b/i.test(ch.name),
  },
  {
    key: 'movie-channels',
    title: 'Movie Channels',
    initialLimit: 24,
    match: (ch) =>
      ch.categories.some((c) => c.slug === 'movie-channels' || c.slug === 'cinema-hits') ||
      /\b(movie|movies|cinema|hbo|amc|cinemax|starz|showtime|flix|goldmines|paramount)\b/i.test(ch.name),
  },
  {
    key: 'english-channels',
    title: 'English Channels',
    initialLimit: 24,
    match: (ch) =>
      (ch.language || '').toLowerCase().includes('english') ||
      ch.categories.some((c) => c.slug === 'english-channels'),
  },
  {
    key: 'kids-channels',
    title: 'Kids Channels',
    initialLimit: 24,
    match: (ch) =>
      ch.categories.some((c) => c.slug === 'kids-channels' || c.slug === 'kids-family') ||
      /\b(kids|toon|junior)\b/i.test(ch.name),
  },
  {
    key: 'religious-channels',
    title: 'Religion Channels',
    initialLimit: 24,
    match: (ch) =>
      ch.categories.some((c) => c.slug === 'religious-channels') ||
      /\b(peace|religion|heritage|quran|islamic|gospel)\b/i.test(ch.name),
  },
];

const EXPANDED_BATCH_SIZE = 60;

function sortLiveChannels(raw: LiveChannel[]): LiveChannel[] {
  return [...raw].sort(
    (a, b) =>
      (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) ||
      a.channelNumber - b.channelNumber ||
      a.id - b.id
  );
}

function resolveCategorySlugForChannel(
  ch: LiveChannel,
  cats: ChannelCategory[]
): string {
  const sortedCats = [...cats].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id - b.id
  );
  const catMap = new Map(cats.map((c) => [c.slug, c]));
  const specBySlug = new Map(ORDERED_CATEGORY_SPECS.map((s) => [s.key, s]));
  if (sortedCats.length > 0) {
    const matchedCat = sortedCats.find((cat) => {
      if (ch.categories.some((c) => c.id === cat.id || c.slug === cat.slug)) return true;
      if (cat.categoryType === 'language' && cat.language && cat.language !== 'All') {
        if ((ch.language || '').toLowerCase() === cat.language.toLowerCase()) return true;
      }
      const legacySpec = specBySlug.get(cat.slug);
      return legacySpec ? legacySpec.match(ch, catMap) : false;
    });
    if (matchedCat) return matchedCat.slug;
  } else {
    const matchedSpec = ORDERED_CATEGORY_SPECS.find(
      (spec) => spec.key !== 'all-channels' && spec.match(ch, catMap)
    );
    if (matchedSpec) return matchedSpec.key;
  }
  return 'all-channels';
}

export function LiveTvPage({ initialChannelSlug, navigate }: LiveTvPageProps) {
  const { user } = useAuth();
  const { isMobileViewport } = useMobileDeviceViewport();
  const [heroSlider, setHeroSlider] = useState<PageHeroSlider | null>(null);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>([]);
  const [categories, setCategories] = useState<ChannelCategory[]>([]);
  const [channels, setChannels] = useState<LiveChannel[]>([]);
  const [streamOverrides, setStreamOverrides] = useState<Record<number, number>>({});
  const [expandedGroupKey, setExpandedGroupKey] = useState<string | null>(null);
  const [expandedLimit, setExpandedLimit] = useState<number>(EXPANDED_BATCH_SIZE);
  const [activeChannelSlug, setActiveChannelSlug] = useState<string>(initialChannelSlug || '');
  const [activeCategoryKey, setActiveCategoryKey] = useState<string>('all-channels');
  const [favoriteChannelIds, setFavoriteChannelIds] = useState<Set<number>>(new Set());
  const [showTheater, setShowTheater] = useState(Boolean(initialChannelSlug));
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Smart TV numeric remote channel dialer state
  const [remoteDigits, setRemoteDigits] = useState('');
  const [remoteNotice, setRemoteNotice] = useState<string | null>(null);
  const remoteDigitsRef = useRef('');
  const remoteTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const playerSectionRef = useRef<HTMLDivElement>(null);
  const initialSlugRef = useRef<string | undefined>(initialChannelSlug);
  initialSlugRef.current = initialChannelSlug;
  const activeChannelSlugRef = useRef<string>(activeChannelSlug);
  activeChannelSlugRef.current = activeChannelSlug;
  const channelsRef = useRef<LiveChannel[]>(channels);
  channelsRef.current = channels;
  const categoriesRef = useRef<ChannelCategory[]>(categories);
  categoriesRef.current = categories;
  const prevInitialSlugRef = useRef<string | undefined>(initialChannelSlug);

  // Fetch full channel catalog & Live TV hero once per mount (or explicit retry), never on channel switch
  useEffect(() => {
    let cancelled = false;
    setError(null);

    const applyCatalog = (chData: any, heroData?: any) => {
      const cats: ChannelCategory[] = chData?.categories || [];
      const list = sortLiveChannels(chData?.channels || []);
      setCategories(cats);
      setChannels(list);
      if (heroData) {
        setHeroSlider(heroData.slider || null);
        setHeroSlides(heroData.slides || []);
      }

      const requestedSlug =
        new URLSearchParams(window.location.search).get('channel') || initialSlugRef.current;
      if (requestedSlug) {
        const initialCh = list.find((c) => c.slug === requestedSlug);
        if (initialCh) {
          setActiveChannelSlug(initialCh.slug);
          setActiveCategoryKey(resolveCategorySlugForChannel(initialCh, cats));
          setShowTheater(true);
        }
      } else if (list.length > 0 && !activeChannelSlugRef.current) {
        setActiveChannelSlug(list[0].slug);
      }
    };

    const cachedCh = reloadNonce === 0 ? getCachedCatalog<any>('/api/channels', 60_000) : null;
    const cachedHero = reloadNonce === 0 ? getCachedCatalog<any>('/api/hero-sliders/live_tv', 60_000) : null;

    if (cachedCh?.channels) {
      applyCatalog(cachedCh, cachedHero);
      setLoading(false);
      if (cachedHero) {
        return () => {
          cancelled = true;
        };
      }
      fetchCatalogWithCache<any>('/api/hero-sliders/live_tv')
        .then((heroData) => {
          if (cancelled || !heroData) return;
          setHeroSlider(heroData.slider || null);
          setHeroSlides(heroData.slides || []);
        })
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }

    setLoading(true);
    const coldSlug = initialSlugRef.current;
    if (coldSlug) {
      apiFetch<{ channel: LiveChannel }>(`/api/channels/${encodeURIComponent(coldSlug)}`)
        .then((singleRes) => {
          if (cancelled || !singleRes?.channel) return;
          const singleCh = singleRes.channel;
          setChannels((prev) => (prev.length > 0 ? prev : [singleCh]));
          setActiveChannelSlug(singleCh.slug);
          setShowTheater(true);
          setLoading(false);
        })
        .catch(() => {});
    }

    Promise.all([
      fetchCatalogWithCache<any>('/api/channels'),
      fetchCatalogWithCache<any>('/api/hero-sliders/live_tv').catch(() => ({
        slider: null,
        slides: [],
      })),
    ])
      .then(([chData, heroData]) => {
        if (cancelled) return;
        applyCatalog(chData, heroData);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || 'Failed to load Live TV channels');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadNonce]);

  // Sync URL prop changes (e.g., Search/Navbar channel link while already on /live-tv) without reloading or re-fetching
  useEffect(() => {
    const prevSlug = prevInitialSlugRef.current;
    prevInitialSlugRef.current = initialChannelSlug;
    if (initialChannelSlug) {
      const matched = channels.find((c) => c.slug === initialChannelSlug);
      if (matched) {
        setActiveChannelSlug(matched.slug);
        setActiveCategoryKey(resolveCategorySlugForChannel(matched, categories));
        setShowTheater(true);
      }
    } else if (prevSlug && !initialChannelSlug) {
      setPlaylistOpen(false);
      setShowTheater(false);
    }
  }, [initialChannelSlug, channels, categories]);

  // Sync Browser Back/Forward (popstate) and in-app navbar/search route changes cleanly
  useEffect(() => {
    const syncFromWindowUrl = () => {
      const slug = new URLSearchParams(window.location.search).get('channel');
      if (!slug) {
        setPlaylistOpen(false);
        setShowTheater(false);
        return;
      }
      const matched = channelsRef.current.find((c) => c.slug === slug);
      if (matched) {
        setActiveChannelSlug(matched.slug);
        setActiveCategoryKey(resolveCategorySlugForChannel(matched, categoriesRef.current));
        setShowTheater(true);
      }
    };
    window.addEventListener('popstate', syncFromWindowUrl);
    window.addEventListener('vexora:urlchange', syncFromWindowUrl);
    return () => {
      window.removeEventListener('popstate', syncFromWindowUrl);
      window.removeEventListener('vexora:urlchange', syncFromWindowUrl);
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setFavoriteChannelIds(new Set());
      return;
    }
    apiFetch('/api/favorites')
      .then((data) => {
        const ids = new Set<number>(
          (data.favorites || [])
            .filter((f: any) => f.favorite?.channelId)
            .map((f: any) => Number(f.favorite.channelId))
        );
        setFavoriteChannelIds(ids);
      })
      .catch(() => {});
  }, [user?.id]);

  const catBySlug = useMemo(() => {
    return new Map(categories.map((c) => [c.slug, c]));
  }, [categories]);

  const orderedAdminCategories = useMemo(() => {
    return [...categories].sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id - b.id
    );
  }, [categories]);

  const verticalSections = useMemo<LiveTvSectionGroup[]>(() => {
    const specBySlug = new Map(ORDERED_CATEGORY_SPECS.map((s) => [s.key, s]));
    const allSection: LiveTvSectionGroup = {
      key: 'all-channels',
      title: 'All Channels',
      initialLimit: 24,
      channels,
    };

    if (orderedAdminCategories.length === 0) {
      return [
        allSection,
        ...ORDERED_CATEGORY_SPECS.filter((s) => s.key !== 'all-channels').map((spec) => ({
          key: spec.key,
          title: spec.title,
          initialLimit: spec.initialLimit,
          channels: channels.filter((ch) => spec.match(ch, catBySlug)),
        })),
      ];
    }

    const adminSections: LiveTvSectionGroup[] = orderedAdminCategories.map((cat) => {
      const legacySpec = specBySlug.get(cat.slug);
      const matchedChannels = channels.filter((ch) => {
        if (ch.categories.some((c) => c.id === cat.id || c.slug === cat.slug)) return true;
        if (cat.categoryType === 'language' && cat.language && cat.language !== 'All') {
          if ((ch.language || '').toLowerCase() === cat.language.toLowerCase()) return true;
        }
        if (legacySpec) return legacySpec.match(ch, catBySlug);
        return false;
      });
      return {
        key: cat.slug,
        title: cat.name,
        initialLimit: legacySpec?.initialLimit || 24,
        channels: matchedChannels,
      };
    });

    return [allSection, ...adminSections];
  }, [channels, catBySlug, orderedAdminCategories]);

  const channelIdSetsByGroup = useMemo(() => {
    return new Map(
      verticalSections.map((group) => [group.key, new Set(group.channels.map((c) => c.id))])
    );
  }, [verticalSections]);

  const categoryOptions = useMemo(
    () =>
      verticalSections.map((group) => ({
        key: group.key,
        label: group.title,
        count: group.channels.length,
      })),
    [verticalSections]
  );

  const expandedGroup = useMemo(
    () => (expandedGroupKey ? verticalSections.find((g) => g.key === expandedGroupKey) || null : null),
    [expandedGroupKey, verticalSections]
  );

  const resolveBestCategoryKey = useCallback(
    (ch: LiveChannel): string => {
      const specific = verticalSections.find(
        (sec) => sec.key !== 'all-channels' && sec.channels.some((c) => c.id === ch.id)
      );
      return specific ? specific.key : 'all-channels';
    },
    [verticalSections]
  );

  const activeCategoryGroup = useMemo(() => {
    const matched = verticalSections.find((g) => g.key === activeCategoryKey);
    if (matched && matched.channels.length > 0) return matched;
    return verticalSections[0] || { key: 'all-channels', title: 'All Channels', channels, initialLimit: 24 };
  }, [verticalSections, activeCategoryKey, channels]);

  const activeChannel = useMemo(
    () => channels.find((c) => c.slug === activeChannelSlug) || channels[0] || null,
    [channels, activeChannelSlug]
  );

  const sidebarChannels = useMemo(() => {
    if (!activeChannel) return activeCategoryGroup.channels;
    if (activeCategoryGroup.channels.some((c) => c.id === activeChannel.id)) {
      return activeCategoryGroup.channels;
    }
    const inferredKey = resolveBestCategoryKey(activeChannel);
    const inferredGroup = verticalSections.find((g) => g.key === inferredKey);
    return inferredGroup && inferredGroup.channels.length > 0 ? inferredGroup.channels : channels;
  }, [activeCategoryGroup, activeChannel, channels, resolveBestCategoryKey, verticalSections]);

  const activeIndex = useMemo(
    () => (activeChannel ? sidebarChannels.findIndex((c) => c.id === activeChannel.id) : -1),
    [activeChannel, sidebarChannels]
  );

  const prefetchChannelIds = useMemo(() => {
    if (activeIndex < 0) return [];
    const ids: number[] = [];
    // Next playable channel
    for (let i = activeIndex + 1; i < sidebarChannels.length && ids.length < 1; i += 1) {
      if ((sidebarChannels[i].streams || []).length > 0) {
        ids.push(sidebarChannels[i].id);
      }
    }
    // Previous playable channel
    for (let i = activeIndex - 1; i >= 0 && ids.length < 2; i -= 1) {
      if ((sidebarChannels[i].streams || []).length > 0) {
        ids.push(sidebarChannels[i].id);
      }
    }
    // Lookahead +2 playable channel for consecutive Next clicks
    for (let i = activeIndex + 1; i < sidebarChannels.length && ids.length < 3; i += 1) {
      const id = sidebarChannels[i].id;
      if ((sidebarChannels[i].streams || []).length > 0 && !ids.includes(id)) {
        ids.push(id);
      }
    }
    return ids;
  }, [activeIndex, sidebarChannels]);

  const switchToChannel = useCallback(
    (
      ch: LiveChannel,
      options?: { categoryKey?: string; scrollToTop?: boolean; updateHistory?: boolean }
    ) => {
      setActiveChannelSlug(ch.slug);
      if (options?.categoryKey !== undefined) {
        const nextCategoryKey =
          !(isMobileViewport && options.categoryKey === 'all-channels')
            ? options.categoryKey
            : resolveBestCategoryKey(ch);
        setActiveCategoryKey(nextCategoryKey);
      }
      setShowTheater(true);
      if (options?.updateHistory !== false) {
        const nextUrl = `/live-tv?channel=${encodeURIComponent(ch.slug)}`;
        const currentUrl = `${window.location.pathname}${window.location.search}`;
        if (currentUrl !== nextUrl) {
          window.history.pushState({ channel: ch.slug }, '', nextUrl);
        }
      }
      if (options?.scrollToTop) {
        window.scrollTo({ top: 0, behavior: 'auto' });
        requestAnimationFrame(() => {
          window.scrollTo({ top: 0, behavior: 'auto' });
        });
      }
    },
    [isMobileViewport, resolveBestCategoryKey]
  );

  const handleSelectChannel = useCallback(
    (ch: LiveChannel, categoryKey?: string) => {
      switchToChannel(ch, {
        categoryKey: categoryKey ?? resolveBestCategoryKey(ch),
        scrollToTop: true,
      });
    },
    [switchToChannel, resolveBestCategoryKey]
  );

  const handleDrawerSelectChannel = useCallback(
    (ch: LiveChannel) => {
      switchToChannel(ch, { scrollToTop: false });
    },
    [switchToChannel]
  );

  const handlePreviousChannel = useCallback(() => {
    if (activeIndex > 0) {
      switchToChannel(sidebarChannels[activeIndex - 1], { scrollToTop: false });
    }
  }, [activeIndex, sidebarChannels, switchToChannel]);

  const handleNextChannel = useCallback(() => {
    if (activeIndex >= 0 && activeIndex < sidebarChannels.length - 1) {
      switchToChannel(sidebarChannels[activeIndex + 1], { scrollToTop: false });
    }
  }, [activeIndex, sidebarChannels, switchToChannel]);

  const handleTogglePlaylist = useCallback(() => {
    setPlaylistOpen((prev) => !prev);
  }, []);

  const handleClosePlaylist = useCallback(() => {
    setPlaylistOpen(false);
  }, []);

  const handleClosePlayer = useCallback(() => {
    setPlaylistOpen(false);
    setShowTheater(false);
    if (window.location.search.includes('channel=')) {
      window.history.pushState({}, '', '/live-tv');
    }
  }, []);

  const handleChangeCategory = useCallback((key: string) => {
    setActiveCategoryKey(key);
  }, []);

  const handleActiveStreamChange = useCallback((chId: number, streamId: number) => {
    setStreamOverrides((prev) => (prev[chId] === streamId ? prev : { ...prev, [chId]: streamId }));
  }, []);

  const openExpandedCategory = (key: string) => {
    setExpandedGroupKey(key);
    setExpandedLimit(EXPANDED_BATCH_SIZE);
    setTimeout(() => {
      playerSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  const showTimedRemoteNotice = useCallback((msg: string) => {
    setRemoteNotice(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setRemoteNotice(null);
    }, 1800);
  }, []);

  const commitRemoteDigits = useCallback(
    (digitsStr: string) => {
      if (!digitsStr) return;
      const targetNum = Number(digitsStr);
      const matched = channels.find((c) => c.channelNumber === targetNum);
      remoteDigitsRef.current = '';
      setRemoteDigits('');

      if (matched) {
        handleSelectChannel(matched, 'all-channels');
        showTimedRemoteNotice(`CH ${matched.channelNumber} · ${matched.name}`);
      } else {
        showTimedRemoteNotice(`Channel #${digitsStr} not found`);
      }
    },
    [channels, handleSelectChannel, showTimedRemoteNotice]
  );

  // Smart TV remote numeric (0-9) and ChannelUp/ChannelDown key listener
  useEffect(() => {
    const onWindowKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        const nextDigits = (remoteDigitsRef.current + e.key).slice(0, 4);
        remoteDigitsRef.current = nextDigits;
        setRemoteDigits(nextDigits);
        setRemoteNotice(null);

        if (remoteTimerRef.current) window.clearTimeout(remoteTimerRef.current);

        const exact = channels.find((c) => c.channelNumber === Number(nextDigits));
        const hasLongerPrefix = channels.some(
          (c) => String(c.channelNumber).startsWith(nextDigits) && String(c.channelNumber) !== nextDigits
        );

        const delay = exact && !hasLongerPrefix ? 350 : 950;
        remoteTimerRef.current = window.setTimeout(() => {
          commitRemoteDigits(remoteDigitsRef.current);
        }, delay);
        return;
      }

      if (remoteDigitsRef.current) {
        if (e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          if (remoteTimerRef.current) window.clearTimeout(remoteTimerRef.current);
          commitRemoteDigits(remoteDigitsRef.current);
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          e.stopPropagation();
          const trimmed = remoteDigitsRef.current.slice(0, -1);
          remoteDigitsRef.current = trimmed;
          setRemoteDigits(trimmed);
          if (remoteTimerRef.current) window.clearTimeout(remoteTimerRef.current);
          if (trimmed) {
            remoteTimerRef.current = window.setTimeout(() => {
              commitRemoteDigits(remoteDigitsRef.current);
            }, 950);
          }
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          if (remoteTimerRef.current) window.clearTimeout(remoteTimerRef.current);
          remoteDigitsRef.current = '';
          setRemoteDigits('');
          return;
        }
      }

      if (e.key === 'ChannelUp' || e.key === 'PageUp') {
        if (sidebarChannels.length > 0) {
          e.preventDefault();
          const nextIdx = activeIndex >= 0 ? (activeIndex + 1) % sidebarChannels.length : 0;
          switchToChannel(sidebarChannels[nextIdx], { scrollToTop: false });
        }
      } else if (e.key === 'ChannelDown' || e.key === 'PageDown') {
        if (sidebarChannels.length > 0) {
          e.preventDefault();
          const prevIdx =
            activeIndex >= 0 ? (activeIndex - 1 + sidebarChannels.length) % sidebarChannels.length : 0;
          switchToChannel(sidebarChannels[prevIdx], { scrollToTop: false });
        }
      }
    };

    window.addEventListener('keydown', onWindowKeyDown, { capture: true });
    return () => {
      window.removeEventListener('keydown', onWindowKeyDown, { capture: true });
      if (remoteTimerRef.current) window.clearTimeout(remoteTimerRef.current);
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, [channels, sidebarChannels, activeIndex, commitRemoteDigits, switchToChannel]);

  const remoteMatchedPreview = useMemo(() => {
    if (!remoteDigits) return null;
    return channels.find((c) => c.channelNumber === Number(remoteDigits)) || null;
  }, [channels, remoteDigits]);

  const remoteOsd = useMemo(
    () => ({
      digits: remoteDigits,
      notice: remoteNotice,
      previewName: remoteMatchedPreview
        ? `${remoteMatchedPreview.name} · ${remoteMatchedPreview.language}`
        : null,
    }),
    [remoteDigits, remoteNotice, remoteMatchedPreview]
  );

  const handleHeroWatchLive = (channelSlug: string) => {
    const found = channels.find((c) => c.slug === channelSlug);
    if (found) {
      handleSelectChannel(found);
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

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-32 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
        <p className="mt-3 font-display text-xl font-bold text-white">Live TV Unavailable</p>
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

  return (
    <div className="pb-16">
      {(remoteDigits || remoteNotice) && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-6 top-20 z-50 min-w-[210px] rounded-2xl border border-pink-500/40 bg-[#0D1018]/95 px-4 py-3 shadow-2xl backdrop-blur-md"
        >
          {remoteDigits ? (
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[10px] font-bold uppercase tracking-widest text-pink-400">
                  Remote Channel Tune
                </span>
                <span className="font-mono-num text-xs text-slate-400">Enter / Wait</span>
              </div>
              <p className="font-mono-num text-2xl font-extrabold tracking-wider text-white">
                CH {remoteDigits}
              </p>
              <p className="truncate text-xs text-slate-300">
                {remoteMatchedPreview
                  ? `${remoteMatchedPreview.name} · ${remoteMatchedPreview.language}`
                  : 'Searching channel number...'}
              </p>
            </div>
          ) : (
            <p className="font-mono-num text-sm font-bold text-white">{remoteNotice}</p>
          )}
        </div>
      )}

      {loading && !showTheater && (
        <>
          <div className="xl:hidden h-[435px] sm:h-[470px] w-full skeleton-shimmer" />
          <div className="hidden xl:block xl:h-screen xl:min-h-[600px] w-full skeleton-shimmer" />
        </>
      )}

      {!loading && !showTheater && heroSlides.length > 0 && (
        <HeroSlider
          slides={heroSlides}
          slider={heroSlider}
          navigate={navigate}
          onWatchLiveChannel={handleHeroWatchLive}
        />
      )}

      <div
        ref={playerSectionRef}
        className={`w-full px-3 sm:px-6 lg:px-8 ${
          showTheater || (!loading && heroSlides.length === 0) ? 'pt-24' : 'pt-2 xl:-mt-4 relative z-10'
        }`}
      >
        {!loading && activeChannel && showTheater && (
          <section
            className={`mb-10 transition-[padding] duration-200 ${
              playlistOpen ? 'lg:pr-[380px]' : ''
            }`}
          >
            <div className="mx-auto max-w-5xl space-y-4">
              <HlsPlayer
                title={activeChannel.name}
                subtitle={`CH ${activeChannel.channelNumber} · ${activeChannel.country} · ${activeChannel.language}`}
                channelLogoUrl={activeChannel.logoUrl}
                channelCategory={
                  activeChannel.categories?.map((c) => c.name).slice(0, 2).join(' · ') ||
                  activeChannel.language ||
                  'Live TV'
                }
                channelDescription={activeChannel.description}
                isLive
                channelId={activeChannel.id}
                activeStreamId={streamOverrides[activeChannel.id] ?? activeChannel.activeStreamId}
                streams={activeChannel.streams}
                prefetchChannelIds={prefetchChannelIds}
                onActiveStreamChange={handleActiveStreamChange}
                onToggleChannelList={handleTogglePlaylist}
                channelListOpen={playlistOpen}
                channelListLabel={`Toggle ${activeCategoryGroup.title} playlist`}
                mobileChannelDrawer={
                  isMobileViewport ? (
                    <ChannelPlaylistDrawer
                      embeddedInPlayer
                      open={playlistOpen}
                      onClose={handleClosePlaylist}
                      channels={sidebarChannels}
                      activeChannelId={activeChannel.id}
                      onSelectChannel={handleDrawerSelectChannel}
                      categoryOptions={categoryOptions}
                      selectedCategoryKey={activeCategoryGroup.key}
                      onChangeCategory={handleChangeCategory}
                    />
                  ) : undefined
                }
                remoteOsd={remoteOsd}
                hasPrevious={activeIndex > 0}
                hasNext={activeIndex >= 0 && activeIndex < sidebarChannels.length - 1}
                onBack={handleClosePlayer}
                onPrevious={handlePreviousChannel}
                onNext={handleNextChannel}
              />

              <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#141722] p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-white ring-2 ring-pink-500/70">
                    <img
                      src={activeChannel.logoUrl}
                      alt={activeChannel.name}
                      className="h-full w-full object-cover scale-[1.05]"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate font-display text-lg font-bold text-white sm:text-xl">
                        {activeChannel.name}
                      </h2>
                      <span className="inline-flex items-center gap-1 rounded bg-red-600/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                        <Radio className="h-2.5 w-2.5" />
                        <span>LIVE</span>
                      </span>
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono-num text-slate-300">CH {activeChannel.channelNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeChannel.language}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeChannel.country}</span>
                      <span aria-hidden="true">·</span>
                      {(() => {
                        const totalSources = activeChannel.streams.length;
                        if (totalSources === 0) {
                          return <span className="text-amber-400">Stream Pending</span>;
                        }
                        return (
                          <span className="inline-flex items-center gap-1 text-emerald-400">
                            <Signal className="h-3 w-3" />
                            <span>
                              {totalSources} {totalSources === 1 ? 'Source' : 'Sources'}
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
                    onClick={handleTogglePlaylist}
                    className={`tv-focusable inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                      playlistOpen
                        ? 'border-pink-500 bg-pink-600 text-white'
                        : 'border-white/15 bg-white/5 text-white hover:bg-white/10'
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                    <span>Channels ({sidebarChannels.length})</span>
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex <= 0}
                    onClick={handlePreviousChannel}
                    className="tv-focusable h-9 rounded-full border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex < 0 || activeIndex >= sidebarChannels.length - 1}
                    onClick={handleNextChannel}
                    className="tv-focusable h-9 rounded-full border border-white/15 bg-white/5 px-4 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40"
                  >
                    Next
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavoriteChannel(activeChannel.id)}
                    aria-label="Toggle favorite channel"
                    className={`tv-focusable inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                      favoriteChannelIds.has(activeChannel.id)
                        ? 'border-pink-500/60 bg-pink-500/20 text-pink-300'
                        : 'border-white/20 bg-white/5 text-white hover:bg-white/10'
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        favoriteChannelIds.has(activeChannel.id) ? 'fill-current' : ''
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={handleClosePlayer}
                    className="tv-focusable inline-flex h-9 items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                    <span>Close Player</span>
                  </button>
                </div>
              </div>
            </div>

            {!isMobileViewport && (
              <ChannelPlaylistDrawer
                open={playlistOpen}
                onClose={handleClosePlaylist}
                channels={sidebarChannels}
                activeChannelId={activeChannel.id}
                onSelectChannel={handleDrawerSelectChannel}
                categoryOptions={categoryOptions}
                selectedCategoryKey={activeCategoryGroup.key}
                onChangeCategory={handleChangeCategory}
              />
            )}
          </section>
        )}

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="h-5 w-[3px] rounded-full bg-gradient-to-b from-[#9333EA] to-[#EC4899]" />
            <h1 className="font-display text-xl font-bold tracking-tight text-white sm:text-2xl">
              Live TV Channels
            </h1>
          </div>
        </div>

        {loading ? (
          <div className="space-y-5">
            {Array.from({ length: 3 }).map((_, rowIdx) => (
              <div key={rowIdx} className="space-y-2.5">
                <div className="skeleton-shimmer h-6 w-44 rounded" />
                <div className="grid grid-cols-4 gap-x-2.5 gap-y-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
                  {Array.from({ length: 12 }).map((_, i) => (
                    <div key={i} className="flex flex-col items-center space-y-1.5">
                      <div className="skeleton-shimmer aspect-square w-full max-w-[104px] rounded-full" />
                      <div className="skeleton-shimmer h-2.5 w-14 rounded" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : channels.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#12141C] py-16 text-center">
            <Tv className="mx-auto h-10 w-10 text-slate-500" />
            <p className="mt-3 font-display text-lg font-semibold text-white">
              No Live Channels Published
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Publish channels in the Admin Console to make them available here.
            </p>
          </div>
        ) : expandedGroup ? (
          <section>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setExpandedGroupKey(null)}
                  className="tv-focusable inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-pink-500/50 hover:text-white transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>All Categories</span>
                </button>
                <div className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-4 w-[3px] rounded-full bg-gradient-to-b from-[#9333EA] to-[#EC4899]" />
                  <h2 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
                    {expandedGroup.title}
                  </h2>
                  <span className="font-mono-num text-xs text-slate-400">
                    ({expandedGroup.channels.length})
                  </span>
                </div>
              </div>
            </div>

            {expandedGroup.channels.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#12141C] py-12 text-center text-sm text-slate-400">
                No channels assigned to {expandedGroup.title} yet.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-4 gap-x-2.5 gap-y-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12">
                  {expandedGroup.channels.slice(0, expandedLimit).map((ch) => (
                    <LiveChannelCard
                      key={ch.id}
                      channel={ch}
                      isActive={activeChannel?.id === ch.id}
                      isFavorited={favoriteChannelIds.has(ch.id)}
                      onToggleFavorite={toggleFavoriteChannel}
                      onSelect={(selected) => handleSelectChannel(selected, expandedGroup.key)}
                    />
                  ))}
                </div>

                {expandedGroup.channels.length > expandedLimit && (
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setExpandedLimit((prev) => prev + EXPANDED_BATCH_SIZE)}
                      className="tv-focusable rounded-full bg-gradient-to-r from-[#9333EA] to-[#EC4899] px-6 py-2.5 text-xs font-semibold text-white shadow-lg shadow-pink-500/20 hover:brightness-110 transition-all"
                    >
                      Load {Math.min(EXPANDED_BATCH_SIZE, expandedGroup.channels.length - expandedLimit)} More Channels
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedLimit(expandedGroup.channels.length)}
                      className="tv-focusable rounded-full border border-white/15 bg-white/5 px-6 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition-colors"
                    >
                      Show All ({expandedGroup.channels.length - expandedLimit} remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        ) : (
          <div className="space-y-4 sm:space-y-5">
            {verticalSections.map((group) => (
              <section key={group.key}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span aria-hidden="true" className="h-4 w-[3px] rounded-full bg-gradient-to-b from-[#9333EA] to-[#EC4899]" />
                    <h2 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
                      {group.title}
                    </h2>
                    <span className="font-mono-num text-xs text-slate-400">
                      ({group.channels.length})
                    </span>
                  </div>

                  {group.channels.length > 0 && (
                    <button
                      type="button"
                      onClick={() => openExpandedCategory(group.key)}
                      className="tv-focusable inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-xs font-semibold text-slate-200 transition-colors hover:border-pink-500/50 hover:text-white"
                    >
                      <span>View All</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {group.channels.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-[#12141C]/60 px-4 py-6 text-xs text-slate-400">
                    No channels in {group.title} yet. Assign channels to this category in the Admin Console.
                  </div>
                ) : (
                  <LiveChannelRail
                    title={group.title}
                    groupKey={group.key}
                    channels={group.channels}
                    activeChannelId={
                      activeChannel && channelIdSetsByGroup.get(group.key)?.has(activeChannel.id)
                        ? activeChannel.id
                        : undefined
                    }
                    favoriteChannelIds={favoriteChannelIds}
                    onToggleFavorite={toggleFavoriteChannel}
                    onSelectChannel={handleSelectChannel}
                  />
                )}
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const LiveChannelRail = React.memo(function LiveChannelRail({
  title,
  groupKey,
  channels,
  activeChannelId,
  favoriteChannelIds,
  onToggleFavorite,
  onSelectChannel,
}: {
  title: string;
  groupKey: string;
  channels: LiveChannel[];
  activeChannelId?: number;
  favoriteChannelIds: Set<number>;
  onToggleFavorite: (channelId: number) => void;
  onSelectChannel: (channel: LiveChannel, categoryKey?: string) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [visibleLimit, setVisibleLimit] = useState(36);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const pendingAdvanceRef = useRef(false);

  const handleCardSelect = useCallback(
    (selected: LiveChannel) => {
      onSelectChannel(selected, groupKey);
    },
    [onSelectChannel, groupKey]
  );

  const visibleChannels = channels.slice(0, visibleLimit);
  const hasMore = visibleLimit < channels.length;

  const updateEdges = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 12);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 12);
  }, []);

  useEffect(() => {
    updateEdges();
    window.addEventListener('resize', updateEdges);
    return () => window.removeEventListener('resize', updateEdges);
  }, [visibleChannels.length, updateEdges]);

  useEffect(() => {
    if (pendingAdvanceRef.current && scrollRef.current) {
      pendingAdvanceRef.current = false;
      const el = scrollRef.current;
      el.scrollBy({
        left: Math.max(420, Math.floor(el.clientWidth * 0.85)),
        behavior: 'smooth',
      });
    }
  }, [visibleChannels.length]);

  const scrollByAmount = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(420, Math.floor(el.clientWidth * 0.85));
    if (dir === 1 && hasMore) {
      const nearEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - step - 160;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 20;
      if (nearEnd) {
        if (atEnd) pendingAdvanceRef.current = true;
        setVisibleLimit((prev) => Math.min(channels.length, prev + 36));
      }
    }
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <div className="relative group/rail">
      {canScrollLeft && (
        <button
          type="button"
          aria-label={`Scroll ${title} left`}
          onClick={() => scrollByAmount(-1)}
          className="tv-focusable flex absolute -left-2 sm:-left-3 top-[42%] z-20 h-8 w-8 sm:h-9 sm:w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/80 text-white shadow-xl backdrop-blur-sm transition-all hover:bg-white hover:text-black"
        >
          <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>
      )}

      {(canScrollRight || hasMore) && (
        <button
          type="button"
          aria-label={`Scroll ${title} right`}
          onClick={() => scrollByAmount(1)}
          className="tv-focusable flex absolute -right-2 sm:-right-3 top-[42%] z-20 h-8 w-8 sm:h-9 sm:w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/80 text-white shadow-xl backdrop-blur-sm transition-all hover:bg-white hover:text-black"
        >
          <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>
      )}

      <div
        ref={scrollRef}
        onScroll={(e) => {
          updateEdges();
          const el = e.currentTarget;
          if (hasMore && el.scrollLeft + el.clientWidth >= el.scrollWidth - 480) {
            setVisibleLimit((prev) => Math.min(channels.length, prev + 36));
          }
        }}
        className="rail-scroll grid grid-flow-col auto-cols-[23%] sm:auto-cols-[15.2%] md:auto-cols-[11.5%] lg:auto-cols-[9.2%] xl:auto-cols-[7.8%] gap-2.5 sm:gap-3 overflow-x-auto pt-1.5 pb-0.5"
      >
        {visibleChannels.map((ch) => (
          <LiveChannelCard
            key={`${groupKey}-${ch.id}`}
            channel={ch}
            isActive={activeChannelId === ch.id}
            isFavorited={favoriteChannelIds.has(ch.id)}
            onToggleFavorite={onToggleFavorite}
            onSelect={handleCardSelect}
          />
        ))}
      </div>
    </div>
  );
});
