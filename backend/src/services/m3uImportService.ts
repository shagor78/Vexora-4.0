import fs from 'node:fs';
import path from 'node:path';
import { asc, eq } from 'drizzle-orm';
import { db } from '../../../database/index.ts';
import {
  channelCategories,
  channelCategoryAssignments,
  channelPlacements,
  channels,
  channelStreams,
} from '../../../database/schema/index.ts';
import { invalidatePublicCatalogCaches } from './cache.ts';
import { liveSourceValidator } from './streamMonitor/SourceValidator.ts';

export interface ParsedM3uEntry {
  index: number;
  rawName: string;
  cleanName: string;
  normalizedKey: string;
  rawUrl: string;
  cleanUrl: string;
  groupTitle: string;
  tvgId: string;
  tvgCountry: string;
  logoUrl: string;
  vlcOptions: string[];
  metaTags: string[];
  sourceLabel?: string;
}

export type StreamValidationStatus =
  | 'valid_hls'
  | 'valid_stream'
  | 'http_error'
  | 'timeout'
  | 'network_error'
  | 'invalid_html'
  | 'unsupported_format'
  | 'invalid_url'
  | 'not_checked';

export interface StreamValidationOutcome {
  valid: boolean;
  status: StreamValidationStatus;
  httpStatus: number | null;
  latencyMs: number | null;
  reason: string;
}

export interface ClassifiedM3uEntry extends ParsedM3uEntry {
  language: string;
  country: string;
  categorySlugs: string[];
  sportSubcategory: 'Football' | 'Cricket' | 'Motorsport' | 'Other Sports' | null;
  isBangla: boolean;
  isSports: boolean;
}

export interface M3uPreviewItem {
  index: number;
  cleanName: string;
  cleanUrl: string;
  groupTitle: string;
  logoUrl: string;
  language: string;
  country: string;
  categorySlugs: string[];
  sportSubcategory: string | null;
  isBangla: boolean;
  isSports: boolean;
  action: 'new_channel' | 'merge_alternative_url' | 'duplicate_url' | 'invalid_or_unsupported' | 'failed_validation';
  matchedChannelId: number | null;
  matchedChannelName: string | null;
  validation: StreamValidationOutcome;
  note: string;
}

export interface M3uImportReport {
  executedAt: string;
  backupFile: string | null;
  totalSourceEntriesFound: number;
  uniqueUrlsInSource: number;
  existingChannelsBefore: number;
  existingChannelsAfter: number;
  existingChannelsPreserved: number;
  newChannelsAdded: number;
  existingChannelsUpdatedWithNewUrls: number;
  newAlternativeStreamsAdded: number;
  duplicatesSkipped: number;
  invalidOrUnsupportedSkipped: number;
  banglaSummary: {
    entriesInSource: number;
    newAdded: number;
    existingUpdated: number;
    streamsAdded: number;
    totalBanglaChannelsAfter: number;
    addedNames: string[];
    updatedNames: string[];
  };
  sportsSummary: {
    entriesInSource: number;
    newAdded: number;
    existingUpdated: number;
    streamsAdded: number;
    totalSportsChannelsAfter: number;
    bySubcategory: {
      football: number;
      cricket: number;
      motorsport: number;
      otherSports: number;
    };
  };
  categoryBreakdownAfter: Record<string, number>;
  validationSummary: {
    checkedCount: number;
    passedCount: number;
    failedCount: number;
    unsupportedCount: number;
    byStatus: Record<string, number>;
  };
  failedEntries: Array<{
    name: string;
    url: string;
    groupTitle: string;
    status: StreamValidationStatus;
    reason: string;
  }>;
}

export interface M3uImportOptions {
  validateUrls?: boolean;
  onlyImportValid?: boolean;
  alwaysImportBanglaEvenIfOffline?: boolean;
  markFailedAsOffline?: boolean;
  concurrency?: number;
  timeoutMs?: number;
  sourceLabel?: string;
  precomputedValidation?: Map<string, StreamValidationOutcome>;
}

const BACKUPS_DIR = path.resolve(process.cwd(), 'database/backups');

const CATEGORY_DEFINITIONS: Array<{
  slug: string;
  name: string;
  description: string;
  language: string;
  categoryType: string;
  sortOrder: number;
}> = [
  { slug: 'bangla-channels', name: 'Bangla Channels', description: 'Bangla news, drama, sports & entertainment television', language: 'Bangla', categoryType: 'language', sortOrder: 1 },
  { slug: 'sports-channels', name: 'Sports', description: 'Live football, cricket, motorsport & global sports channels', language: 'All', categoryType: 'genre', sortOrder: 2 },
  { slug: 'football-channels', name: 'Football', description: 'UEFA, FIFA, Premier League, La Liga, Serie A & global football', language: 'All', categoryType: 'genre', sortOrder: 3 },
  { slug: 'cricket-channels', name: 'Cricket', description: 'ICC events, T20 leagues, Test & ODI cricket broadcasts', language: 'All', categoryType: 'genre', sortOrder: 4 },
  { slug: 'motorsport-channels', name: 'Motorsport', description: 'Formula 1, MotoGP, Rally & endurance racing feeds', language: 'All', categoryType: 'genre', sortOrder: 5 },
  { slug: 'other-sports-channels', name: 'Other Sports', description: 'Tennis, MMA, Boxing, Golf, Basketball, Hockey & Olympics', language: 'All', categoryType: 'genre', sortOrder: 6 },
  { slug: 'news-channels', name: 'News', description: '24/7 breaking news & current affairs desks', language: 'All', categoryType: 'genre', sortOrder: 7 },
  { slug: 'entertainment', name: 'Entertainment', description: 'Drama, lifestyle & prime-time variety', language: 'All', categoryType: 'genre', sortOrder: 8 },
  { slug: 'movie-channels', name: 'Movies', description: 'Nonstop feature films & cinema premieres', language: 'All', categoryType: 'genre', sortOrder: 9 },
  { slug: 'kids-channels', name: 'Kids', description: 'Animated cartoons & family learning channels', language: 'All', categoryType: 'genre', sortOrder: 10 },
  { slug: 'documentary', name: 'Documentary', description: 'Wildlife, science, history & investigative channels', language: 'All', categoryType: 'genre', sortOrder: 11 },
  { slug: 'music-channels', name: 'Music', description: 'Concerts, chart hits & regional music channels', language: 'All', categoryType: 'genre', sortOrder: 12 },
  { slug: 'hindi-channels', name: 'Hindi Channels', description: 'Hindi cinema, entertainment & music channels', language: 'Hindi', categoryType: 'language', sortOrder: 13 },
  { slug: 'english-channels', name: 'English Channels', description: 'English news, movies, documentary & sports channels', language: 'English', categoryType: 'language', sortOrder: 14 },
  { slug: 'international-channels', name: 'International', description: 'Global multilingual sports & regional television', language: 'All', categoryType: 'genre', sortOrder: 15 },
];

