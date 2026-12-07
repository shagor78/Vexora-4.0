import { asc, eq } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  channelCategories,
  channelCategoryAssignments,
  channelPlacements,
  channels,
  channelStreams,
  systemSettings,
} from '../schema/index.ts';

const MARKER_KEY = 'important_channels_priority_seed_v1';

function makeBadgeLogo(shortName: string, bg: string, accent: string, subtitle?: string): string {
  const subSvg = subtitle
    ? `<text x="120" y="168" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="18" letter-spacing="2" fill="#0F172A">${subtitle}</text>`
    : '';
  const rectY = subtitle ? 52 : 64;
  const textY = subtitle ? 120 : 134;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" fill="#FFFFFF"/><rect x="24" y="${rectY}" width="192" height="106" rx="18" fill="${bg}"/><text x="120" y="${textY}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="38" letter-spacing="1" fill="${accent}">${shortName}</text>${subSvg}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

interface PriorityChannelGroup {
  slug: string;
  name: string;
  urls: string[];
  createIfMissing?: {
    country: string;
    language: string;
    description: string;
    logoUrl: string;
    categories: string[];
    placements: string[];
  };
}

// Complete ordered list matching every channel & link provided by user (first URL = Priority 1)
export const IMPORTANT_CHANNEL_FEED_GROUPS: PriorityChannelGroup[] = [
  {
    slug: 'e24',
    name: 'E24',
    urls: ['https://tvsen3.aynaott.com/JY82LVuW/index.m3u8'],
    createIfMissing: {
      country: 'India',
      language: 'Hindi',
      description: 'E24 — Bollywood entertainment, music & celebrity news channel.',
      logoUrl: makeBadgeLogo('E24', '#DB2777', '#FFFFFF', 'ENTERTAINMENT'),
      categories: ['hindi-channels', 'music-channels', 'entertainment'],
      placements: ['live_tv'],
    },
  },
  {
    slug: 'news24-bd',
    name: 'News24 BD',
    urls: [
      'https://tvsen3.aynaott.com/vwTFsrz8/index.m3u8',
      'https://tvsen3.aynaott.com/7WD8LUYn/index.m3u8',
    ],
  },
  {
    slug: 'channel-i',
    name: 'Channel I',
    urls: [
      'https://tvsen3.aynaott.com/qUud8Nxs/index.m3u8',
      'https://tvsen3.aynaott.com/YtUkTR9c6vsp/index.m3u8',
    ],
  },
  {
    slug: 'zee-tv-hd',
    name: 'Zee TV HD',
    urls: ['https://tvsen3.aynaott.com/kUdWS6pD/index.m3u8'],
  },
  {
    slug: 'sony-sports-ten-3-hindi',
    name: 'Sony Sports Ten 3 Hindi',
    urls: ['https://tvsen3.aynaott.com/uzRzzgH2/index.m3u8'],
  },
  {
    slug: 'cnn',
    name: 'CNN',
    urls: ['https://tvsen3.aynaott.com/Be5za9vx/index.m3u8'],
  },
  {
    slug: 'ntv-bangla',
    name: 'NTV Bangla',
    urls: [
      'https://tvsen3.aynaott.com/xV4jEKf3D9zc/index.m3u8',
      'https://tvsen3.aynaott.com/SyQuXz8sC3TB/index.m3u8',
    ],
  },
  {
    slug: 'atn-bangla',
    name: 'ATN Bangla',
    urls: ['https://tvsen3.aynaott.com/P3y2URgG7LDe/index.m3u8'],
  },
  {
    slug: 'banglavision',
    name: 'Banglavision',
    urls: ['https://tvsen3.aynaott.com/tgUzpPc9r6xw/index.m3u8'],
  },
  {
    slug: 'ekushey-tv',
    name: 'Ekushey TV',
    urls: ['https://tvsen3.aynaott.com/SyQuXz8sC3TB/index.m3u8'],
  },
  {
    slug: 'akash-bangla-tv',
    name: 'Akash Bangla TV',
    urls: ['https://tvsen3.aynaott.com/Wm9Lv2RjZGT6/index.m3u8'],
  },
  {
    slug: 'al-jazeera-news',
    name: 'Al Jazeera News',
    urls: [
      'https://tvsen3.aynaott.com/WVKG4Pkx/index.m3u8',
      'https://tvsen3.aynaott.com/wuCNAA2w/index.m3u8',
    ],
  },
  {
    slug: 'desh-tv',
    name: 'Desh TV',
    urls: ['https://tvsen3.aynaott.com/4UzmDxPY/index.m3u8'],
  },
  {
    slug: 'boishakhi-tv',
    name: 'Boishakhi TV',
    urls: ['https://tvsen3.aynaott.com/h3VvnFcC/index.m3u8'],
  },
  {
    slug: 'channel-24',
    name: 'Channel 24',
    urls: ['https://tvsen3.aynaott.com/jS3GShcy/index.m3u8'],
  },
  {
    slug: 'asian-tv',
    name: 'Asian TV',
    urls: ['https://tvsen3.aynaott.com/FYU6y6MQ/index.m3u8'],
  },
  {
    slug: 'atn-news',
    name: 'ATN News',
    urls: ['https://tvsen3.aynaott.com/Sh4X3dpt/index.m3u8'],
  },
  {
    slug: 'independent-tv',
    name: 'Independent TV',
    urls: ['https://tvsen3.aynaott.com/k7T9S9r7/index.m3u8'],
  },
  {
    slug: 'sa-tv',
    name: 'SA TV',
    urls: ['https://tvsen3.aynaott.com/rWTr6T2Z/index.m3u8'],
  },
  {
    slug: 'bbc-news',
    name: 'BBC News',
    urls: ['https://tvsen3.aynaott.com/J8UG6Q9n/index.m3u8'],
  },
  {
    slug: 'ekhon-tv',
    name: 'Ekhon TV',
    urls: ['https://tvsen3.aynaott.com/FXpaQ9Ck/index.m3u8'],
  },
  {
    slug: 'bangla-tv',
    name: 'Bangla TV',
    urls: ['https://tvsen3.aynaott.com/cdV3TgVr/index.m3u8'],
  },
  {
    slug: 'ekattor-tv',
    name: 'Ekattor TV',
    urls: ['https://tvsen3.aynaott.com/4CMA85fX/index.m3u8'],
  },
  {
    slug: 'jamuna-tv',
    name: 'Jamuna TV',
    urls: ['https://tvsen3.aynaott.com/hH6FxJn2/index.m3u8'],
  },
  {
    slug: 'mohona-tv',
    name: 'Mohona TV',
    urls: ['https://tvsen3.aynaott.com/tv7UhG3X/index.m3u8'],
  },
  {
    slug: 'nexus-tv',
    name: 'Nexus TV',
    urls: ['https://tvsen3.aynaott.com/DTdMMr8x/index.m3u8'],
  },
  {
    slug: 'bijoy-tv',
    name: 'Bijoy TV',
    urls: ['https://tvsen3.aynaott.com/B7TgxFSL/index.m3u8'],
  },
  {
    slug: 'global-tv',
    name: 'Global TV',
    urls: ['https://tvsen3.aynaott.com/YbPUGpB5/index.m3u8'],
  },
  {
    slug: 'my-tv',
    name: 'My TV',
    urls: ['https://tvsen3.aynaott.com/8ebrVk77/index.m3u8'],
  },
  {
    slug: 'ananda-tv',
    name: 'Ananda TV',
    urls: ['https://tvsen3.aynaott.com/KA46zYtr/index.m3u8'],
  },
  {
    slug: 'btv-chattogram',
    name: 'BTV Chattogram',
    urls: ['https://tvsen3.aynaott.com/k62yJJXV/index.m3u8'],
  },
  {
    slug: 'star-jalsha',
    name: 'Star Jalsha',
    urls: ['https://tvsen3.aynaott.com/B54Pv4YLa/index.m3u8'],
  },
  {
    slug: 'zee-bangla-hd',
    name: 'Zee Bangla HD',
    urls: ['https://tvsen3.aynaott.com/LVXLSa8u/index.m3u8'],
  },
  {
    slug: 'colors-bangla',
    name: 'Colors Bangla',
    urls: ['https://tvsen3.aynaott.com/eZjN2jXQ/index.m3u8'],
  },
  {
    slug: 'colors-hd',
    name: 'Colors HD',
    urls: ['https://tvsen3.aynaott.com/Q4Pz3CJW/index.m3u8'],
  },
  {
    slug: '9x-jalwa',
    name: '9X Jalwa',
    urls: ['https://tvsen3.aynaott.com/Z5zJpGcz/index.m3u8'],
  },
  {
    slug: 'b4u-kadak',
    name: 'B4U Kadak',
    urls: ['https://tvsen3.aynaott.com/X9E6bxg3/index.m3u8'],
  },
  {
    slug: 'dhinchaak',
    name: 'Dhinchaak',
    urls: ['https://tvsen3.aynaott.com/8XHWxuwu/index.m3u8'],
  },
  {
    slug: 'goldmines-bollywood',
    name: 'Goldmines Bollywood',
    urls: ['https://tvsen3.aynaott.com/E4GkhJCv/index.m3u8'],
  },
  {
    slug: 'republic-tv-bharat',
    name: 'Republic TV Bharat',
    urls: ['https://tvsen3.aynaott.com/5KrScma9/index.m3u8'],
  },
  {
    slug: 'shemaroo-tv',
    name: 'Shemaroo TV',
    urls: ['https://tvsen3.aynaott.com/27jCLCUX/index.m3u8'],
  },
  {
    slug: 'the-q',
    name: 'The Q',
    urls: ['https://tvsen3.aynaott.com/SAuhA3qq/index.m3u8'],
  },
  {
    slug: 'dw-news',
    name: 'DW News',
    urls: ['https://tvsen3.aynaott.com/T892Neny/index.m3u8'],
  },
  {
    slug: 'bloomberg-tv',
    name: 'Bloomberg TV',
    urls: ['https://tvsen3.aynaott.com/Q9cCm7cb/index.m3u8'],
  },
  {
    slug: 'star-plus-hd',
    name: 'Star Plus HD',
    urls: ['https://tvsen3.aynaott.com/tuJx392n/index.m3u8'],
  },
  {
    slug: 'kolkata-tv',
    name: 'Kolkata TV',
    urls: ['https://tvsen3.aynaott.com/eLYv8rsE/index.m3u8'],
  },
  {
    slug: 'sony-hd',
    name: 'Sony HD',
    urls: ['https://tvsen3.aynaott.com/UmkR527E/index.m3u8'],
  },
  {
    slug: 'madani-tv',
    name: 'Madani TV',
    urls: ['https://tvsen3.aynaott.com/z24qLsqV/index.m3u8'],
  },
  {
    slug: 'star-sports-2-hd',
    name: 'Star Sports 2 HD',
    urls: [
      'https://tvsen3.aynaott.com/K8zpAR5u/index.m3u8',
      'https://tvsen3.aynaott.com/URy55Qs0D8DG/index.m3u8',
    ],
  },
  {
    slug: 'cnbc-tv',
    name: 'CNBC TV',
    urls: ['https://tvsen3.aynaott.com/SdPpFj9c/index.m3u8'],
  },
  {
    slug: 'sony-sports-2',
    name: 'Sony Sports 2',
    urls: ['https://tvsen3.aynaott.com/4hSKcKqs/index.m3u8'],
  },
  {
    slug: 'star-sports-1-hd',
    name: 'Star Sports 1 HD',
    urls: ['https://tvsen3.aynaott.com/u8zOJWM9az6J/index.m3u8'],
  },
  {
    slug: 'a-sports-hd',
    name: 'A Sports HD',
    urls: ['https://tvsen3.aynaott.com/R42epo9H2HjW/index.m3u8'],
  },
  {
    slug: 'ptv-sports',
    name: 'PTV Sports',
    urls: ['https://tvsen3.aynaott.com/qMV3c40bL91G/index.m3u8'],
  },
  {
    slug: 'ge-tv-sports',
    name: 'Ge TV Sports',
    urls: ['https://tvsen3.aynaott.com/qMV3c40bL91G/index.m3u8'],
    createIfMissing: {
      country: 'International',
      language: 'English',
      description: 'Ge TV Sports — live cricket and international sports broadcast feed.',
      logoUrl: makeBadgeLogo('GE TV', '#0F172A', '#38BDF8', 'SPORTS'),
      categories: ['sports-channels', 'cricket-channels', 'english-channels'],
      placements: ['sports_bar', 'live_tv'],
    },
  },
  {
    slug: 'duronto-tv',
    name: 'Duronto TV',
    urls: ['https://tvsen3.aynaott.com/7qzdAm6f89Dj/index.m3u8'],
  },
  {
    slug: 'taaza-tv',
    name: 'Taaza TV',
    urls: ['https://tvsen3.aynaott.com/yRMLky2j/index.m3u8'],
  },
  {
    slug: 'channel-52-usa',
    name: 'Channel 52 USA',
    urls: ['https://tvsen3.aynaott.com/channel52/index.m3u8'],
    createIfMissing: {
      country: 'USA',
      language: 'Bangla',
      description: 'Channel 52 USA — Bangladeshi diaspora news, talk shows & community broadcasting.',
      logoUrl: makeBadgeLogo('CH 52', '#1D4ED8', '#FFFFFF', 'USA LIVE'),
      categories: ['bangla-channels', 'news-channels', 'entertainment'],
      placements: ['live_tv'],
    },
  },
  {
    slug: 'maasranga-tv',
    name: 'Maasranga TV',
    urls: ['https://tvsen3.aynaott.com/PFvra8xzy/index.m3u8'],
  },
  {
    slug: 'deepto-tv',
    name: 'Deepto TV',
    urls: ['https://tvsen3.aynaott.com/nyGkuJxNL4axyz/index.m3u8'],
  },
  {
    slug: 'somoy-news-tv',
    name: 'Somoy News TV',
    urls: ['https://tvsen3.aynaott.com/ada5N5zpzxy/index.m3u8'],
  },
  {
    slug: 'channel-9',
    name: 'Channel 9',
    urls: ['https://tvsen3.aynaott.com/s4HH773apro/index.m3u8'],
  },
  {
    slug: 'kids-tv',
    name: 'Kids TV',
    urls: ['https://tvsen3.aynaott.com/kidstv/index.m3u8'],
    createIfMissing: {
      country: 'International',
      language: 'English',
      description: 'Kids TV — family-friendly cartoons, rhymes & children animation programming.',
      logoUrl: makeBadgeLogo('KIDS TV', '#7C3AED', '#FDE047', 'FAMILY'),
      categories: ['kids-channels', 'english-channels'],
      placements: ['live_tv'],
    },
  },
  {
    slug: 't-sports-hd',
    name: 'T Sports HD',
    urls: ['https://tvsen3.aynaott.com/bdYNMn5kZz/index.m3u8'],
  },
];

function normalizeName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export async function syncImportantChannelsPriorityOnce(): Promise<{
  updatedChannels: number;
  createdChannels: number;
  addedStreams: number;
  updatedChannelIds: number[];
}> {
  const [marker] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, MARKER_KEY));
  if (marker?.value === 'true') {
    return { updatedChannels: 0, createdChannels: 0, addedStreams: 0, updatedChannelIds: [] };
  }

  const [allChannels, allCategories] = await Promise.all([
    db.select().from(channels),
    db.select().from(channelCategories),
  ]);

  const bySlug = new Map(allChannels.map((c) => [c.slug, c]));
  const byNormName = new Map(allChannels.map((c) => [normalizeName(c.name), c]));
  const catIdBySlug = new Map(allCategories.map((c) => [c.slug, c.id]));

  let nextChannelNumber =
    allChannels.reduce((max, c) => Math.max(max, c.channelNumber || 0), 0) + 1;
  let nextSortOrder =
    allChannels.reduce((max, c) => Math.max(max, c.sortOrder || 0), 0) + 1;

  let updatedChannels = 0;
  let createdChannels = 0;
  let addedStreams = 0;
  const updatedChannelIds: number[] = [];

  for (const group of IMPORTANT_CHANNEL_FEED_GROUPS) {
    let ch = bySlug.get(group.slug) || byNormName.get(normalizeName(group.name));

    if (!ch && group.createIfMissing) {
      const meta = group.createIfMissing;
      const [inserted] = await db
        .insert(channels)
        .values({
          name: group.name,
          slug: group.slug,
          channelNumber: nextChannelNumber++,
          logoUrl: meta.logoUrl,
          description: meta.description,
          country: meta.country,
          language: meta.language,
          isFeatured: false,
          isPublished: true,
          showOnHomepage: meta.placements.includes('homepage_live'),
          showOnLiveTv: true,
          sortOrder: nextSortOrder++,
          placements: meta.placements,
          currentHealthStatus: 'unknown',
        })
        .returning();
      ch = inserted;
      bySlug.set(ch.slug, ch);
      byNormName.set(normalizeName(ch.name), ch);
      createdChannels += 1;

      for (const catSlug of meta.categories) {
        const cid = catIdBySlug.get(catSlug);
        if (cid) {
          await db
            .insert(channelCategoryAssignments)
            .values({ channelId: ch.id, categoryId: cid })
            .onConflictDoNothing();
        }
      }
      for (let pIdx = 0; pIdx < meta.placements.length; pIdx += 1) {
        await db
          .insert(channelPlacements)
          .values({
            channelId: ch.id,
            placementKey: meta.placements[pIdx],
            sortOrder: pIdx + 1,
          })
          .onConflictDoNothing();
      }
    }

    if (!ch) continue;

    const existingStreams = await db
      .select()
      .from(channelStreams)
      .where(eq(channelStreams.channelId, ch.id))
      .orderBy(asc(channelStreams.priority), asc(channelStreams.configuredOrder), asc(channelStreams.id));

    const existingByUrl = new Map<string, typeof channelStreams.$inferSelect>();
    for (const s of existingStreams) {
      const clean = s.streamUrl.trim();
      if (clean && !existingByUrl.has(clean)) {
        existingByUrl.set(clean, s);
      }
    }

    const priorityUrls = Array.from(new Set(group.urls.map((u) => u.trim()).filter(Boolean)));
    const prioritySet = new Set(priorityUrls);
    const trailingUrls = existingStreams
      .map((s) => s.streamUrl.trim())
      .filter((u) => u && !prioritySet.has(u));
    const orderedUrls = Array.from(new Set([...priorityUrls, ...trailingUrls]));

    let firstStreamId: number | null = null;
    const now = new Date();

    for (let i = 0; i < orderedUrls.length; i += 1) {
      const url = orderedUrls[i];
      const priority = i + 1;
      const isUserPriorityLink = prioritySet.has(url);
      const existing = existingByUrl.get(url);

      if (existing) {
        await db
          .update(channelStreams)
          .set({
            label:
              isUserPriorityLink && priority === 1
                ? `${ch.name} Primary`
                : existing.label || `Source ${priority}`,
            priority,
            configuredOrder: priority,
            manualPriority: priority,
            dynamicPriority: priority,
            isActive: true,
            isPrimaryLocked: false,
            cooldownUntil: null,
            consecutiveFailures: isUserPriorityLink ? 0 : existing.consecutiveFailures,
            updatedAt: now,
          })
          .where(eq(channelStreams.id, existing.id));
        if (i === 0) firstStreamId = existing.id;
      } else {
        const [createdStream] = await db
          .insert(channelStreams)
          .values({
            channelId: ch.id,
            label: priority === 1 ? `${ch.name} Primary` : `Source ${priority}`,
            streamUrl: url,
            priority,
            configuredOrder: priority,
            manualPriority: priority,
            dynamicPriority: priority,
            isActive: true,
            isPrimaryLocked: false,
            healthStatus: 'unknown',
            healthScore: Math.max(45, 90 - i * 5),
            videoOk: false,
            audioOk: false,
            consecutiveFailures: 0,
            consecutiveSuccesses: 0,
            createdAt: now,
            updatedAt: now,
          })
          .returning();
        addedStreams += 1;
        if (i === 0) firstStreamId = createdStream.id;
      }
    }

    await db
      .update(channels)
      .set({
        isPublished: true,
        showOnLiveTv: true,
        activeStreamId: firstStreamId ?? ch.activeStreamId,
        updatedAt: now,
      })
      .where(eq(channels.id, ch.id));

    updatedChannels += 1;
    updatedChannelIds.push(ch.id);
  }

  await db
    .insert(systemSettings)
    .values({
      key: MARKER_KEY,
      value: 'true',
      category: 'system',
      description: 'Synced user important channel stream URLs as Priority 1 links',
    })
    .onConflictDoUpdate({
      target: systemSettings.key,
      set: { value: 'true', updatedAt: new Date() },
    });

  console.log(
    `[Seed] Important priority channels sync complete (channels=${updatedChannels}, created=${createdChannels}, addedStreams=${addedStreams}).`
  );

  return { updatedChannels, createdChannels, addedStreams, updatedChannelIds };
}
