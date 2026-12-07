import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import zlib from 'node:zlib';
import { Router } from 'express';
import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { db } from '../../../database/index.ts';
import {
  advertisements,
  channelCategories,
  channelCategoryAssignments,
  channelPlacements,
  channels,
  channelStreams,
  contentCategories,
  contentCategoryAssignments,
  contentPlacements,
  contents,
  episodes,
  favorites,
  heroSliderItems,
  heroSlides,
  homepageSectionItems,
  homepageSections,
  navigationItems,
  packages,
  pageHeroSliders,
  seasons,
  sitePages,
  streamHealthLogs,
  systemSettings,
  uploadedAssets,
  watchHistory,
} from '../../../database/schema/index.ts';
import {
  FRONTEND_ASSETS_IMAGES_DIR,
  FRONTEND_PUBLIC_DIR,
  UPLOADS_DIR,
  WORKSPACE_ROOT,
} from '../config/env.ts';
import { type AuthRequest, optionalAuth } from '../middleware/auth.ts';
import { appCache } from '../services/cache.ts';
import { intelligentStreamMonitor } from '../services/streamMonitor/IntelligentStreamMonitor.ts';
import { playbackSessionManager } from '../services/streamMonitor/PlaybackSessionManager.ts';
import {
  formatPublicSourceName,
  redactStreamUrlCredentials,
  sanitizePublicError,
  toCanonicalHealthStatus,
  toMonitorState,
} from '../services/streamMonitor/sourceNaming.ts';
import {
  SourceValidationError,
  universalHlsService,
} from '../services/universalHls/UniversalHLSService.ts';
import {
  escapeLikePattern,
  matchesSearchFields,
  normalizeSearchQuery,
  tokenizeSearchQuery,
} from '../utils/search.ts';

const router = Router();

async function hydrateChannels(channelRows: Array<typeof channels.$inferSelect>) {
  if (channelRows.length === 0) return [];
  const channelIds = channelRows.map((c) => c.id);

  const [streamRows, assignmentRows, allCats, placementRows] = await Promise.all([
    db
      .select()
      .from(channelStreams)
      .where(inArray(channelStreams.channelId, channelIds))
      .orderBy(
        asc(channelStreams.dynamicPriority),
        asc(channelStreams.priority),
        asc(channelStreams.id)
      ),
    db
      .select()
      .from(channelCategoryAssignments)
      .where(inArray(channelCategoryAssignments.channelId, channelIds)),
    db
      .select()
      .from(channelCategories)
      .where(eq(channelCategories.isActive, true))
      .orderBy(asc(channelCategories.sortOrder), asc(channelCategories.id)),
    db
      .select()
      .from(channelPlacements)
      .where(inArray(channelPlacements.channelId, channelIds))
      .orderBy(asc(channelPlacements.sortOrder), asc(channelPlacements.id)),
  ]);

  const catById = new Map(allCats.map((c) => [c.id, c]));
  const streamsByChannel = new Map<number, typeof streamRows>();
  for (const s of streamRows) {
    if (!s.isActive) continue;
    const arr = streamsByChannel.get(s.channelId);
    if (arr) arr.push(s);
    else streamsByChannel.set(s.channelId, [s]);
  }
  const catsByChannel = new Map<number, any[]>();
  for (const a of assignmentRows) {
    const cat = catById.get(a.categoryId);
    if (!cat) continue;
    const arr = catsByChannel.get(a.channelId);
    if (arr) arr.push(cat);
    else catsByChannel.set(a.channelId, [cat]);
  }
  const placementsByChannel = new Map<number, typeof placementRows>();
  for (const p of placementRows) {
    const arr = placementsByChannel.get(p.channelId);
    if (arr) arr.push(p);
    else placementsByChannel.set(p.channelId, [p]);
  }

  return channelRows.map((ch) => {
    const rawStreams = streamsByChannel.get(ch.id) || [];
    const chStreams = rawStreams.map((s, idx) => {
      const sourceIndex = s.configuredOrder && s.configuredOrder > 0 ? s.configuredOrder : idx + 1;
      const configuredPriority = s.manualPriority || s.priority || sourceIndex;
      const effectivePriority = s.dynamicPriority || idx + 1;
      return {
        id: s.id,
        channelId: s.channelId,
        label: s.label,
        streamUrl: redactStreamUrlCredentials(s.streamUrl),
        priority: configuredPriority,
        configuredPriority,
        effectivePriority,
        configuredOrder: s.configuredOrder,
        sourceIndex,
        displayName: formatPublicSourceName(ch.name, sourceIndex),
        dynamicPriority: effectivePriority,
        isActive: s.isActive,
        healthStatus: s.healthStatus,
        canonicalHealthStatus: toCanonicalHealthStatus(s.healthStatus),
        monitorState: toMonitorState(s.healthStatus),
        healthScore: typeof s.healthScore === 'number' ? s.healthScore : 80,
        responseTimeMs: s.responseTimeMs,
        startupDelayMs: s.startupDelayMs,
        isPrimaryLocked: Boolean(s.isPrimaryLocked),
        isActiveSource: ch.activeStreamId ? s.id === ch.activeStreamId : idx === 0,
        playbackUrl: `/api/live/streams/${s.id}/manifest.m3u8`,
        lastError: sanitizePublicError(s.lastError),
        consecutiveFailures: s.consecutiveFailures,
        lastCheckedAt: s.lastCheckedAt,
        lastTransitionAt: s.lastTransitionAt,
      };
    });
    const chCats = [...(catsByChannel.get(ch.id) || [])].sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id - b.id
    );
    const chPlacements = placementsByChannel.get(ch.id) || [];

    const normalizedPlacements = chPlacements.map((p) => p.placementKey);
    const mergedPlacements = Array.from(
      new Set([...normalizedPlacements, ...(ch.placements || [])])
    );

    return {
      ...ch,
      placements: mergedPlacements,
      placementOrderMap: Object.fromEntries(
        chPlacements.map((p) => [p.placementKey, p.sortOrder])
      ),
      categories: chCats,
      streams: chStreams,
    };
  });
}

async function hydrateContents(contentRows: Array<typeof contents.$inferSelect>) {
  if (contentRows.length === 0) return [];
  const ids = contentRows.map((c) => c.id);

  const [assignments, allCats, seasonRows, placementRows] = await Promise.all([
    db
      .select()
      .from(contentCategoryAssignments)
      .where(inArray(contentCategoryAssignments.contentId, ids)),
    db
      .select()
      .from(contentCategories)
      .where(eq(contentCategories.isActive, true))
      .orderBy(asc(contentCategories.sortOrder), asc(contentCategories.id)),
    db.select().from(seasons).where(inArray(seasons.contentId, ids)),
    db
      .select()
      .from(contentPlacements)
      .where(inArray(contentPlacements.contentId, ids))
      .orderBy(asc(contentPlacements.sortOrder), asc(contentPlacements.id)),
  ]);

  const catById = new Map(allCats.map((c) => [c.id, c]));
  const catsByContent = new Map<number, any[]>();
  for (const a of assignments) {
    const cat = catById.get(a.categoryId);
    if (!cat) continue;
    const arr = catsByContent.get(a.contentId);
    if (arr) arr.push(cat);
    else catsByContent.set(a.contentId, [cat]);
  }
  const placementsByContent = new Map<number, typeof placementRows>();
  for (const p of placementRows) {
    const arr = placementsByContent.get(p.contentId);
    if (arr) arr.push(p);
    else placementsByContent.set(p.contentId, [p]);
  }
  const seasonCountByContent = new Map<number, number>();
  for (const s of seasonRows) {
    seasonCountByContent.set(s.contentId, (seasonCountByContent.get(s.contentId) || 0) + 1);
  }

  return contentRows.map((item) => {
    const itemPlacements = placementsByContent.get(item.id) || [];
    const normalizedPlacements = itemPlacements.map((p) => p.placementKey);
    const mergedPlacements = Array.from(
      new Set([...normalizedPlacements, ...(item.placements || [])])
    );

    const itemCats = [...(catsByContent.get(item.id) || [])].sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id - b.id
    );

    return {
      ...item,
      placements: mergedPlacements,
      placementOrderMap: Object.fromEntries(
        itemPlacements.map((p) => [p.placementKey, p.sortOrder])
      ),
      categories: itemCats,
      seasonCount: seasonCountByContent.get(item.id) || 0,
    };
  });
}