const CHANNEL_ALIAS_BY_NORM: Record<string, string> = {
  banglavision: 'banglavision',
  channeli: 'channel-i',
  ekushetv: 'ekushey-tv',
  ekusheytv: 'ekushey-tv',
  channelstv: 'channel-s-bangladesh',
  channels: 'channel-s-bangladesh',
  thikana: 'thikana-tv',
  thikanatv: 'thikana-tv',
  globaltv: 'global-tv',
  news24: 'news24-bd',
  news24bd: 'news24-bd',
  tsportshd: 't-sports-hd',
  tsports: 't-sports-hd',
  tsports2: 't-sports-2',
  asiantv: 'asian-tv',
  btvsportsfeed: 'btv-sports-feed',
  somoytvsportsfeed: 'somoy-tv-sports-feed',
  somoynews24: 'somoy-newstv',
  atnnewshd: 'atn-news',
  ekattortv: 'ekattor-tv',
  ekattortvhd: 'ekattor-tv',
  channel9hd: 'channel-9',
  gtv: 'gazi-tv',
  ntv: 'ntv-bangla',
  willowhdtv: 'willow-hd-tv',
  willow: 'willow-hd-tv',
  willowsports: 'willow-sports',
  ptvsportsfifa: 'ptv-sports',
  starsports1backup: 'star-sports-1',
  asports: 'a-sports',
  cricbuzzhd: 'cricbuzz-hd',
  eurosportshd: 'eurosport-hd',
  sonysportsten3hindi: 'sony-sports-ten-3-hindi',
  sonymax: 'sony-max',
  sonymaxhd: 'sony-max',
  sonymax2: 'sony-max-2',
  stargold: 'star-gold',
  b4umoviesindia: 'b4u-movies-india',
  jalshamovies: 'jalsha-movies',
  starjalsha: 'star-jalsha',
  zeebangla: 'zee-bangla-hd',
  colorsbangla: 'colors-bangla',
  sunbangla: 'sun-bangla',
  sonyaath: 'sony-aath',
  durontotv: 'duronto-tv',
  cartoonnetwork: 'cartoon-network',
  discoveryhindi: 'discovery-hindi',
  nationalgeographichd: 'nat-geo-tv',
  animalplanet: 'animal-planet-hd',
  tsports7: 't-sports-7',
  cozetvfifaworldcup2026: 'caze-tv-1',
  cazetv1: 'caze-tv-1',
  fifaplus: 'fifa-plus',
  fifaplusargentina: 'fifa-plus',
  fifaplususa: 'fifa-plus',
  fifaplusunitedstates: 'fifa-plus',
  fifaplusenglish: 'fifa-plus',
  fifaplusfrench: 'fifa-plus',
  fifaplusfrance: 'fifa-plus',
  fifaplusgerman: 'fifa-plus',
  fifaplusgermany: 'fifa-plus',
  fifaplusitaly: 'fifa-plus',
  fifaplusbrazil: 'fifa-plus',
  fifaplusportuguese: 'fifa-plus',
  fifaplusspain: 'fifa-plus',
  fifaplushispanicamerica: 'fifa-plus',
  fifapluswomen: 'fifa-plus',
};

const COUNTRY_NAME_BY_CODE: Record<string, string> = {
  bd: 'Bangladesh',
  in: 'India',
  us: 'United States',
  uk: 'United Kingdom',
  gb: 'United Kingdom',
  ar: 'Argentina',
  br: 'Brazil',
  fr: 'France',
  de: 'Germany',
  it: 'Italy',
  es: 'Spain',
  pt: 'Portugal',
  rs: 'Serbia',
  mx: 'Mexico',
  dz: 'Algeria',
  pk: 'Pakistan',
  ca: 'Canada',
  au: 'Australia',
  nz: 'New Zealand',
  international: 'International',
};

function stripNonAsciiAndEmojis(value: string): string {
  return String(value || '')
    .replace(/[\u0980-\u09FF]/g, ' ')
    .replace(/[\u{1F000}-\u{1FAFF}]/gu, ' ')
    .replace(/[\u{2600}-\u{27BF}]/gu, ' ')
    .replace(/\uFE0F/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanM3uUrl(rawUrl: string): string {
  let url = String(rawUrl || '').trim();
  // Decode common HTML entities in query params
  url = url.replace(/&amp;/gi, '&');
  // Strip glued #EXTM3U marker at end of URL
  url = url.replace(/#EXTM3U$/i, '').trim();
  return url;
}

export function extractNameAndMeta(rawName: string): {
  cleanName: string;
  metaTags: string[];
  countryHint: string | null;
} {
  const ascii = stripNonAsciiAndEmojis(rawName);
  const metaTags: string[] = [];
  let working = ascii;

  // Capture bracketed tags [Geo-blocked], [Not 24/7]
  working = working.replace(/\[([^\]]+)\]/g, (_m, inner) => {
    const tag = String(inner).trim();
    if (tag) metaTags.push(tag);
    return ' ';
  });

  // Capture resolution tags (1080p), (720p), (576p), (576i), (480p), (360p), (240p), (4K)
  working = working.replace(/\(([^)]+)\)/g, (full, inner) => {
    const tag = String(inner).trim();
    if (/^(\d{3,4}[pi]|4k|8k|hd|fhd|sd|uhd)$/i.test(tag)) {
      metaTags.push(tag);
      return ' ';
    }
    return full;
  });

  // Extract trailing country marker when appended after emoji strip (e.g. "T Sports HD Bangladesh")
  let countryHint: string | null = null;
  const trailingCountryMatch = working.match(
    /\s+(Bangladesh|Argentina|Brazil|France|Germany|Italy|Spain|USA|United States|Algeria|Mexico|Serbia)$/i
  );
  if (trailingCountryMatch) {
    countryHint = trailingCountryMatch[1] === 'USA' ? 'United States' : trailingCountryMatch[1];
    // Keep country suffix for FIFA+ / TNT / TyC / DSports regional variants, strip redundant trailing "Bangladesh"
    if (/^Bangladesh$/i.test(trailingCountryMatch[1])) {
      working = working.slice(0, trailingCountryMatch.index).trim();
    }
  }

  const cleanName = working.replace(/\s+/g, ' ').trim() || 'Live Channel';
  return { cleanName, metaTags, countryHint };
}

export function normalizeChannelKey(name: string): string {
  return stripNonAsciiAndEmojis(name)
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\b(hd|fhd|uhd|sd|4k|tv|backup)\b/gi, (m) => {
      // keep "tv" when part of very short names like "BTV", "NTV", "GTV", "RTV", "PTV"
      return m.toLowerCase() === 'tv' ? 'tv' : ' ';
    })
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]/g, '');
}

export function normalizeStrictMatchKey(name: string): string {
  return stripNonAsciiAndEmojis(name)
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]/g, '');
}

export function toChannelSlug(name: string): string {
  const base = stripNonAsciiAndEmojis(name)
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'channel';
}

function parseExtinfAttributes(line: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9_-]+)="([^"]*)"/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(line)) !== null) {
    attrs[match[1].toLowerCase()] = match[2].trim();
  }
  return attrs;
}

