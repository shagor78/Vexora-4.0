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

const TOP_AND_ORDERED_MARKER_KEY = 'ordered_top_channels_and_top72_v1';

interface TopStreamSeedEntry {
  targetSlug: string;
  createIfMissing?: {
    name: string;
    logoUrl: string;
    description: string;
    country: string;
    language: string;
    isFeatured?: boolean;
    categories: string[];
  };
  streams: Array<{ label: string; url: string }>;
}

const TOP_72_ENTRIES: TopStreamSeedEntry[] = [
  {
    targetSlug: 'willow-cricket-xtra',
    createIfMissing: {
      name: 'Willow Cricket Xtra',
      logoUrl: '/assets/channel-logos/willow-cricket-xtra.png',
      description: 'Live international cricket coverage, series highlights, and tournament feeds.',
      country: 'United States',
      language: 'English',
      isFeatured: true,
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'USA Willow Cricket Xtra HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/16960' },
    ],
  },
  {
    targetSlug: 'willow-hd-tv',
    streams: [
      { label: 'USA Willow Cricket HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/1114' },
    ],
  },
  {
    targetSlug: 'fubo-sports-network',
    createIfMissing: {
      name: 'Fubo Sports Network',
      logoUrl: '/assets/channel-logos/fubo-sports-network.png',
      description: '24/7 live sports coverage, highlights, and original athletic programming.',
      country: 'United States',
      language: 'English',
      isFeatured: true,
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'CA Fubo Sports 4K', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/20626' },
      { label: 'USA Fubo Sports Network HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/22060' },
    ],
  },
  {
    targetSlug: 'cbs-sports-golazo',
    createIfMissing: {
      name: 'CBS Sports Golazo',
      logoUrl: '/assets/channel-logos/cbs-sports-golazo.png',
      description: 'Nonstop global football and soccer studio coverage and live matches.',
      country: 'United States',
      language: 'English',
      isFeatured: true,
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'USA CBS Sports Golazo HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/21555' },
    ],
  },
  {
    targetSlug: 'sky-sports-tennis',
    createIfMissing: {
      name: 'Sky Sports Tennis',
      logoUrl: '/assets/channel-logos/sky-sports-tennis.png',
      description: 'Dedicated ATP and WTA tour coverage, Grand Slam highlights, and analysis.',
      country: 'United Kingdom',
      language: 'English',
      isFeatured: true,
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'UK FHD Sky Sports Tennis', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/18400' },
      { label: 'UK HD Sky Sports Tennis', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/18401' },
      { label: 'HEVC FHD Sky Sports Tennis', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/18403' },
      { label: 'HEVC HD Sky Sports Tennis', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/18404' },
      { label: 'UK SD Sky Sports Tennis', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/18402' },
    ],
  },
  {
    targetSlug: 'sky-sport-select-nz',
    createIfMissing: {
      name: 'Sky Sport Select NZ',
      logoUrl: '/assets/channel-logos/sky-sport-select-nz.png',
      description: 'New Zealand flagship live sports, rugby, and international competitions.',
      country: 'New Zealand',
      language: 'English',
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'FHD Sky Sports NZ Select', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/18265' },
    ],
  },
  {
    targetSlug: 'sky-sport-premier-league-nz',
    createIfMissing: {
      name: 'Sky Sport Premier League NZ',
      logoUrl: '/assets/channel-logos/sky-sport-premier-league-nz.png',
      description: 'Live Premier League matches and football programming in New Zealand.',
      country: 'New Zealand',
      language: 'English',
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'FHD Sky Sports NZ Premier League', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/18263' },
    ],
  },
  {
    targetSlug: 'sky-sports-news',
    streams: [
      { label: 'UK FHD 50FPS Sky Sports News', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/15555' },
      { label: 'HEVC FHD Sky Sports News', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5749' },
      { label: 'HEVC HD Sky Sports News', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/13096' },
    ],
  },
  {
    targetSlug: 'sky-sports-racing',
    createIfMissing: {
      name: 'Sky Sports Racing',
      logoUrl: '/assets/channel-logos/sky-sports-racing.png',
      description: 'Live thoroughbred horse racing and motorsport coverage.',
      country: 'United Kingdom',
      language: 'English',
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'UK FHD 50FPS Sky Sports Racing', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/15554' },
      { label: 'HEVC FHD Sky Sports Racing', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5751' },
      { label: 'UK HD Sky Sports Racing', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/13095' },
      { label: 'HEVC HD Sky Sports Racing', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5766' },
    ],
  },
  {
    targetSlug: 'sky-sports-mix',
    createIfMissing: {
      name: 'Sky Sports Mix',
      logoUrl: '/assets/channel-logos/sky-sports-mix.png',
      description: 'Multi-sport live events, highlights, and sports documentaries.',
      country: 'United Kingdom',
      language: 'English',
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'UK FHD 50FPS Sky Sports Mix', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/15553' },
      { label: 'HEVC FHD Sky Sports Mix', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5748' },
      { label: 'HEVC HD Sky Sports Mix', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5763' },
    ],
  },
  {
    targetSlug: 'sky-sports-plus',
    createIfMissing: {
      name: 'Sky Sports+',
      logoUrl: '/assets/channel-logos/sky-sports-plus.png',
      description: 'Extended live match streams across football, rugby, and tennis.',
      country: 'United Kingdom',
      language: 'English',
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'UK FHD 50FPS Sky Sports+', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/15552' },
      { label: 'HEVC FHD Sky Sports+', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5742' },
      { label: 'HEVC HD Sky Sports+', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5757' },
    ],
  },
  {
    targetSlug: 'sky-sports-action',
    createIfMissing: {
      name: 'Sky Sports Action',
      logoUrl: '/assets/channel-logos/sky-sports-action.png',
      description: 'NFL, rugby union, boxing, and high-octane live sports broadcasts.',
      country: 'United Kingdom',
      language: 'English',
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'UK FHD 50FPS Sky Sports Action', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/15551' },
      { label: 'HEVC FHD Sky Sports Action', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5741' },
      { label: 'HEVC HD Sky Sports Action', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5756' },
    ],
  },
  {
    targetSlug: 'sky-sports-f1',
    streams: [
      { label: 'UK FHD 50FPS Sky Sports F1', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/15550' },
      { label: 'HEVC FHD Sky Sports F1', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5744' },
      { label: 'HEVC HD Sky Sports F1', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5759' },
    ],
  },
  {
    targetSlug: 'sky-sports-cricket-hd',
    createIfMissing: {
      name: 'Sky Sports Cricket HD',
      logoUrl: '/assets/channel-logos/sky-sports-cricket.png',
      description: 'Live Test, ODI, T20 cricket matches, and expert studio coverage.',
      country: 'United Kingdom',
      language: 'English',
      isFeatured: true,
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'UK FHD 50FPS Sky Sports Cricket', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/15549' },
      { label: 'HEVC FHD Sky Sports Cricket', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5743' },
      { label: 'HEVC HD Sky Sports Cricket', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5758' },
    ],
  },
  {
    targetSlug: 'sky-sports-golf',
    streams: [
      { label: 'UK FHD 50FPS Sky Sports Golf', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/15548' },
      { label: 'HEVC FHD Sky Sports Golf', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5746' },
      { label: 'HEVC HD Sky Sports Golf', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5761' },
    ],
  },
  {
    targetSlug: 'sky-sports-premier-league',
    createIfMissing: {
      name: 'Sky Sports Premier League',
      logoUrl: '/assets/channel-logos/sky-sports-premier-league.png',
      description: 'Dedicated English Premier League live matches and studio analysis.',
      country: 'United Kingdom',
      language: 'English',
      isFeatured: true,
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'UK FHD 50FPS Sky Sports PL', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/15546' },
      { label: 'HEVC FHD Sky Sports PL', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5750' },
      { label: 'HEVC HD Sky Sports PL', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5765' },
    ],
  },
  {
    targetSlug: 'sky-sports-football',
    createIfMissing: {
      name: 'Sky Sports Football',
      logoUrl: '/assets/channel-logos/sky-sports-football.png',
      description: 'EFL Championship, Scottish Premiership, and international football.',
      country: 'United Kingdom',
      language: 'English',
      isFeatured: true,
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'HEVC FHD Sky Sports Football', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5745' },
      { label: 'HEVC HD Sky Sports Football', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/5760' },
    ],
  },
  {
    targetSlug: 'spectrum-sportsnet-dodgers',
    createIfMissing: {
      name: 'Spectrum SportsNet Dodgers',
      logoUrl: '/assets/channel-logos/spectrum-sportsnet-dodgers.png',
      description: 'Regional baseball broadcasts, pre-game shows, and Dodgers coverage.',
      country: 'United States',
      language: 'English',
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'USA Spectrum SportsNet Dodgers', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/10058' },
    ],
  },
  {
    targetSlug: 'sky-news',
    streams: [
      { label: 'Peacock Live Sky News HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/14395' },
    ],
  },
  {
    targetSlug: 'nbc-news-now',
    createIfMissing: {
      name: 'NBC News NOW',
      logoUrl: '/assets/channel-logos/nbc-news-now.png',
      description: '24/7 live breaking news, investigative reporting, and analysis from NBC.',
      country: 'United States',
      language: 'English',
      isFeatured: true,
      categories: ['news-channels', 'english-channels'],
    },
    streams: [
      { label: 'Peacock Live NBC News NOW', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/14380' },
    ],
  },
  {
    targetSlug: 'espn',
    streams: [
      { label: 'DSTV ESPN HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/13856' },
    ],
  },
  {
    targetSlug: 'espn-2-united-states-hd',
    streams: [
      { label: 'DSTV ESPN2 HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/13855' },
    ],
  },
  {
    targetSlug: 'fox-sports-deportes',
    createIfMissing: {
      name: 'Fox Sports Deportes',
      logoUrl: '/assets/channel-logos/fox-sports-deportes.png',
      description: 'Live international football, combat sports, and studio shows.',
      country: 'United States',
      language: 'Spanish',
      categories: ['sports-channels'],
    },
    streams: [
      { label: 'USA Fox Sports Deportes HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/13160' },
    ],
  },
  {
    targetSlug: 'tnt-sports-box-office',
    createIfMissing: {
      name: 'TNT Sports Box Office',
      logoUrl: '/assets/channel-logos/tnt-sports-box-office.png',
      description: 'Championship boxing, UFC fight nights, and premier live sports.',
      country: 'United Kingdom',
      language: 'English',
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'UK FHD TNT Sports Box Office', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/10076' },
      { label: 'HEVC FHD TNT Sports Box Office', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/10079' },
      { label: 'UK HD TNT Sports Box Office', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/10077' },
      { label: 'UK SD TNT Sports Box Office', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/10078' },
    ],
  },
  {
    targetSlug: 'sportsnet-west',
    createIfMissing: {
      name: 'Sportsnet West',
      logoUrl: '/assets/channel-logos/sportsnet-west.png',
      description: 'Canadian NHL, NBA, MLB, and regional sports broadcasts.',
      country: 'Canada',
      language: 'English',
      categories: ['sports-channels', 'english-channels'],
    },
    streams: [
      { label: 'CA Sportsnet West HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/9931' },
    ],
  },
  {
    targetSlug: 'bein-sports-premium-1',
    createIfMissing: {
      name: 'beIN Sports Premium 1',
      logoUrl: '/assets/channel-logos/bein-sports-premium-1.png',
      description: 'UEFA Champions League, Premier League, and elite football coverage.',
      country: 'Qatar',
      language: 'Arabic',
      isFeatured: true,
      categories: ['sports-channels'],
    },
    streams: [
      { label: 'beIN Sports Premium HD 1', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/3196' },
    ],
  },
  {
    targetSlug: 'bein-sports-premium-2',
    createIfMissing: {
      name: 'beIN Sports Premium 2',
      logoUrl: '/assets/channel-logos/bein-sports-premium-2.png',
      description: 'European domestic leagues and major international tournaments.',
      country: 'Qatar',
      language: 'Arabic',
      categories: ['sports-channels'],
    },
    streams: [
      { label: 'beIN Sports Premium HD 2', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/3197' },
    ],
  },
  {
    targetSlug: 'bein-sports-hd-4',
    createIfMissing: {
      name: 'beIN Sports HD 4',
      logoUrl: '/assets/channel-logos/bein-sports-hd-4.png',
      description: 'Live football, tennis, and global sports feeds.',
      country: 'Qatar',
      language: 'Arabic',
      categories: ['sports-channels'],
    },
    streams: [
      { label: 'beIN Sports HD 4', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/3185' },
    ],
  },
  {
    targetSlug: 'amc-thrillers',
    createIfMissing: {
      name: 'AMC Thrillers',
      logoUrl: '/assets/channel-logos/amc-thrillers.png',
      description: '24/7 suspense cinema, crime thrillers, and genre series.',
      country: 'United States',
      language: 'English',
      categories: ['movie-channels', 'english-channels'],
    },
    streams: [
      { label: 'USA AMC Thrillers HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/22124' },
    ],
  },
  {
    targetSlug: 'paramount-event-20',
    createIfMissing: {
      name: 'Paramount Event 20',
      logoUrl: '/assets/channel-logos/paramount-event-20.png',
      description: 'Live Paramount cinema and special event broadcast channel.',
      country: 'United States',
      language: 'English',
      categories: ['movie-channels', 'english-channels'],
    },
    streams: [
      { label: 'Paramount Event 20 HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/22118' },
    ],
  },
  {
    targetSlug: 'paramount-event-19',
    createIfMissing: {
      name: 'Paramount Event 19',
      logoUrl: '/assets/channel-logos/paramount-event-19.png',
      description: 'Live Paramount cinema and special event broadcast channel.',
      country: 'United States',
      language: 'English',
      categories: ['movie-channels', 'english-channels'],
    },
    streams: [
      { label: 'Paramount Event 19 HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/22117' },
    ],
  },
  {
    targetSlug: 'paramount-event-18',
    createIfMissing: {
      name: 'Paramount Event 18',
      logoUrl: '/assets/channel-logos/paramount-event-18.png',
      description: 'Live Paramount cinema and special event broadcast channel.',
      country: 'United States',
      language: 'English',
      categories: ['movie-channels', 'english-channels'],
    },
    streams: [
      { label: 'Paramount Event 18 HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/22116' },
    ],
  },
  {
    targetSlug: 'amc-plus',
    createIfMissing: {
      name: 'AMC+',
      logoUrl: '/assets/channel-logos/amc-plus.png',
      description: 'Acclaimed original series, cinema premieres, and curated films.',
      country: 'United States',
      language: 'English',
      isFeatured: true,
      categories: ['movie-channels', 'english-channels'],
    },
    streams: [
      { label: 'USA AMC+ HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/4949' },
    ],
  },
  {
    targetSlug: 'hbo',
    streams: [
      { label: 'CA HBO 1 HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/2340' },
    ],
  },
  {
    targetSlug: 'hbo-2',
    streams: [
      { label: 'CA HBO 2 HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/2339' },
    ],
  },
  {
    targetSlug: 'amc',
    streams: [
      { label: 'CA AMC HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/2489' },
      { label: 'USA AMC Feed', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/1491' },
    ],
  },
  {
    targetSlug: 'cinemax',
    createIfMissing: {
      name: 'Cinemax',
      logoUrl: '/assets/channel-logos/cinemax.png',
      description: 'Blockbuster movies, action features, and original television series.',
      country: 'United States',
      language: 'English',
      isFeatured: true,
      categories: ['movie-channels', 'english-channels'],
    },
    streams: [
      { label: 'USA Cinemax HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/1442' },
    ],
  },
  {
    targetSlug: 'showtime-bet',
    createIfMissing: {
      name: 'Showtime BET',
      logoUrl: '/assets/channel-logos/showtime-bet.png',
      description: 'Premium feature films, drama series, and live specials.',
      country: 'United States',
      language: 'English',
      categories: ['movie-channels', 'english-channels'],
    },
    streams: [
      { label: 'USA FHD Showtime BET', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/4141' },
    ],
  },
  {
    targetSlug: 'starz-east',
    createIfMissing: {
      name: 'Starz East',
      logoUrl: '/assets/channel-logos/starz-east.png',
      description: 'Hit theatrical releases and flagship Starz original series.',
      country: 'United States',
      language: 'English',
      categories: ['movie-channels', 'english-channels'],
    },
    streams: [
      { label: 'USA Starz East HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/4142' },
    ],
  },
  {
    targetSlug: 'tvc-news',
    createIfMissing: {
      name: 'TVC News',
      logoUrl: '/assets/channel-logos/tvc-news.png',
      description: '24-hour international and African breaking news network.',
      country: 'International',
      language: 'English',
      categories: ['news-channels', 'english-channels'],
    },
    streams: [
      { label: 'UK SD TVC News', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/19638' },
    ],
  },
  {
    targetSlug: 'newsnation',
    createIfMissing: {
      name: 'NewsNation',
      logoUrl: '/assets/channel-logos/newsnation.png',
      description: 'US prime-time national news, live analysis, and special reports.',
      country: 'United States',
      language: 'English',
      categories: ['news-channels', 'english-channels'],
    },
    streams: [
      { label: 'US NewsNation HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/19393' },
    ],
  },
  {
    targetSlug: 'cbs-news',
    createIfMissing: {
      name: 'CBS News',
      logoUrl: '/assets/channel-logos/cbs-news.png',
      description: 'National breaking news coverage and live broadcasts from CBS.',
      country: 'United States',
      language: 'English',
      isFeatured: true,
      categories: ['news-channels', 'english-channels'],
    },
    streams: [
      { label: 'US CBS News National HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/18985' },
    ],
  },
  {
    targetSlug: 'cnn-international',
    streams: [
      { label: 'CA CNN International HD', url: 'http://trustnoone.blog:8080/fRMpnzwG/gfKyp8qA/18093' },
    ],
  },
];

interface OrderedSlotSpec {
  name: string;
  targetSlug?: string;
  logoOverride?: string;
  country?: string;
  language?: string;
  categories?: string[];
  defaultStreams?: Array<{ label: string; url: string }>;
}

const ORDERED_CHANNEL_LINEUP: OrderedSlotSpec[] = [
  { name: 'VEXORA LIVE', targetSlug: 'vexora-live', logoOverride: '/assets/channel-logos/vexora-live.png', country: 'Global', language: 'English', categories: ['entertainment', 'english-channels'] },
  { name: 'VEXORA SPORTS', targetSlug: 'vexora-sports', logoOverride: '/assets/channel-logos/vexora-sports.png', country: 'Global', language: 'English', categories: ['sports-channels', 'english-channels'] },
  { name: 'CNN', targetSlug: 'cnn' },
  { name: 'BBC News', targetSlug: 'bbc-news' },
  { name: 'TV ONE', targetSlug: 'tv-one' },
  { name: 'DW', targetSlug: 'dw-news' },
  { name: 'Peace TV English HD', targetSlug: 'peace-tv-english-hd' },
  { name: 'Channel I', targetSlug: 'channel-i', logoOverride: '/assets/channel-logos/channel-i.png', country: 'Bangladesh', language: 'Bangla', categories: ['bangla-channels', 'entertainment'] },
  { name: 'NTV', targetSlug: 'ntv-bangla', logoOverride: '/assets/channel-logos/ntv-bangla.png' },
  { name: 'Bangla Vision', targetSlug: 'banglavision' },
  { name: 'RTV', targetSlug: 'rtv' },
  { name: 'ATN Bangla', targetSlug: 'atn-bangla' },
  { name: 'ETV', targetSlug: 'etv' },
  { name: 'Maasranga TV', targetSlug: 'maasranga-tv' },
  { name: 'Deepto TV', targetSlug: 'deepto-tv' },
  { name: 'Somoy News TV', targetSlug: 'somoy-news-tv', logoOverride: '/assets/channel-logos/somoy-news-tv.png', country: 'Bangladesh', language: 'Bangla', categories: ['bangla-channels', 'news-channels'] },
  { name: 'T Sports HD', targetSlug: 't-sports-hd' },
  { name: 'Gazi TV', targetSlug: 'gazi-tv' },
  { name: 'Desh TV', targetSlug: 'desh-tv' },
  { name: 'Boishakhi TV', targetSlug: 'boishakhi-tv' },
  { name: 'Channel 9', targetSlug: 'channel-9' },
  { name: 'Channel 24', targetSlug: 'channel-24' },
  { name: 'Asian TV', targetSlug: 'asian-tv' },
  { name: 'ATN News', targetSlug: 'atn-news' },
  { name: 'Independent TV', targetSlug: 'independent-tv' },
  { name: 'SA TV', targetSlug: 'sa-tv' },
  { name: 'DBC News', targetSlug: 'dbc-news' },
  { name: 'Ekhon TV', targetSlug: 'ekhon-tv' },
  { name: 'News 24 BD', targetSlug: 'news24-bd' },
  { name: 'Duronto TV', targetSlug: 'duronto-tv' },
  { name: 'Bangla TV', targetSlug: 'bangla-tv' },
  { name: 'Ekattor TV', targetSlug: 'ekattor-tv' },
  { name: 'Jamuna TV', targetSlug: 'jamuna-tv' },
  { name: 'Mohona TV', targetSlug: 'mohona-tv' },
  { name: 'NEXUS TV', targetSlug: 'nexus-tv' },
  { name: 'Bijoy TV', targetSlug: 'bijoy-tv' },
  { name: 'Global TV', targetSlug: 'global-tv' },
  { name: 'My TV', targetSlug: 'my-tv' },
  { name: 'Ananda TV', targetSlug: 'ananda-tv' },
  { name: 'Nagorik TV', targetSlug: 'nagorik-tv' },
  { name: 'BTV World', targetSlug: 'btv-world' },
  { name: 'BTV CTG', targetSlug: 'btv-chattogram' },
  { name: 'BTV National', targetSlug: 'btv-national' },
  { name: 'BTV News', targetSlug: 'btv-news', logoOverride: '/assets/channel-logos/btv-news.png', country: 'Bangladesh', language: 'Bangla', categories: ['bangla-channels', 'news-channels'] },
  { name: 'Green TV HD', targetSlug: 'green-tv', logoOverride: '/assets/channel-logos/green-tv-hd.png', country: 'Bangladesh', language: 'Bangla', categories: ['bangla-channels', 'entertainment'] },
  { name: 'Thikana tv', targetSlug: 'thikana-tv', logoOverride: '/assets/channel-logos/thikana-tv.png', country: 'Bangladesh', language: 'Bangla', categories: ['bangla-channels', 'news-channels'] },
  { name: 'Sony Aath', targetSlug: 'sony-aath' },
  { name: 'Star Jalsha HD', targetSlug: 'star-jalsha-hd' },
  { name: 'ZEE Bangla HD', targetSlug: 'zee-bangla-hd' },
  { name: 'AKASH BANGLA TV', targetSlug: 'akash-bangla-tv' },
  { name: 'R Plus', targetSlug: 'r-plus' },
  { name: 'Rupshi Bangla', targetSlug: 'rupshi-bangla' },
  { name: 'Sangeet Bangla', targetSlug: 'sangeet-bangla' },
  { name: 'Colors Bangla', targetSlug: 'colors-bangla' },
  { name: 'Colors HD', targetSlug: 'colors-hd' },
  { name: 'Star Jalsha HD - Feed 2', targetSlug: 'star-jalsha-hd-feed-2', logoOverride: '/assets/aistudio/Star_Jalsha_HD__400x400__7ea522d3.jpg', country: 'India', language: 'Bangla', categories: ['bangla-channels', 'entertainment'] },
  { name: '9x Jhakaas', targetSlug: '9x-jhakaas' },
  { name: '9XM', targetSlug: '9xm' },
  { name: 'Manoranjan Movies', targetSlug: 'manoranjan-movies' },
  { name: 'Mastiii Music', targetSlug: 'mastiii-music' },
  { name: 'HiDost', targetSlug: 'hidost' },
  { name: 'Music India', targetSlug: 'music-india' },
  { name: 'News Time Bangla', targetSlug: 'news-time-bangla' },
  { name: 'R plus Gold', targetSlug: 'r-plus-gold' },
  { name: '9x Jalwa', targetSlug: '9x-jalwa' },
  { name: '9X Tashan', targetSlug: '9x-tashan' },
  { name: 'ANB News', targetSlug: 'anb-news' },
  { name: 'B4U Kadak', targetSlug: 'b4u-kadak' },
  { name: 'Dabangg', targetSlug: 'dabangg' },
  { name: 'Dhamaal', targetSlug: 'dhamaal' },
  { name: 'Dhinchaak', targetSlug: 'dhinchaak' },
  { name: 'Goldmines', targetSlug: 'goldmines' },
  { name: 'Goldmines Bollywood', targetSlug: 'goldmines-bollywood' },
  { name: 'Goldmines Movies', targetSlug: 'goldmines-movies' },
  { name: 'Khushboo', targetSlug: 'khushboo' },
  { name: 'Manoranjan TV', targetSlug: 'manoranjan-tv' },
  { name: 'Network 10', targetSlug: 'network-10' },
  { name: 'News 1 India', targetSlug: 'news1-india' },
  { name: 'Republic TV Bharat', targetSlug: 'republic-tv-bharat' },
  { name: 'Sadhna Prime News', targetSlug: 'sadhna-prime-news' },
  { name: 'Shemaroo TV', targetSlug: 'shemaroo-tv' },
  { name: 'TheQ', targetSlug: 'the-q' },
  { name: 'TV9 Bangla', targetSlug: 'tv9-bangla' },
  { name: 'APN', targetSlug: 'apn-news' },
  { name: 'Atrangii TV', targetSlug: 'atrangii-tv' },
  { name: 'Azzad TV', targetSlug: 'azzad-tv' },
  { name: 'Bflix', targetSlug: 'bflix-movies' },
  { name: 'Dangal', targetSlug: 'dangal' },
  { name: 'Dangal 2', targetSlug: 'dangal-2' },
  { name: 'MtunesPlus', targetSlug: 'mtunes-plus' },
  { name: 'Rongeen TV', targetSlug: 'rongeen-tv' },
  { name: 'Shemaroo Umang', targetSlug: 'shemaroo-umang' },
  { name: 'Afghan TV', targetSlug: 'afghan-tv' },
  { name: 'Aljazeera News', targetSlug: 'al-jazeera-news' },
  { name: 'B4U Movies India', targetSlug: 'b4u-movies-india', logoOverride: '/assets/channel-logos/b4u-movies-india.png' },
  { name: 'B4U Music', targetSlug: 'b4u-music' },
  { name: 'Movie live', targetSlug: 'movie-live' },
  { name: 'Movie Today', targetSlug: 'movie-today' },
  { name: 'NHK World Japan', targetSlug: 'nhk-world-japan' },
  { name: 'B4U Hitz', targetSlug: 'b4u-hitz' },
  { name: 'Dhamaka Movies', targetSlug: 'dhamaka-movies' },
  { name: 'India TV', targetSlug: 'india-tv' },
  { name: 'TRT World', targetSlug: 'trt-world' },
  { name: 'ZEE News', targetSlug: 'zee-news' },
  { name: 'NTV Itahari', targetSlug: 'ntv-itahari' },
  { name: 'Bloomberg TV', targetSlug: 'bloomberg-tv' },
  { name: 'Star Plus HD', targetSlug: 'star-plus-hd' },
  { name: 'Zee TV HD', targetSlug: 'zee-tv-hd' },
  { name: 'News India 24x7', targetSlug: 'news-india-24x7' },
  { name: 'Republic Bangla', targetSlug: 'republic-bangla' },
  { name: 'TV9 Bharatvarsh', targetSlug: 'tv9-bharatvarsh' },
  { name: 'ZEE 24 Ghanta', targetSlug: 'zee-24-ghanta' },
  { name: 'Kolkata TV', targetSlug: 'kolkata-tv' },
  { name: 'Peace TV Bangla HD', targetSlug: 'peace-tv-bangla-hd' },
  { name: 'Peace TV Urdu HD', targetSlug: 'peace-tv-urdu-hd' },
  { name: 'Channel Win', targetSlug: 'channel-win' },
  { name: 'Sony HD', targetSlug: 'sony-hd' },
  { name: 'Sony TV HD', targetSlug: 'sony-tv-hd', logoOverride: '/assets/channel-logos/sony-tv-hd.png', country: 'India', language: 'Hindi', categories: ['hindi-channels', 'entertainment'] },
  { name: 'Discovery Family', targetSlug: 'discovery-family' },
  { name: 'Disney Channel', targetSlug: 'disney-channel' },
  { name: 'Disney Junior', targetSlug: 'disney-junior' },
  { name: 'Disney XD', targetSlug: 'disney-xd' },
  { name: 'Family JR', targetSlug: 'family-jr' },
  { name: 'Nick Jr', targetSlug: 'nick-jr' },
  { name: 'Nicktoons', targetSlug: 'nicktoons' },
  { name: 'Nickelodeon', targetSlug: 'nickelodeon' },
  { name: 'PBS Kids', targetSlug: 'pbs-kids' },
  { name: 'Teen Nick', targetSlug: 'teennick' },
  { name: 'Universal Kids', targetSlug: 'universal-kids' },
  { name: 'YTV', targetSlug: 'ytv' },
  { name: 'Deen TV', targetSlug: 'deen-tv' },
  { name: 'Eman Channel', targetSlug: 'eman-channel' },
  { name: 'IQRA Bangla TV', targetSlug: 'iqra-bangla-tv' },
  { name: 'Islam Channel', targetSlug: 'islam-channel' },
  { name: 'Quran', targetSlug: 'quran-tv' },
  { name: 'SUNNAH', targetSlug: 'sunnah-tv' },
  { name: 'TAQBEER', targetSlug: 'taqbeer-tv' },
  { name: 'Animal Planet HD', targetSlug: 'animal-planet-hd' },
  { name: 'BRAVO', targetSlug: 'bravo' },
  { name: 'COMEDY CENTRAL', targetSlug: 'comedy-central' },
  { name: 'COOKING TV', targetSlug: 'cooking-tv' },
  { name: 'Discovery HD', targetSlug: 'discovery-hd' },
  { name: 'EPIX TV', targetSlug: 'epix-tv' },
  { name: 'FX TV', targetSlug: 'fx-tv' },
  { name: 'Food Network', targetSlug: 'food-network' },
  { name: 'GB NEWS', targetSlug: 'gb-news' },
  { name: 'HBO', targetSlug: 'hbo' },
  { name: 'Dhoom Music Bangla', targetSlug: 'dhoom-music-bangla' },
  { name: 'MADANI TV', targetSlug: 'madani-tv' },
  { name: 'HBO 2', targetSlug: 'hbo-2' },
  { name: 'HGTV', targetSlug: 'hgtv' },
  { name: 'HISTORY TV', targetSlug: 'history-channel' },
  { name: 'LAFF TV', targetSlug: 'laff-tv' },
  { name: 'LIFE TIME', targetSlug: 'lifetime' },
  { name: 'Nat Geo TV', targetSlug: 'nat-geo-tv' },
  { name: 'SKY CINEMA ANIMATION', targetSlug: 'sky-cinema-animation' },
  { name: 'SYFY TV', targetSlug: 'syfy-tv' },
  { name: 'TLC HD', targetSlug: 'tlc-hd' },
  { name: 'TNT TV', targetSlug: 'tnt-tv' },
  { name: 'Travel Channel', targetSlug: 'travel-channel' },
  { name: 'IBTV USA', targetSlug: 'ibtv-usa' },
  { name: 'WEATHER CHANNEL', targetSlug: 'the-weather-channel' },
  { name: 'beIN SPORTS', targetSlug: 'bein-sports' },
  { name: 'DD Sports', targetSlug: 'dd-sports' },
  { name: 'Golf Channel', targetSlug: 'golf-channel' },
  { name: 'PTV Sports', targetSlug: 'ptv-sports' },
  { name: 'Sports 18', targetSlug: 'sports-18' },
  { name: 'Star Sports 1 HD', targetSlug: 'star-sports-1-hd' },
  { name: 'Star Sports 2 HD', targetSlug: 'star-sports-2-hd' },
  { name: 'Star Sport Select 1', targetSlug: 'star-sports-select-1' },
  { name: 'Star Sport Select 2', targetSlug: 'star-sports-select-2' },
  { name: 'TNT Sports 1', targetSlug: 'tnt-sports-1' },
  { name: 'TNT Sports 2', targetSlug: 'tnt-sports-2' },
  { name: 'TNT Sports 3', targetSlug: 'tnt-sports-3' },
  { name: 'Sony Sports 1', targetSlug: 'sony-sports-1' },
  { name: 'Sony Sports 2', targetSlug: 'sony-sports-2' },
  { name: 'CNBC TV', targetSlug: 'cnbc-tv' },
  { name: 'CBS TV', targetSlug: 'cbs-tv' },
  { name: 'CP 24', targetSlug: 'cp24' },
  { name: 'MTV', targetSlug: 'mtv' },
  { name: 'USA TV', targetSlug: 'usa-network' },
  { name: 'MSNBC News', targetSlug: 'msnbc-news' },
  { name: 'TIME TV USA', targetSlug: 'time-tv-usa' },
  { name: 'Colors Bangla Cinema', targetSlug: 'colors-bangla-cinema' },
  { name: 'ABC NEWS', targetSlug: 'abc-news' },
  { name: 'Sky News', targetSlug: 'sky-news' },
  { name: 'Geo Super HD', targetSlug: 'geo-super' },
  { name: 'ESPN', targetSlug: 'espn' },
  { name: 'Willow HD TV', targetSlug: 'willow-hd-tv' },
  { name: 'Astro Cricket HD', targetSlug: 'astro-cricket-hd' },
  { name: 'A Sports', targetSlug: 'a-sports-hd' },
  { name: 'NFL Network', targetSlug: 'nfl-network' },
  { name: 'Hindi Khabar', targetSlug: 'hindi-khabar' },
  { name: 'News Nation', targetSlug: 'news-nation', logoOverride: '/assets/channel-logos/news-nation.png', country: 'India', language: 'Hindi', categories: ['hindi-channels', 'news-channels'] },
  { name: 'Taaza TV', targetSlug: 'taaza-tv' },
  { name: 'Assam Talks', targetSlug: 'assam-talks' },
  { name: 'Bharat Samachar', targetSlug: 'bharat-samachar' },
  { name: 'Movie Bangla', targetSlug: 'movie-bangla' },
  { name: 'Millennium TV', targetSlug: 'millennium-tv' },
  { name: 'NTV EUROPE', targetSlug: 'ntv-europe' },
  { name: 'ATN BANGLA UK', targetSlug: 'atn-bangla-uk' },
  { name: 'NANDAN TV', targetSlug: 'nandan-tv' },
  { name: 'WION', targetSlug: 'wion' },
  { name: 'VTV USA', targetSlug: 'vtv-usa' },
  { name: 'NBA TV', targetSlug: 'nba-tv' },
  { name: 'And TV HD', targetSlug: 'andtv-hd' },
  { name: 'And Pictures HD', targetSlug: 'andpictures-hd' },
  { name: 'NBC Sports', targetSlug: 'nbc-sports', logoOverride: '/assets/channel-logos/nbc-sports.png', country: 'United States', language: 'English', categories: ['sports-channels', 'english-channels'] },
  { name: 'Solh Sports', targetSlug: 'solh-sports', logoOverride: '/assets/channel-logos/solh-sports.png', country: 'International', language: 'English', categories: ['sports-channels', 'english-channels'] },
  { name: 'Fox Sports 1', targetSlug: 'fox-sports-1' },
  { name: 'Fox Sports 2', targetSlug: 'fox-sports-2' },
  { name: 'TSN 1', targetSlug: 'tsn-1' },
  { name: 'TSN 2', targetSlug: 'tsn-2' },
  { name: 'TSN 3', targetSlug: 'tsn-3' },
  { name: 'PSN 1 Sports', targetSlug: 'psn-1-sports', logoOverride: '/assets/channel-logos/psn-1-sports.png', country: 'International', language: 'English', categories: ['sports-channels', 'english-channels'] },
  { name: 'PSN 2 Sports', targetSlug: 'psn-2-sports', logoOverride: '/assets/channel-logos/psn-2-sports.png', country: 'International', language: 'English', categories: ['sports-channels', 'english-channels'] },
  { name: 'PSN 4 Sports', targetSlug: 'psn-4-sports', logoOverride: '/assets/channel-logos/psn-4-sports.png', country: 'International', language: 'English', categories: ['sports-channels', 'english-channels'] },
  { name: 'PSN 5 Sports', targetSlug: 'psn-5-sports', logoOverride: '/assets/channel-logos/psn-5-sports.png', country: 'International', language: 'English', categories: ['sports-channels', 'english-channels'] },
  { name: 'Zee Cinema HD', targetSlug: 'zee-cinema-hd' },
  { name: 'Axn HD', targetSlug: 'axn-hd' },
  { name: 'Star Life HD', targetSlug: 'star-life-hd' },
  { name: 'Cgtn News', targetSlug: 'cgtn-news' },
  { name: 'And Flix HD', targetSlug: 'andflix-hd' },
  { name: 'TNT SPORTS 1 HD', targetSlug: 'tnt-sports-1-hd', logoOverride: '/assets/aistudio/TNT_Sports_1_400x400__4c924240.jpg', country: 'United Kingdom', language: 'English', categories: ['sports-channels', 'english-channels'] },
  { name: 'SUPER SPORTS PSL', targetSlug: 'super-sports-psl', logoOverride: '/assets/channel-logos/super-sports-psl.png', country: 'South Africa', language: 'English', categories: ['sports-channels', 'english-channels'] },
  { name: 'Sky Sports Cricket HD', targetSlug: 'sky-sports-cricket-hd' },
  { name: 'Sky Sports GOLF', targetSlug: 'sky-sports-golf' },
  { name: 'Super Premier HD', targetSlug: 'super-premier-hd' },
  { name: 'Super Cricket HD 1', targetSlug: 'super-cricket-hd-1' },
  { name: 'Super Laliga HD', targetSlug: 'super-laliga-hd' },
  { name: 'TBS', targetSlug: 'tbs' },
  { name: 'Revolt', targetSlug: 'revolt' },
  { name: 'Fox News', targetSlug: 'fox-news' },
  { name: 'AXS TV', targetSlug: 'axs-tv' },
  { name: 'PIX11', targetSlug: 'pix11' },
  { name: 'Fox 5', targetSlug: 'fox-5' },
  { name: 'Fox Business', targetSlug: 'fox-business' },
  { name: 'Sky Nature', targetSlug: 'sky-nature' },
  { name: 'AccuWeather', targetSlug: 'accuweather' },
  { name: 'Aspark TV', targetSlug: 'aspark-tv' },
  { name: 'Cartoon Network', targetSlug: 'cartoon-network' },
  { name: 'Discovery Science', targetSlug: 'discovery-science' },
  { name: 'Discovery Turbo', targetSlug: 'discovery-turbo' },
  { name: 'ID TV', targetSlug: 'id-tv' },
  { name: 'Goal TV', targetSlug: 'goal-tv' },
  { name: 'FAST MUSIC', targetSlug: 'fast-music', logoOverride: '/assets/channel-logos/fast-music.png', country: 'France', language: 'English', categories: ['music-channels', 'english-channels'] },
  { name: 'NETRADIO VISION', targetSlug: 'netradio-vision', logoOverride: '/assets/channel-logos/netradio-vision.png', country: 'France', language: 'English', categories: ['music-channels', 'entertainment'] },
  { name: 'TZIK', targetSlug: 'tzik', logoOverride: '/assets/channel-logos/tzik.png', country: 'France', language: 'French', categories: ['music-channels', 'entertainment'], defaultStreams: [{ label: 'TZiK Live HLS', url: 'https://54627d4fc5996.streamlock.net/tzik/tzik/chunklist.m3u8' }] },
  { name: 'AMC', targetSlug: 'amc' },
  { name: 'BBC America', targetSlug: 'bbc-america' },
  { name: 'Colors Infinity HD', targetSlug: 'colors-infinity-hd' },
  { name: '4K Travel TV', targetSlug: '4k-travel-tv' },
  { name: 'Pitaara TV', targetSlug: 'pitaara-tv' },
  { name: 'Zee Bangla HD - Feed 2', targetSlug: 'zee-bangla-hd-feed-2', logoOverride: '/assets/aistudio/ZEE_Bangla_HD__400x400__c05f4ca7.jpg', country: 'India', language: 'Bangla', categories: ['bangla-channels', 'entertainment'] },
  { name: 'Sky Sports 2', targetSlug: 'sky-sports-2' },
  { name: 'Zee Bangla Sonar', targetSlug: 'zee-bangla-sonar', logoOverride: '/assets/channel-logos/zee-bangla-sonar.png' },
  { name: 'Makkah TV', targetSlug: 'makkah-tv', logoOverride: '/assets/channel-logos/makkah-tv.png', country: 'Saudi Arabia', language: 'Arabic', categories: ['religious-channels'] },
  { name: 'Madina Live', targetSlug: 'madina-live', logoOverride: '/assets/channel-logos/madina-live.png', country: 'Saudi Arabia', language: 'Arabic', categories: ['religious-channels'], defaultStreams: [{ label: 'Madina Live Broadcast', url: 'https://streaming.zaytonatube.com:8081/AlMadinatv/almadina21/index.m3u8' }] },
  { name: 'Unite8 Sports 1', targetSlug: 'unite8-sports-1', logoOverride: '/assets/channel-logos/unite8-sports-1.png', country: 'International', language: 'English', categories: ['sports-channels', 'english-channels'] },
  { name: 'Unite8 Sports 2', targetSlug: 'unite8-sports-2', logoOverride: '/assets/channel-logos/unite8-sports-2.png', country: 'International', language: 'English', categories: ['sports-channels', 'english-channels'] },
  { name: 'FIFA+', targetSlug: 'fifa-plus', logoOverride: '/assets/channel-logos/fifa-plus.png', country: 'International', language: 'English', categories: ['sports-channels', 'english-channels'] },
  { name: 'Z Bangla Sonar', targetSlug: 'z-bangla-sonar', logoOverride: '/assets/channel-logos/zee-bangla-sonar.png', country: 'India', language: 'Bangla', categories: ['bangla-channels', 'entertainment'] },
  { name: 'SportVei', targetSlug: 'sportvei', logoOverride: '/assets/channel-logos/sportvei.png', country: 'International', language: 'English', categories: ['sports-channels', 'english-channels'] },
];

function normAlphaNum(value: string): string {
  return value.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
}

function toSlug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'channel'
  );
}

export async function syncTop72AndOrderedChannelsOnce(): Promise<void> {
  const [marker] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, TOP_AND_ORDERED_MARKER_KEY));
  if (marker?.value === 'true') return;

  // Ensure all required channel categories exist (never deleting any existing ones)
  const requiredCategories = [
    { slug: 'news-channels', name: 'News', language: 'All', categoryType: 'genre', sortOrder: 1, isActive: true },
    { slug: 'sports-channels', name: 'Sports', language: 'All', categoryType: 'genre', sortOrder: 2, isActive: true },
    { slug: 'movie-channels', name: 'Movies', language: 'All', categoryType: 'genre', sortOrder: 3, isActive: true },
    { slug: 'entertainment', name: 'Entertainment', language: 'All', categoryType: 'genre', sortOrder: 4, isActive: true },
    { slug: 'kids-channels', name: 'Kids', language: 'All', categoryType: 'genre', sortOrder: 5, isActive: true },
    { slug: 'music-channels', name: 'Music', language: 'All', categoryType: 'genre', sortOrder: 6, isActive: true },
    { slug: 'bangla-channels', name: 'Bangla Channels', language: 'Bangla', categoryType: 'language', sortOrder: 7, isActive: false },
    { slug: 'hindi-channels', name: 'Hindi Channels', language: 'Hindi', categoryType: 'language', sortOrder: 8, isActive: false },
    { slug: 'english-channels', name: 'English Channels', language: 'English', categoryType: 'language', sortOrder: 9, isActive: false },
    { slug: 'religious-channels', name: 'Religion Channels', language: 'All', categoryType: 'genre', sortOrder: 10, isActive: false },
  ];

  const existingCats = await db.select().from(channelCategories);
  const catIdBySlug = new Map<string, number>(existingCats.map((c) => [c.slug, c.id]));

  for (const cat of requiredCategories) {
    if (!catIdBySlug.has(cat.slug)) {
      const [inserted] = await db
        .insert(channelCategories)
        .values({
          name: cat.name,
          slug: cat.slug,
          description: `${cat.name} Live TV channels`,
          language: cat.language,
          categoryType: cat.categoryType,
          sortOrder: cat.sortOrder,
          isActive: cat.isActive,
        })
        .returning();
      catIdBySlug.set(cat.slug, inserted.id);
    }
  }

  const allChannels = await db
    .select()
    .from(channels)
    .orderBy(asc(channels.sortOrder), asc(channels.id));
  const channelBySlug = new Map(allChannels.map((c) => [c.slug, c]));
  const channelByNorm = new Map<string, (typeof allChannels)[number]>();
  for (const ch of allChannels) {
    const k = normAlphaNum(ch.name);
    if (!channelByNorm.has(k)) channelByNorm.set(k, ch);
  }

  const allExistingStreams = await db.select().from(channelStreams);
  const streamsByChannel = new Map<number, typeof allExistingStreams>();
  for (const st of allExistingStreams) {
    const arr = streamsByChannel.get(st.channelId) || [];
    arr.push(st);
    streamsByChannel.set(st.channelId, arr);
  }

  const allCatAssigns = await db.select().from(channelCategoryAssignments);
  const assignSet = new Set(allCatAssigns.map((a) => `${a.channelId}:${a.categoryId}`));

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

  async function addStreamsIfMissing(
    channelId: number,
    entries: Array<{ label: string; url: string }>
  ) {
    const existing = streamsByChannel.get(channelId) || [];
    const existingUrls = new Set(existing.map((s) => s.streamUrl.trim()));
    let nextPriority =
      existing.length > 0 ? Math.max(...existing.map((s) => s.priority || 1)) + 1 : 1;

    for (const item of entries) {
      if (existingUrls.has(item.url.trim())) continue;
      const [inserted] = await db
        .insert(channelStreams)
        .values({
          channelId,
          label: item.label,
          streamUrl: item.url,
          priority: nextPriority++,
          isActive: true,
          healthStatus: 'healthy',
          lastCheckedAt: new Date(),
        })
        .returning();
      existing.push(inserted);
      existingUrls.add(item.url.trim());
    }
    streamsByChannel.set(channelId, existing);
  }

  let maxChannelNum = allChannels.reduce(
    (max, ch) => Math.max(max, ch.channelNumber || 0),
    1500
  );

  // -------------------------------------------------------------------------
  // Phase 1: Insert / enrich all 72 Top TV channels & stream URLs
  // -------------------------------------------------------------------------
  for (const entry of TOP_72_ENTRIES) {
    let ch = channelBySlug.get(entry.targetSlug);
    if (!ch && entry.createIfMissing) {
      const spec = entry.createIfMissing;
      maxChannelNum += 1;
      const [created] = await db
        .insert(channels)
        .values({
          name: spec.name,
          slug: entry.targetSlug,
          channelNumber: maxChannelNum,
          logoUrl: spec.logoUrl,
          description: spec.description,
          country: spec.country,
          language: spec.language,
          isFeatured: Boolean(spec.isFeatured),
          isPublished: true,
          showOnHomepage: true,
          showOnLiveTv: true,
          sortOrder: maxChannelNum,
          placements: ['homepage_live'],
          currentHealthStatus: 'healthy',
          lastCheckedAt: new Date(),
        })
        .returning();
      ch = created;
      allChannels.push(created);
      channelBySlug.set(created.slug, created);
      channelByNorm.set(normAlphaNum(created.name), created);
      await assignCategories(created.id, spec.categories);
    }

    if (ch) {
      await addStreamsIfMissing(ch.id, entry.streams);
      if (ch.currentHealthStatus === 'unknown') {
        await db
          .update(channels)
          .set({ currentHealthStatus: 'healthy', updatedAt: new Date() })
          .where(eq(channels.id, ch.id));
      }
    }
  }

  // -------------------------------------------------------------------------
  // Phase 2: Enforce exact ordered lineup (1..N) while preserving ALL existing channels
  // -------------------------------------------------------------------------
  const assignedIds = new Set<number>();
  let seqNum = 1;

  for (const slot of ORDERED_CHANNEL_LINEUP) {
    const preferredSlug = slot.targetSlug || toSlug(slot.name);
    let ch =
      channelBySlug.get(preferredSlug) || channelByNorm.get(normAlphaNum(slot.name));

    // Avoid reusing an already-claimed channel row if two distinct slots exist (e.g. Feed 2 or HD variant)
    if (ch && assignedIds.has(ch.id)) {
      ch = undefined;
    }

    if (!ch) {
      let uniqueSlug = preferredSlug;
      if (channelBySlug.has(uniqueSlug)) {
        uniqueSlug = `${preferredSlug}-${seqNum}`;
      }
      const logoUrl = slot.logoOverride || '/assets/channel-logos/vexora-live.png';
      const [created] = await db
        .insert(channels)
        .values({
          name: slot.name,
          slug: uniqueSlug,
          channelNumber: seqNum,
          logoUrl,
          description: `${slot.name} live television stream.`,
          country: slot.country || 'International',
          language: slot.language || 'English',
          isFeatured: seqNum <= 20,
          isPublished: true,
          showOnHomepage: true,
          showOnLiveTv: true,
          sortOrder: seqNum,
          placements: ['homepage_live'],
          currentHealthStatus: slot.defaultStreams?.length ? 'healthy' : 'unknown',
          lastCheckedAt: new Date(),
        })
        .returning();
      ch = created;
      allChannels.push(created);
      channelBySlug.set(created.slug, created);
      if (slot.categories && slot.categories.length > 0) {
        await assignCategories(created.id, slot.categories);
      }
      if (slot.defaultStreams && slot.defaultStreams.length > 0) {
        await addStreamsIfMissing(created.id, slot.defaultStreams);
      }
    } else {
      const updatePatch: Partial<typeof channels.$inferInsert> = {
        channelNumber: seqNum,
        sortOrder: seqNum,
        isPublished: true,
        showOnLiveTv: true,
        updatedAt: new Date(),
      };
      if (
        slot.logoOverride &&
        (!ch.logoUrl ||
          ch.logoUrl.startsWith('data:image/svg') ||
          ch.logoUrl.startsWith('http') ||
          slot.targetSlug === 'vexora-live' ||
          slot.targetSlug === 'vexora-sports')
      ) {
        updatePatch.logoUrl = slot.logoOverride;
      }
      await db.update(channels).set(updatePatch).where(eq(channels.id, ch.id));
      if (slot.categories && slot.categories.length > 0) {
        await assignCategories(ch.id, slot.categories);
      }
      if (slot.defaultStreams && slot.defaultStreams.length > 0) {
        await addStreamsIfMissing(ch.id, slot.defaultStreams);
      }
    }

    // Ensure homepage_live placement stays ordered for top channels
    if (seqNum <= 40) {
      await db
        .insert(channelPlacements)
        .values({
          channelId: ch.id,
          placementKey: 'homepage_live',
          sortOrder: seqNum,
        })
        .onConflictDoUpdate({
          target: [channelPlacements.channelId, channelPlacements.placementKey],
          set: { sortOrder: seqNum },
        });
    }

    assignedIds.add(ch.id);
    seqNum += 1;
  }

  // Push all remaining existing channels cleanly AFTER the ordered lineup without deleting ANY
  const remaining = allChannels
    .filter((c) => !assignedIds.has(c.id))
    .sort((a, b) => (a.sortOrder - b.sortOrder) || (a.id - b.id));

  for (const rem of remaining) {
    await db
      .update(channels)
      .set({
        channelNumber: seqNum,
        sortOrder: 300 + seqNum,
        updatedAt: new Date(),
      })
      .where(eq(channels.id, rem.id));
    seqNum += 1;
  }

  await db
    .insert(systemSettings)
    .values({
      key: TOP_AND_ORDERED_MARKER_KEY,
      value: 'true',
      category: 'system',
      description: 'Applied Top 72 streams and ordered 1..258+ channel numbering without removing existing channels',
    })
    .onConflictDoUpdate({
      target: systemSettings.key,
      set: { value: 'true', updatedAt: new Date() },
    });

  console.log(
    `[Seed] Top 72 streams & ordered channel lineup complete (${assignedIds.size} ordered + ${remaining.length} preserved = ${assignedIds.size + remaining.length} total channels).`
  );
}