async function loadPageHeroSlider(pageKey: string) {
  const cacheKey = `hero:${pageKey}`;
  const cached = appCache.get<{ slider: any; slides: any[] }>(cacheKey);
  if (cached) return cached;

  const [sliderRow] = await db
    .select()
    .from(pageHeroSliders)
    .where(eq(pageHeroSliders.pageKey, pageKey));

  const slider = sliderRow || {
    id: 0,
    pageKey,
    name: `${pageKey} Hero Slider`,
    autoplay: true,
    slideDurationMs: 3000,
    isActive: true,
  };

  if (sliderRow && !sliderRow.isActive) {
    const result = { slider, slides: [] };
    appCache.set(cacheKey, result, 30);
    return result;
  }

  const rawItems = await db
    .select()
    .from(heroSliderItems)
    .where(and(eq(heroSliderItems.pageKey, pageKey), eq(heroSliderItems.isActive, true)))
    .orderBy(asc(heroSliderItems.sortOrder), asc(heroSliderItems.id));

  const now = Date.now();
  const scheduled = rawItems.filter((item) => {
    if (item.startsAt) {
      const startMs = new Date(item.startsAt).getTime();
      if (Number.isFinite(startMs) && startMs > now) return false;
    }
    if (item.endsAt) {
      const endMs = new Date(item.endsAt).getTime();
      if (Number.isFinite(endMs) && endMs < now) return false;
    }
    return true;
  });

  let finalItems: any[] = scheduled;
  if (finalItems.length === 0 && pageKey === 'home') {
    const legacy = await db
      .select()
      .from(heroSlides)
      .where(eq(heroSlides.isActive, true))
      .orderBy(asc(heroSlides.sortOrder), asc(heroSlides.id));
    finalItems = legacy.map((s) => ({
      ...s,
      pageKey: 'home',
      categoryLabel: s.badgeText || 'Featured',
      languageLabel: '',
      tabletImageUrl: '',
      mobileImageUrl: '',
      secondaryCtaLabel: '',
      secondaryCtaLink: '',
    }));
  }

  const channelIds = Array.from(
    new Set(finalItems.map((s) => s.channelId).filter((id): id is number => Boolean(id)))
  );
  const contentIds = Array.from(
    new Set(finalItems.map((s) => s.contentId).filter((id): id is number => Boolean(id)))
  );

  const [linkedChannels, linkedContents] = await Promise.all([
    channelIds.length
      ? db.select().from(channels).where(inArray(channels.id, channelIds))
      : Promise.resolve([]),
    contentIds.length
      ? db.select().from(contents).where(inArray(contents.id, contentIds))
      : Promise.resolve([]),
  ]);

  const chById = new Map(linkedChannels.map((c) => [c.id, c]));
  const coById = new Map(linkedContents.map((c) => [c.id, c]));

  const dbUploadNames = new Set<string>(
    (await db.select({ filename: uploadedAssets.filename }).from(uploadedAssets)).map((u) => u.filename)
  );
  const rootAssetsDir = path.resolve(WORKSPACE_ROOT, 'public', 'assets');
  const frontendAssetsDir = path.resolve(FRONTEND_PUBLIC_DIR, 'assets');
  const hasAssetFile = (rawUrl: string | null | undefined): boolean => {
    const clean = String(rawUrl || '').trim();
    if (!clean) return false;
    if (clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('data:')) {
      return true;
    }
    if (clean.startsWith('/uploads/')) {
      const name = path.basename(clean);
      return dbUploadNames.has(name) || fs.existsSync(path.join(UPLOADS_DIR, name));
    }
    if (clean.startsWith('/src/assets/images/')) {
      return fs.existsSync(path.join(FRONTEND_ASSETS_IMAGES_DIR, path.basename(clean)));
    }
    if (clean.startsWith('/assets/')) {
      const rel = clean.slice('/assets/'.length);
      return fs.existsSync(path.join(frontendAssetsDir, rel)) || fs.existsSync(path.join(rootAssetsDir, rel));
    }
    return false;
  };
  const fallbackPoolByPage: Record<string, string[]> = {
    home: [
      '/src/assets/images/hero_midnight_meridian_1794748093840.jpg',
      '/src/assets/images/hero_bangla_cinema_river_1794754860005.jpg',
      '/src/assets/images/hero_continental_cup_1794748094316.jpg',
      '/src/assets/images/hero_international_seoul_noir_1794754859485.jpg',
      '/src/assets/images/hero_live_broadcast_studio_1794754858923.jpg',
    ],
    live_tv: [
      '/src/assets/images/hero_live_broadcast_studio_1794754858923.jpg',
      '/src/assets/images/hero_continental_cup_1794748094316.jpg',
    ],
    movies: ['/src/assets/images/hero_midnight_meridian_1794748093840.jpg'],
    drama: ['/src/assets/images/hero_bangla_cinema_river_1794754860005.jpg'],
    series: ['/src/assets/images/hero_international_seoul_noir_1794754859485.jpg'],
    sports: [
      '/src/assets/images/hero_continental_cup_1794748094316.jpg',
      '/src/assets/images/backdrop_motorsport_gp_1794748095954.jpg',
    ],
  };

  const hydratedSlides = finalItems.map((slide, idx) => {
    const ch = slide.channelId ? chById.get(slide.channelId) : null;
    const co = slide.contentId ? coById.get(slide.contentId) : null;
    const pagePool = fallbackPoolByPage[pageKey] || fallbackPoolByPage.home;
    let resolvedImageUrl = slide.imageUrl;
    if (!hasAssetFile(resolvedImageUrl)) {
      const contentFallback = co?.backdropUrl || co?.posterUrl;
      resolvedImageUrl = hasAssetFile(contentFallback)
        ? String(contentFallback)
        : pagePool[idx % pagePool.length];
    }
    const resolvedTabletUrl = hasAssetFile(slide.tabletImageUrl) ? slide.tabletImageUrl : '';
    const resolvedMobileUrl = hasAssetFile(slide.mobileImageUrl) ? slide.mobileImageUrl : '';
    return {
      ...slide,
      imageUrl: resolvedImageUrl,
      tabletImageUrl: resolvedTabletUrl,
      mobileImageUrl: resolvedMobileUrl,
      channelSlug: ch?.slug || null,
      channelLogoUrl: ch?.logoUrl || null,
      channelNumber: ch?.channelNumber || null,
      contentSlug: co?.slug || null,
      contentType: co?.contentType || null,
      categoryLabel: slide.categoryLabel || (ch ? 'Live TV' : co?.contentType || ''),
      languageLabel: slide.languageLabel || ch?.language || co?.language || '',
    };
  });

  const payload = { slider, slides: hydratedSlides };
  appCache.set(cacheKey, payload, 30);
  return payload;
}

router.get('/hero-sliders/:pageKey', async (req, res) => {
  try {
    const pageKey = String(req.params.pageKey || 'home').trim();
    const data = await loadPageHeroSlider(pageKey);
    res.json(data);
  } catch (err) {
    console.error('/api/hero-sliders/:pageKey error:', err);
    res.status(500).json({ error: 'Failed to load hero slider' });
  }
});

function sortByPlacementOrder<T extends { placementOrderMap?: Record<string, number>; sortOrder?: number }>(
  list: T[],
  placementKey: string
): T[] {
  return [...list].sort((a, b) => {
    const ao = a.placementOrderMap?.[placementKey] ?? 9999;
    const bo = b.placementOrderMap?.[placementKey] ?? 9999;
    if (ao !== bo) return ao - bo;
    return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
  });
}

function compareNewestPublished(a: any, b: any): number {
  const aCreatedMs = new Date(a.createdAt || 0).getTime();
  const bCreatedMs = new Date(b.createdAt || 0).getTime();
  const aDay = Math.floor(aCreatedMs / 86400_000);
  const bDay = Math.floor(bCreatedMs / 86400_000);
  if (aDay !== bDay) return bDay - aDay;

  const aReleaseMs = new Date(a.releaseDate || a.createdAt || 0).getTime();
  const bReleaseMs = new Date(b.releaseDate || b.createdAt || 0).getTime();
  if (aReleaseMs !== bReleaseMs) return bReleaseMs - aReleaseMs;

  if (aCreatedMs !== bCreatedMs) return bCreatedMs - aCreatedMs;
  return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
}