export function parseM3uPlaylist(rawContent: string, sourceLabel?: string): ParsedM3uEntry[] {
  const lines = String(rawContent || '').split(/\r?\n/);
  const entries: ParsedM3uEntry[] = [];
  let pendingExtinf: {
    rawName: string;
    attrs: Record<string, string>;
    vlcOptions: string[];
  } | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF')) {
      const commaIdx = line.lastIndexOf(',');
      const metaPart = commaIdx >= 0 ? line.slice(0, commaIdx) : line;
      const rawName = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : '';
      pendingExtinf = {
        rawName,
        attrs: parseExtinfAttributes(metaPart),
        vlcOptions: [],
      };
      continue;
    }

    if (line.startsWith('#EXTVLCOPT')) {
      if (pendingExtinf) {
        pendingExtinf.vlcOptions.push(line);
      }
      continue;
    }

    if (line.startsWith('#')) {
      continue;
    }

    // Stream URL line
    if (pendingExtinf) {
      const rawUrl = line;
      const cleanUrl = cleanM3uUrl(rawUrl);
      const effectiveRawName = pendingExtinf.rawName || pendingExtinf.attrs['tvg-name'] || 'Untitled Channel';
      const { cleanName, metaTags, countryHint } = extractNameAndMeta(effectiveRawName);
      const groupTitle = stripNonAsciiAndEmojis(pendingExtinf.attrs['group-title'] || '');
      const tvgCountry = (
        countryHint ||
        COUNTRY_NAME_BY_CODE[(pendingExtinf.attrs['tvg-country'] || '').toLowerCase()] ||
        pendingExtinf.attrs['tvg-country'] ||
        ''
      ).trim();

      entries.push({
        index: entries.length + 1,
        rawName: effectiveRawName,
        cleanName,
        normalizedKey: normalizeStrictMatchKey(cleanName),
        rawUrl,
        cleanUrl,
        groupTitle,
        tvgId: pendingExtinf.attrs['tvg-id'] || '',
        tvgCountry,
        logoUrl: pendingExtinf.attrs['tvg-logo'] || '',
        vlcOptions: pendingExtinf.vlcOptions,
        metaTags,
        sourceLabel,
      });
      pendingExtinf = null;
    } else if (/^https?:\/\//i.test(line) || /^rtsp:\/\//i.test(line)) {
      const cleanUrl = cleanM3uUrl(line);
      const fallbackName = `Stream ${entries.length + 1}`;
      entries.push({
        index: entries.length + 1,
        rawName: fallbackName,
        cleanName: fallbackName,
        normalizedKey: normalizeStrictMatchKey(fallbackName),
        rawUrl: line,
        cleanUrl,
        groupTitle: '',
        tvgId: '',
        tvgCountry: '',
        logoUrl: '',
        vlcOptions: [],
        metaTags: [],
        sourceLabel,
      });
    }
  }

  return entries;
}

const BANGLA_NAME_REGEX =
  /\b(bangla|bangladesh|btv|t\s*sports|gtv|gazi|somoy|ekattor|jamuna|independent|dbc|news\s*24|ekhon|jago\s*news|channel\s*i|channel\s*one|channel\s*9|channel\s*24|channel\s*s|ntv|atn|sa\s*tv|ekushe|ekushey|boishakhi|maasranga|desh\s*tv|deepto|mohona|my\s*tv|bijoy|ananda|asian\s*tv|ayna\s*tv|bangla\s*vision|banglavision|global\s*tv|nexus\s*tv|thikana|duronto|nick\s*bangla|sonic\s*bangla|star\s*jalsha|zee\s*bangla|colors\s*bangla|sun\s*bangla|sony\s*aath|g\s*series|srk\s*tv|jalsha\s*movies|movie\s*bangla|sangeet\s*bangla|bengali\s*beats|discovery\s*bangla|republic\s*bangla|bangla\s*tv)\b/i;

function isBanglaChannelName(name: string): boolean {
  if (/san\s*marino\s*rtv/i.test(name)) return false;
  return BANGLA_NAME_REGEX.test(name) || /^rtv(\s+bangla|\s+hd)?$/i.test(name.trim());
}

const FOOTBALL_REGEX =
  /\b(fifa|uefa|ucl|champions\s*league|europa|conference\s*league|la\s*liga|laliga|premier\s*league|bundesliga|serie\s*a|ligue\s*1|fa\s*cup|copa|afc|futbol|football|soccer|real\s*madrid|rmtv|mutv|milan\s*tv|inter\s*tv|lazio|golazo|match!\s*(premier|futbol)|bein\s*sports?|tnt\s*sports?|tyc\s*sports?|dsports|caze|coze|dazn|setanta|tudn|sporttv|supersport|canal\+|arena\s*sport|eleven\s*sports?|diema\s*sport|nova\s*sport|prima\s*sport|polsat\s*sport|sportklub|teledeporte|vivo\s*tv|el\s*heddaf|premier\s*sports?)\b/i;

const CRICKET_REGEX =
  /\b(cricket|willow|cricbuzz|star\s*sports|ptv\s*sports|a\s*sports|ten\s*sports|sony\s*sports\s*ten|geo\s*super|t\s*sports|fox\s*cricket)\b/i;

