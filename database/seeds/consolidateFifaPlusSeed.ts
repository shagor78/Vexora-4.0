import { and, eq, ilike, inArray, or } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  channelCategories,
  channelCategoryAssignments,
  channelPlacements,
  channels,
  channelStreams,
  favorites,
  heroSliderItems,
  homepageSectionItems,
  streamFailoverEvents,
  streamHealthLogs,
  systemSettings,
  watchHistory,
} from '../schema/index.ts';

const MARKER_KEY = 'consolidate_fifa_plus_v1';

const CANONICAL_FIFA_PLUS_STREAMS: Array<{
  url: string;
  label: string;
  healthStatus: 'healthy' | 'degraded' | 'unknown';
  healthScore: number;
  responseTimeMs: number | null;
}> = [
  {
    url: 'https://d2w9q46ikgrcwx.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-of5cbk3sav3w5/v1/sysdata_s_p_a_fifa_7/samsungheadend_us/latest/main/hls/playlist.m3u8',
    label: 'FIFA+ USA (Cloudfront)',
    healthStatus: 'healthy',
    healthScore: 95,
    responseTimeMs: 860,
  },
  {
    url: 'https://95cedebd.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/Vml6aW9fRklGQVBsdXNFbmdsaXNoX0hMUw/playlist.m3u8',
    label: 'FIFA+ English (Vizio)',
    healthStatus: 'healthy',
    healthScore: 88,
    responseTimeMs: 1800,
  },
  {
    url: 'https://a62dad94.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWV1X0ZJRkFQbHVzRW5nbGlzaF9ITFM/playlist.m3u8',
    label: 'FIFA+ English (Rakuten)',
    healthStatus: 'healthy',
    healthScore: 87,
    responseTimeMs: 2100,
  },
  {
    url: 'https://6c849fb3.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/TEctbXhfRklGQVBsdXNTcGFuaXNoLTFfSExT/playlist.m3u8',
    label: 'FIFA+ Argentina',
    healthStatus: 'healthy',
    healthScore: 85,
    responseTimeMs: 2200,
  },
  {
    url: 'https://37b4c228.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWZyX0ZJRkFQbHVzRnJlbmNoX0hMUw/playlist.m3u8',
    label: 'FIFA+ France',
    healthStatus: 'healthy',
    healthScore: 84,
    responseTimeMs: 2400,
  },
  {
    url: 'https://4397879b.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWRlX0ZJRkFQbHVzR2VybWFuX0hMUw/playlist.m3u8',
    label: 'FIFA+ Germany',
    healthStatus: 'healthy',
    healthScore: 83,
    responseTimeMs: 2400,
  },
  {
    url: 'https://e3be9ac5.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/TEctYnJfRklGQVBsdXNQb3J0dWd1ZXNlX0hMUw/playlist.m3u8',
    label: 'FIFA+ Brazil',
    healthStatus: 'healthy',
    healthScore: 82,
    responseTimeMs: 2500,
  },
  {
    url: 'https://d63fabad.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWVzX0ZJRkFQbHVzU3BhbmlzaF9ITFM/playlist.m3u8',
    label: 'FIFA+ Spain',
    healthStatus: 'healthy',
    healthScore: 81,
    responseTimeMs: 2600,
  },
  {
    url: 'https://cffda8ff.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/U2Ftc3VuZy1nYl9GSUZBUGx1c3dvbWVuX0hMUw/playlist.m3u8',
    label: 'FIFA+ Women',
    healthStatus: 'healthy',
    healthScore: 80,
    responseTimeMs: 2700,
  },
  {
    url: 'https://5d95f7d7.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWl0X0ZJRkFQbHVzSXRhbGlhbl9ITFM/playlist.m3u8',
    label: 'FIFA+ Italy',
    healthStatus: 'unknown',
    healthScore: 70,
    responseTimeMs: null,
  },
  {
    url: 'https://37b4c228.wurl.com/manifest/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWZyX0ZJRkFQbHVzRnJlbmNoX0hMUw/6f5437c5-e015-4754-8476-c8c6d27d3a55/1.m3u8',
    label: 'FIFA+ French Backup',
    healthStatus: 'unknown',
    healthScore: 68,
    responseTimeMs: null,
  },
  {
    url: 'https://d2w9q46ikgrcwx.cloudfront.net/v1/sysdata_s_p_a_fifa_7/samsungheadend_us/V00000002/0/HLS/playlist_3000k_20260604T024843.m3u8',
    label: 'FIFA+ Cloudfront Backup',
    healthStatus: 'unknown',
    healthScore: 66,
    responseTimeMs: null,
  },
  {
    url: 'https://jmp2.uk/plu-660c29b5aec9680008f5b4a4.m3u8',
    label: 'FIFA+ Pluto UK',
    healthStatus: 'unknown',
    healthScore: 65,
    responseTimeMs: null,
  },
];