router.get('/home', optionalAuth, async (req: AuthRequest, res) => {
  try {
    let baseData = appCache.get<{
      heroSlider: any;
      heroSlides: any[];
      sections: Array<typeof homepageSections.$inferSelect>;
      sectionItemRows: Array<typeof homepageSectionItems.$inferSelect>;
      hydratedChannels: any[];
      hydratedContents: any[];
    }>('homepage:base');

    if (!baseData) {
      const [heroData, rawSections, allContentCats, allChannelCats, sectionItemRows, allChannels, allContents] =
        await Promise.all([
          loadPageHeroSlider('home'),
          db
            .select()
            .from(homepageSections)
            .where(eq(homepageSections.isActive, true))
            .orderBy(asc(homepageSections.sortOrder), asc(homepageSections.id)),
          db.select().from(contentCategories),
          db.select().from(channelCategories),
          db
            .select()
            .from(homepageSectionItems)
            .orderBy(asc(homepageSectionItems.sortOrder), asc(homepageSectionItems.id)),
          db
            .select()
            .from(channels)
            .where(eq(channels.isPublished, true))
            .orderBy(asc(channels.sortOrder), asc(channels.channelNumber)),
          db
            .select()
            .from(contents)
            .where(eq(contents.isPublished, true))
            .orderBy(asc(contents.sortOrder), desc(contents.createdAt)),
        ]);

      const draftedContentCatSlugs = new Set(
        allContentCats.filter((c) => c.isActive === false).map((c) => c.slug)
      );
      const draftedChannelCatSlugs = new Set(
        allChannelCats.filter((c) => c.isActive === false).map((c) => c.slug)
      );
      const sections = rawSections.filter((sec) => {
        if (!sec.categoryFilter) return true;
        if (sec.sectionType === 'live_channels' || sec.sectionType === 'news_channels') {
          return !draftedChannelCatSlugs.has(sec.categoryFilter);
        }
        return !draftedContentCatSlugs.has(sec.categoryFilter);
      });

      const [hydratedChannels, hydratedContents] = await Promise.all([
        hydrateChannels(allChannels),
        hydrateContents(allContents),
      ]);

      baseData = {
        heroSlider: heroData.slider,
        heroSlides: heroData.slides,
        sections,
        sectionItemRows,
        hydratedChannels,
        hydratedContents,
      };
      appCache.set('homepage:base', baseData, 30);
    }

    const { heroSlider, heroSlides: resolvedSlides, sections, sectionItemRows, hydratedChannels, hydratedContents } =
      baseData;

    const channelById = new Map(hydratedChannels.map((c) => [c.id, c]));
    const contentById = new Map(hydratedContents.map((c) => [c.id, c]));

    let userContinueWatching: any[] = [];
    const preferredLanguages = new Map<string, number>();
    const preferredCategoryIds = new Map<number, number>();
    const watchedContentIds = new Set<number>();

    if (req.currentUser) {
      const [historyRows, favRows] = await Promise.all([
        db
          .select({
            history: watchHistory,
            content: contents,
            episode: episodes,
          })
          .from(watchHistory)
          .leftJoin(contents, eq(watchHistory.contentId, contents.id))
          .leftJoin(episodes, eq(watchHistory.episodeId, episodes.id))
          .where(eq(watchHistory.userId, req.currentUser.id))
          .orderBy(desc(watchHistory.lastWatchedAt))
          .limit(30),
        db
          .select()
          .from(favorites)
          .where(eq(favorites.userId, req.currentUser.id)),
      ]);

      userContinueWatching = historyRows
        .filter((h) => h.content && !h.history.completed && h.history.positionSeconds > 5)
        .map((h) => ({
          ...h.content,
          history: h.history,
          episode: h.episode,
        }));

      for (const h of historyRows) {
        if (h.content) {
          if (h.history.completed) watchedContentIds.add(h.content.id);
          const lang = (h.content.language || '').toLowerCase();
          if (lang) preferredLanguages.set(lang, (preferredLanguages.get(lang) || 0) + 2);
          const hydrated = contentById.get(h.content.id);
          for (const cat of hydrated?.categories || []) {
            preferredCategoryIds.set(cat.id, (preferredCategoryIds.get(cat.id) || 0) + 2);
          }
        }
      }

      for (const fav of favRows) {
        if (fav.contentId) {
          const hydrated = contentById.get(fav.contentId);
          if (hydrated) {
            const lang = (hydrated.language || '').toLowerCase();
            if (lang) preferredLanguages.set(lang, (preferredLanguages.get(lang) || 0) + 3);
            for (const cat of hydrated.categories || []) {
              preferredCategoryIds.set(cat.id, (preferredCategoryIds.get(cat.id) || 0) + 3);
            }
          }
        }
        if (fav.channelId) {
          const ch = channelById.get(fav.channelId);
          if (ch?.language) {
            const lang = ch.language.toLowerCase();
            preferredLanguages.set(lang, (preferredLanguages.get(lang) || 0) + 2);
          }
        }
      }
    }

    const vodSections = sections.filter(
      (sec) => sec.sectionType !== 'live_channels' && sec.sectionType !== 'news_channels'
    );

    const priorityRank = (sec: any) => {
      if (sec.sectionType === 'continue_watching') return 0;
      if (sec.sectionType === 'drama') return 1;
      if (sec.sectionType === 'movies' && sec.categoryFilter) return 2;
      if (sec.sectionType === 'movies') return 3;
      if (sec.sectionType === 'series' || sec.sectionType === 'sports') return 4;
      if (sec.sectionType === 'kids_family') return 5;
      if (sec.sectionType === 'latest_content' || sec.sectionType === 'recently_added') return 6;
      if (sec.sectionType === 'recommended') return 7;
      return 8;
    };

    const interleaveByType = (pool: any[], maxItems: number) => {
      const buckets = new Map<string, any[]>();
      for (const item of pool) {
        const key = item.contentType || 'other';
        const list = buckets.get(key) || [];
        list.push(item);
        buckets.set(key, list);
      }
      const order = ['movie', 'drama', 'series', 'sports'];
      for (const k of buckets.keys()) {
        if (!order.includes(k)) order.push(k);
      }
      const picked: any[] = [];
      let round = 0;
      while (picked.length < maxItems) {
        let addedInRound = false;
        for (const k of order) {
          const list = buckets.get(k);
          if (list && round < list.length) {
            picked.push(list[round]);
            addedInRound = true;
            if (picked.length >= maxItems) break;
          }
        }
        if (!addedInRound) break;
        round += 1;
      }
      return picked;
    };

    const usedAcrossHomeIds = new Set<number>();
    const populatedById = new Map<number, any>();

    const indexedForProcessing = vodSections
      .map((sec, origIndex) => ({ sec, origIndex }))
      .sort((a, b) => priorityRank(a.sec) - priorityRank(b.sec));

    for (const { sec } of indexedForProcessing) {
      if (sec.sectionType === 'continue_watching') {
        const cw = userContinueWatching.slice(0, sec.maxItems);
        for (const row of cw) {
          if (row?.id) usedAcrossHomeIds.add(row.id);
        }
        populatedById.set(sec.id, { ...sec, items: cw });
        continue;
      }

      const manualRows = sectionItemRows.filter((r) => r.sectionId === sec.id);
      const manualItems: any[] = [];
      const seenItemKeys = new Set<string>();

      for (const mr of manualRows) {
        if (mr.contentId && contentById.has(mr.contentId)) {
          const co = contentById.get(mr.contentId);
          const k = `co:${co.id}`;
          if (!seenItemKeys.has(k)) {
            seenItemKeys.add(k);
            manualItems.push({ ...co, itemKind: 'content' });
          }
        }
      }

      if (sec.selectionMode === 'manual') {
        const picked = manualItems.slice(0, sec.maxItems);
        for (const item of picked) usedAcrossHomeIds.add(item.id);
        populatedById.set(sec.id, { ...sec, items: picked });
        continue;
      }

      let pool = hydratedContents;

      const typeFilter = sec.contentTypeFilter || '';
      if (typeFilter && typeFilter !== 'all') {
        pool = pool.filter((c) => c.contentType === typeFilter);
      } else if (sec.sectionType === 'movies') {
        pool = pool.filter((c) => c.contentType === 'movie');
      } else if (sec.sectionType === 'drama') {
        pool = pool.filter((c) => c.contentType === 'drama');
      } else if (sec.sectionType === 'series') {
        pool = pool.filter((c) => c.contentType === 'series');
      } else if (sec.sectionType === 'sports') {
        pool = pool.filter((c) => c.contentType === 'sports');
      } else if (sec.sectionType === 'bangla_entertainment') {
        pool = pool.filter((c) => (c.language || '').toLowerCase() === 'bangla');
      } else if (sec.sectionType === 'international_entertainment') {
        pool = pool.filter((c) => (c.language || '').toLowerCase() !== 'bangla');
      } else if (sec.sectionType === 'kids_family') {
        pool = pool.filter(
          (c) =>
            c.categories.some((cat: any) => cat.slug === 'kids-family') ||
            c.placements.includes('kids_family') ||
            c.rating === 'U' ||
            c.rating === 'TV-G'
        );
      } else if (sec.sectionType === 'featured') {
        pool = pool.filter((c) => c.isFeatured);
      } else if (sec.sectionType === 'latest_content' || sec.sectionType === 'recently_added') {
        pool = [...pool].sort(compareNewestPublished);
      } else if (sec.sectionType === 'recommended') {
        pool = [...pool].sort((a, b) => {
          const scoreOf = (item: any) => {
            let score =
              (item.isFeatured ? 2 : 0) +
              Math.min(2, (item.viewCount || 0) / 5000) +
              (Number(item.maturityScore) || 0) * 0.25;
            const langScore = preferredLanguages.get((item.language || '').toLowerCase()) || 0;
            score += langScore;
            for (const cat of item.categories || []) {
              score += preferredCategoryIds.get(cat.id) || 0;
            }
            if (watchedContentIds.has(item.id)) score -= 3;
            return score;
          };
          return scoreOf(b) - scoreOf(a) || (b.releaseYear || 0) - (a.releaseYear || 0);
        });
      }

      if (sec.categoryFilter) {
        pool = pool.filter((c) => c.categories.some((cat: any) => cat.slug === sec.categoryFilter));
      }

      if (
        sec.languageFilter &&
        sec.languageFilter !== 'All' &&
        sec.languageFilter !== 'International'
      ) {
        pool = pool.filter(
          (c) => (c.language || '').toLowerCase() === sec.languageFilter!.toLowerCase()
        );
      } else if (sec.languageFilter === 'International') {
        pool = pool.filter((c) => (c.language || '').toLowerCase() !== 'bangla');
      }

      if (sec.placementKey) {
        if (sec.placementKey === 'recently_added') {
          pool = [...pool].sort(compareNewestPublished);
        } else if (sec.placementKey === 'trending') {
          const placed = sortByPlacementOrder(
            pool.filter((c) => c.placements.includes('trending')),
            'trending'
          );
          const placedIds = new Set(placed.map((c) => c.id));
          const rest = [...pool]
            .filter((c) => !placedIds.has(c.id))
            .sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0));
          pool = [...placed, ...rest];
        } else {
          const placed = pool.filter((c) => c.placements.includes(sec.placementKey!));
          if (placed.length > 0) {
            pool = sortByPlacementOrder(placed, sec.placementKey);
          }
        }
      }

      if (sec.sectionType === 'drama' || typeFilter === 'drama') {
        pool = [...pool].sort(
          (a, b) =>
            (b.releaseYear || 0) - (a.releaseYear || 0) ||
            (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
        );
      } else if (sec.sectionType === 'movies' && sec.categoryFilter && !sec.placementKey) {
        pool = [...pool].sort(
          (a, b) =>
            (b.releaseYear || 0) - (a.releaseYear || 0) ||
            (b.viewCount || 0) - (a.viewCount || 0) ||
            (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
        );
      }

      const freshPool = pool.filter((c) => !usedAcrossHomeIds.has(c.id));
      const candidatePool = freshPool.length >= Math.min(4, sec.maxItems) ? freshPool : pool;
      const autoCo = candidatePool.filter((c) => !seenItemKeys.has(`co:${c.id}`));

      let finalAuto = autoCo;
      if (sec.sectionType === 'latest_content' || sec.sectionType === 'recommended') {
        finalAuto = interleaveByType(autoCo, sec.maxItems);
      }

      const combined = sec.selectionMode === 'hybrid' ? [...manualItems, ...finalAuto] : finalAuto;
      const sliced = combined.slice(0, sec.maxItems);
      for (const item of sliced) {
        usedAcrossHomeIds.add(item.id);
      }

      populatedById.set(sec.id, {
        ...sec,
        items: sliced,
        totalCount: pool.length,
        relatedChannels: [],
      });
    }

    const populatedSections = vodSections.map((sec) => populatedById.get(sec.id));

    res.json({
      heroSlider,
      heroSlides: resolvedSlides,
      continueWatching: userContinueWatching.slice(0, 10),
      sections: populatedSections,
    });
  } catch (err) {
    console.error('/api/home error:', err);
    res.status(500).json({ error: 'Failed to load homepage feed' });
  }
});