const MOTORSPORT_REGEX =
  /\b(formula\s*1|formula\s*2|\bf1\b|\bf2\b|motogp|moto\s*gp|motorsport|motorvision|racing|floracing|aci\s*sport|rally|racer|mavtv|nhra|nascar|indycar|rev'n|sky\s*sport[s]?\s*f1|sportitalia\s*motori|speedway)\b/i;

const OTHER_SPORTS_COMBAT_TENNIS_GOLF_REGEX =
  /\b(tennis|supertennis|ufc|mma|pfl|fight|boxing|glory|wrestling|wwe|hard\s*knocks|xfc|golf|nba|wnba|nfl|nhl|mlb|espn|tsn|fox\s*sports|cbs\s*sports|pickleball|badminton|hockey|olympic|eurosport|euro\s*sports|unbeaten|fuel\s*tv|gem\s*fit|tap\s*sports|sky\s*sport[s]?\s*(nfl|select|top\s*event|tennis|golf|racing)|tigo\s*sports)\b/i;

const HINDI_NAME_REGEX =
  /\b(hindi|goldmines|sony\s*max|star\s*gold|b4u|9x\s*(tashan|jalwa|jhakaas)|discovery\s*hindi|sony\s*sports\s*ten\s*3\s*hindi|aaj\s*tak|abp\s*news|zee\s*news|colors\s*hd|zee\s*tv|star\s*plus|dangal)\b/i;

export function classifyM3uEntry(entry: ParsedM3uEntry): ClassifiedM3uEntry {
  const grpLower = entry.groupTitle.toLowerCase();
  const nameLower = entry.cleanName.toLowerCase();
  const combined = `${entry.groupTitle} ${entry.cleanName} ${entry.rawName}`.toLowerCase();

  const isBangla =
    grpLower.includes('bangla') ||
    grpLower.includes('bangladesh') ||
    isBanglaChannelName(entry.cleanName) ||
    isBanglaChannelName(entry.rawName);

  const isSports =
    grpLower.includes('sport') ||
    grpLower.includes('fifa') ||
    grpLower.includes('cricket') ||
    /\bsports?\b/i.test(entry.cleanName) ||
    FOOTBALL_REGEX.test(combined) ||
    CRICKET_REGEX.test(combined) ||
    MOTORSPORT_REGEX.test(combined) ||
    OTHER_SPORTS_COMBAT_TENNIS_GOLF_REGEX.test(combined);

  let sportSubcategory: ClassifiedM3uEntry['sportSubcategory'] = null;
  if (isSports) {
    if (CRICKET_REGEX.test(combined)) {
      sportSubcategory = 'Cricket';
    } else if (FOOTBALL_REGEX.test(combined)) {
      sportSubcategory = 'Football';
    } else if (MOTORSPORT_REGEX.test(combined)) {
      sportSubcategory = 'Motorsport';
    } else {
      sportSubcategory = 'Other Sports';
    }
  }

  let language = 'English';
  if (isBangla) {
    language = 'Bangla';
  } else if (HINDI_NAME_REGEX.test(combined)) {
    language = 'Hindi';
  } else if (/\b(french|france|canal\+|bfm|tf1)\b/i.test(combined)) {
    language = 'French';
  } else if (/\b(spanish|spain|argentina|mexico|chile|colombia|bolivia|tyc|dsports|tudn|futbol)\b/i.test(combined)) {
    language = 'Spanish';
  } else if (/\b(brazil|brazilian|caze|coze|portugal|sporttv)\b/i.test(combined)) {
    language = 'Portuguese';
  } else if (/\b(german|germany|bundesliga)\b/i.test(combined)) {
    language = 'German';
  } else if (/\b(italian|italy|milan|inter|serie\s*a|supertennis|sportitalia)\b/i.test(combined)) {
    language = 'Italian';
  } else if (/\b(arabic|algeria|sharjah|jordan|beout|abu\s*dhabi|dubai|al\s*jazeera|el\s*heddaf)\b/i.test(combined)) {
    language = 'Arabic';
  } else if (/\b(albanian)\b/i.test(combined)) {
    language = 'International';
  }

  let country = entry.tvgCountry || 'Global';
  if (isBangla && (!entry.tvgCountry || country === 'Global')) {
    country = /star\s*jalsha|zee\s*bangla|colors\s*bangla|sun\s*bangla|sony\s*aath|jalsha\s*movies|sangeet\s*bangla|republic\s*bangla|nick\s*bangla|sonic\s*bangla/i.test(
      entry.cleanName
    )
      ? 'India'
      : 'Bangladesh';
  } else if (language === 'Hindi' && country === 'Global') {
    country = 'India';
  }

  const categorySlugs = new Set<string>();

  if (isBangla) {
    categorySlugs.add('bangla-channels');
  }
  if (language === 'Hindi') {
    categorySlugs.add('hindi-channels');
  }
  if (language === 'English') {
    categorySlugs.add('english-channels');
  }
  if (!isBangla && language !== 'Hindi' && language !== 'English') {
    categorySlugs.add('international-channels');
  }

  if (isSports) {
    categorySlugs.add('sports-channels');
    if (sportSubcategory === 'Football') categorySlugs.add('football-channels');
    if (sportSubcategory === 'Cricket') categorySlugs.add('cricket-channels');
    if (sportSubcategory === 'Motorsport') categorySlugs.add('motorsport-channels');
    if (sportSubcategory === 'Other Sports') categorySlugs.add('other-sports-channels');
  }

  if (grpLower.includes('news') || /\b(news|ekattor|somoy|jamuna|dbc|independent|ekhon|atn\s*news|republic)\b/i.test(nameLower)) {
    categorySlugs.add('news-channels');
  }
  if (grpLower.includes('movie') || /\b(movies?|cinema|jalsha\s*movies|sony\s*max|star\s*gold|b4u|goldmines)\b/i.test(nameLower)) {
    categorySlugs.add('movie-channels');
  }
  if (grpLower.includes('kid') || /\b(kids|cartoon|nick|sonic|duronto|doraemon|motu|tom\s*&?\s*jerry|oggy|mr\s*bean|bantul|gopal\s*bhar)\b/i.test(nameLower)) {
    categorySlugs.add('kids-channels');
  }
  if (grpLower.includes('music') || /\b(music|beats|sangeet|9x|tashan|jalwa|jhakaas|party\s*universe)\b/i.test(nameLower)) {
    categorySlugs.add('music-channels');
  }
  if (grpLower.includes('doc') || /\b(discovery|national\s*geographic|nat\s*geo|earth|animal\s*planet|wild)\b/i.test(nameLower)) {
    categorySlugs.add('documentary');
  }
  if (
    grpLower.includes('entertainment') ||
    grpLower.includes('bangladesh tv') ||
    categorySlugs.size === 0 ||
    (isBangla &&
      !categorySlugs.has('news-channels') &&
      !categorySlugs.has('sports-channels') &&
      !categorySlugs.has('movie-channels') &&
      !categorySlugs.has('kids-channels') &&
      !categorySlugs.has('music-channels') &&
      !categorySlugs.has('documentary'))
  ) {
    categorySlugs.add('entertainment');
  }

  return {
    ...entry,
    language,
    country,
    categorySlugs: Array.from(categorySlugs),
    sportSubcategory,
    isBangla,
    isSports,
  };
}

export async function validateStreamCandidate(
  rawUrl: string,
  timeoutMs = 6500,
  vlcOptions?: string[]
): Promise<StreamValidationOutcome> {
  const url = cleanM3uUrl(rawUrl);
  if (!url) {
    return { valid: false, status: 'invalid_url', httpStatus: null, latencyMs: null, reason: 'Empty URL' };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { valid: false, status: 'invalid_url', httpStatus: null, latencyMs: null, reason: 'Malformed URL syntax' };
  }

  const proto = parsed.protocol.replace(/:$/, '').toLowerCase();
  if (proto !== 'http' && proto !== 'https') {
    return {
      valid: false,
      status: 'unsupported_format',
      httpStatus: null,
      latencyMs: null,
      reason: `Unsupported streaming protocol (${proto})`,
    };
  }

  if (/\.mpd(\?|$)/i.test(parsed.pathname) || /\/cenc\.mpd/i.test(url)) {
    return {
      valid: false,
      status: 'unsupported_format',
      httpStatus: null,
      latencyMs: null,
      reason: 'DASH (.mpd / CENC DRM) stream requires DASH/DRM player rather than standard HLS',
    };
  }

  try {
    await liveSourceValidator.validateStreamUrl(url);
  } catch (err: any) {
    const msg = String(err?.message || 'Blocked by stream source security policy');
    const isDnsMiss = /unable to resolve source hostname/i.test(msg);
    return {
      valid: false,
      status: isDnsMiss ? 'network_error' : 'invalid_url',
      httpStatus: null,
      latencyMs: null,
      reason: msg,
    };
  }

  let userAgent =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
  let referer: string | undefined;
  for (const opt of vlcOptions || []) {
    const uaMatch = opt.match(/http-user-agent=(.+)$/i);
    if (uaMatch?.[1]?.trim()) userAgent = uaMatch[1].trim();
    const refMatch = opt.match(/http-referrer=(.+)$/i);
    if (refMatch?.[1]?.trim()) referer = refMatch[1].trim();
  }

  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const reqHeaders: Record<string, string> = {
      'User-Agent': userAgent,
      Accept: 'application/vnd.apple.mpegurl, application/x-mpegurl, video/*, */*',
    };
    if (referer) reqHeaders.Referer = referer;

    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: reqHeaders,
    });
    const latencyMs = Date.now() - startedAt;

    if (!res.ok) {
      try {
        await res.body?.cancel();
      } catch {
        // ignore cancel error
      }
      return {
        valid: false,
        status: 'http_error',
        httpStatus: res.status,
        latencyMs,
        reason: `HTTP ${res.status} ${res.statusText || 'Error'}`,
      };
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    let sampleText = '';
    let firstByte: number | null = null;
    try {
      const reader = res.body?.getReader();
      if (reader) {
        const { value } = await reader.read();
        if (value && value.length > 0) {
          firstByte = value[0];
          sampleText = Buffer.from(value.slice(0, 2048)).toString('utf8');
        }
        await reader.cancel().catch(() => {});
      }
    } catch {
      // Ignore partial read error if stream closed early
    }

    const trimmedSample = sampleText.trim();
    if (/^(<!doctype|<html|<head|<body)/i.test(trimmedSample)) {
      return {
        valid: false,
        status: 'invalid_html',
        httpStatus: res.status,
        latencyMs,
        reason: 'Returned HTML webpage instead of media stream',
      };
    }

    if (trimmedSample.includes('#EXTM3U') || trimmedSample.includes('#EXT-X-')) {
      return {
        valid: true,
        status: 'valid_hls',
        httpStatus: res.status,
        latencyMs,
        reason: 'Valid HLS manifest (#EXTM3U)',
      };
    }

    const isMediaContentType =
      contentType.includes('mpegurl') ||
      contentType.startsWith('video/') ||
      contentType.includes('mp2t') ||
      contentType.includes('octet-stream');

    if (firstByte === 0x47 || isMediaContentType || /\.(m3u8|ts)(\?|$)/i.test(parsed.pathname)) {
      return {
        valid: true,
        status: 'valid_stream',
        httpStatus: res.status,
        latencyMs,
        reason: isMediaContentType ? `Playable stream (${contentType})` : 'Playable binary media stream',
      };
    }

    return {
      valid: true,
      status: 'valid_stream',
      httpStatus: res.status,
      latencyMs,
      reason: `HTTP ${res.status} stream responded`,
    };
  } catch (err: any) {
    const latencyMs = Date.now() - startedAt;
    const isAbort = err?.name === 'AbortError' || /abort|timed out|timeout/i.test(err?.message || '');
    return {
      valid: false,
      status: isAbort ? 'timeout' : 'network_error',
      httpStatus: null,
      latencyMs,
      reason: isAbort ? `Request timed out after ${timeoutMs}ms` : err?.message || 'Network connection failed',
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function validateUrlsBatch(
  urls: string[],
  options?: { concurrency?: number; timeoutMs?: number; vlcByUrl?: Map<string, string[]> }
): Promise<Map<string, StreamValidationOutcome>> {
  const uniqueUrls = Array.from(new Set(urls.map(cleanM3uUrl).filter(Boolean)));
  const results = new Map<string, StreamValidationOutcome>();
  const concurrency = Math.max(1, Math.min(40, options?.concurrency ?? 25));
  const timeoutMs = Math.max(1500, Math.min(15000, options?.timeoutMs ?? 6500));

  let cursor = 0;
  async function worker() {
    while (cursor < uniqueUrls.length) {
      const idx = cursor++;
      const url = uniqueUrls[idx];
      const vlcOptions = options?.vlcByUrl?.get(url);
      const outcome = await validateStreamCandidate(url, timeoutMs, vlcOptions);
      results.set(url, outcome);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, uniqueUrls.length)) }, () => worker()));
  return results;
}