const DUPLICATE_FIFA_PLUS_SLUGS = new Set([
  'fifa-argentina',
  'fifa-usa',
  'fifa-english',
  'fifa-french',
  'fifa-france',
  'fifa-germany',
  'fifa-italy',
  'fifa-brazil',
  'fifa-spain',
  'fifa-women',
]);

function isFifaPlusVariant(ch: { name: string; slug: string }): boolean {
  if (ch.slug === 'fifa-plus') return true;
  if (DUPLICATE_FIFA_PLUS_SLUGS.has(ch.slug)) return true;
  return /^fifa\s*\+/i.test(ch.name.trim());
}

export async function syncConsolidateFifaPlusOnce(): Promise<void> {
  const [marker] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, MARKER_KEY));
  if (marker?.value === 'true') return;

  const candidates = await db
    .select()
    .from(channels)
    .where(or(ilike(channels.name, 'fifa+%'), eq(channels.slug, 'fifa-plus')));

  const allCats = await db.select().from(channelCategories);
  const catIdBySlug = new Map(allCats.map((c) => [c.slug, c.id]));

  let primary = candidates.find((c) => c.slug === 'fifa-plus');
  if (!primary) {
    const [bySlug] = await db.select().from(channels).where(eq(channels.slug, 'fifa-plus'));
    primary = bySlug;
  }

  if (!primary) {
    const [created] = await db
      .insert(channels)
      .values({
        name: 'FIFA+',
        slug: 'fifa-plus',
        channelNumber: 261,
        logoUrl: '/assets/channel-logos/fifa-plus.png',
        description: 'FIFA+ official football channel with global, regional & multi-language live feeds.',
        country: 'International',
        language: 'English',
        isFeatured: true,
        isPublished: true,
        showOnHomepage: true,
        showOnLiveTv: true,
        sortOrder: 261,
        placements: ['homepage_live', 'sports_bar'],
        currentHealthStatus: 'healthy',
        lastCheckedAt: new Date(),
      })
      .returning();
    primary = created;
  }

  // Also grab any channel matching DUPLICATE_FIFA_PLUS_SLUGS in case name was edited
  const slugMatched = await db
    .select()
    .from(channels)
    .where(inArray(channels.slug, Array.from(DUPLICATE_FIFA_PLUS_SLUGS)));

  const uniqueChannelsById = new Map<number, typeof channels.$inferSelect>();
  for (const ch of [...candidates, ...slugMatched]) {
    if (isFifaPlusVariant(ch) && ch.id !== primary.id) {
      uniqueChannelsById.set(ch.id, ch);
    }
  }
  const duplicates = Array.from(uniqueChannelsById.values());
  const allFifaIds = [primary.id, ...duplicates.map((d) => d.id)];

  const allExistingStreams = await db
    .select()
    .from(channelStreams)
    .where(inArray(channelStreams.channelId, allFifaIds));

  // Build deduplicated ordered stream list: canonical ordered feeds first, then any extra DB URLs
  const byUrl = new Map<
    string,
    {
      url: string;
      label: string;
      healthStatus: string;
      healthScore: number;
      responseTimeMs: number | null;
      existingId?: number;
    }
  >();

  for (const item of CANONICAL_FIFA_PLUS_STREAMS) {
    byUrl.set(item.url, { ...item });
  }

  // Match existing DB streams on primary first, then duplicates, preserving any custom URLs
  const existingByUrlOnPrimary = new Map<string, typeof channelStreams.$inferSelect>();
  for (const st of allExistingStreams) {
    const cleanUrl = st.streamUrl.trim();
    if (!cleanUrl) continue;
    if (st.channelId === primary.id && !existingByUrlOnPrimary.has(cleanUrl)) {
      existingByUrlOnPrimary.set(cleanUrl, st);
    }
    if (!byUrl.has(cleanUrl)) {
      const sourceCh = duplicates.find((d) => d.id === st.channelId) || primary;
      byUrl.set(cleanUrl, {
        url: cleanUrl,
        label: st.label && st.label !== 'Source 1' ? st.label : sourceCh.name || 'FIFA+ Feed',
        healthStatus: st.healthStatus || 'unknown',
        healthScore: typeof st.healthScore === 'number' ? st.healthScore : 75,
        responseTimeMs: st.responseTimeMs ?? null,
      });
    }
  }

  const orderedStreams = Array.from(byUrl.values());
  const keptStreamIds: number[] = [];

  for (let i = 0; i < orderedStreams.length; i += 1) {
    const entry = orderedStreams[i];
    const priority = i + 1;
    const existingPrimaryRow = existingByUrlOnPrimary.get(entry.url);

    if (existingPrimaryRow) {
      await db
        .update(channelStreams)
        .set({
          label: entry.label,
          priority,
          configuredOrder: priority,
          dynamicPriority: priority,
          isActive: true,
          healthStatus: entry.healthStatus,
          healthScore: entry.healthScore,
          responseTimeMs: entry.responseTimeMs ?? existingPrimaryRow.responseTimeMs,
          updatedAt: new Date(),
        })
        .where(eq(channelStreams.id, existingPrimaryRow.id));
      keptStreamIds.push(existingPrimaryRow.id);
    } else {
      const [inserted] = await db
        .insert(channelStreams)
        .values({
          channelId: primary.id,
          label: entry.label,
          streamUrl: entry.url,
          priority,
          configuredOrder: priority,
          dynamicPriority: priority,
          isActive: true,
          healthStatus: entry.healthStatus,
          healthScore: entry.healthScore,
          responseTimeMs: entry.responseTimeMs,
          lastCheckedAt: new Date(),
        })
        .returning();
      keptStreamIds.push(inserted.id);
    }
  }

  const primaryStreamId = keptStreamIds[0] ?? null;

  // Update primary FIFA+ metadata, placements, categories, and activeStreamId
  const mergedPlacements = Array.from(
    new Set([...(primary.placements || []), 'homepage_live', 'sports_bar'])
  );
  await db
    .update(channels)
    .set({
      name: 'FIFA+',
      description:
        'FIFA+ official live football channel — all global, regional, English, Spanish, French, German, Italian, Portuguese & Women feeds in one place.',
      logoUrl: primary.logoUrl || '/assets/channel-logos/fifa-plus.png',
      isPublished: true,
      showOnLiveTv: true,
      placements: mergedPlacements,
      activeStreamId: primaryStreamId,
      currentHealthStatus: 'healthy',
      lastCheckedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(channels.id, primary.id));

  for (const catSlug of ['sports-channels', 'football-channels', 'english-channels']) {
    const cid = catIdBySlug.get(catSlug);
    if (cid) {
      await db
        .insert(channelCategoryAssignments)
        .values({ channelId: primary.id, categoryId: cid })
        .onConflictDoNothing();
    }
  }
  for (let pIdx = 0; pIdx < mergedPlacements.length; pIdx += 1) {
    await db
      .insert(channelPlacements)
      .values({
        channelId: primary.id,
        placementKey: mergedPlacements[pIdx],
        sortOrder: pIdx + 1,
      })
      .onConflictDoNothing();
  }

  // Reassign any foreign-key references & remove duplicate FIFA+ channels cleanly
  if (duplicates.length > 0) {
    const dupIds = duplicates.map((d) => d.id);

    await db
      .update(heroSliderItems)
      .set({ channelId: primary.id })
      .where(inArray(heroSliderItems.channelId, dupIds));

    await db
      .update(homepageSectionItems)
      .set({ channelId: primary.id })
      .where(inArray(homepageSectionItems.channelId, dupIds));

    await db
      .update(watchHistory)
      .set({ channelId: primary.id })
      .where(inArray(watchHistory.channelId, dupIds));

    // Safely migrate favorites without hitting unique user+channel conflicts
    const dupFavs = await db
      .select()
      .from(favorites)
      .where(inArray(favorites.channelId, dupIds));
    for (const fav of dupFavs) {
      const [already] = await db
        .select()
        .from(favorites)
        .where(and(eq(favorites.userId, fav.userId), eq(favorites.channelId, primary.id)));
      if (!already) {
        await db
          .update(favorites)
          .set({ channelId: primary.id })
          .where(eq(favorites.id, fav.id));
      } else {
        await db.delete(favorites).where(eq(favorites.id, fav.id));
      }
    }

    await db.delete(streamFailoverEvents).where(inArray(streamFailoverEvents.channelId, dupIds));
    await db.delete(streamHealthLogs).where(inArray(streamHealthLogs.channelId, dupIds));
    await db.delete(channelCategoryAssignments).where(inArray(channelCategoryAssignments.channelId, dupIds));
    await db.delete(channelPlacements).where(inArray(channelPlacements.channelId, dupIds));
    await db.delete(channelStreams).where(inArray(channelStreams.channelId, dupIds));
    await db.delete(channels).where(inArray(channels.id, dupIds));
  }

  await db
    .insert(systemSettings)
    .values({
      key: MARKER_KEY,
      value: 'true',
      category: 'system',
      description: 'Consolidated all duplicate FIFA+ regional/language channels into single FIFA+ channel',
    })
    .onConflictDoUpdate({
      target: systemSettings.key,
      set: { value: 'true', updatedAt: new Date() },
    });

  console.log(
    `[Seed] Consolidated FIFA+ into single channel (id=${primary.id}, streams=${orderedStreams.length}, removed=${duplicates.length}).`
  );
}