router.get('/channels', async (req, res) => {
  try {
    const categorySlug = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const language = typeof req.query.language === 'string' ? req.query.language.trim() : '';
    const search = normalizeSearchQuery(
      typeof req.query.search === 'string' ? req.query.search : req.query.q
    );
    const placement = typeof req.query.placement === 'string' ? req.query.placement.trim() : '';
    const includeHidden = req.query.includeHidden === 'true';
    const rawPage = Number(req.query.page);
    const rawLimit = Number(req.query.limit);
    const hasPagination = Number.isFinite(rawLimit) && rawLimit > 0;
    const limit = hasPagination ? Math.min(200, Math.max(1, Math.floor(rawLimit))) : 0;
    const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;

    const cacheKey = `channels:list:${categorySlug}:${language}:${placement}:${includeHidden}:${search.toLowerCase()}:${page}:${limit}`;
    type SerializedChannelsCache = {
      jsonBuf: Buffer;
      gzipBuf: Buffer;
      etag: string;
    };
    const sendCachedPayload = (entry: SerializedChannelsCache) => {
      res.setHeader('ETag', entry.etag);
      res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
      if (req.headers['if-none-match'] === entry.etag) {
        return res.status(304).end();
      }
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      const acceptEnc = String(req.headers['accept-encoding'] || '');
      if (acceptEnc.includes('gzip')) {
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Content-Length', String(entry.gzipBuf.length));
        return res.send(entry.gzipBuf);
      }
      res.setHeader('Content-Length', String(entry.jsonBuf.length));
      return res.send(entry.jsonBuf);
    };

    const cached = appCache.get<SerializedChannelsCache>(cacheKey);
    if (cached) return sendCachedPayload(cached);

    const [categories, channelRows] = await Promise.all([
      db
        .select()
        .from(channelCategories)
        .where(eq(channelCategories.isActive, true))
        .orderBy(asc(channelCategories.sortOrder), asc(channelCategories.id)),
      db
        .select()
        .from(channels)
        .where(eq(channels.isPublished, true))
        .orderBy(asc(channels.sortOrder), asc(channels.channelNumber)),
    ]);

    let hydrated = await hydrateChannels(channelRows);
    if (!includeHidden) {
      hydrated = hydrated.filter((ch) => ch.showOnLiveTv !== false);
    }

    const availableLanguages = Array.from(
      new Set(hydrated.map((ch) => ch.language).filter((l): l is string => Boolean(l)))
    );

    if (categorySlug && categorySlug !== 'all') {
      const catMeta = categories.find((c) => c.slug === categorySlug);
      if (catMeta?.categoryType === 'language' && catMeta.language && catMeta.language !== 'All') {
        const targetLang = catMeta.language.toLowerCase();
        hydrated = hydrated.filter((ch) => (ch.language || '').toLowerCase() === targetLang);
      } else {
        hydrated = hydrated.filter((ch) =>
          ch.categories.some((c: any) => c.slug === categorySlug)
        );
      }
    }

    if (language && language.toLowerCase() !== 'all') {
      const targetLang = language.toLowerCase();
      hydrated = hydrated.filter((ch) => (ch.language || '').toLowerCase() === targetLang);
    }

    if (placement) {
      hydrated = sortByPlacementOrder(
        hydrated.filter((ch) => ch.placements.includes(placement)),
        placement
      );
    }

    if (search) {
      const scored = hydrated
        .map((ch) => {
          const match = matchesSearchFields(search, ch.name, [
            ch.slug,
            ch.description,
            ch.language,
            ch.country,
            ch.channelNumber,
            ...(ch.categories || []).flatMap((c: any) => [c?.name, c?.slug]),
            ...(ch.streams || []).map((s: any) => s?.label),
          ]);
          return { ch, score: match.score, matches: match.matches };
        })
        .filter((entry) => entry.matches)
        .sort((a, b) => b.score - a.score || a.ch.sortOrder - b.ch.sortOrder);

      hydrated = scored.map((entry) => entry.ch);
    }

    const total = hydrated.length;
    const totalPages = hasPagination ? Math.max(1, Math.ceil(total / limit)) : 1;
    const safePage = Math.min(page, totalPages);
    const pagedChannels = hasPagination
      ? hydrated.slice((safePage - 1) * limit, safePage * limit)
      : hydrated;

    const payload = {
      categories,
      languages: availableLanguages,
      channels: pagedChannels,
      total,
      ...(hasPagination
        ? { pagination: { page: safePage, limit, total, totalPages } }
        : {}),
    };
    const jsonBuf = Buffer.from(JSON.stringify(payload), 'utf8');
    const gzipBuf = zlib.gzipSync(jsonBuf, { level: 1 });
    const etag = `W/"${crypto.createHash('sha1').update(jsonBuf).digest('hex').slice(0, 16)}"`;
    const serialized: SerializedChannelsCache = { jsonBuf, gzipBuf, etag };
    appCache.set(cacheKey, serialized, 120);
    return sendCachedPayload(serialized);
  } catch (err) {
    console.error('/api/channels error:', err);
    res.status(500).json({ error: 'Failed to load live channels' });
  }
});