export async function createChannelsBackupSnapshot(tag = 'pre-m3u-import'): Promise<{
  backupPath: string;
  filename: string;
  channelCount: number;
  streamCount: number;
  categoryCount: number;
}> {
  if (!fs.existsSync(BACKUPS_DIR)) {
    fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  }
  const [cats, chs, assigns, placements, streams] = await Promise.all([
    db.select().from(channelCategories).orderBy(asc(channelCategories.id)),
    db.select().from(channels).orderBy(asc(channels.id)),
    db.select().from(channelCategoryAssignments).orderBy(asc(channelCategoryAssignments.id)),
    db.select().from(channelPlacements).orderBy(asc(channelPlacements.id)),
    db.select().from(channelStreams).orderBy(asc(channelStreams.id)),
  ]);

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `channels-backup-${tag}-${stamp}.json`;
  const backupPath = path.join(BACKUPS_DIR, filename);

  fs.writeFileSync(
    backupPath,
    JSON.stringify(
      {
        createdAt: new Date().toISOString(),
        counts: {
          categories: cats.length,
          channels: chs.length,
          assignments: assigns.length,
          placements: placements.length,
          streams: streams.length,
        },
        tables: {
          channelCategories: cats,
          channels: chs,
          channelCategoryAssignments: assigns,
          channelPlacements: placements,
          channelStreams: streams,
        },
      },
      null,
      2
    ),
    'utf8'
  );

  return {
    backupPath,
    filename,
    channelCount: chs.length,
    streamCount: streams.length,
    categoryCount: cats.length,
  };
}

export async function ensureImportChannelCategories(): Promise<Map<string, number>> {
  const existing = await db.select().from(channelCategories);
  const bySlug = new Map(existing.map((c) => [c.slug, c]));
  const idMap = new Map<string, number>();

  for (const def of CATEGORY_DEFINITIONS) {
    const found = bySlug.get(def.slug);
    if (found) {
      idMap.set(def.slug, found.id);
    } else {
      const [inserted] = await db
        .insert(channelCategories)
        .values({
          name: def.name,
          slug: def.slug,
          description: def.description,
          language: def.language,
          categoryType: def.categoryType,
          sortOrder: def.sortOrder,
          isActive: true,
        })
        .returning();
      idMap.set(def.slug, inserted.id);
    }
  }

  for (const c of existing) {
    if (!idMap.has(c.slug)) idMap.set(c.slug, c.id);
  }
  return idMap;
}

function buildExistingIndexes(
  existingChannels: Array<typeof channels.$inferSelect>,
  existingStreams: Array<typeof channelStreams.$inferSelect>
) {
  const bySlug = new Map<string, typeof channels.$inferSelect>();
  const byStrictNorm = new Map<string, typeof channels.$inferSelect>();
  const bySoftNorm = new Map<string, typeof channels.$inferSelect>();
  const streamUrlsByChannel = new Map<number, Set<string>>();
  const allExistingUrlSet = new Set<string>();

  for (const ch of existingChannels) {
    bySlug.set(ch.slug, ch);
    const strict = normalizeStrictMatchKey(ch.name);
    if (strict && !byStrictNorm.has(strict)) byStrictNorm.set(strict, ch);
    const soft = normalizeChannelKey(ch.name);
    if (soft && !bySoftNorm.has(soft)) bySoftNorm.set(soft, ch);
  }

  for (const st of existingStreams) {
    const clean = cleanM3uUrl(st.streamUrl);
    allExistingUrlSet.add(clean);
    const set = streamUrlsByChannel.get(st.channelId) || new Set<string>();
    set.add(clean);
    streamUrlsByChannel.set(st.channelId, set);
  }

  return { bySlug, byStrictNorm, bySoftNorm, streamUrlsByChannel, allExistingUrlSet };
}

function findMatchingExistingChannel(
  entry: ClassifiedM3uEntry,
  indexes: ReturnType<typeof buildExistingIndexes>
): typeof channels.$inferSelect | undefined {
  const slugCandidate = toChannelSlug(entry.cleanName);
  const strict = normalizeStrictMatchKey(entry.cleanName);
  const soft = normalizeChannelKey(entry.cleanName);
  const aliasSlug =
    CHANNEL_ALIAS_BY_NORM[strict] ||
    CHANNEL_ALIAS_BY_NORM[soft] ||
    (strict.startsWith('fifaplus') || /^fifa\s*\+/i.test(entry.cleanName) ? 'fifa-plus' : undefined);

  return (
    (aliasSlug ? indexes.bySlug.get(aliasSlug) : undefined) ||
    indexes.bySlug.get(slugCandidate) ||
    indexes.byStrictNorm.get(strict) ||
    (soft.length >= 6 ? indexes.bySoftNorm.get(soft) : undefined)
  );
}

