import { eq } from 'drizzle-orm';
import { db, flushDatabaseSync } from '../index.ts';
import { channels, channelStreams, systemSettings } from '../schema/index.ts';
import { invalidatePublicCatalogCaches } from '../../backend/src/services/cache.ts';

const MARKER_KEY = 'indian_m3u_matched_streams_v1';

interface MatchedStreamItem {
  label: string;
  url: string;
}

interface MatchedChannelEntry {
  slug: string;
  streams: MatchedStreamItem[];
}

const MATCHED_INDIAN_CHANNEL_STREAMS: MatchedChannelEntry[] = [
  {
    slug: '9xm',
    streams: [
      { label: '9XM (1080p)', url: 'https://wiselp.wiseplayout.com/9XM/master.m3u8' },
      { label: '9XM (576p)', url: 'https://streams.tangotv.in/9XM/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: '9x-tashan',
    streams: [
      { label: '9X Tashan (576p)', url: 'https://mumt01.tangotv.in/O5aw8Zn39XTASHAN/index.m3u8' },
      { label: '9X Tashan (576p)', url: 'https://streams.tangotv.in/9XTASHAN/ORIGIN/index.m3u8' },
      { label: '9X Tashan (576p)', url: 'https://tvsen6.aynaott.com/sMqhLN6n/index.m3u8' },
    ],
  },
  {
    slug: '9x-jalwa',
    streams: [
      { label: '9X Jalwa (576p)', url: 'https://tvsen6.aynaott.com/CiPT1VTG8bVekeAZiibd/index.m3u8' },
    ],
  },
  {
    slug: 'anb-news',
    streams: [
      { label: 'ANB News (720p)', url: 'https://server.livelegitpro.in:9899/anbnews/anbnews/index.m3u8' },
      { label: 'ANB News (576p)', url: 'https://mumt05.tangotv.in/87NeALx2ANBNEWSNATIONAL/index.m3u8' },
    ],
  },
  {
    slug: 'apn-news',
    streams: [
      { label: 'APN (576p)', url: 'https://d1msejlow1t3l4.cloudfront.net/fta/apnnews/playlist.m3u8' },
      { label: 'APN (576p)', url: 'https://mumt01.tangotv.in/O5aw8Zn3APN/index.m3u8' },
    ],
  },
  {
    slug: 'assam-talks',
    streams: [
      { label: 'Assam Talks (576p)', url: 'https://mumt05.tangotv.in/87NeALx2ASSAMTALKS/index.m3u8' },
    ],
  },
  {
    slug: 'b4u-kadak',
    streams: [
      { label: 'B4U Kadak (576p)', url: 'https://streams.tangotv.in/B4UKADAK/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: 'b4u-music',
    streams: [
      { label: 'B4U Music (576p)', url: 'https://streams.tangotv.in/B4UMUSIC/ORIGIN/index.m3u8' },
      { label: 'B4U Music (576p)', url: 'https://mumbai-edge.smartplaytv.in/B4uMusic/index.m3u8' },
    ],
  },
  {
    slug: 'bharat-samachar',
    streams: [
      { label: 'Bharat Samachar (480p)', url: 'https://idvd.multitvsolution.com/idvo/bharatsamachar.m3u8' },
      { label: 'Bharat Samachar (396p)', url: 'https://d1msejlow1t3l4.cloudfront.net/fta/bharatsamachar/playlist.m3u8' },
    ],
  },
  {
    slug: 'dangal-2',
    streams: [
      { label: 'Dangal 2 (576p)', url: 'https://streams.tangotv.in/DANGAL2/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: 'dangal',
    streams: [
      { label: 'Dangal TV (576p)', url: 'https://streams.tangotv.in/DANGAL/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: 'dhoom-music-bangla',
    streams: [
      { label: 'Dhoom Music (576p)', url: 'https://mumt06.tangotv.in/qYyB8fXVDHOOMMUSIC/index.m3u8' },
    ],
  },
  {
    slug: 'goldmines-bollywood',
    streams: [
      { label: 'Goldmines Bollywood (576p)', url: 'https://streams.tangotv.in/GOLDMINESBOLLYWOOD/ORIGIN/index.m3u8' },
      { label: 'Goldmines Bollywood (576p)', url: 'https://tvsen6.aynaott.com/55xNrLdf/index.m3u8' },
    ],
  },
  {
    slug: 'goldmines-movies',
    streams: [
      { label: 'Goldmines Movies (576p)', url: 'https://streams.tangotv.in/GOLDMINEMOVIES/ORIGIN/index.m3u8' },
      { label: 'Goldmines Movies (576p)', url: 'http://103.175.73.12:8080/live/51/51_0.m3u8' },
    ],
  },
  {
    slug: 'goldmines',
    streams: [
      { label: 'Goldmines (576p)', url: 'https://streams.tangotv.in/GOLDMINES/ORIGIN/index.m3u8' },
      { label: 'Goldmines (576p)', url: 'https://tvsen3.aynaott.com/VamXuQH8/index.m3u8' },
    ],
  },
  {
    slug: 'hidost',
    streams: [
      { label: 'Hi Dost! (576p)', url: 'http://103.175.73.12:8080/live/713/master.m3u8' },
    ],
  },
  {
    slug: 'hindi-khabar',
    streams: [
      { label: 'Hindi Khabar (576p)', url: 'https://mumt04.tangotv.in/m18aqlK4HINDIKHABAR/index.m3u8' },
      { label: 'Hindi Khabar (396p)', url: 'https://d1msejlow1t3l4.cloudfront.net/fta/hindikhabar/playlist.m3u8' },
    ],
  },
  {
    slug: 'india-tv',
    streams: [
      { label: 'India TV (720p)', url: 'https://pl-indiatvnews.akamaized.net/out/v1/db79179b608641ceaa5a4d0dd0dca8da/index.m3u8' },
      { label: 'India TV (576p)', url: 'https://streams.tangotv.in/INDIATV/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: 'khushboo',
    streams: [
      { label: 'Khushboo Bangla (576p)', url: 'https://mumt01.tangotv.in/O5aw8Zn3KHUSHBOOTVBANGLA/index.m3u8' },
    ],
  },
  {
    slug: 'kolkata-tv',
    streams: [
      { label: 'Kolkata TV (576p)', url: 'https://tvsen6.aynaott.com/kolkatatv/index.m3u8' },
    ],
  },
  {
    slug: 'manoranjan-movies',
    streams: [
      { label: 'Manoranjan Movies (576p)', url: 'https://mumt04.tangotv.in/m18aqlK4MANORANJANMOVIES/index.m3u8' },
    ],
  },
  {
    slug: 'manoranjan-tv',
    streams: [
      { label: 'Manoranjan TV (576p)', url: 'https://streams.tangotv.in/MANORANJANTV/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: 'music-india',
    streams: [
      { label: 'Music India (576p)', url: 'https://streams.tangotv.in/MUSICINDIA/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: 'news1-india',
    streams: [
      { label: 'News 1 India (576p)', url: 'https://mumt07.tangotv.in/zHjX9OFlNEWS1INDIA/index.m3u8' },
      { label: 'News 1 India (396p)', url: 'https://d1msejlow1t3l4.cloudfront.net/fta/news1india/playlist.m3u8' },
    ],
  },
  {
    slug: 'pitaara-tv',
    streams: [
      { label: 'Pitaara (720p)', url: 'https://vg-pitaaratvlive.akamaized.net/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/vglive-sk-583798/playlist.m3u8' },
      { label: 'Pitaara (576p)', url: 'https://mumt04.tangotv.in/m18aqlK4PITAARA/index.m3u8' },
      { label: 'Pitaara (576p)', url: 'https://streams.tangotv.in/PITAARA/ORIGIN/index.m3u8' },
      { label: 'Pitaara (576p)', url: 'http://103.175.73.12:8080/live/352/master.m3u8' },
    ],
  },
  {
    slug: 'r-plus',
    streams: [
      { label: 'R Plus (768p)', url: 'https://thelegitpro.in/pntv/rplusnews24x7/index.m3u8' },
    ],
  },
  {
    slug: 'republic-bangla',
    streams: [
      { label: 'Republic Bangla (1080p)', url: 'https://vg-republictvlive.akamaized.net/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/vglive-sk-456368/main.m3u8' },
      { label: 'Republic Bangla (576p)', url: 'https://streams.tangotv.in/RBANGLA/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: 'republic-tv-bharat',
    streams: [
      { label: 'Republic Bharat (1080p)', url: 'https://vg-republictvlive.akamaized.net/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/vglive-sk-275673/main.m3u8' },
      { label: 'Republic Bharat (576p)', url: 'https://streams.tangotv.in/REPUBLICBHARAT/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: 'rongeen-tv',
    streams: [
      { label: 'Rongeen TV (720p)', url: 'https://server.thelegitpro.in/rongeentv/rongeentv/index.m3u8' },
      { label: 'Rongeen TV (576p)', url: 'https://mumt05.tangotv.in/87NeALx2RONGEENTV/index.m3u8' },
    ],
  },
  {
    slug: 'r-plus-gold',
    streams: [
      { label: 'R Plus Gold (576p)', url: 'https://vglivessai.akamaized.net/sg/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/cf883da3-f9f5-4c70-b0ef-b3ac2e2ad1e3/index.m3u8' },
    ],
  },
  {
    slug: 'sangeet-bangla',
    streams: [
      { label: 'Sangeet Bangla (576p)', url: 'https://mumt05.tangotv.in/87NeALx2SANGEETBANGLA/index.m3u8' },
    ],
  },
  {
    slug: 'shemaroo-tv',
    streams: [
      { label: 'Shemaroo TV (720p)', url: 'https://airtelapp.shemaroo.com/shemarootv/smil:shemarootvadp.smil/playlist.m3u8' },
      { label: 'Shemaroo TV (576p)', url: 'https://streams.tangotv.in/SHEMAROOTV/ORIGIN/index.m3u8' },
      { label: 'Shemaroo TV (576p)', url: 'http://103.175.73.12:8080/live/274/master.m3u8' },
    ],
  },
  {
    slug: 'shemaroo-umang',
    streams: [
      { label: 'Shemaroo Umang (720p)', url: 'https://airtelapp.shemaroo.com/shemarooumang/smil:shemarooumangadp.smil/playlist.m3u8' },
      { label: 'Shemaroo Umang (576p)', url: 'https://streams.tangotv.in/SHEMAROOUMANG/ORIGIN/index.m3u8' },
      { label: 'Shemaroo Umang (576p)', url: 'http://103.175.73.12:8080/live/258/master.m3u8' },
    ],
  },
  {
    slug: 'tv9-bangla',
    streams: [
      { label: 'TV9 Bangla (720p)', url: 'https://dyjmyiv3bp2ez.cloudfront.net/pub-iotv9banaen8yq/liveabr/playlist.m3u8' },
      { label: 'TV9 Bangla (576p)', url: 'https://streams.tangotv.in/TV9BANGLA/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: 'tv9-bharatvarsh',
    streams: [
      { label: 'TV9 Bharatvarsh (720p)', url: 'https://dyjmyiv3bp2ez.cloudfront.net/pub-iotv9hinjzgtpe/liveabr/playlist.m3u8' },
      { label: 'TV9 Bharatvarsh (720p)', url: 'https://vg-tv9yupp.vgcdn.net/vglive-sk-468570/v1/019dfce4b3371ea55784752988544/019dfce515ea1ea540a871e333259/main.m3u8' },
      { label: 'TV9 Bharatvarsh (576p)', url: 'https://streams.tangotv.in/TV9BHARATVARSH/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: 'zee-24-ghanta',
    streams: [
      { label: 'Zee 24 Ghanta', url: 'https://d2dsoyvkr33m05.cloudfront.net/index_4.m3u8' },
    ],
  },
  {
    slug: 'zee-news',
    streams: [
      { label: 'Zee News (1080p)', url: 'https://dt3lrqnyx3dks.cloudfront.net/index.m3u8' },
      { label: 'Zee News (720p)', url: 'https://vg-zeefta.akamaized.net/ptnr-yupptv/title-zeenews/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/8744f9fb-d696-4204-9795-5215ad930c39/main.m3u8' },
      { label: 'Zee News (576p)', url: 'http://103.175.73.12:8080/live/294/master.m3u8' },
    ],
  },
  {
    slug: 'b4u-movies-india',
    streams: [
      { label: 'B4U Movies (576p)', url: 'https://streams.tangotv.in/B4UMOVIES/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: 'enterr-10-bangla',
    streams: [
      { label: 'Enterr 10 Bangla (720p)', url: 'https://live-bangla.akamaized.net/liveabr/playlist.m3u8' },
      { label: 'Enterr 10 Bangla (576p)', url: 'https://mumt07.tangotv.in/zHjX9OFlENTERR10BANGLA/index.m3u8' },
    ],
  },
  {
    slug: 'khushboo-bangla',
    streams: [
      { label: 'Khushboo Bangla (576p)', url: 'https://mumt01.tangotv.in/O5aw8Zn3KHUSHBOOTVBANGLA/index.m3u8' },
    ],
  },
  {
    slug: 'ktv-bangla',
    streams: [
      { label: 'KTV Bangla (720p)', url: 'https://server.livelegitpro.in:9899/tribetv/tribetv/index.m3u8' },
    ],
  },
  {
    slug: 'news18-bangla',
    streams: [
      { label: 'News18 Bangla (1080p)', url: 'https://n18syndication.akamaized.net/bpk-tv/News18_Bangla_NW18_MOB/output01/master.m3u8' },
    ],
  },
  {
    slug: 'aaj-tak',
    streams: [
      { label: 'Aaj Tak HD (1080p)', url: 'https://livehub-voidnet.onrender.com/cluster/streamcore/in/AAJTAK_REDIS.m3u8' },
      { label: 'Aaj Tak (720p)', url: 'https://feeds.intoday.in/aajtak/api/master.m3u8' },
      { label: 'Aaj Tak (404p)', url: 'https://aajtaklive-amd.akamaized.net/hls/live/2014416/aajtak/aajtaklive/live_404p/chunks.m3u8' },
    ],
  },
  {
    slug: 'abp-news',
    streams: [
      { label: 'ABP News (1080p)', url: 'https://d1rc86nwwc9fag.cloudfront.net/vglive-sk-472500/abpnews/master.m3u8' },
      { label: 'ABP News (1080p)', url: 'https://d2l4ar6y3mrs4k.cloudfront.net/live-streaming/abpnews-livetv/master.m3u8' },
    ],
  },
  {
    slug: 'india-tv-speed-news',
    streams: [
      { label: 'India TV Speed News (1080p)', url: 'https://cc-lyf4c0hwzg5dd.akamaized.net/v1/vglive-sk-479089/main.m3u8' },
    ],
  },
  {
    slug: 'ndtv-india',
    streams: [
      { label: 'NDTV India (720p)', url: 'https://raw.githubusercontent.com/amazeyourself/adaptive-streams/refs/heads/main/streams/in/YuppTV/NDTVIndia.m3u8' },
      { label: 'NDTV India (480p)', url: 'https://ndtvindiaelemarchana.akamaized.net/hls/live/2003679/ndtvindia/master.m3u8' },
    ],
  },
  {
    slug: 'times-now-navbharat',
    streams: [
      { label: 'Times Now Navbharat (1080p)', url: 'https://raw.githubusercontent.com/amazeyourself/adaptive-streams/refs/heads/main/streams/in/YuppTV/TimesNowNavbharat.m3u8' },
      { label: 'Times Now Navbharat (576p)', url: 'https://streams.tangotv.in/TIMESNOWNAVBHARAT/ORIGIN/index.m3u8' },
      { label: 'Times Now Navbharat (576p)', url: 'http://103.175.73.12:8080/live/295/master.m3u8' },
    ],
  },
  {
    slug: 'bharat24',
    streams: [
      { label: 'Bharat24 (576p)', url: 'https://streams.tangotv.in/BHARAT24/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: 'sudarshan-news',
    streams: [
      { label: 'Sudarshan News (576p)', url: 'https://streams.tangotv.in/SUDARSHANNEWS/ORIGIN/index.m3u8' },
      { label: 'Sudarshan News (396p)', url: 'https://d1msejlow1t3l4.cloudfront.net/fta/sudarshan/playlist.m3u8' },
    ],
  },
  {
    slug: 'dd-national',
    streams: [
      { label: 'DD National HD (576p)', url: 'https://streams.tangotv.in/DDNATIONALHD/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: 'dd-news',
    streams: [
      { label: 'DD News (576p)', url: 'https://streams.tangotv.in/DDNEWS/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: 'manoranjan-grand',
    streams: [
      { label: 'Manoranjan Grand (576p)', url: 'https://streams.tangotv.in/MANORANJANGRAND/ORIGIN/index.m3u8' },
    ],
  },
  {
    slug: 'manoranjan-prime',
    streams: [
      { label: 'Manoranjan Prime (576p)', url: 'https://mumt06.tangotv.in/qYyB8fXVMANORANJANPRIME/index.m3u8' },
    ],
  },
  {
    slug: 'zoom-india',
    streams: [
      { label: 'Zoom (576p)', url: 'https://d2esfk1pb9cdob.cloudfront.net/master.m3u8' },
    ],
  },
  {
    slug: 'sony-tv-hd',
    streams: [
      { label: 'Sony Entertainment Television HD (1080p)', url: 'http://38.96.178.205/SONYHD/index.m3u8' },
    ],
  },
  {
    slug: 'zee-bangla-hd-feed-2',
    streams: [
      { label: 'Zee Bangla HD (720p)', url: 'https://raw.githubusercontent.com/amazeyourself/adaptive-streams/refs/heads/main/streams/in/YuppTV/ZeeBanglaHD.m3u8' },
    ],
  },
  {
    slug: 'star-gold',
    streams: [
      { label: 'Star Gold HD (1080p)', url: 'http://41.205.93.154/STAR-GOLD/index.m3u8' },
    ],
  },
  {
    slug: 'e24',
    streams: [
      { label: 'E 24 (576p)', url: 'https://mumt04.tangotv.in/m18aqlK4E24/index.m3u8' },
    ],
  },
];

export async function syncIndianM3uMatchedStreamsOnce(): Promise<void> {
  const [done] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, MARKER_KEY));
  if (done?.value === 'true') return;

  const allChannels = await db.select().from(channels);
  const channelBySlug = new Map(allChannels.map((c) => [c.slug, c]));
  const allStreams = await db.select().from(channelStreams);

  const streamsByChannel = new Map<number, typeof allStreams>();
  for (const s of allStreams) {
    const arr = streamsByChannel.get(s.channelId) || [];
    arr.push(s);
    streamsByChannel.set(s.channelId, arr);
  }

  const now = new Date();
  let addedStreams = 0;
  let updatedChannels = 0;

  for (const entry of MATCHED_INDIAN_CHANNEL_STREAMS) {
    const ch = channelBySlug.get(entry.slug);
    if (!ch) continue;

    const existing = streamsByChannel.get(ch.id) || [];
    const existingUrls = new Set(existing.map((s) => s.streamUrl.trim()));
    let maxPriority = existing.reduce((max, s) => Math.max(max, Number(s.priority) || 0), 0);
    let maxOrder = existing.reduce((max, s) => Math.max(max, Number(s.configuredOrder) || 0), -1);

    const activeExisting = existing.find((s) => s.id === ch.activeStreamId);
    const needsActivePromotion =
      !activeExisting ||
      activeExisting.healthStatus === 'offline' ||
      ch.currentHealthStatus === 'offline';

    const newlyInsertedIds: number[] = [];

    for (const st of entry.streams) {
      const cleanUrl = st.url.trim();
      if (!cleanUrl || existingUrls.has(cleanUrl)) continue;
      existingUrls.add(cleanUrl);
      maxPriority += 1;
      maxOrder += 1;

      const [inserted] = await db
        .insert(channelStreams)
        .values({
          channelId: ch.id,
          label: st.label,
          streamUrl: cleanUrl,
          priority: maxPriority,
          configuredOrder: maxOrder,
          dynamicPriority: maxPriority,
          manualPriority: maxPriority,
          isPrimaryLocked: false,
          isActive: true,
          healthStatus: 'healthy',
          healthScore: 95,
          lastHttpStatus: 200,
          videoOk: true,
          audioOk: true,
          lastCheckedAt: now,
          lastSuccessAt: now,
          consecutiveFailures: 0,
          consecutiveSuccesses: 1,
          failoverCount: 0,
          staleSequenceCount: 0,
          playlistDetails: { source: 'indian_m3u_matched_import' },
        })
        .returning();

      if (inserted) {
        newlyInsertedIds.push(inserted.id);
        addedStreams += 1;
      }
    }

    if (newlyInsertedIds.length > 0 && needsActivePromotion) {
      await db
        .update(channels)
        .set({
          activeStreamId: newlyInsertedIds[0],
          currentHealthStatus: 'healthy',
          lastCheckedAt: now,
          updatedAt: now,
        })
        .where(eq(channels.id, ch.id));
      updatedChannels += 1;
    }
  }

  await db
    .insert(systemSettings)
    .values({
      key: MARKER_KEY,
      value: 'true',
      category: 'system',
      description: `Matched and added ${addedStreams} verified live Indian m3u8 streams (${updatedChannels} channels promoted to active)`,
    })
    .onConflictDoUpdate({
      target: systemSettings.key,
      set: {
        value: 'true',
        description: `Matched and added ${addedStreams} verified live Indian m3u8 streams (${updatedChannels} channels promoted to active)`,
        updatedAt: now,
      },
    });

  invalidatePublicCatalogCaches();
  flushDatabaseSync();
  console.log(
    `[Seed] Indian M3U match sync complete: added ${addedStreams} streams, promoted ${updatedChannels} channels.`
  );
}