router.get('/channels/:slug', async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim();
    const cacheKey = `channels:slug:${slug}`;
    const cached = appCache.get<unknown>(cacheKey);
    if (cached) return res.json(cached);

    const [ch] = await db
      .select()
      .from(channels)
      .where(and(eq(channels.slug, slug), eq(channels.isPublished, true)));
    if (!ch) return res.status(404).json({ error: 'Channel not found' });

    const [hydrated] = await hydrateChannels([ch]);
    const payload = { channel: hydrated };
    appCache.set(cacheKey, payload, 60);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load channel' });
  }
});

router.post('/channels/:id/streams/:streamId/failover-report', async (req, res) => {
  try {
    const channelId = Number(req.params.id);
    const streamId = Number(req.params.streamId);
    const reason = typeof req.body?.reason === 'string' ? req.body.reason : 'Player playback error';
    const nextStreamId = req.body?.nextStreamId ? Number(req.body.nextStreamId) : null;

    if (!Number.isInteger(channelId) || !Number.isInteger(streamId)) {
      return res.status(400).json({ error: 'Invalid channel or stream ID' });
    }

    const result = await intelligentStreamMonitor.reportPlayerFailure({
      channelId,
      streamId,
      reason,
      nextStreamId,
    });
    res.json(result);
  } catch (err: any) {
    if (err?.message === 'Stream not found') {
      return res.status(404).json({ error: 'Stream not found' });
    }
    res.status(500).json({ error: 'Failed to log failover report' });
  }
});

router.get('/live/channels/:id/sources', async (req, res) => {
  try {
    const channelId = Number(req.params.id);
    if (!Number.isInteger(channelId) || channelId <= 0) {
      return res.status(400).json({ error: 'Invalid channel ID' });
    }
    const info = await intelligentStreamMonitor.getPublicSourcesForChannel(channelId);
    res.json(info);
  } catch (err: any) {
    if (err?.message === 'Channel not found') {
      return res.status(404).json({ error: 'Channel not found' });
    }
    res.status(500).json({ error: 'Failed to load channel sources' });
  }
});

router.get('/live/channels/:id/playback', async (req, res) => {
  try {
    const channelId = Number(req.params.id);
    if (!Number.isInteger(channelId) || channelId <= 0) {
      return res.status(400).json({ error: 'Invalid channel ID' });
    }
    const info = await intelligentStreamMonitor.getPublicSourcesForChannel(channelId);
    const hasHealthyOrDegraded = info.sources.some(
      (s) => s.healthStatus === 'healthy' || s.healthStatus === 'degraded' || s.healthStatus === 'unknown'
    );
    res.json({
      ...info,
      allSourcesDown: info.sources.length > 0 && !hasHealthyOrDegraded,
    });
  } catch (err: any) {
    if (err?.message === 'Channel not found') {
      return res.status(404).json({ error: 'Channel not found' });
    }
    res.status(500).json({ error: 'Failed to load channel playback sources' });
  }
});

router.post('/live/sessions', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const channelId = Number(req.body?.channelId);
    if (!Number.isInteger(channelId) || channelId <= 0) {
      return res.status(400).json({ error: 'Valid channelId is required' });
    }
    const prefetchIds: number[] = Array.isArray(req.body?.prefetchChannelIds)
      ? req.body.prefetchChannelIds
          .map((id: unknown) => Number(id))
          .filter((id: number) => Number.isInteger(id) && id > 0 && id !== channelId)
          .slice(0, 3)
      : [];

    const info = await intelligentStreamMonitor.getPublicSourcesForChannel(channelId);
    const requestedStreamId = req.body?.streamId ? Number(req.body.streamId) : null;
    const currentStreamId =
      requestedStreamId && info.sources.some((s) => s.id === requestedStreamId)
        ? requestedStreamId
        : info.activeStreamId;

    const session = playbackSessionManager.createSession({
      channelId,
      currentStreamId,
      userId: req.currentUser?.id ?? null,
    });

    if (prefetchIds.length > 0) {
      setImmediate(() => {
        void intelligentStreamMonitor.prewarmChannels(prefetchIds).catch(() => {});
      });
    }

    res.status(201).json({
      sessionId: session.sessionId,
      channelId: info.channelId,
      channelName: info.channelName,
      activeStreamId: info.activeStreamId,
      preferredSource: info.preferredSource,
      fallbackSources: info.fallbackSources,
      sources: info.sources,
    });
  } catch (err: any) {
    if (err?.message === 'Channel not found') {
      return res.status(404).json({ error: 'Channel not found' });
    }
    res.status(500).json({ error: 'Failed to register live playback session' });
  }
});

router.post('/live/channels/prewarm', (req, res) => {
  const raw = Array.isArray(req.body?.channelIds) ? req.body.channelIds : [];
  const channelIds: number[] = raw
    .map((id: unknown) => Number(id))
    .filter((id: number) => Number.isInteger(id) && id > 0)
    .slice(0, 3);
  if (channelIds.length > 0) {
    setImmediate(() => {
      void intelligentStreamMonitor.prewarmChannels(channelIds).catch(() => {});
    });
  }
  res.status(202).json({ ok: true, queued: channelIds.length });
});

router.post('/live/sessions/:sessionId/heartbeat', async (req, res) => {
  const sessionId = String(req.params.sessionId || '').trim();
  const streamId = req.body?.streamId ? Number(req.body.streamId) : undefined;
  const ok = playbackSessionManager.heartbeat(sessionId, streamId);
  if (!ok) return res.status(404).json({ error: 'Live session not found' });
  const session = playbackSessionManager.getSession(sessionId);
  if (!session) return res.status(404).json({ error: 'Live session not found' });
  try {
    const info = await intelligentStreamMonitor.getPublicSourcesForChannel(session.channelId);
    res.json({ ok: true, ...info });
  } catch {
    res.json({ ok: true });
  }
});

router.delete('/live/sessions/:sessionId', (req, res) => {
  const sessionId = String(req.params.sessionId || '').trim();
  playbackSessionManager.removeSession(sessionId);
  res.json({ ok: true });
});