export async function previewM3uImport(
  rawPlaylists: string | string[],
  options?: M3uImportOptions
): Promise<{
  classified: ClassifiedM3uEntry[];
  items: M3uPreviewItem[];
  validationMap: Map<string, StreamValidationOutcome>;
  summary: {
    totalEntries: number;
    uniqueUrls: number;
    newChannels: number;
    mergeAlternatives: number;
    duplicates: number;
    invalidOrUnsupported: number;
    failedValidation: number;
    banglaEntries: number;
    sportsEntries: number;
    validationByStatus: Record<string, number>;
  };
}> {
  const chunks = Array.isArray(rawPlaylists) ? rawPlaylists : [rawPlaylists];
  const parsed: ParsedM3uEntry[] = [];
  for (let i = 0; i < chunks.length; i += 1) {
    parsed.push(...parseM3uPlaylist(chunks[i], options?.sourceLabel || `Source ${i + 1}`));
  }

  const classified = parsed.map(classifyM3uEntry);

  const shouldValidate = options?.validateUrls !== false;
  let validationMap: Map<string, StreamValidationOutcome>;
  if (options?.precomputedValidation) {
    validationMap = options.precomputedValidation;
  } else if (shouldValidate) {
    const vlcByUrl = new Map<string, string[]>();
    for (const c of classified) {
      if (c.vlcOptions.length > 0 && !vlcByUrl.has(c.cleanUrl)) {
        vlcByUrl.set(c.cleanUrl, c.vlcOptions);
      }
    }
    validationMap = await validateUrlsBatch(
      classified.map((c) => c.cleanUrl),
      { concurrency: options?.concurrency ?? 25, timeoutMs: options?.timeoutMs ?? 6500, vlcByUrl }
    );
  } else {
    validationMap = new Map();
    for (const c of classified) {
      const quickUnsupported =
        !c.cleanUrl ||
        !/^https?:\/\//i.test(c.cleanUrl) ||
        /\.mpd(\?|$)/i.test(c.cleanUrl) ||
        /\/cenc\.mpd/i.test(c.cleanUrl);
      validationMap.set(
        c.cleanUrl,
        quickUnsupported
          ? {
              valid: false,
              status: !c.cleanUrl || !/^https?:\/\//i.test(c.cleanUrl) ? 'unsupported_format' : 'unsupported_format',
              httpStatus: null,
              latencyMs: null,
              reason: !c.cleanUrl ? 'Empty URL' : 'Unsupported format/protocol',
            }
          : {
              valid: true,
              status: 'not_checked',
              httpStatus: null,
              latencyMs: null,
              reason: 'Validation deferred',
            }
      );
    }
  }

  const [existingChannels, existingStreams] = await Promise.all([
    db.select().from(channels).orderBy(asc(channels.id)),
    db.select().from(channelStreams).orderBy(asc(channelStreams.id)),
  ]);
  const indexes = buildExistingIndexes(existingChannels, existingStreams);

  const seenBatchUrls = new Set<string>();
  const seenBatchChannelKeys = new Map<string, { id: number | null; name: string }>();

  const items: M3uPreviewItem[] = [];
  const validationByStatus: Record<string, number> = {};
  let newChannels = 0;
  let mergeAlternatives = 0;
  let duplicates = 0;
  let invalidOrUnsupported = 0;
  let failedValidation = 0;
  let banglaEntries = 0;
  let sportsEntries = 0;

  for (const entry of classified) {
    if (entry.isBangla) banglaEntries += 1;
    if (entry.isSports) sportsEntries += 1;

    const val = validationMap.get(entry.cleanUrl) || {
      valid: false,
      status: 'invalid_url' as const,
      httpStatus: null,
      latencyMs: null,
      reason: 'Missing URL',
    };
    validationByStatus[val.status] = (validationByStatus[val.status] || 0) + 1;

    if (val.status === 'invalid_url' || val.status === 'unsupported_format') {
      invalidOrUnsupported += 1;
      items.push({
        index: entry.index,
        cleanName: entry.cleanName,
        cleanUrl: entry.cleanUrl,
        groupTitle: entry.groupTitle,
        logoUrl: entry.logoUrl,
        language: entry.language,
        country: entry.country,
        categorySlugs: entry.categorySlugs,
        sportSubcategory: entry.sportSubcategory,
        isBangla: entry.isBangla,
        isSports: entry.isSports,
        action: 'invalid_or_unsupported',
        matchedChannelId: null,
        matchedChannelName: null,
        validation: val,
        note: val.reason,
      });
      continue;
    }

    if (indexes.allExistingUrlSet.has(entry.cleanUrl) || seenBatchUrls.has(entry.cleanUrl)) {
      duplicates += 1;
      const matched = findMatchingExistingChannel(entry, indexes);
      items.push({
        index: entry.index,
        cleanName: entry.cleanName,
        cleanUrl: entry.cleanUrl,
        groupTitle: entry.groupTitle,
        logoUrl: entry.logoUrl,
        language: entry.language,
        country: entry.country,
        categorySlugs: entry.categorySlugs,
        sportSubcategory: entry.sportSubcategory,
        isBangla: entry.isBangla,
        isSports: entry.isSports,
        action: 'duplicate_url',
        matchedChannelId: matched?.id ?? null,
        matchedChannelName: matched?.name ?? null,
        validation: val,
        note: indexes.allExistingUrlSet.has(entry.cleanUrl)
          ? 'URL already configured in database'
          : 'Duplicate URL in uploaded playlist',
      });
      continue;
    }

    seenBatchUrls.add(entry.cleanUrl);

    if (!val.valid) {
      failedValidation += 1;
      const matched = findMatchingExistingChannel(entry, indexes);
      const allowOfflineBangla = options?.alwaysImportBanglaEvenIfOffline && entry.isBangla;
      if (options?.onlyImportValid !== false && !allowOfflineBangla) {
        items.push({
          index: entry.index,
          cleanName: entry.cleanName,
          cleanUrl: entry.cleanUrl,
          groupTitle: entry.groupTitle,
          logoUrl: entry.logoUrl,
          language: entry.language,
          country: entry.country,
          categorySlugs: entry.categorySlugs,
          sportSubcategory: entry.sportSubcategory,
          isBangla: entry.isBangla,
          isSports: entry.isSports,
          action: 'failed_validation',
          matchedChannelId: matched?.id ?? null,
          matchedChannelName: matched?.name ?? null,
          validation: val,
          note: val.reason,
        });
        continue;
      }
    }

    const matched = findMatchingExistingChannel(entry, indexes);
    const batchKey = normalizeStrictMatchKey(entry.cleanName);

    if (matched) {
      mergeAlternatives += 1;
      items.push({
        index: entry.index,
        cleanName: entry.cleanName,
        cleanUrl: entry.cleanUrl,
        groupTitle: entry.groupTitle,
        logoUrl: entry.logoUrl,
        language: entry.language,
        country: entry.country,
        categorySlugs: entry.categorySlugs,
        sportSubcategory: entry.sportSubcategory,
        isBangla: entry.isBangla,
        isSports: entry.isSports,
        action: 'merge_alternative_url',
        matchedChannelId: matched.id,
        matchedChannelName: matched.name,
        validation: val,
        note: `Add as alternative stream for ${matched.name}`,
      });
    } else if (seenBatchChannelKeys.has(batchKey)) {
      mergeAlternatives += 1;
      const batchTarget = seenBatchChannelKeys.get(batchKey)!;
      items.push({
        index: entry.index,
        cleanName: entry.cleanName,
        cleanUrl: entry.cleanUrl,
        groupTitle: entry.groupTitle,
        logoUrl: entry.logoUrl,
        language: entry.language,
        country: entry.country,
        categorySlugs: entry.categorySlugs,
        sportSubcategory: entry.sportSubcategory,
        isBangla: entry.isBangla,
        isSports: entry.isSports,
        action: 'merge_alternative_url',
        matchedChannelId: batchTarget.id,
        matchedChannelName: batchTarget.name,
        validation: val,
        note: `Merge alternative stream with ${batchTarget.name}`,
      });
    } else {
      newChannels += 1;
      seenBatchChannelKeys.set(batchKey, { id: null, name: entry.cleanName });
      items.push({
        index: entry.index,
        cleanName: entry.cleanName,
        cleanUrl: entry.cleanUrl,
        groupTitle: entry.groupTitle,
        logoUrl: entry.logoUrl,
        language: entry.language,
        country: entry.country,
        categorySlugs: entry.categorySlugs,
        sportSubcategory: entry.sportSubcategory,
        isBangla: entry.isBangla,
        isSports: entry.isSports,
        action: 'new_channel',
        matchedChannelId: null,
        matchedChannelName: null,
        validation: val,
        note: `Create new channel (${entry.categorySlugs.join(', ')})`,
      });
    }
  }

  return {
    classified,
    items,
    validationMap,
    summary: {
      totalEntries: classified.length,
      uniqueUrls: new Set(classified.map((c) => c.cleanUrl).filter(Boolean)).size,
      newChannels,
      mergeAlternatives,
      duplicates,
      invalidOrUnsupported,
      failedValidation,
      banglaEntries,
      sportsEntries,
      validationByStatus,
    },
  };
}