router.get('/live/sessions/:sessionId/events', async (req, res) => {
  const sessionId = String(req.params.sessionId || '').trim();
  const session = playbackSessionManager.getSession(sessionId);
  if (!session) {
    return res.status(404).json({ error: 'Live session not found' });
  }

  try {
    const info = await intelligentStreamMonitor.getPublicSourcesForChannel(session.channelId);
    const activeSource =
      info.sources.find((s) => s.id === info.activeStreamId) || info.sources[0] || null;
    const attached = playbackSessionManager.attachSseClient(sessionId, res, {
      type: 'session_state',
      channelId: info.channelId,
      activeStreamId: info.activeStreamId,
      activeSourceIndex: activeSource?.sourceIndex ?? null,
      activeDisplayName: activeSource?.displayName ?? null,
      sources: info.sources,
      timestamp: new Date().toISOString(),
    });
    if (!attached && !res.headersSent) {
      res.status(404).json({ error: 'Live session not found' });
    }
  } catch {
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to attach live event stream' });
    }
  }
});

router.get('/contents', async (req, res) => {
  try {
    const type = typeof req.query.type === 'string' ? req.query.type.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const language = typeof req.query.language === 'string' ? req.query.language.trim() : '';
    const featured = req.query.featured === 'true';
    const placement = typeof req.query.placement === 'string' ? req.query.placement.trim() : '';
    const search = normalizeSearchQuery(
      typeof req.query.search === 'string' ? req.query.search : req.query.q
    );
    const sort = typeof req.query.sort === 'string' ? req.query.sort.trim() : '';
    const rawPage = Number(req.query.page);
    const rawLimit = Number(req.query.limit);
    const hasPagination = Number.isFinite(rawLimit) && rawLimit > 0;
    const limit = hasPagination ? Math.min(200, Math.max(1, Math.floor(rawLimit))) : 0;
    const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;

    const cacheKey = `catalog:list:${type}:${category}:${language}:${featured}:${placement}:${sort}:${search.toLowerCase()}:${page}:${limit}`;
    const cached = appCache.get<unknown>(cacheKey);
    if (cached) return res.json(cached);

    const conditions = [eq(contents.isPublished, true)];
    if (type && type !== 'all') {
      conditions.push(eq(contents.contentType, type));
    }
    if (featured) {
      conditions.push(eq(contents.isFeatured, true));
    }

    const orderColumns =
      sort === 'trending'
        ? [desc(contents.viewCount), desc(contents.releaseYear), asc(contents.sortOrder)]
        : sort === 'newest'
        ? [
            desc(contents.releaseYear),
            desc(contents.viewCount),
            asc(contents.sortOrder),
            desc(contents.createdAt),
          ]
        : type === 'drama'
        ? [desc(contents.releaseYear), asc(contents.sortOrder), desc(contents.createdAt)]
        : [asc(contents.sortOrder), desc(contents.releaseYear), desc(contents.createdAt)];

    const [categories, rows] = await Promise.all([
      db
        .select()
        .from(contentCategories)
        .where(eq(contentCategories.isActive, true))
        .orderBy(asc(contentCategories.sortOrder), asc(contentCategories.id)),
      db
        .select()
        .from(contents)
        .where(and(...conditions))
        .orderBy(...orderColumns),
    ]);

    let hydrated = await hydrateContents(rows);

    if (category && category !== 'all') {
      hydrated = hydrated.filter((item) =>
        item.categories.some((c: any) => c.slug === category)
      );
    }
    if (language && language.toLowerCase() !== 'all') {
      hydrated = hydrated.filter(
        (item) => (item.language || '').toLowerCase() === language.toLowerCase()
      );
    }
    if (placement) {
      hydrated = sortByPlacementOrder(
        hydrated.filter((item) => item.placements.includes(placement)),
        placement
      );
    }
    if (search) {
      const scored = hydrated
        .map((item) => {
          const match = matchesSearchFields(search, item.title, [
            item.slug,
            item.synopsis,
            item.director,
            item.language,
            item.country,
            item.contentType,
            item.releaseYear,
            item.rating,
            item.tags || [],
            item.castList || [],
            ...(item.categories || []).flatMap((c: any) => [c?.name, c?.slug]),
          ]);
          return { item, score: match.score, matches: match.matches };
        })
        .filter((entry) => entry.matches)
        .sort((a, b) => b.score - a.score || b.item.viewCount - a.item.viewCount);

      hydrated = scored.map((entry) => entry.item);
    }

    const filteredCats = type
      ? categories.filter((c) => c.contentType === 'all' || c.contentType === type)
      : categories;

    const total = hydrated.length;
    const totalPages = hasPagination ? Math.max(1, Math.ceil(total / limit)) : 1;
    const safePage = Math.min(page, totalPages);
    const pagedItems = hasPagination
      ? hydrated.slice((safePage - 1) * limit, safePage * limit)
      : hydrated;

    const payload = {
      categories: filteredCats,
      items: pagedItems,
      total,
      ...(hasPagination
        ? { pagination: { page: safePage, limit, total, totalPages } }
        : {}),
    };
    appCache.set(cacheKey, payload, 30);
    res.json(payload);
  } catch (err) {
    console.error('/api/contents error:', err);
    res.status(500).json({ error: 'Failed to fetch content catalog' });
  }
});

router.get('/contents/:slug', async (req, res) => {
  try {
    const [item] = await db
      .select()
      .from(contents)
      .where(and(eq(contents.slug, req.params.slug), eq(contents.isPublished, true)));

    if (!item) return res.status(404).json({ error: 'Content not found' });

    db.update(contents)
      .set({ viewCount: sql`${contents.viewCount} + 1` })
      .where(eq(contents.id, item.id))
      .catch(() => {});

    const [hydratedItem] = await hydrateContents([item]);

    const seasonRows = await db
      .select()
      .from(seasons)
      .where(and(eq(seasons.contentId, item.id), eq(seasons.isPublished, true)))
      .orderBy(asc(seasons.seasonNumber));

    const episodeRows = await db
      .select()
      .from(episodes)
      .where(and(eq(episodes.contentId, item.id), eq(episodes.isPublished, true)))
      .orderBy(asc(episodes.episodeNumber));

    const seasonsWithEpisodes = seasonRows.map((s) => ({
      ...s,
      episodes: episodeRows.filter((e) => e.seasonId === s.id),
    }));

    const relatedRows = await db
      .select()
      .from(contents)
      .where(
        and(
          eq(contents.contentType, item.contentType),
          eq(contents.isPublished, true),
          sql`${contents.id} != ${item.id}`
        )
      )
      .orderBy(desc(contents.isFeatured), desc(contents.viewCount))
      .limit(10);

    const related = await hydrateContents(relatedRows);

    res.json({
      content: hydratedItem,
      seasons: seasonsWithEpisodes,
      related,
    });
  } catch (err) {
    console.error('/api/contents/:slug error:', err);
    res.status(500).json({ error: 'Failed to load content details' });
  }
});

router.get('/search', async (req, res) => {
  try {
    const q = normalizeSearchQuery(
      typeof req.query.q === 'string' ? req.query.q : req.query.search
    );
    const typeFilter = typeof req.query.type === 'string' ? req.query.type.trim().toLowerCase() : 'all';
    const rawPage = Number(req.query.page);
    const rawLimit = Number(req.query.limit);
    const hasPagination = Number.isFinite(rawLimit) && rawLimit > 0;
    const limit = hasPagination ? Math.min(200, Math.max(1, Math.floor(rawLimit))) : 0;
    const page = Number.isFinite(rawPage) && rawPage > 0 ? Math.floor(rawPage) : 1;

    if (!q) {
      return res.json({
        query: '',
        channels: [],
        movies: [],
        drama: [],
        series: [],
        sports: [],
        total: 0,
        ...(hasPagination ? { pagination: { page: 1, limit, total: 0, totalPages: 1 } } : {}),
      });
    }

    const tokens = tokenizeSearchQuery(q);
    const tokenPatterns = tokens.map((tok) => `%${escapeLikePattern(tok)}%`);

    // 1. Query matching categories & episodes via DB ILIKE for relational matching
    const [matchedChannelCats, matchedContentCats, matchedEpisodes] = await Promise.all([
      db
        .select({ id: channelCategories.id })
        .from(channelCategories)
        .where(
          and(
            eq(channelCategories.isActive, true),
            or(
              ...tokenPatterns.flatMap((pat) => [
                ilike(channelCategories.name, pat),
                ilike(channelCategories.slug, pat),
              ])
            )
          )
        ),
      db
        .select({ id: contentCategories.id })
        .from(contentCategories)
        .where(
          and(
            eq(contentCategories.isActive, true),
            or(
              ...tokenPatterns.flatMap((pat) => [
                ilike(contentCategories.name, pat),
                ilike(contentCategories.slug, pat),
              ])
            )
          )
        ),
      db
        .select({ contentId: episodes.contentId, title: episodes.title })
        .from(episodes)
        .where(
          and(
            eq(episodes.isPublished, true),
            or(
              ...tokenPatterns.flatMap((pat) => [
                ilike(episodes.title, pat),
                ilike(episodes.synopsis, pat),
              ])
            )
          )
        ),
    ]);

    const chCatIds = matchedChannelCats.map((c) => c.id);
    const coCatIds = matchedContentCats.map((c) => c.id);
    const episodeTitlesByContentId = new Map<number, string[]>();
    for (const ep of matchedEpisodes) {
      const list = episodeTitlesByContentId.get(ep.contentId) || [];
      list.push(ep.title);
      episodeTitlesByContentId.set(ep.contentId, list);
    }

    const [catChAssigns, catCoAssigns] = await Promise.all([
      chCatIds.length
        ? db
            .select({ channelId: channelCategoryAssignments.channelId })
            .from(channelCategoryAssignments)
            .where(inArray(channelCategoryAssignments.categoryId, chCatIds))
        : Promise.resolve([]),
      coCatIds.length
        ? db
            .select({ contentId: contentCategoryAssignments.contentId })
            .from(contentCategoryAssignments)
            .where(inArray(contentCategoryAssignments.categoryId, coCatIds))
        : Promise.resolve([]),
    ]);

    // 2. Match numeric channelNumber / releaseYear & JSONB tags / cast safely across Postgres & inMemoryDb
    const [publishedChannelMeta, publishedContentMeta] = await Promise.all([
      db
        .select({
          id: channels.id,
          channelNumber: channels.channelNumber,
        })
        .from(channels)
        .where(eq(channels.isPublished, true)),
      db
        .select({
          id: contents.id,
          tags: contents.tags,
          castList: contents.castList,
          releaseYear: contents.releaseYear,
        })
        .from(contents)
        .where(eq(contents.isPublished, true)),
    ]);

    const numericMatchedChannelIds = publishedChannelMeta
      .filter((ch) => tokens.some((tok) => String(ch.channelNumber).includes(tok)))
      .map((ch) => ch.id);

    const extraMatchedChannelIds = Array.from(
      new Set([
        ...catChAssigns.map((a) => a.channelId),
        ...numericMatchedChannelIds,
      ])
    );

    const jsonMatchedContentIds = publishedContentMeta
      .filter((co) => {
        const metaText = [
          ...(Array.isArray(co.tags) ? co.tags : []),
          ...(Array.isArray(co.castList) ? co.castList : []),
          String(co.releaseYear || ''),
        ]
          .join(' ')
          .toLowerCase();
        return tokens.some((tok) => metaText.includes(tok));
      })
      .map((co) => co.id);

    const extraMatchedContentIds = Array.from(
      new Set([
        ...catCoAssigns.map((a) => a.contentId),
        ...Array.from(episodeTitlesByContentId.keys()),
        ...jsonMatchedContentIds,
      ])
    );

    // 3. Candidate DB ILIKE queries on channels & contents
    const [candidateChannels, candidateContents] = await Promise.all([
      db
        .select()
        .from(channels)
        .where(
          and(
            eq(channels.isPublished, true),
            or(
              ...tokenPatterns.flatMap((pat) => [
                ilike(channels.name, pat),
                ilike(channels.slug, pat),
                ilike(channels.description, pat),
                ilike(channels.language, pat),
                ilike(channels.country, pat),
              ]),
              ...(extraMatchedChannelIds.length > 0
                ? [inArray(channels.id, extraMatchedChannelIds)]
                : [])
            )
          )
        )
        .orderBy(asc(channels.sortOrder), asc(channels.channelNumber)),
      db
        .select()
        .from(contents)
        .where(
          and(
            eq(contents.isPublished, true),
            or(
              ...tokenPatterns.flatMap((pat) => [
                ilike(contents.title, pat),
                ilike(contents.slug, pat),
                ilike(contents.synopsis, pat),
                ilike(contents.director, pat),
                ilike(contents.language, pat),
                ilike(contents.country, pat),
                ilike(contents.contentType, pat),
              ]),
              ...(extraMatchedContentIds.length > 0
                ? [inArray(contents.id, extraMatchedContentIds)]
                : [])
            )
          )
        )
        .orderBy(desc(contents.viewCount)),
    ]);

    const [hydratedChannels, hydratedContents] = await Promise.all([
      hydrateChannels(candidateChannels),
      hydrateContents(candidateContents),
    ]);

    // 4. Verify full/multi-word token match & rank by relevance
    const scoredChannels = hydratedChannels
      .map((ch) => {
        const match = matchesSearchFields(q, ch.name, [
          ch.slug,
          ch.description,
          ch.language,
          ch.country,
          ch.channelNumber,
          ...(ch.categories || []).flatMap((c: any) => [c?.name, c?.slug]),
          ...(ch.streams || []).map((s: any) => s?.label),
        ]);
        return { item: ch, ...match };
      })
      .filter((entry) => entry.matches)
      .sort((a, b) => b.score - a.score || a.item.sortOrder - b.item.sortOrder)
      .map((entry) => entry.item);

    const scoredContents = hydratedContents
      .map((item) => {
        const match = matchesSearchFields(q, item.title, [
          item.slug,
          item.synopsis,
          item.director,
          item.language,
          item.country,
          item.contentType,
          item.releaseYear,
          item.rating,
          item.tags || [],
          item.castList || [],
          ...(item.categories || []).flatMap((c: any) => [c?.name, c?.slug]),
          ...(episodeTitlesByContentId.get(item.id) || []),
        ]);
        return { item, ...match };
      })
      .filter((entry) => entry.matches)
      .sort((a, b) => b.score - a.score || b.item.viewCount - a.item.viewCount)
      .map((entry) => entry.item);

    const filteredChannels =
      typeFilter === 'all' || typeFilter === 'channels' ? scoredChannels : [];
    const moviesAll =
      typeFilter === 'all' || typeFilter === 'movies' || typeFilter === 'movie'
        ? scoredContents.filter((c) => c.contentType === 'movie')
        : [];
    const dramaAll =
      typeFilter === 'all' || typeFilter === 'drama'
        ? scoredContents.filter((c) => c.contentType === 'drama')
        : [];
    const seriesAll =
      typeFilter === 'all' || typeFilter === 'series'
        ? scoredContents.filter((c) => c.contentType === 'series')
        : [];
    const sportsAll =
      typeFilter === 'all' || typeFilter === 'sports'
        ? scoredContents.filter((c) => c.contentType === 'sports')
        : [];

    if (!hasPagination) {
      const total =
        filteredChannels.length +
        moviesAll.length +
        dramaAll.length +
        seriesAll.length +
        sportsAll.length;
      return res.json({
        query: q,
        channels: filteredChannels,
        movies: moviesAll,
        drama: dramaAll,
        series: seriesAll,
        sports: sportsAll,
        total,
      });
    }

    const unified = [
      ...filteredChannels.map((item) => ({ kind: 'channel' as const, item })),
      ...moviesAll.map((item) => ({ kind: 'movie' as const, item })),
      ...dramaAll.map((item) => ({ kind: 'drama' as const, item })),
      ...seriesAll.map((item) => ({ kind: 'series' as const, item })),
      ...sportsAll.map((item) => ({ kind: 'sports' as const, item })),
    ];

    const total = unified.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const sliced = unified.slice((safePage - 1) * limit, safePage * limit);

    return res.json({
      query: q,
      channels: sliced.filter((x) => x.kind === 'channel').map((x) => x.item),
      movies: sliced.filter((x) => x.kind === 'movie').map((x) => x.item),
      drama: sliced.filter((x) => x.kind === 'drama').map((x) => x.item),
      series: sliced.filter((x) => x.kind === 'series').map((x) => x.item),
      sports: sliced.filter((x) => x.kind === 'sports').map((x) => x.item),
      total,
      pagination: { page: safePage, limit, total, totalPages },
    });
  } catch (err) {
    console.error('/api/search error:', err);
    res.status(500).json({ error: 'Search failed' });
  }
});