export async function executeM3uImport(
  rawPlaylists: string | string[],
  options?: M3uImportOptions & { createBackup?: boolean; backupTag?: string }
): Promise<M3uImportReport> {
  const backup =
    options?.createBackup !== false
      ? await createChannelsBackupSnapshot(options?.backupTag || 'm3u-import')
      : null;

  const catIdBySlug = await ensureImportChannelCategories();
  const preview = await previewM3uImport(rawPlaylists, options);

  const [existingChannelsBeforeRows, existingStreamsBeforeRows, existingAssigns] = await Promise.all([
    db.select().from(channels).orderBy(asc(channels.id)),
    db.select().from(channelStreams).orderBy(asc(channelStreams.id)),
    db.select().from(channelCategoryAssignments),
  ]);

  const existingChannelsBefore = existingChannelsBeforeRows.length;
  const indexes = buildExistingIndexes(existingChannelsBeforeRows, existingStreamsBeforeRows);
  const assignSet = new Set(existingAssigns.map((a) => `${a.channelId}:${a.categoryId}`));

  let nextChannelNumber = existingChannelsBeforeRows.reduce(
    (max, ch) => Math.max(max, ch.channelNumber || 0),
    100
  );
  let nextSortOrder = existingChannelsBeforeRows.reduce(
    (max, ch) => Math.max(max, ch.sortOrder || 0),
    100
  );

  const maxPriorityByChannel = new Map<number, number>();
  for (const st of existingStreamsBeforeRows) {
    maxPriorityByChannel.set(
      st.channelId,
      Math.max(maxPriorityByChannel.get(st.channelId) || 0, st.configuredOrder || st.priority || 0)
    );
  }

  let newChannelsAdded = 0;
  let newAlternativeStreamsAdded = 0;
  const updatedExistingChannelIds = new Set<number>();
  const banglaAddedNames: string[] = [];
  const banglaUpdatedNames = new Set<string>();
  let banglaStreamsAdded = 0;
  let sportsNewAdded = 0;
  const sportsUpdatedIds = new Set<number>();
  let sportsStreamsAdded = 0;
  const failedEntries: M3uImportReport['failedEntries'] = [];

  async function assignCategories(channelId: number, catSlugs: string[]) {
    for (const slug of catSlugs) {
      const catId = catIdBySlug.get(slug);
      if (!catId) continue;
      const key = `${channelId}:${catId}`;
      if (!assignSet.has(key)) {
        await db
          .insert(channelCategoryAssignments)
          .values({ channelId, categoryId: catId })
          .onConflictDoNothing();
        assignSet.add(key);
      }
    }
  }

  for (let i = 0; i < preview.items.length; i += 1) {
    const item = preview.items[i];
    const classified = preview.classified[i];

    if (item.action === 'invalid_or_unsupported' || item.action === 'failed_validation') {
      failedEntries.push({
        name: item.cleanName,
        url: item.cleanUrl,
        groupTitle: item.groupTitle,
        status: item.validation.status,
        reason: item.validation.reason,
      });
      continue;
    }

    if (item.action === 'duplicate_url') {
      // Ensure existing matched channel gets any missing Bangla/Sports category enrichment without altering its streams
      if (item.matchedChannelId) {
        await assignCategories(item.matchedChannelId, classified.categorySlugs);
      }
      continue;
    }

    // Either new_channel or merge_alternative_url
    let targetChannel = findMatchingExistingChannel(classified, indexes);
    const isValidStream = item.validation.valid && item.validation.status !== 'not_checked';
    const streamHealthStatus =
      isValidStream
        ? 'healthy'
        : options?.markFailedAsOffline
          ? 'offline'
          : 'unknown';

    if (!targetChannel) {
      let baseSlug = toChannelSlug(classified.cleanName);
      let uniqueSlug = baseSlug;
      let suffixNum = 2;
      while (indexes.bySlug.has(uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${suffixNum++}`;
      }

      nextChannelNumber += 1;
      nextSortOrder += 1;
      const desc = classified.sportSubcategory
        ? `${classified.cleanName} — Live ${classified.sportSubcategory} broadcast (${classified.country}).`
        : `${classified.cleanName} — ${classified.language} Live TV broadcast (${classified.country}).`;

      const [created] = await db
        .insert(channels)
        .values({
          name: classified.cleanName,
          slug: uniqueSlug,
          channelNumber: nextChannelNumber,
          logoUrl: classified.logoUrl || '/assets/channel-logos/vexora-live.png',
          description: desc,
          country: classified.country,
          language: classified.language,
          isFeatured: classified.isBangla && nextChannelNumber <= 30,
          isPublished: true,
          showOnHomepage: true,
          showOnLiveTv: true,
          sortOrder: nextSortOrder,
          placements: classified.isSports ? ['homepage_live', 'sports_bar'] : ['homepage_live'],
          currentHealthStatus: streamHealthStatus,
          autoFailoverEnabled: true,
          lastCheckedAt: new Date(),
        })
        .returning();

      targetChannel = created;
      indexes.bySlug.set(created.slug, created);
      const strict = normalizeStrictMatchKey(created.name);
      if (strict && !indexes.byStrictNorm.has(strict)) indexes.byStrictNorm.set(strict, created);
      const soft = normalizeChannelKey(created.name);
      if (soft && !indexes.bySoftNorm.has(soft)) indexes.bySoftNorm.set(soft, created);
      indexes.streamUrlsByChannel.set(created.id, new Set());

      newChannelsAdded += 1;
      if (classified.isBangla) banglaAddedNames.push(created.name);
      if (classified.isSports) sportsNewAdded += 1;

      await db
        .insert(channelPlacements)
        .values({
          channelId: created.id,
          placementKey: classified.isSports ? 'sports_bar' : 'homepage_live',
          sortOrder: nextSortOrder,
        })
        .onConflictDoNothing();
    } else {
      // Existing channel: preserve ID, name, custom logo, channelNumber!
      // Only fill missing logo/description if blank/generic, and ensure language/Bangla/Sports categories are linked.
      const patch: Partial<typeof channels.$inferInsert> = {};
      if (
        classified.logoUrl &&
        (!targetChannel.logoUrl ||
          targetChannel.logoUrl.startsWith('data:image/svg') ||
          targetChannel.logoUrl === '/assets/channel-logos/vexora-live.png')
      ) {
        patch.logoUrl = classified.logoUrl;
      }
      if (classified.isBangla && (targetChannel.language || '').toLowerCase() !== 'bangla') {
        patch.language = 'Bangla';
      }
      if (Object.keys(patch).length > 0) {
        patch.updatedAt = new Date();
        await db.update(channels).set(patch).where(eq(channels.id, targetChannel.id));
      }
    }

    await assignCategories(targetChannel.id, classified.categorySlugs);

    const channelUrlSet = indexes.streamUrlsByChannel.get(targetChannel.id) || new Set<string>();
    if (!channelUrlSet.has(classified.cleanUrl)) {
      const nextPrio = (maxPriorityByChannel.get(targetChannel.id) || 0) + 1;
      maxPriorityByChannel.set(targetChannel.id, nextPrio);

      const labelTag = classified.metaTags.length > 0 ? ` (${classified.metaTags.join(', ')})` : '';
      const [insertedStream] = await db
        .insert(channelStreams)
        .values({
          channelId: targetChannel.id,
          label: `Source ${nextPrio}${labelTag}`,
          streamUrl: classified.cleanUrl,
          priority: nextPrio,
          configuredOrder: nextPrio,
          manualPriority: nextPrio,
          dynamicPriority: nextPrio,
          isActive: true,
          healthStatus: streamHealthStatus,
          healthScore: isValidStream ? 92 : streamHealthStatus === 'offline' ? 25 : 72,
          responseTimeMs: item.validation.latencyMs,
          lastHttpStatus: item.validation.httpStatus,
          lastError: isValidStream ? null : item.validation.reason,
          videoOk: isValidStream,
          audioOk: isValidStream,
          lastCheckedAt: new Date(),
          lastSuccessAt: isValidStream ? new Date() : null,
          lastFailureAt: streamHealthStatus === 'offline' ? new Date() : null,
        })
        .returning();

      channelUrlSet.add(classified.cleanUrl);
      indexes.streamUrlsByChannel.set(targetChannel.id, channelUrlSet);
      indexes.allExistingUrlSet.add(classified.cleanUrl);

      if (!targetChannel.activeStreamId) {
        await db
          .update(channels)
          .set({
            activeStreamId: insertedStream.id,
            currentHealthStatus: isValidStream ? 'healthy' : streamHealthStatus,
            updatedAt: new Date(),
          })
          .where(eq(channels.id, targetChannel.id));
        targetChannel.activeStreamId = insertedStream.id;
      }

      newAlternativeStreamsAdded += 1;
      if (existingChannelsBeforeRows.some((ec) => ec.id === targetChannel!.id)) {
        updatedExistingChannelIds.add(targetChannel.id);
        if (classified.isBangla) banglaUpdatedNames.add(targetChannel.name);
        if (classified.isSports) sportsUpdatedIds.add(targetChannel.id);
      }
      if (classified.isBangla) banglaStreamsAdded += 1;
      if (classified.isSports) sportsStreamsAdded += 1;
    }
  }

  // Re-query final database counts for accurate report
  const [finalChannels, finalCats, finalAssigns] = await Promise.all([
    db.select().from(channels),
    db.select().from(channelCategories),
    db.select().from(channelCategoryAssignments),
  ]);

  const catSlugById = new Map(finalCats.map((c) => [c.id, c.slug]));
  const categoryCounts: Record<string, number> = {};
  const channelCatSlugsMap = new Map<number, Set<string>>();
  for (const a of finalAssigns) {
    const slug = catSlugById.get(a.categoryId);
    if (!slug) continue;
    categoryCounts[slug] = (categoryCounts[slug] || 0) + 1;
    const set = channelCatSlugsMap.get(a.channelId) || new Set<string>();
    set.add(slug);
    channelCatSlugsMap.set(a.channelId, set);
  }

  const totalBanglaAfter = finalChannels.filter(
    (c) =>
      (c.language || '').toLowerCase() === 'bangla' ||
      channelCatSlugsMap.get(c.id)?.has('bangla-channels')
  ).length;

  const totalSportsAfter = finalChannels.filter((c) =>
    channelCatSlugsMap.get(c.id)?.has('sports-channels')
  ).length;

  const passedCount = Array.from(preview.validationMap.values()).filter((v) => v.valid).length;
  const unsupportedCount = Array.from(preview.validationMap.values()).filter(
    (v) => v.status === 'unsupported_format' || v.status === 'invalid_url'
  ).length;
  const failedCount = preview.validationMap.size - passedCount - unsupportedCount;

  invalidatePublicCatalogCaches();

  return {
    executedAt: new Date().toISOString(),
    backupFile: backup?.filename || null,
    totalSourceEntriesFound: preview.summary.totalEntries,
    uniqueUrlsInSource: preview.summary.uniqueUrls,
    existingChannelsBefore,
    existingChannelsAfter: finalChannels.length,
    existingChannelsPreserved: existingChannelsBefore,
    newChannelsAdded,
    existingChannelsUpdatedWithNewUrls: updatedExistingChannelIds.size,
    newAlternativeStreamsAdded,
    duplicatesSkipped: preview.summary.duplicates,
    invalidOrUnsupportedSkipped: preview.summary.invalidOrUnsupported,
    banglaSummary: {
      entriesInSource: preview.summary.banglaEntries,
      newAdded: banglaAddedNames.length,
      existingUpdated: banglaUpdatedNames.size,
      streamsAdded: banglaStreamsAdded,
      totalBanglaChannelsAfter: totalBanglaAfter,
      addedNames: banglaAddedNames,
      updatedNames: Array.from(banglaUpdatedNames),
    },
    sportsSummary: {
      entriesInSource: preview.summary.sportsEntries,
      newAdded: sportsNewAdded,
      existingUpdated: sportsUpdatedIds.size,
      streamsAdded: sportsStreamsAdded,
      totalSportsChannelsAfter: totalSportsAfter,
      bySubcategory: {
        football: categoryCounts['football-channels'] || 0,
        cricket: categoryCounts['cricket-channels'] || 0,
        motorsport: categoryCounts['motorsport-channels'] || 0,
        otherSports: categoryCounts['other-sports-channels'] || 0,
      },
    },
    categoryBreakdownAfter: categoryCounts,
    validationSummary: {
      checkedCount: preview.validationMap.size,
      passedCount,
      failedCount,
      unsupportedCount,
      byStatus: preview.summary.validationByStatus,
    },
    failedEntries,
  };
}