router.get('/packages', async (_req, res) => {
  try {
    const cached = appCache.get<unknown>('packages:active');
    if (cached) return res.json(cached);

    const rows = await db
      .select()
      .from(packages)
      .where(eq(packages.isActive, true))
      .orderBy(asc(packages.sortOrder));

    const payload = { packages: rows };
    appCache.set('packages:active', payload, 30);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load subscription packages' });
  }
});

router.get('/navigation', async (_req, res) => {
  try {
    const cached = appCache.get<unknown>('navigation:public');
    if (cached) return res.json(cached);

    const rows = await db
      .select()
      .from(navigationItems)
      .where(eq(navigationItems.isVisible, true))
      .orderBy(asc(navigationItems.sortOrder), asc(navigationItems.id));

    const payload = {
      header: rows.filter((r) => r.location === 'header'),
      footer: rows.filter((r) => r.location === 'footer'),
      footerMembership: rows.filter((r) => r.location === 'footer_membership'),
      all: rows,
    };
    appCache.set('navigation:public', payload, 30);
    res.json(payload);
  } catch (err) {
    console.error('/api/navigation error:', err);
    res.status(500).json({ error: 'Failed to load navigation menu' });
  }
});

router.get('/pages', async (_req, res) => {
  try {
    const cached = appCache.get<unknown>('pages:public');
    if (cached) return res.json(cached);

    const rows = await db
      .select()
      .from(sitePages)
      .where(eq(sitePages.isPublished, true))
      .orderBy(asc(sitePages.sortOrder), asc(sitePages.id));

    const payload = { pages: rows };
    appCache.set('pages:public', payload, 30);
    res.json(payload);
  } catch (err) {
    console.error('/api/pages error:', err);
    res.status(500).json({ error: 'Failed to load pages' });
  }
});

router.get('/pages/:slug', async (req, res) => {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const [page] = await db
      .select()
      .from(sitePages)
      .where(and(or(eq(sitePages.slug, slug), eq(sitePages.pageKey, slug)), eq(sitePages.isPublished, true)));

    if (!page) {
      return res.status(404).json({ error: 'Page not found' });
    }
    res.json({ page });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load page' });
  }
});

router.get('/settings/public', async (_req, res) => {
  try {
    const cached = appCache.get<unknown>('settings:public');
    if (cached) return res.json(cached);

    const rows = await db.select().from(systemSettings);
    const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
    const payload = {
      platformName: map.platform_name === 'VeloStream' ? 'VEXORA' : map.platform_name || 'VEXORA',
      supportEmail: map.support_email || 'support@velostream.tv',
      maintenanceMode: map.maintenance_mode === 'true',
      logoUrl: map.logo_url || '/assets/aistudio/vexora_logo_transparent.png',
      faviconUrl: map.favicon_url || '/assets/aistudio/vexora_favicon_transparent.png',
      footerTagline:
        map.footer_tagline ||
        'Commercial OTT cinema, serialized drama, and live IPTV broadcasting with multi-CDN HLS failover.',
      contactPhone: map.contact_phone || '',
      contactAddress: map.contact_address || '',
      seoTitle: map.seo_title || 'VEXORA — OTT & Live IPTV Streaming',
      seoDescription:
        map.seo_description ||
        'Stream Live TV channels with automatic HLS failover, movies, drama, web series, and live sports in adaptive HD and 4K.',
      socialLinks: {
        facebook: map.social_facebook || '',
        youtube: map.social_youtube || '',
        instagram: map.social_instagram || '',
        x: map.social_x || '',
      },
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
      smtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
    };
    appCache.set('settings:public', payload, 30);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load platform settings' });
  }
});

router.get('/ads', async (req, res) => {
  try {
    const placement = typeof req.query.placement === 'string' ? req.query.placement : '';
    const rows = await db
      .select()
      .from(advertisements)
      .where(eq(advertisements.isActive, true))
      .orderBy(asc(advertisements.priority), desc(advertisements.createdAt));

    const filtered = placement ? rows.filter((a) => a.placement === placement) : rows;
    res.json({ advertisements: filtered });
  } catch {
    res.status(500).json({ error: 'Failed to load advertisements' });
  }
});

router.get('/test-hls/invalid-html', (_req, res) => {
  res.status(200).type('text/html').send('<html><body><h1>200 OK but not HLS</h1></body></html>');
});

function rewriteHlsPlaylist(body: string, baseUrl: string): string {
  const proxyOf = (target: string) => {
    try {
      const resolved = new URL(target, baseUrl).toString();
      return `/api/media-proxy?url=${encodeURIComponent(resolved)}`;
    } catch {
      return target;
    }
  };
  return body
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        return line.replace(/URI="([^"]+)"/g, (_m, uri) => `URI="${proxyOf(uri)}"`);
      }
      return proxyOf(trimmed);
    })
    .join('\n');
}

router.all('/media-proxy', async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
  if (!rawUrl) {
    return res.status(400).json({ error: 'Missing url parameter' });
  }

  let parsed: URL;
  try {
    parsed = new URL(encodeURI(decodeURI(rawUrl)));
  } catch {
    return res.status(400).json({ error: 'Invalid media URL' });
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return res.status(400).json({ error: 'Unsupported protocol' });
  }

  const targetPort = parsed.port ? Number(parsed.port) : parsed.protocol === 'https:' ? 443 : 80;
  try {
    await universalHlsService.validator.validateNetworkPolicy(parsed.hostname, targetPort);
  } catch (err: any) {
    const code = err instanceof SourceValidationError ? err.statusCode : 403;
    return res.status(code).json({ error: err?.message || 'Target host is not permitted' });
  }

  const controller = new AbortController();
  const connectTimer = setTimeout(() => controller.abort(), 5000);
  res.on('close', () => {
    clearTimeout(connectTimer);
    if (!res.writableEnded) controller.abort();
  });

  try {
    const forwardHeaders: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      Accept: '*/*',
    };
    if (typeof req.headers.range === 'string') {
      forwardHeaders.Range = req.headers.range;
    }

    const upstream = await fetch(parsed.toString(), {
      method: req.method,
      headers: forwardHeaders,
      signal: controller.signal,
      redirect: 'follow',
    });
    clearTimeout(connectTimer);

    const contentType = upstream.headers.get('content-type') || '';
    const isHlsPlaylist =
      /\.m3u8(\?|$)/i.test(parsed.pathname) ||
      contentType.toLowerCase().includes('mpegurl') ||
      contentType.toLowerCase().includes('m3u8');

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');

    if (isHlsPlaylist && req.method === 'GET' && upstream.ok) {
      const playlistText = await upstream.text();
      if (playlistText.trimStart().startsWith('#EXTM3U')) {
        res.status(200);
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        return res.send(rewriteHlsPlaylist(playlistText, upstream.url || parsed.toString()));
      }
      res.status(upstream.status);
      if (contentType) res.setHeader('Content-Type', contentType);
      return res.send(playlistText);
    }

    res.status(upstream.status);
    const passthroughHeaders = [
      'content-type',
      'content-length',
      'content-range',
      'accept-ranges',
      'last-modified',
      'etag',
    ];
    for (const h of passthroughHeaders) {
      const val = upstream.headers.get(h);
      if (val) res.setHeader(h, val);
    }
    if (!res.getHeader('Accept-Ranges')) {
      res.setHeader('Accept-Ranges', 'bytes');
    }
    if (!res.getHeader('Content-Type') && /\.(mp4|m4v)(\?|$)/i.test(parsed.pathname)) {
      res.setHeader('Content-Type', 'video/mp4');
    }

    if (req.method === 'HEAD' || !upstream.body) {
      return res.end();
    }

    const nodeStream = Readable.fromWeb(upstream.body as any);
    nodeStream.on('error', () => {
      if (!res.writableEnded) res.end();
    });
    nodeStream.pipe(res);
  } catch (err: any) {
    clearTimeout(connectTimer);
    if (!res.headersSent) {
      res.status(502).json({
        error: err?.name === 'AbortError' ? 'Upstream stream connection timed out' : 'Upstream stream unreachable',
      });
    }
  }
});

export default router;
