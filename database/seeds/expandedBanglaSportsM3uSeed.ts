import { eq } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  channelCategories,
  channelCategoryAssignments,
  channelPlacements,
  channels,
  channelStreams,
  systemSettings,
} from '../schema/index.ts';

const MARKER_KEY = 'expanded_bangla_sports_m3u_v1';

const SEED_CATEGORIES = [
  {
    "slug": "entertainment",
    "name": "Entertainment",
    "description": "Drama, documentaries & prime-time variety",
    "language": "All",
    "categoryType": "genre",
    "sortOrder": 4
  },
  {
    "slug": "documentary",
    "name": "Documentary",
    "description": "Science, nature, and investigative series",
    "language": "All",
    "categoryType": "genre",
    "sortOrder": 5
  },
  {
    "slug": "news-channels",
    "name": "News",
    "description": "24/7 breaking news & current affairs desks",
    "language": "All",
    "categoryType": "genre",
    "sortOrder": 1
  },
  {
    "slug": "sports-channels",
    "name": "Sports",
    "description": "Live cricket, football, motorsport & arena feeds",
    "language": "All",
    "categoryType": "genre",
    "sortOrder": 2
  },
  {
    "slug": "movie-channels",
    "name": "Movies",
    "description": "Nonstop feature films & cinema premieres",
    "language": "All",
    "categoryType": "genre",
    "sortOrder": 3
  },
  {
    "slug": "kids-channels",
    "name": "Kids",
    "description": "Safe animated cartoons & family learning channels",
    "language": "All",
    "categoryType": "genre",
    "sortOrder": 5
  },
  {
    "slug": "music-channels",
    "name": "Music",
    "description": "Nonstop concerts, chart hits & live sessions",
    "language": "All",
    "categoryType": "genre",
    "sortOrder": 6
  },
  {
    "slug": "bangla-channels",
    "name": "Bangla Channels",
    "description": "Bangla news, drama & entertainment television",
    "language": "Bangla",
    "categoryType": "language",
    "sortOrder": 1
  },
  {
    "slug": "hindi-channels",
    "name": "Hindi Channels",
    "description": "Hindi cinema, entertainment & music channels",
    "language": "Hindi",
    "categoryType": "language",
    "sortOrder": 2
  },
  {
    "slug": "english-channels",
    "name": "English Channels",
    "description": "English international news, cinema & sports",
    "language": "English",
    "categoryType": "language",
    "sortOrder": 4
  },
  {
    "slug": "football-channels",
    "name": "Football",
    "description": "UEFA, FIFA, Premier League, La Liga, Serie A & global football",
    "language": "All",
    "categoryType": "genre",
    "sortOrder": 3
  },
  {
    "slug": "cricket-channels",
    "name": "Cricket",
    "description": "ICC events, T20 leagues, Test & ODI cricket broadcasts",
    "language": "All",
    "categoryType": "genre",
    "sortOrder": 4
  },
  {
    "slug": "motorsport-channels",
    "name": "Motorsport",
    "description": "Formula 1, MotoGP, Rally & endurance racing feeds",
    "language": "All",
    "categoryType": "genre",
    "sortOrder": 5
  },
  {
    "slug": "other-sports-channels",
    "name": "Other Sports",
    "description": "Tennis, MMA, Boxing, Golf, Basketball, Hockey & Olympics",
    "language": "All",
    "categoryType": "genre",
    "sortOrder": 6
  },
  {
    "slug": "international-channels",
    "name": "International",
    "description": "Global multilingual sports & regional television",
    "language": "All",
    "categoryType": "genre",
    "sortOrder": 15
  }
];

const SEED_EXISTING_LINKS = [
  {
    "slug": "4k-travel-tv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "9xm",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "music-channels"
    ]
  },
  {
    "slug": "9x-tashan",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "music-channels"
    ]
  },
  {
    "slug": "9x-jalwa",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "music-channels"
    ]
  },
  {
    "slug": "9x-jhakaas",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "music-channels"
    ]
  },
  {
    "slug": "abc-news",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "akash-bangla-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels"
    ]
  },
  {
    "slug": "anb-news",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "news-channels"
    ]
  },
  {
    "slug": "apn-news",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "news-channels"
    ]
  },
  {
    "slug": "aspark-tv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "atn-bangla-uk",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "atn-bangla",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "atn-news",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels"
    ]
  },
  {
    "slug": "axn-hd",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "a-sports-hd",
    "language": "Urdu",
    "categories": [
      "english-channels",
      "sports-channels",
      "cricket-channels"
    ]
  },
  {
    "slug": "accuweather",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "al-jazeera-news",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "amc",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "ananda-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "andflix-hd",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "andpictures-hd",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "animal-planet-hd",
    "language": "English",
    "categories": [
      "english-channels",
      "entertainment",
      "documentary"
    ]
  },
  {
    "slug": "asian-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "assam-talks",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "news-channels"
    ]
  },
  {
    "slug": "astro-cricket-hd",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "atrangii-tv",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "b4u-hitz",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "b4u-kadak",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "entertainment"
    ]
  },
  {
    "slug": "b4u-music",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "music-channels"
    ]
  },
  {
    "slug": "bbc-america",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "bbc-news",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "bravo",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "btv-chattogram",
    "language": "Bangla",
    "categories": [
      "bangla-channels"
    ]
  },
  {
    "slug": "btv-national",
    "language": "Bangla",
    "categories": [
      "bangla-channels"
    ]
  },
  {
    "slug": "btv-world",
    "language": "Bangla",
    "categories": [
      "bangla-channels"
    ]
  },
  {
    "slug": "bt-sport-1",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "bt-sport-2",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "bahrain-sports-1",
    "language": "Arabic",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "bangla-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "banglavision",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "bflix-movies",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "bharat-samachar",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "news-channels"
    ]
  },
  {
    "slug": "bijoy-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "bleav-football",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "bloomberg-tv",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "boishakhi-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "cbs-sports-hq",
    "language": "English",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "cbs-sports-network-usa",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "cbs-tv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "cgtn-documentary",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "cgtn-news",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "cnbc-tv",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "cnn",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "comedy-central",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "cooking-tv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "cp24",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "cartoon-network",
    "language": "English",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "slug": "channel-24",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels"
    ]
  },
  {
    "slug": "channel-9",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "channel-win",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "colors-bangla-cinema",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "movie-channels"
    ]
  },
  {
    "slug": "colors-bangla",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "colors-hd",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "entertainment"
    ]
  },
  {
    "slug": "colors-infinity-hd",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "cricket-gold",
    "language": "English",
    "categories": [
      "english-channels",
      "sports-channels",
      "cricket-channels"
    ]
  },
  {
    "slug": "dazn-womens-football",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "dbc-news",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels"
    ]
  },
  {
    "slug": "dd-sports",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "dw-news",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "dabangg",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "dangal-2",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "entertainment"
    ]
  },
  {
    "slug": "dangal",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "entertainment"
    ]
  },
  {
    "slug": "deen-tv",
    "language": "English",
    "categories": [
      "english-channels",
      "religious-channels"
    ]
  },
  {
    "slug": "deepto-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "desh-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "dhamaal",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "dhamaka-movies",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "dhinchaak",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "dhoom-music-bangla",
    "language": "Bangla",
    "categories": [
      "bangla-channels"
    ]
  },
  {
    "slug": "discovery-family",
    "language": "English",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "slug": "discovery-hd",
    "language": "English",
    "categories": [
      "english-channels",
      "entertainment"
    ]
  },
  {
    "slug": "discovery-science",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "discovery-turbo",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "disney-channel",
    "language": "English",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "slug": "disney-junior",
    "language": "English",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "slug": "disney-xd",
    "language": "English",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "slug": "duronto-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "kids-channels",
      "entertainment"
    ]
  },
  {
    "slug": "epix-tv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "espn",
    "language": "English",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "etv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "ekattor-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels"
    ]
  },
  {
    "slug": "ekhon-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels",
      "entertainment"
    ]
  },
  {
    "slug": "eman-channel",
    "language": "English",
    "categories": [
      "english-channels",
      "religious-channels"
    ]
  },
  {
    "slug": "ert-sports-1",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "fx-tv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "family-jr",
    "language": "English",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "slug": "finans-turk",
    "language": "Turkish",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "food-network",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "fox-5",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "fox-business",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "fox-news",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "fox-sports-1",
    "language": "English",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "fox-sports-2",
    "language": "English",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "gb-news",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "gazi-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "global-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "goal-tv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "goldmines-bollywood",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "movie-channels"
    ]
  },
  {
    "slug": "goldmines-movies",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "movie-channels"
    ]
  },
  {
    "slug": "goldmines",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "movie-channels"
    ]
  },
  {
    "slug": "golf-channel",
    "language": "English",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels",
      "news-channels"
    ]
  },
  {
    "slug": "hbo-2",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "hbo",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "hgtv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "hidost",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "hindi-khabar",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "news-channels"
    ]
  },
  {
    "slug": "history-channel",
    "language": "English",
    "categories": [
      "english-channels",
      "entertainment"
    ]
  },
  {
    "slug": "ibtv-usa",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "id-tv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "iqra-bangla-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "independent-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels"
    ]
  },
  {
    "slug": "india-tv",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "news-channels",
      "entertainment"
    ]
  },
  {
    "slug": "islam-channel",
    "language": "English",
    "categories": [
      "english-channels",
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "jamuna-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels"
    ]
  },
  {
    "slug": "khushboo",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "kolkata-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels",
      "entertainment"
    ]
  },
  {
    "slug": "laff-tv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "lifetime",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "madani-tv",
    "language": "Urdu",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "msnbc-news",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "mtv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "maasranga-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "manoranjan-movies",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "movie-channels"
    ]
  },
  {
    "slug": "manoranjan-tv",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "entertainment"
    ]
  },
  {
    "slug": "mastiii-music",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "music-channels"
    ]
  },
  {
    "slug": "millennium-tv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "mohona-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "movie-bangla",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment",
      "movie-channels"
    ]
  },
  {
    "slug": "movie-today",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "movie-live",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "mtunes-plus",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "music-india",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "my-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "nandan-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels"
    ]
  },
  {
    "slug": "nba-tv",
    "language": "English",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "nexus-tv",
    "language": "Bangla",
    "categories": [
      "english-channels",
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "nfl-network",
    "language": "English",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "nhk-world-japan",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "ntv-europe",
    "language": "Bangla",
    "categories": [
      "bangla-channels"
    ]
  },
  {
    "slug": "nagorik-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels"
    ]
  },
  {
    "slug": "nat-geo-tv",
    "language": "English",
    "categories": [
      "english-channels",
      "entertainment",
      "documentary"
    ]
  },
  {
    "slug": "network-10",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "news1-india",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "news-channels"
    ]
  },
  {
    "slug": "news24-bd",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels"
    ]
  },
  {
    "slug": "news-india-24x7",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "news-channels"
    ]
  },
  {
    "slug": "news-time-bangla",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels"
    ]
  },
  {
    "slug": "nick-jr",
    "language": "English",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "slug": "nickelodeon",
    "language": "English",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "slug": "nicktoons",
    "language": "English",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "slug": "pbs-kids",
    "language": "English",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "slug": "ptv-sports",
    "language": "Urdu",
    "categories": [
      "sports-channels",
      "english-channels",
      "cricket-channels"
    ]
  },
  {
    "slug": "peace-tv-bangla-hd",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "peace-tv-english-hd",
    "language": "English",
    "categories": [
      "english-channels",
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "peace-tv-urdu-hd",
    "language": "Urdu",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "pitaara-tv",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "pix11",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "quran-tv",
    "language": "Arabic",
    "categories": [
      "religious-channels"
    ]
  },
  {
    "slug": "rds-social-tv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "rtv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "r-plus",
    "language": "Bangla",
    "categories": [
      "bangla-channels"
    ]
  },
  {
    "slug": "republic-bangla",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels"
    ]
  },
  {
    "slug": "republic-tv-bharat",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "news-channels"
    ]
  },
  {
    "slug": "revolt",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "rongeen-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "kids-channels"
    ]
  },
  {
    "slug": "r-plus-gold",
    "language": "Bangla",
    "categories": [
      "bangla-channels"
    ]
  },
  {
    "slug": "rupshi-bangla",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "sa-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "sky-cinema-animation",
    "language": "English",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "slug": "sunnah-tv",
    "language": "Arabic",
    "categories": [
      "religious-channels"
    ]
  },
  {
    "slug": "syfy-tv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "sadhna-prime-news",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "news-channels"
    ]
  },
  {
    "slug": "sangeet-bangla",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "music-channels"
    ]
  },
  {
    "slug": "shemaroo-tv",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "shemaroo-umang",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "sky-nature",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "sky-news",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "sky-sports-golf",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "sochi-live-hd",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "sony-hd",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "entertainment"
    ]
  },
  {
    "slug": "sony-sports-1",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "sony-sports-2",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "sports-18",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "sportsman-channel",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "star-jalsha-hd",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "star-jalsha",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "star-life-hd",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "star-plus-hd",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "star-sports-select-1",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "star-sports-select-2",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "star-sports-1-hd",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "sports-channels",
      "english-channels",
      "cricket-channels"
    ]
  },
  {
    "slug": "star-sports-2-hd",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "super-cricket-hd-1",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "super-laliga-hd",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "super-premier-hd",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "taqbeer-tv",
    "language": "English",
    "categories": [
      "english-channels",
      "religious-channels"
    ]
  },
  {
    "slug": "tbs",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "time-tv-usa",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "tlc-hd",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "tnt-sports-1",
    "language": "English",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "slug": "tnt-tv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "trt-world",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "tsn-1",
    "language": "English",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "tsn-2",
    "language": "English",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "tsn-3",
    "language": "English",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "tv9-bangla",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels",
      "entertainment"
    ]
  },
  {
    "slug": "tv9-bharatvarsh",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "news-channels",
      "entertainment"
    ]
  },
  {
    "slug": "tv-one",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "t-sports-hd",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "sports-channels",
      "cricket-channels"
    ]
  },
  {
    "slug": "taaza-tv",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "news-channels"
    ]
  },
  {
    "slug": "teennick",
    "language": "English",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "slug": "the-q",
    "language": "Hindi",
    "categories": [
      "hindi-channels"
    ]
  },
  {
    "slug": "travel-channel",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "usa-network",
    "language": "English",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels",
      "movie-channels"
    ]
  },
  {
    "slug": "universal-kids",
    "language": "English",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "slug": "vtv-usa",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "the-weather-channel",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "wion",
    "language": "English",
    "categories": [
      "english-channels",
      "news-channels"
    ]
  },
  {
    "slug": "willow-hd-tv",
    "language": "English",
    "categories": [
      "english-channels",
      "sports-channels",
      "cricket-channels"
    ]
  },
  {
    "slug": "ytv",
    "language": "English",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "slug": "zee-24-ghanta",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels"
    ]
  },
  {
    "slug": "zee-bangla-hd",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "zee-news",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "news-channels"
    ]
  },
  {
    "slug": "zee-cinema-hd",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "movie-channels"
    ]
  },
  {
    "slug": "zee-tv-hd",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "entertainment"
    ]
  },
  {
    "slug": "andtv-hd",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "entertainment"
    ]
  },
  {
    "slug": "axs-tv",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "bein-sports",
    "language": "English",
    "categories": [
      "english-channels"
    ]
  },
  {
    "slug": "ntv-bangla",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "b4u-movies-india",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "entertainment",
      "movie-channels"
    ]
  },
  {
    "slug": "aamar-bangla",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "abp-ananda",
    "language": "Bangla",
    "categories": [
      "news-channels",
      "bangla-channels"
    ]
  },
  {
    "slug": "akd-calcutta-news",
    "language": "Bangla",
    "categories": [
      "news-channels",
      "bangla-channels"
    ]
  },
  {
    "slug": "atn-music",
    "language": "Bangla",
    "categories": [
      "music-channels",
      "bangla-channels"
    ]
  },
  {
    "slug": "bangla-jago",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "channel-s-bangladesh",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "dd-bangla",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "ekushey-tv",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "enterr-10-bangla",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "green-tv",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "khushboo-bangla",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "ktv-bangla",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "madani-channel-bangla",
    "language": "Bangla",
    "categories": [
      "religious-channels",
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "matribhumi-tv",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "nan-tv",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "news18-bangla",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "news-21-bangla-tv",
    "language": "Bangla",
    "categories": [
      "news-channels",
      "bangla-channels"
    ]
  },
  {
    "slug": "news-live-bangla",
    "language": "Bangla",
    "categories": [
      "news-channels",
      "bangla-channels"
    ]
  },
  {
    "slug": "nk-tv-bangla",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "orange-bangla-tv",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "raatdin-bangla",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "rajdhani-tv-sd",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "rupashi-bangla-tv",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "sonar-bangla",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "star-news",
    "language": "Bangla",
    "categories": [
      "news-channels",
      "bangla-channels"
    ]
  },
  {
    "slug": "u-bangla",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "vokta-tv",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "zee-bangla-sonar",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "aaj-tak",
    "language": "Hindi",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "abp-news",
    "language": "Hindi",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "awaaz-india-tv",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "india-tv-speed-news",
    "language": "Hindi",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "ndtv-india",
    "language": "Hindi",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "news18-india",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "times-now-navbharat",
    "language": "Hindi",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "bharat24",
    "language": "Hindi",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "sudarshan-news",
    "language": "Hindi",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "zee-tv-asia-pacific",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "movistar-plus",
    "language": "Spanish",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "star-plus-televizija",
    "language": "Macedonian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "star-bharat-india-hd",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "star-bharat-united-kingdom",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "colors-cineplex",
    "language": "Hindi",
    "categories": [
      "movie-channels"
    ]
  },
  {
    "slug": "colors-cineplex-bollywood",
    "language": "Hindi",
    "categories": [
      "movie-channels"
    ]
  },
  {
    "slug": "colors-cineplex-superhits",
    "language": "Hindi",
    "categories": [
      "movie-channels"
    ]
  },
  {
    "slug": "colors-gujarati",
    "language": "Gujarati",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "colors-kannada-hd",
    "language": "Kannada",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "colors-marathi-hd",
    "language": "Marathi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "colors-mena-hd",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "colors-rishtey",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "colors-rishtey-americas",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "colors-super",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "colors-tamil-hd",
    "language": "Tamil",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "sony-pal",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "sony-wah",
    "language": "Hindi",
    "categories": [
      "movie-channels"
    ]
  },
  {
    "slug": "sony-sports-ten-3-hindi",
    "language": "Hindi",
    "categories": [
      "sports-channels",
      "hindi-channels",
      "cricket-channels"
    ]
  },
  {
    "slug": "sab-tv",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "afrolandtv",
    "language": "English",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "dd-national",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "dd-news",
    "language": "Hindi",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "manoranjan-grand",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "manoranjan-prime",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "anmol-tv",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "goldmines-2",
    "language": "Hindi",
    "categories": [
      "movie-channels"
    ]
  },
  {
    "slug": "goldmines-action",
    "language": "Hindi",
    "categories": [
      "movie-channels"
    ]
  },
  {
    "slug": "star-utsav",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "star-utsav-movies",
    "language": "Hindi",
    "categories": [
      "movie-channels"
    ]
  },
  {
    "slug": "canal-zoom",
    "language": "English",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "kozoom-tv",
    "language": "English",
    "categories": [
      "entertainment",
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "prima-zoom",
    "language": "Czech",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "rtv-veluwezoom-tv",
    "language": "English",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "tv-zoom",
    "language": "English",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "zoom-colombia",
    "language": "Spanish",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "zoom-india",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "zoom-israel",
    "language": "Hebrew",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "zoom-ukraine",
    "language": "Ukrainian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "zoom-news",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "zoomoo",
    "language": "English",
    "categories": [
      "kids-channels"
    ]
  },
  {
    "slug": "cnd-film-discovery-channel",
    "language": "English",
    "categories": [
      "movie-channels"
    ]
  },
  {
    "slug": "discovery-channel-bulgaria",
    "language": "Bulgarian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "discovery-channel-czech-republic",
    "language": "Czech",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "discovery-channel-france",
    "language": "French",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "discovery-channel-hungary",
    "language": "Hungarian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "discovery-channel-italy",
    "language": "Italian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "discovery-channel-netherlands",
    "language": "Dutch",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "discovery-channel-romania",
    "language": "Romanian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "discovery-channel-russia",
    "language": "Russian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "discovery-channel-latin-america",
    "language": "Spanish",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "discovery-channel-latin-america-south",
    "language": "Spanish",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "discovery-channel-middle-east-and-africa",
    "language": "English",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "animal-planet-bulgaria",
    "language": "Bulgarian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "animal-planet-czech-republic",
    "language": "Czech",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "animal-planet-hungary",
    "language": "Hungarian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "animal-planet-russia",
    "language": "Russian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "animal-planet-latin-america",
    "language": "Spanish",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "nat-geo-people",
    "language": "English",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-bulgaria",
    "language": "Bulgarian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-croatia",
    "language": "Croatian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-czech-republic",
    "language": "Czech",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "national-geographic-finland",
    "language": "Finnish",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-hungary",
    "language": "Hungarian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-mexico",
    "language": "Spanish",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-netherlands",
    "language": "Dutch",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-poland",
    "language": "Polish",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-russia",
    "language": "Russian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-turkiye",
    "language": "Turkish",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-latin-america",
    "language": "Spanish",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-wild-bulgaria",
    "language": "Bulgarian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-wild-czech-republic",
    "language": "Czech",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "national-geographic-wild-hungary",
    "language": "Hungarian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-wild-poland",
    "language": "Polish",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-wild-romania",
    "language": "Romanian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-wild-russia",
    "language": "Russian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-wild-turkiye",
    "language": "Turkish",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-wild-ukraine",
    "language": "Ukrainian",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "national-geographic-wild-united-states-hd-east",
    "language": "English",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "sony-yay",
    "language": "Hindi",
    "categories": [
      "kids-channels"
    ]
  },
  {
    "slug": "pogo",
    "language": "Hindi",
    "categories": [
      "kids-channels"
    ]
  },
  {
    "slug": "discovery-kids-latin-america",
    "language": "Spanish",
    "categories": [
      "kids-channels"
    ]
  },
  {
    "slug": "discovery-kids-latin-america-brazil",
    "language": "Portuguese",
    "categories": [
      "kids-channels"
    ]
  },
  {
    "slug": "discovery-kids-latin-america-chile",
    "language": "Spanish",
    "categories": [
      "kids-channels"
    ]
  },
  {
    "slug": "discovery-kids-latin-america-colombia",
    "language": "Spanish",
    "categories": [
      "kids-channels"
    ]
  },
  {
    "slug": "sony-aath",
    "language": "Bangla",
    "categories": [
      "entertainment",
      "bangla-channels"
    ]
  },
  {
    "slug": "zee-dil-se",
    "language": "Hindi",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "zee-horror-nights",
    "language": "Hindi",
    "categories": [
      "movie-channels"
    ]
  },
  {
    "slug": "zee-south-flix",
    "language": "Hindi",
    "categories": [
      "movie-channels"
    ]
  },
  {
    "slug": "bbc-news-pashto",
    "language": "Pashto",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnn-international",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "a2-cnn",
    "language": "Albanian",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "acnn",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "antena-3-cnn",
    "language": "Romanian",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnn-brasil",
    "language": "Portuguese",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnn-en-espanol",
    "language": "Spanish",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnn-indonesia",
    "language": "Indonesian",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnn-news-18",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnn-originals",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnn-portugal",
    "language": "Portuguese",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnn-prima-news",
    "language": "Czech",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnn-turk",
    "language": "Turkish",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "sky-news-arabia",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "sky-news-arabia-vertical",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "sky-news-extra-1",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "sky-news-extra-2",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "sky-news-extra-3",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "sky-news-urdu",
    "language": "Urdu",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "sky-news-weather",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "fox-news-radio",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "class-cnbc",
    "language": "Italian",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnbc-arabiya",
    "language": "Arabic",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnbc-asia-hd",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnbc-awaaz",
    "language": "Hindi",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnbc-bajar",
    "language": "Hindi",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnbc-europe",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnbc-indonesia",
    "language": "Indonesian",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnbc-mongolia",
    "language": "Mongolian",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnbc-tv18",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnbc-tv18-prime-hd",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnbc-uk",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cnbc-e",
    "language": "Turkish",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "bloomberg-ht",
    "language": "Turkish",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "bloomberg-originals",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "espn-2-netherlands",
    "language": "Dutch",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-2-united-states-hd",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-2-latin-america",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-2-latin-america-argentina",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "international-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-2-latin-america-colombia",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "international-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-3-brazil",
    "language": "Portuguese",
    "categories": [
      "sports-channels",
      "international-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-3-netherlands",
    "language": "Dutch",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-3-latin-america",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-3-latin-america-argentina",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "international-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-4-brazil",
    "language": "Portuguese",
    "categories": [
      "sports-channels",
      "international-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-4-netherlands",
    "language": "Dutch",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-4-latin-america",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-5-latin-america",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-6-latin-america",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-7-latin-america",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn8-the-ocho",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-brazil",
    "language": "Portuguese",
    "categories": [
      "sports-channels",
      "international-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-netherlands",
    "language": "Dutch",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-deportes-hd",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-extra-latin-america",
    "language": "Spanish",
    "categories": [
      "sports-channels"
    ]
  },
  {
    "slug": "espn-latin-america",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-latin-america-argentina",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "international-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-latin-america-colombia",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "international-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-latin-america-mexico",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "international-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espn-premium",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "espnu-hd",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "star-sports-2-telugu-hd",
    "language": "Telugu",
    "categories": [
      "sports-channels"
    ]
  },
  {
    "slug": "ten-sports-pakistan",
    "language": "Urdu",
    "categories": [
      "sports-channels",
      "english-channels",
      "cricket-channels"
    ]
  },
  {
    "slug": "t-sports-7",
    "language": "Thai",
    "categories": [
      "sports-channels",
      "bangla-channels",
      "cricket-channels"
    ]
  },
  {
    "slug": "tnt-sports-2",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels",
      "football-channels"
    ]
  },
  {
    "slug": "tnt-sports-3",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels",
      "football-channels"
    ]
  },
  {
    "slug": "tnt-sports-4",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels",
      "football-channels"
    ]
  },
  {
    "slug": "tnt-sports-argentina",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "international-channels",
      "football-channels"
    ]
  },
  {
    "slug": "tnt-sports-chile",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "international-channels",
      "football-channels"
    ]
  },
  {
    "slug": "tnt-sports-premium-argentinahd",
    "language": "Spanish",
    "categories": [
      "sports-channels",
      "english-channels",
      "football-channels"
    ]
  },
  {
    "slug": "tnt-sports-premium-hd",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels",
      "football-channels"
    ]
  },
  {
    "slug": "sky-sports-1",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "sky-sports-2",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "sky-sports-f1",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels",
      "motorsport-channels"
    ]
  },
  {
    "slug": "sky-sports-news",
    "language": "English",
    "categories": [
      "sports-channels",
      "news-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "sky-sports-nfl",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "madani-channel-english",
    "language": "English",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "quran-tv-pakistan",
    "language": "Urdu",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "paigham-television",
    "language": "Urdu",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "paighan-tv",
    "language": "Urdu",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "fazal-tv",
    "language": "Urdu",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "grace-network",
    "language": "Urdu",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "god-stands-kids-club-tv",
    "language": "English",
    "categories": [
      "kids-channels",
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "god-stands-kids-club-tv-arabic",
    "language": "Arabic",
    "categories": [
      "kids-channels",
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "god-stands-kids-club-tv-chinese",
    "language": "Chinese",
    "categories": [
      "kids-channels",
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "god-stands-kids-club-tv-urdu",
    "language": "Urdu",
    "categories": [
      "kids-channels",
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "god-stands-tv",
    "language": "English",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "god-stands-tv-arabic",
    "language": "Arabic",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "god-stands-tv-chinese",
    "language": "Chinese",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "god-stands-tv-english",
    "language": "English",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "god-stands-tv-hindi",
    "language": "Hindi",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "god-stands-tv-punjabi",
    "language": "Punjabi",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "god-stands-tv-tagalog",
    "language": "Tagalog",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "god-stands-tv-urdu",
    "language": "Urdu",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "isaac-tv",
    "language": "Urdu",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "joshua-tv",
    "language": "Urdu",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "king-tv",
    "language": "Urdu",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "quran-tv-iran",
    "language": "Persian",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "peace-tv-chinese",
    "language": "Chinese",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "iqra-tv",
    "language": "English",
    "categories": [
      "religious-channels",
      "entertainment"
    ]
  },
  {
    "slug": "nhk-world-premium",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cgtn-arabic",
    "language": "Arabic",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cgtn-french",
    "language": "French",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cgtn-global-biz",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cgtn-russian",
    "language": "Russian",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cgtn-spanish",
    "language": "Spanish",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cna-albania",
    "language": "Albanian",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cna-algeria",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cna-singapore",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cna-international",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "cna-originals",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "radio-uno-tacna",
    "language": "Spanish",
    "categories": [
      "entertainment"
    ]
  },
  {
    "slug": "france-24",
    "language": "French",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "france-24-arabic",
    "language": "Arabic",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "france-24-english",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "france-24-spanish",
    "language": "Spanish",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "euronews",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "euronews-bulgaria",
    "language": "Bulgarian",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "euronews-english",
    "language": "English",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "euronews-french",
    "language": "French",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "euronews-georgia",
    "language": "Georgian",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "euronews-german",
    "language": "German",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "euronews-greek",
    "language": "Greek",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "euronews-hungarian",
    "language": "Hungarian",
    "categories": [
      "news-channels"
    ]
  },
  {
    "slug": "willow-cricket-xtra",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "fubo-sports-network",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels",
      "other-sports-channels"
    ]
  },
  {
    "slug": "cbs-sports-golazo",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "sky-sports-tennis",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "sky-sport-select-nz",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "sky-sport-premier-league-nz",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "sky-sports-racing",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "sky-sports-mix",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "sky-sports-plus",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "sky-sports-action",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "sky-sports-cricket-hd",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "sky-sports-premier-league",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "sky-sports-football",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "spectrum-sportsnet-dodgers",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "nbc-news-now",
    "language": "English",
    "categories": [
      "news-channels",
      "english-channels"
    ]
  },
  {
    "slug": "fox-sports-deportes",
    "language": "Spanish",
    "categories": [
      "sports-channels"
    ]
  },
  {
    "slug": "tnt-sports-box-office",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "sportsnet-west",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "bein-sports-premium-1",
    "language": "Arabic",
    "categories": [
      "sports-channels"
    ]
  },
  {
    "slug": "bein-sports-premium-2",
    "language": "Arabic",
    "categories": [
      "sports-channels"
    ]
  },
  {
    "slug": "bein-sports-hd-4",
    "language": "Arabic",
    "categories": [
      "sports-channels",
      "english-channels",
      "football-channels"
    ]
  },
  {
    "slug": "amc-thrillers",
    "language": "English",
    "categories": [
      "movie-channels",
      "english-channels"
    ]
  },
  {
    "slug": "paramount-event-20",
    "language": "English",
    "categories": [
      "movie-channels",
      "english-channels"
    ]
  },
  {
    "slug": "paramount-event-19",
    "language": "English",
    "categories": [
      "movie-channels",
      "english-channels"
    ]
  },
  {
    "slug": "paramount-event-18",
    "language": "English",
    "categories": [
      "movie-channels",
      "english-channels"
    ]
  },
  {
    "slug": "amc-plus",
    "language": "English",
    "categories": [
      "movie-channels",
      "english-channels"
    ]
  },
  {
    "slug": "cinemax",
    "language": "English",
    "categories": [
      "movie-channels",
      "english-channels"
    ]
  },
  {
    "slug": "showtime-bet",
    "language": "English",
    "categories": [
      "movie-channels",
      "english-channels"
    ]
  },
  {
    "slug": "starz-east",
    "language": "English",
    "categories": [
      "movie-channels",
      "english-channels"
    ]
  },
  {
    "slug": "tvc-news",
    "language": "English",
    "categories": [
      "news-channels",
      "english-channels"
    ]
  },
  {
    "slug": "newsnation",
    "language": "English",
    "categories": [
      "news-channels",
      "english-channels",
      "hindi-channels"
    ]
  },
  {
    "slug": "cbs-news",
    "language": "English",
    "categories": [
      "news-channels",
      "english-channels"
    ]
  },
  {
    "slug": "vexora-live",
    "language": "English",
    "categories": [
      "entertainment",
      "english-channels"
    ]
  },
  {
    "slug": "vexora-sports",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "channel-i",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "somoy-news-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels"
    ]
  },
  {
    "slug": "btv-news",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels"
    ]
  },
  {
    "slug": "thikana-tv",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "news-channels",
      "entertainment"
    ]
  },
  {
    "slug": "star-jalsha-hd-feed-2",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "sony-tv-hd",
    "language": "Hindi",
    "categories": [
      "hindi-channels",
      "entertainment"
    ]
  },
  {
    "slug": "nbc-sports",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "solh-sports",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "psn-1-sports",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "psn-2-sports",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "psn-4-sports",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "psn-5-sports",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "tnt-sports-1-hd",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "super-sports-psl",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "fast-music",
    "language": "English",
    "categories": [
      "music-channels",
      "english-channels"
    ]
  },
  {
    "slug": "netradio-vision",
    "language": "English",
    "categories": [
      "music-channels",
      "entertainment"
    ]
  },
  {
    "slug": "tzik",
    "language": "French",
    "categories": [
      "music-channels",
      "entertainment"
    ]
  },
  {
    "slug": "zee-bangla-hd-feed-2",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "makkah-tv",
    "language": "Arabic",
    "categories": [
      "religious-channels"
    ]
  },
  {
    "slug": "madina-live",
    "language": "Arabic",
    "categories": [
      "religious-channels"
    ]
  },
  {
    "slug": "unite8-sports-1",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "unite8-sports-2",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "fifa-plus",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels",
      "football-channels"
    ]
  },
  {
    "slug": "z-bangla-sonar",
    "language": "Bangla",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "slug": "sportvei",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  },
  {
    "slug": "vexora-cinema-plus",
    "language": "English",
    "categories": [
      "movie-channels",
      "english-channels"
    ]
  },
  {
    "slug": "apex-arena-hd",
    "language": "English",
    "categories": [
      "sports-channels",
      "english-channels"
    ]
  }
];

const SEED_NEW_CHANNELS = [
  {
    "name": "RMTV",
    "slug": "rmtv",
    "channelNumber": 565,
    "logoUrl": "/assets/channel-logos/vexora-live.png",
    "description": "RMTV — Live Football broadcast (Spain).",
    "country": "Spain",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 865,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "FIFA+ Argentina",
    "slug": "fifa-argentina",
    "channelNumber": 566,
    "logoUrl": "https://i.ibb.co.com/vnbkF0r/fifa-world-cup-2026-logo-png-seeklogo-665644.png",
    "description": "FIFA+ Argentina — Live Football broadcast (Argentina).",
    "country": "Argentina",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 866,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "FIFA+ USA",
    "slug": "fifa-usa",
    "channelNumber": 567,
    "logoUrl": "https://i.ibb.co.com/vnbkF0r/fifa-world-cup-2026-logo-png-seeklogo-665644.png",
    "description": "FIFA+ USA — Live Football broadcast (United States).",
    "country": "United States",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 867,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "TyC Sports Argentina",
    "slug": "tyc-sports-argentina",
    "channelNumber": 568,
    "logoUrl": "https://imglink.cc/cdn/1oSRQnyUqK.jpg",
    "description": "TyC Sports Argentina — Live Football broadcast (Argentina).",
    "country": "Argentina",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 868,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "T Sports 2",
    "slug": "t-sports-2",
    "channelNumber": 569,
    "logoUrl": "https://i.ibb.co.com/vnbkF0r/fifa-world-cup-2026-logo-png-seeklogo-665644.png",
    "description": "T Sports 2 — Live Cricket broadcast (Bangladesh).",
    "country": "Bangladesh",
    "language": "Bangla",
    "isFeatured": false,
    "sortOrder": 869,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "bangla-channels",
      "sports-channels",
      "cricket-channels"
    ]
  },
  {
    "name": "TUDN Mexico",
    "slug": "tudn-mexico",
    "channelNumber": 570,
    "logoUrl": "https://imglink.cc/cdn/Tf3GP8uGY_.jpg",
    "description": "TUDN Mexico — Live Football broadcast (Mexico).",
    "country": "Mexico",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 870,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "beIN Sports 1",
    "slug": "bein-sports-1",
    "channelNumber": 571,
    "logoUrl": "https://imglink.cc/cdn/kIiut6WBq0.jpg",
    "description": "beIN Sports 1 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 871,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "beIN Sports 2",
    "slug": "bein-sports-2",
    "channelNumber": 572,
    "logoUrl": "https://imglink.cc/cdn/kIiut6WBq0.jpg",
    "description": "beIN Sports 2 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 872,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "beIN Sports 3",
    "slug": "bein-sports-3",
    "channelNumber": 573,
    "logoUrl": "https://imglink.cc/cdn/kIiut6WBq0.jpg",
    "description": "beIN Sports 3 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 873,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "beIN Sports Xtra 1080p",
    "slug": "bein-sports-xtra-1080p",
    "channelNumber": 574,
    "logoUrl": "https://imglink.cc/cdn/kIiut6WBq0.jpg",
    "description": "beIN Sports Xtra 1080p — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 874,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "beIN Sports Xtra 720p",
    "slug": "bein-sports-xtra-720p",
    "channelNumber": 575,
    "logoUrl": "https://imglink.cc/cdn/kIiut6WBq0.jpg",
    "description": "beIN Sports Xtra 720p — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 875,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Sun Bangla",
    "slug": "sun-bangla",
    "channelNumber": 576,
    "logoUrl": "https://imglink.cc/cdn/vyWRYIqnfy.png",
    "description": "Sun Bangla — Bangla Live TV broadcast (India).",
    "country": "India",
    "language": "Bangla",
    "isFeatured": false,
    "sortOrder": 876,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "name": "G Series Drama",
    "slug": "g-series-drama",
    "channelNumber": 577,
    "logoUrl": "https://imglink.cc/cdn/1_dUKmt1Oe.png",
    "description": "G Series Drama — Bangla Live TV broadcast (Bangladesh).",
    "country": "Bangladesh",
    "language": "Bangla",
    "isFeatured": false,
    "sortOrder": 877,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "name": "SRK TV",
    "slug": "srk-tv",
    "channelNumber": 578,
    "logoUrl": "https://imglink.cc/cdn/uZtiXpPz29.png",
    "description": "SRK TV — Bangla Live TV broadcast (Bangladesh).",
    "country": "Bangladesh",
    "language": "Bangla",
    "isFeatured": false,
    "sortOrder": 878,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "name": "Jalsha Movies",
    "slug": "jalsha-movies",
    "channelNumber": 579,
    "logoUrl": "https://imglink.cc/cdn/hEzUhoTW3x.jpg",
    "description": "Jalsha Movies — Bangla Live TV broadcast (India).",
    "country": "India",
    "language": "Bangla",
    "isFeatured": false,
    "sortOrder": 879,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "bangla-channels",
      "movie-channels"
    ]
  },
  {
    "name": "Action Hollywood",
    "slug": "action-hollywood",
    "channelNumber": 580,
    "logoUrl": "https://imglink.cc/cdn/cScI5tEUjV.png",
    "description": "Action Hollywood — English Live TV broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 880,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "movie-channels"
    ]
  },
  {
    "name": "Bengali Beats",
    "slug": "bengali-beats",
    "channelNumber": 581,
    "logoUrl": "https://imglink.cc/cdn/IYDn_LwwiV.png",
    "description": "Bengali Beats — Bangla Live TV broadcast (Bangladesh).",
    "country": "Bangladesh",
    "language": "Bangla",
    "isFeatured": false,
    "sortOrder": 881,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "bangla-channels",
      "music-channels"
    ]
  },
  {
    "name": "Albanian Music",
    "slug": "albanian-music",
    "channelNumber": 582,
    "logoUrl": "https://imglink.cc/cdn/IYDn_LwwiV.png",
    "description": "Albanian Music — International Live TV broadcast (Global).",
    "country": "Global",
    "language": "International",
    "isFeatured": false,
    "sortOrder": 882,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "international-channels",
      "music-channels"
    ]
  },
  {
    "name": "Nick Bangla",
    "slug": "nick-bangla",
    "channelNumber": 583,
    "logoUrl": "https://imglink.cc/cdn/XRDlkFnTFb.jpg",
    "description": "Nick Bangla — Bangla Live TV broadcast (India).",
    "country": "India",
    "language": "Bangla",
    "isFeatured": false,
    "sortOrder": 883,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "bangla-channels",
      "kids-channels"
    ]
  },
  {
    "name": "Sonic Bangla",
    "slug": "sonic-bangla",
    "channelNumber": 584,
    "logoUrl": "https://imglink.cc/cdn/G2BnUli8dP.png",
    "description": "Sonic Bangla — Bangla Live TV broadcast (India).",
    "country": "India",
    "language": "Bangla",
    "isFeatured": false,
    "sortOrder": 884,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "bangla-channels",
      "kids-channels"
    ]
  },
  {
    "name": "Mr Bean Animated",
    "slug": "mr-bean-animated",
    "channelNumber": 585,
    "logoUrl": "https://i.ibb.co.com/XfqV4B56/png-transparent-mr-bean-illustration-youtube-coloring-book-character-cartoon-mr-bean-television-chil.png",
    "description": "Mr Bean Animated — English Live TV broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 885,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "name": "BTV Sports Feed",
    "slug": "btv-sports-feed",
    "channelNumber": 586,
    "logoUrl": "https://i.ibb.co.com/vnbkF0r/fifa-world-cup-2026-logo-png-seeklogo-665644.png",
    "description": "BTV Sports Feed — Bangla Live TV broadcast (Bangladesh).",
    "country": "Bangladesh",
    "language": "Bangla",
    "isFeatured": false,
    "sortOrder": 886,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "bangla-channels",
      "entertainment",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Ayna TV",
    "slug": "ayna-tv",
    "channelNumber": 587,
    "logoUrl": "https://i.ibb.co.com/5hy7S3wB/Ayna-TV.png",
    "description": "Ayna TV — Bangla Live TV broadcast (Bangladesh).",
    "country": "Bangladesh",
    "language": "Bangla",
    "isFeatured": false,
    "sortOrder": 887,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "name": "Channel One TV",
    "slug": "channel-one-tv",
    "channelNumber": 588,
    "logoUrl": "https://i.ibb.co.com/N6HbH5rH/Channel-One-TV.png",
    "description": "Channel One TV — Bangla Live TV broadcast (Bangladesh).",
    "country": "Bangladesh",
    "language": "Bangla",
    "isFeatured": false,
    "sortOrder": 888,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "bangla-channels",
      "entertainment"
    ]
  },
  {
    "name": "Somoy TV Sports Feed",
    "slug": "somoy-tv-sports-feed",
    "channelNumber": 589,
    "logoUrl": "https://i.ibb.co.com/vnbkF0r/fifa-world-cup-2026-logo-png-seeklogo-665644.png",
    "description": "Somoy TV Sports Feed — Bangla Live TV broadcast (Bangladesh).",
    "country": "Bangladesh",
    "language": "Bangla",
    "isFeatured": false,
    "sortOrder": 889,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "bangla-channels",
      "news-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Jago News 24",
    "slug": "jago-news-24",
    "channelNumber": 590,
    "logoUrl": "https://i.ibb.co.com/KpRt3cT5/Jago-News-24.png",
    "description": "Jago News 24 — Bangla Live TV broadcast (Bangladesh).",
    "country": "Bangladesh",
    "language": "Bangla",
    "isFeatured": false,
    "sortOrder": 890,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "bangla-channels",
      "news-channels"
    ]
  },
  {
    "name": "Discovery Bangla",
    "slug": "discovery-bangla",
    "channelNumber": 591,
    "logoUrl": "https://imglink.cc/cdn/mv5xd7yy0d.png",
    "description": "Discovery Bangla — Bangla Live TV broadcast (Bangladesh).",
    "country": "Bangladesh",
    "language": "Bangla",
    "isFeatured": false,
    "sortOrder": 891,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "bangla-channels",
      "documentary"
    ]
  },
  {
    "name": "BBC Earth",
    "slug": "bbc-earth",
    "channelNumber": 592,
    "logoUrl": "https://imglink.cc/cdn/eEZmseF3Tb.jpg",
    "description": "BBC Earth — English Live TV broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 892,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "documentary"
    ]
  },
  {
    "name": "ACI Sport TV SD",
    "slug": "aci-sport-tv-sd",
    "channelNumber": 593,
    "logoUrl": "https://i.imgur.com/U8cHMOt.png",
    "description": "ACI Sport TV SD — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 893,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "American Ninja Warrior",
    "slug": "american-ninja-warrior",
    "channelNumber": 594,
    "logoUrl": "https://raw.githubusercontent.com/RoqueDJ/iptv-svg/main/1792421696158.png",
    "description": "American Ninja Warrior — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 894,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Astrahan.Ru Sport",
    "slug": "astrahan-ru-sport",
    "channelNumber": 595,
    "logoUrl": "https://i.imgur.com/BKaEtqL.png",
    "description": "Astrahan.Ru Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 895,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "beIN SPORTS XTRA",
    "slug": "bein-sports-xtra",
    "channelNumber": 596,
    "logoUrl": "https://i.ibb.co/HT49GPmB/XTRA-2.png",
    "description": "beIN SPORTS XTRA — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 896,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "BEK Sports West",
    "slug": "bek-sports-west",
    "channelNumber": 597,
    "logoUrl": "https://i.imgur.com/1l3t5jd.png",
    "description": "BEK Sports West — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 897,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "CRTV Sports and Entertainment SD",
    "slug": "crtv-sports-and-entertainment-sd",
    "channelNumber": 598,
    "logoUrl": "https://i.imgur.com/DiIei9F.png",
    "description": "CRTV Sports and Entertainment SD — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 898,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "DraftKings Network",
    "slug": "draftkings-network",
    "channelNumber": 599,
    "logoUrl": "https://i.imgur.com/SFYhgrt.png",
    "description": "DraftKings Network — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 899,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 1 Czechia",
    "slug": "eurosport-1-czechia",
    "channelNumber": 600,
    "logoUrl": "https://i.imgur.com/olQJgm7.png",
    "description": "Eurosport 1 Czechia — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 900,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 1 Germany",
    "slug": "eurosport-1-germany",
    "channelNumber": 601,
    "logoUrl": "https://i.imgur.com/olQJgm7.png",
    "description": "Eurosport 1 Germany — Live Other Sports broadcast (Germany).",
    "country": "Germany",
    "language": "German",
    "isFeatured": false,
    "sortOrder": 901,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 1 Hungary",
    "slug": "eurosport-1-hungary",
    "channelNumber": 602,
    "logoUrl": "https://i.imgur.com/olQJgm7.png",
    "description": "Eurosport 1 Hungary — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 902,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 2 Czechia",
    "slug": "eurosport-2-czechia",
    "channelNumber": 603,
    "logoUrl": "https://i.imgur.com/f56dHgR.png",
    "description": "Eurosport 2 Czechia — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 903,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 2 Hungary",
    "slug": "eurosport-2-hungary",
    "channelNumber": 604,
    "logoUrl": "https://i.imgur.com/f56dHgR.png",
    "description": "Eurosport 2 Hungary — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 904,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 2 Romania",
    "slug": "eurosport-2-romania",
    "channelNumber": 605,
    "logoUrl": "https://i.imgur.com/f56dHgR.png",
    "description": "Eurosport 2 Romania — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 905,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 2 UK",
    "slug": "eurosport-2-uk",
    "channelNumber": 606,
    "logoUrl": "https://i.imgur.com/f56dHgR.png",
    "description": "Eurosport 2 UK — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 906,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "FloRacing",
    "slug": "floracing",
    "channelNumber": 607,
    "logoUrl": "https://images.fubo.tv/channel-config-ui/station-logos/on-dark/floracing-white.png",
    "description": "FloRacing — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 907,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "FTF Sports",
    "slug": "ftf-sports",
    "channelNumber": 608,
    "logoUrl": "https://i.imgur.com/yvUjOI3.png",
    "description": "FTF Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 908,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Golf Channel Latin America",
    "slug": "golf-channel-latin-america",
    "channelNumber": 609,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/Golf_Channel_Logo_2018.png/960px-Golf_Channel_Logo_2018.png",
    "description": "Golf Channel Latin America — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 909,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Inter TV (Italy)",
    "slug": "inter-tv-italy",
    "channelNumber": 610,
    "logoUrl": "https://i.imgur.com/FUTqh2L.png",
    "description": "Inter TV (Italy) — Live Football broadcast (Global).",
    "country": "Global",
    "language": "Italian",
    "isFeatured": false,
    "sortOrder": 910,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "L'Equipe",
    "slug": "l-equipe",
    "channelNumber": 611,
    "logoUrl": "https://i.imgur.com/t35zhM9.png",
    "description": "L'Equipe — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 911,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Marquee Sports Network",
    "slug": "marquee-sports-network",
    "channelNumber": 612,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Marquee_Sports_Network_Logo.svg/960px-Marquee_Sports_Network_Logo.svg.png",
    "description": "Marquee Sports Network — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 912,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "MUTV",
    "slug": "mutv",
    "channelNumber": 613,
    "logoUrl": "https://d2n0069hmnqmmx.cloudfront.net/epgdata/1.0/newchanlogos/512/512/skychb1834.png",
    "description": "MUTV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 913,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "NHRA TV",
    "slug": "nhra-tv",
    "channelNumber": 614,
    "logoUrl": "https://i.imgur.com/jZgcm4k.png",
    "description": "NHRA TV — Live Motorsport broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 914,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "Pickleball Now",
    "slug": "pickleball-now",
    "channelNumber": 615,
    "logoUrl": "https://jiotvimages.cdn.jio.com/dare_images/images/Pickleball_Now.png",
    "description": "Pickleball Now — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 915,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pluto TV Handbold Highlights",
    "slug": "pluto-tv-handbold-highlights",
    "channelNumber": 616,
    "logoUrl": "https://images.pluto.tv/channels/68dfa431cc3c6cd904053100/colorLogoPNG_1761838112979.png",
    "description": "Pluto TV Handbold Highlights — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 916,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pluto TV Handbold Live",
    "slug": "pluto-tv-handbold-live",
    "channelNumber": 617,
    "logoUrl": "https://images.pluto.tv/channels/6618f54baec96800081525ec/colorLogoPNG_1762173655031.png",
    "description": "Pluto TV Handbold Live — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 917,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pluto TV Handboll Live",
    "slug": "pluto-tv-handboll-live",
    "channelNumber": 618,
    "logoUrl": "https://images.pluto.tv/channels/686faf533ffa5e0c912688e7/colorLogoPNG_1762169254016.png",
    "description": "Pluto TV Handboll Live — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 918,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pluto TV Snooker 900 (Sweden) NO",
    "slug": "pluto-tv-snooker-900-sweden-no",
    "channelNumber": 619,
    "logoUrl": "https://images.pluto.tv/channels/68ac5543a1ac0c90f2c8943e/colorLogoPNG_1760517341343.png",
    "description": "Pluto TV Snooker 900 (Sweden) NO — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 919,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pluto TV Snooker 900 (United States)",
    "slug": "pluto-tv-snooker-900-united-states",
    "channelNumber": 620,
    "logoUrl": "https://images.pluto.tv/channels/639b4f75d3d35c0007d37b30/colorLogoPNG_1759333260607.png",
    "description": "Pluto TV Snooker 900 (United States) — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 920,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pluto TV Sport (Germany)",
    "slug": "pluto-tv-sport-germany",
    "channelNumber": 621,
    "logoUrl": "https://images.pluto.tv/channels/608030eff4b6f70007e1684c/colorLogoPNG_1746816937164.png",
    "description": "Pluto TV Sport (Germany) — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "German",
    "isFeatured": false,
    "sortOrder": 921,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels",
      "english-channels"
    ]
  },
  {
    "name": "Pluto TV Sport (Sweden) DK",
    "slug": "pluto-tv-sport-sweden-dk",
    "channelNumber": 622,
    "logoUrl": "https://images.pluto.tv/channels/6357f3de3643ba0007bc0b50/colorLogoPNG_1746816938506.png",
    "description": "Pluto TV Sport (Sweden) DK — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 922,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "PokerGo",
    "slug": "pokergo",
    "channelNumber": 623,
    "logoUrl": "https://i.imgur.com/1603HED.png",
    "description": "PokerGo — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 923,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Prima Sport 3",
    "slug": "prima-sport-3",
    "channelNumber": 624,
    "logoUrl": "https://static.wikia.nocookie.net/tvfanon6528/images/9/9a/Prima_Sport_3_%282022-.n.v.%29.png/revision/latest/scale-to-width-down/1000?cb=20240205122802",
    "description": "Prima Sport 3 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 924,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Prima Sport Czechia",
    "slug": "prima-sport-czechia",
    "channelNumber": 625,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/6/69/Prima_Sport_%28Czech_Republic%29.svg/revision/latest?cb=20260728085614",
    "description": "Prima Sport Czechia — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 925,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Prime (Syria)",
    "slug": "prime-syria",
    "channelNumber": 626,
    "logoUrl": "https://prime1tv.com/wp-content/uploads/2025/12/7-1.png",
    "description": "Prime (Syria) — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 926,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "RACER International",
    "slug": "racer-international",
    "channelNumber": 627,
    "logoUrl": "https://provider-static.plex.tv/epg/cms/production/dd4e5871-4347-49e3-9ea1-a8770ea9c518/RACER_Intl_logo_1500x1000.png",
    "description": "RACER International — Live Motorsport broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 927,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "Racer Select",
    "slug": "racer-select",
    "channelNumber": 628,
    "logoUrl": "https://i.imgur.com/CurtYvn.png",
    "description": "Racer Select — Live Motorsport broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 928,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "Rally TV",
    "slug": "rally-tv",
    "channelNumber": 629,
    "logoUrl": "https://i.postimg.cc/WtLq2C7c/logo-Rally-Tv1.png",
    "description": "Rally TV — Live Motorsport broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 929,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "Real Madrid TV",
    "slug": "real-madrid-tv",
    "channelNumber": 630,
    "logoUrl": "https://i.imgur.com/5pMo7dL.png",
    "description": "Real Madrid TV — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 930,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Real Madrid TV English",
    "slug": "real-madrid-tv-english",
    "channelNumber": 631,
    "logoUrl": "https://i.imgur.com/5pMo7dL.png",
    "description": "Real Madrid TV English — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 931,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Red Bull TV AU",
    "slug": "red-bull-tv-au",
    "channelNumber": 632,
    "logoUrl": "https://images.pluto.tv/channels/5e7cb84a172a0f0007da69e4/colorLogoPNG.png",
    "description": "Red Bull TV AU — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 932,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Red Bull TV BR",
    "slug": "red-bull-tv-br",
    "channelNumber": 633,
    "logoUrl": "https://images.pluto.tv/channels/5e7cb84a172a0f0007da69e4/colorLogoPNG.png",
    "description": "Red Bull TV BR — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 933,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Red Bull TV DE",
    "slug": "red-bull-tv-de",
    "channelNumber": 634,
    "logoUrl": "https://images.pluto.tv/channels/5e7cb84a172a0f0007da69e4/colorLogoPNG.png",
    "description": "Red Bull TV DE — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 934,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Red Bull TV ES",
    "slug": "red-bull-tv-es",
    "channelNumber": 635,
    "logoUrl": "https://images.pluto.tv/channels/5e7cb84a172a0f0007da69e4/colorLogoPNG.png",
    "description": "Red Bull TV ES — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 935,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Red Bull TV SD",
    "slug": "red-bull-tv-sd",
    "channelNumber": 636,
    "logoUrl": "https://images.pluto.tv/channels/5e7cb84a172a0f0007da69e4/colorLogoPNG.png",
    "description": "Red Bull TV SD — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 936,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Red Bull TV UK",
    "slug": "red-bull-tv-uk",
    "channelNumber": 637,
    "logoUrl": "https://images.pluto.tv/channels/5e7cb84a172a0f0007da69e4/colorLogoPNG.png",
    "description": "Red Bull TV UK — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 937,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Red Bull TV US",
    "slug": "red-bull-tv-us",
    "channelNumber": 638,
    "logoUrl": "https://images.pluto.tv/channels/5e7cb84a172a0f0007da69e4/colorLogoPNG.png",
    "description": "Red Bull TV US — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 938,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Right Now TV",
    "slug": "right-now-tv",
    "channelNumber": 639,
    "logoUrl": "https://i.imgur.com/u8zXUOg.png",
    "description": "Right Now TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 939,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels",
      "entertainment"
    ]
  },
  {
    "name": "San Marino RTV Sport",
    "slug": "san-marino-rtv-sport",
    "channelNumber": 640,
    "logoUrl": "https://i.imgur.com/PGm944g.png",
    "description": "San Marino RTV Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 940,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Setanta Sports 3",
    "slug": "setanta-sports-3",
    "channelNumber": 641,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/b/bc/Setanta_Sports_3_2023.svg/revision/latest?cb=20230804060013",
    "description": "Setanta Sports 3 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 941,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Sky Racing 1",
    "slug": "sky-racing-1",
    "channelNumber": 642,
    "logoUrl": "https://i.imgur.com/Hf0EiaW.png",
    "description": "Sky Racing 1 — Live Motorsport broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 942,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "Slopes TV",
    "slug": "slopes-tv",
    "channelNumber": 643,
    "logoUrl": "https://i.imgur.com/8bzAfgK.png",
    "description": "Slopes TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 943,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Spiler 1",
    "slug": "spiler-1",
    "channelNumber": 644,
    "logoUrl": "https://i.imgur.com/pbk8c4x.png",
    "description": "Spiler 1 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 944,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Spiler 2",
    "slug": "spiler-2",
    "channelNumber": 645,
    "logoUrl": "https://i.imgur.com/1e0VsVH.png",
    "description": "Spiler 2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 945,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sport1 (Czech Republic)",
    "slug": "sport1-czech-republic",
    "channelNumber": 646,
    "logoUrl": "https://i.imgur.com/X5X3tKC.png",
    "description": "Sport1 (Czech Republic) — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 946,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels",
      "news-channels",
      "international-channels"
    ]
  },
  {
    "name": "Sport2",
    "slug": "sport2",
    "channelNumber": 647,
    "logoUrl": "https://i.imgur.com/UxflVoU.png",
    "description": "Sport2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 947,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sport (Slovakia)",
    "slug": "sport-slovakia",
    "channelNumber": 648,
    "logoUrl": "https://i.imgur.com/oAtcxNZ.png",
    "description": "Sport (Slovakia) — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 948,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sport Extra",
    "slug": "sport-extra",
    "channelNumber": 649,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/f/fa/Sport_Extra_horizontal.svg/revision/latest/scale-to-width-down/1000?cb=20220425110755",
    "description": "Sport Extra — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 949,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "SportsGrid",
    "slug": "sportsgrid",
    "channelNumber": 650,
    "logoUrl": "https://i.imgur.com/ulGKX30.png",
    "description": "SportsGrid — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 950,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Trace Sport Stars",
    "slug": "trace-sport-stars",
    "channelNumber": 651,
    "logoUrl": "https://i.imgur.com/FabFP5A.png",
    "description": "Trace Sport Stars — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 951,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Trace Sport Stars Russia",
    "slug": "trace-sport-stars-russia",
    "channelNumber": 652,
    "logoUrl": "https://i.imgur.com/FabFP5A.png",
    "description": "Trace Sport Stars Russia — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 952,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TyC Sports USA",
    "slug": "tyc-sports-usa",
    "channelNumber": 653,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/5/54/TyC_Sports_logo.svg/960px-TyC_Sports_logo.svg.png",
    "description": "TyC Sports USA — Live Football broadcast (United States).",
    "country": "United States",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 953,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "viju+ Sport",
    "slug": "viju-sport",
    "channelNumber": 654,
    "logoUrl": "https://i.imgur.com/fXESG0l.png",
    "description": "viju+ Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 954,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Voyo Sport 1",
    "slug": "voyo-sport-1",
    "channelNumber": 655,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/a/a3/VoyoSport1.svg",
    "description": "Voyo Sport 1 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 955,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "World of Freesports",
    "slug": "world-of-freesports",
    "channelNumber": 656,
    "logoUrl": "https://i.imgur.com/lta5Mog.png",
    "description": "World of Freesports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 956,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "World Poker Tour Poland",
    "slug": "world-poker-tour-poland",
    "channelNumber": 657,
    "logoUrl": "https://i.imgur.com/98kLMjj.png",
    "description": "World Poker Tour Poland — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 957,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "XFC TV",
    "slug": "xfc-tv",
    "channelNumber": 658,
    "logoUrl": "https://i.imgur.com/LcfzmG0.png",
    "description": "XFC TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 958,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "FIFA2 4k",
    "slug": "fifa2-4k",
    "channelNumber": 659,
    "logoUrl": "/assets/channel-logos/vexora-live.png",
    "description": "FIFA2 4k — Live Football broadcast (Brazil).",
    "country": "Brazil",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 959,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "FIFA 1",
    "slug": "fifa-1",
    "channelNumber": 660,
    "logoUrl": "/assets/channel-logos/vexora-live.png",
    "description": "FIFA 1 — Live Football broadcast (International).",
    "country": "International",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 960,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Coze TV FIFA World Cup 2026",
    "slug": "coze-tv-fifa-world-cup-2026",
    "channelNumber": 661,
    "logoUrl": "/assets/channel-logos/vexora-live.png",
    "description": "Coze TV FIFA World Cup 2026 — Live Football broadcast (Brazil).",
    "country": "Brazil",
    "language": "Portuguese",
    "isFeatured": false,
    "sortOrder": 961,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "beIN TV",
    "slug": "bein-tv",
    "channelNumber": 662,
    "logoUrl": "/assets/channel-logos/vexora-live.png",
    "description": "beIN TV — Live Football broadcast (Argentina).",
    "country": "Argentina",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 962,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "FIFA 2",
    "slug": "fifa-2",
    "channelNumber": 663,
    "logoUrl": "/assets/channel-logos/vexora-live.png",
    "description": "FIFA 2 — Live Football broadcast (Portugal).",
    "country": "Portugal",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 963,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Caze TV 1",
    "slug": "caze-tv-1",
    "channelNumber": 664,
    "logoUrl": "/assets/channel-logos/vexora-live.png",
    "description": "Caze TV 1 — Live Football broadcast (Brazil).",
    "country": "Brazil",
    "language": "Portuguese",
    "isFeatured": false,
    "sortOrder": 964,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "FIFA+ English",
    "slug": "fifa-english",
    "channelNumber": 665,
    "logoUrl": "https://i.ibb.co.com/vnbkF0r/fifa-world-cup-2026-logo-png-seeklogo-665644.png",
    "description": "FIFA+ English — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 965,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "FIFA+ French",
    "slug": "fifa-french",
    "channelNumber": 666,
    "logoUrl": "https://i.ibb.co.com/vnbkF0r/fifa-world-cup-2026-logo-png-seeklogo-665644.png",
    "description": "FIFA+ French — Live Football broadcast (Global).",
    "country": "Global",
    "language": "French",
    "isFeatured": false,
    "sortOrder": 966,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "FIFA+ France",
    "slug": "fifa-france",
    "channelNumber": 667,
    "logoUrl": "https://i.ibb.co.com/vnbkF0r/fifa-world-cup-2026-logo-png-seeklogo-665644.png",
    "description": "FIFA+ France — Live Football broadcast (France).",
    "country": "France",
    "language": "French",
    "isFeatured": false,
    "sortOrder": 967,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "FIFA+ Germany",
    "slug": "fifa-germany",
    "channelNumber": 668,
    "logoUrl": "https://i.ibb.co.com/vnbkF0r/fifa-world-cup-2026-logo-png-seeklogo-665644.png",
    "description": "FIFA+ Germany — Live Football broadcast (Germany).",
    "country": "Germany",
    "language": "German",
    "isFeatured": false,
    "sortOrder": 968,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "FIFA+ Italy",
    "slug": "fifa-italy",
    "channelNumber": 669,
    "logoUrl": "https://i.ibb.co.com/vnbkF0r/fifa-world-cup-2026-logo-png-seeklogo-665644.png",
    "description": "FIFA+ Italy — Live Football broadcast (Italy).",
    "country": "Italy",
    "language": "Italian",
    "isFeatured": false,
    "sortOrder": 969,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "FIFA+ Brazil",
    "slug": "fifa-brazil",
    "channelNumber": 670,
    "logoUrl": "https://i.ibb.co.com/vnbkF0r/fifa-world-cup-2026-logo-png-seeklogo-665644.png",
    "description": "FIFA+ Brazil — Live Football broadcast (Brazil).",
    "country": "Brazil",
    "language": "Portuguese",
    "isFeatured": false,
    "sortOrder": 970,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "FIFA+ Spain",
    "slug": "fifa-spain",
    "channelNumber": 671,
    "logoUrl": "https://i.ibb.co.com/vnbkF0r/fifa-world-cup-2026-logo-png-seeklogo-665644.png",
    "description": "FIFA+ Spain — Live Football broadcast (Spain).",
    "country": "Spain",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 971,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "TyC Sports 2 Argentina",
    "slug": "tyc-sports-2-argentina",
    "channelNumber": 672,
    "logoUrl": "https://imglink.cc/cdn/1oSRQnyUqK.jpg",
    "description": "TyC Sports 2 Argentina — Live Football broadcast (Argentina).",
    "country": "Argentina",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 972,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "TyC Sports 3 Argentina",
    "slug": "tyc-sports-3-argentina",
    "channelNumber": 673,
    "logoUrl": "https://imglink.cc/cdn/1oSRQnyUqK.jpg",
    "description": "TyC Sports 3 Argentina — Live Football broadcast (Argentina).",
    "country": "Argentina",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 973,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "TyC Sports 4 Argentina",
    "slug": "tyc-sports-4-argentina",
    "channelNumber": 674,
    "logoUrl": "https://imglink.cc/cdn/1oSRQnyUqK.jpg",
    "description": "TyC Sports 4 Argentina — Live Football broadcast (Argentina).",
    "country": "Argentina",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 974,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "TyC Sports 5 Argentina",
    "slug": "tyc-sports-5-argentina",
    "channelNumber": 675,
    "logoUrl": "https://imglink.cc/cdn/1oSRQnyUqK.jpg",
    "description": "TyC Sports 5 Argentina — Live Football broadcast (Argentina).",
    "country": "Argentina",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 975,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DSports 1 Argentina",
    "slug": "dsports-1-argentina",
    "channelNumber": 676,
    "logoUrl": "https://imglink.cc/cdn/eYP_0o2cnt.jpg",
    "description": "DSports 1 Argentina — Live Football broadcast (Argentina).",
    "country": "Argentina",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 976,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DSports 2 Argentina",
    "slug": "dsports-2-argentina",
    "channelNumber": 677,
    "logoUrl": "https://imglink.cc/cdn/eYP_0o2cnt.jpg",
    "description": "DSports 2 Argentina — Live Football broadcast (Argentina).",
    "country": "Argentina",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 977,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DSports 3 Argentina",
    "slug": "dsports-3-argentina",
    "channelNumber": 678,
    "logoUrl": "https://imglink.cc/cdn/eYP_0o2cnt.jpg",
    "description": "DSports 3 Argentina — Live Football broadcast (Argentina).",
    "country": "Argentina",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 978,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DSports 4 Argentina",
    "slug": "dsports-4-argentina",
    "channelNumber": 679,
    "logoUrl": "https://imglink.cc/cdn/eYP_0o2cnt.jpg",
    "description": "DSports 4 Argentina — Live Football broadcast (Argentina).",
    "country": "Argentina",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 979,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DSports 5 Argentina",
    "slug": "dsports-5-argentina",
    "channelNumber": 680,
    "logoUrl": "https://imglink.cc/cdn/eYP_0o2cnt.jpg",
    "description": "DSports 5 Argentina — Live Football broadcast (Argentina).",
    "country": "Argentina",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 980,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Vivo TV",
    "slug": "vivo-tv",
    "channelNumber": 681,
    "logoUrl": "https://imglink.cc/cdn/eYP_0o2cnt.jpg",
    "description": "Vivo TV — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 981,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DAZN 1 HD",
    "slug": "dazn-1-hd",
    "channelNumber": 682,
    "logoUrl": "https://imglink.cc/cdn/Kvj2fsr4S8.png",
    "description": "DAZN 1 HD — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 982,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DAZN 2 HD",
    "slug": "dazn-2-hd",
    "channelNumber": 683,
    "logoUrl": "https://imglink.cc/cdn/Kvj2fsr4S8.png",
    "description": "DAZN 2 HD — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 983,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DAZN 3 HD",
    "slug": "dazn-3-hd",
    "channelNumber": 684,
    "logoUrl": "https://imglink.cc/cdn/Kvj2fsr4S8.png",
    "description": "DAZN 3 HD — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 984,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DAZN 4 HD",
    "slug": "dazn-4-hd",
    "channelNumber": 685,
    "logoUrl": "https://imglink.cc/cdn/Kvj2fsr4S8.png",
    "description": "DAZN 4 HD — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 985,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DAZN 5 HD",
    "slug": "dazn-5-hd",
    "channelNumber": 686,
    "logoUrl": "https://imglink.cc/cdn/Kvj2fsr4S8.png",
    "description": "DAZN 5 HD — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 986,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "beIN Sports 1 France",
    "slug": "bein-sports-1-france",
    "channelNumber": 687,
    "logoUrl": "https://imglink.cc/cdn/kIiut6WBq0.jpg",
    "description": "beIN Sports 1 France — Live Football broadcast (France).",
    "country": "France",
    "language": "French",
    "isFeatured": false,
    "sortOrder": 987,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "beIN Sports 2 France",
    "slug": "bein-sports-2-france",
    "channelNumber": 688,
    "logoUrl": "https://imglink.cc/cdn/kIiut6WBq0.jpg",
    "description": "beIN Sports 2 France — Live Football broadcast (France).",
    "country": "France",
    "language": "French",
    "isFeatured": false,
    "sortOrder": 988,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "beIN Sports 1 Serbia",
    "slug": "bein-sports-1-serbia",
    "channelNumber": 689,
    "logoUrl": "https://imglink.cc/cdn/kIiut6WBq0.jpg",
    "description": "beIN Sports 1 Serbia — Live Football broadcast (Serbia).",
    "country": "Serbia",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 989,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "beIN Sports 2 Serbia",
    "slug": "bein-sports-2-serbia",
    "channelNumber": 690,
    "logoUrl": "https://imglink.cc/cdn/kIiut6WBq0.jpg",
    "description": "beIN Sports 2 Serbia — Live Football broadcast (Serbia).",
    "country": "Serbia",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 990,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "TUDN B 1080 Mexico",
    "slug": "tudn-b-1080-mexico",
    "channelNumber": 691,
    "logoUrl": "https://imglink.cc/cdn/Tf3GP8uGY_.jpg",
    "description": "TUDN B 1080 Mexico — Live Football broadcast (Mexico).",
    "country": "Mexico",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 991,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Euro Sports HD",
    "slug": "euro-sports-hd",
    "channelNumber": 692,
    "logoUrl": "https://imglink.cc/cdn/SZphbKsSMx.png",
    "description": "Euro Sports HD — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 992,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Cricbuzz HD",
    "slug": "cricbuzz-hd",
    "channelNumber": 693,
    "logoUrl": "https://imglink.cc/cdn/GGm9H9tLHP.png",
    "description": "Cricbuzz HD — Live Cricket broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 993,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "cricket-channels"
    ]
  },
  {
    "name": "Hindi Classic 24",
    "slug": "hindi-classic-24",
    "channelNumber": 694,
    "logoUrl": "https://imglink.cc/cdn/cScI5tEUjV.png",
    "description": "Hindi Classic 24 — Hindi Live TV broadcast (India).",
    "country": "India",
    "language": "Hindi",
    "isFeatured": false,
    "sortOrder": 994,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "hindi-channels",
      "movie-channels"
    ]
  },
  {
    "name": "South Indian Movies",
    "slug": "south-indian-movies",
    "channelNumber": 695,
    "logoUrl": "https://imglink.cc/cdn/cScI5tEUjV.png",
    "description": "South Indian Movies — English Live TV broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 995,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "movie-channels"
    ]
  },
  {
    "name": "Sony Max",
    "slug": "sony-max",
    "channelNumber": 696,
    "logoUrl": "https://imglink.cc/cdn/4mRBs1A-x_.png",
    "description": "Sony Max — Hindi Live TV broadcast (India).",
    "country": "India",
    "language": "Hindi",
    "isFeatured": false,
    "sortOrder": 996,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "hindi-channels",
      "movie-channels"
    ]
  },
  {
    "name": "Sony Max 2",
    "slug": "sony-max-2",
    "channelNumber": 697,
    "logoUrl": "https://imglink.cc/cdn/4mRBs1A-x_.png",
    "description": "Sony Max 2 — Hindi Live TV broadcast (India).",
    "country": "India",
    "language": "Hindi",
    "isFeatured": false,
    "sortOrder": 997,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "hindi-channels",
      "movie-channels"
    ]
  },
  {
    "name": "Star Gold",
    "slug": "star-gold",
    "channelNumber": 698,
    "logoUrl": "https://imglink.cc/cdn/Nkj7hqlPz-.jpg",
    "description": "Star Gold — Hindi Live TV broadcast (India).",
    "country": "India",
    "language": "Hindi",
    "isFeatured": false,
    "sortOrder": 998,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "hindi-channels",
      "movie-channels"
    ]
  },
  {
    "name": "Party Universe",
    "slug": "party-universe",
    "channelNumber": 699,
    "logoUrl": "https://imglink.cc/cdn/IYDn_LwwiV.png",
    "description": "Party Universe — English Live TV broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 999,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "music-channels"
    ]
  },
  {
    "name": "Party Universe B",
    "slug": "party-universe-b",
    "channelNumber": 700,
    "logoUrl": "https://imglink.cc/cdn/IYDn_LwwiV.png",
    "description": "Party Universe B — English Live TV broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1000,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "music-channels"
    ]
  },
  {
    "name": "Motu Patlu",
    "slug": "motu-patlu",
    "channelNumber": 701,
    "logoUrl": "https://imglink.cc/cdn/TxPUulKGQh.jpg",
    "description": "Motu Patlu — English Live TV broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1001,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "name": "Tom & Jerry TV",
    "slug": "tom-and-jerry-tv",
    "channelNumber": 702,
    "logoUrl": "https://imglink.cc/cdn/YkXRQgC4-_.jpg",
    "description": "Tom & Jerry TV — English Live TV broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1002,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "name": "Bantul The Great",
    "slug": "bantul-the-great",
    "channelNumber": 703,
    "logoUrl": "https://imglink.cc/cdn/_OIh6UYTpa.jpg",
    "description": "Bantul The Great — English Live TV broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1003,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "name": "Doraemon TV",
    "slug": "doraemon-tv",
    "channelNumber": 704,
    "logoUrl": "https://imglink.cc/cdn/rmNeL8f6NR.png",
    "description": "Doraemon TV — English Live TV broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1004,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "name": "Oggy and the Cockroaches",
    "slug": "oggy-and-the-cockroaches",
    "channelNumber": 705,
    "logoUrl": "https://imglink.cc/cdn/cZxNWhHkaZ.jpg",
    "description": "Oggy and the Cockroaches — English Live TV broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1005,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "name": "Gopal Bhar TV",
    "slug": "gopal-bhar-tv",
    "channelNumber": 706,
    "logoUrl": "https://i.ibb.co.com/5xSF5mzh/Gopal-Bhar-animated-TV-series-title-card.jpg",
    "description": "Gopal Bhar TV — English Live TV broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1006,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "kids-channels"
    ]
  },
  {
    "name": "Discovery Hindi",
    "slug": "discovery-hindi",
    "channelNumber": 707,
    "logoUrl": "https://imglink.cc/cdn/mv5xd7yy0d.png",
    "description": "Discovery Hindi — Hindi Live TV broadcast (India).",
    "country": "India",
    "language": "Hindi",
    "isFeatured": false,
    "sortOrder": 1007,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "hindi-channels",
      "documentary"
    ]
  },
  {
    "name": "Adventure Earth",
    "slug": "adventure-earth",
    "channelNumber": 708,
    "logoUrl": "https://imglink.cc/cdn/eEZmseF3Tb.jpg",
    "description": "Adventure Earth — English Live TV broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1008,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "documentary"
    ]
  },
  {
    "name": "Wild Earth",
    "slug": "wild-earth",
    "channelNumber": 709,
    "logoUrl": "https://imglink.cc/cdn/eEZmseF3Tb.jpg",
    "description": "Wild Earth — English Live TV broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1009,
    "placements": [
      "homepage_live"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "documentary"
    ]
  },
  {
    "name": "5Gold",
    "slug": "5gold",
    "channelNumber": 710,
    "logoUrl": "https://i.imgur.com/zFLRfXh.png",
    "description": "5Gold — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1010,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "5Live",
    "slug": "5live",
    "channelNumber": 711,
    "logoUrl": "https://i.imgur.com/0yr3yvd.png",
    "description": "5Live — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1011,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "5Max",
    "slug": "5max",
    "channelNumber": 712,
    "logoUrl": "https://i.postimg.cc/XNmh01pH/5sport-max-il.png",
    "description": "5Max — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1012,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "5Plus",
    "slug": "5plus",
    "channelNumber": 713,
    "logoUrl": "https://i.imgur.com/L3RA9Lv.png",
    "description": "5Plus — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1013,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "5Sport 4K",
    "slug": "5sport-4k",
    "channelNumber": 714,
    "logoUrl": "https://i.imgur.com/Msfhpqd.png",
    "description": "5Sport 4K — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1014,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "5Stars",
    "slug": "5stars",
    "channelNumber": 715,
    "logoUrl": "https://i.imgur.com/IQtAKIa.png",
    "description": "5Stars — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1015,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "30A Golf Kingdom",
    "slug": "30a-golf-kingdom",
    "channelNumber": 716,
    "logoUrl": "https://i.imgur.com/Lv53nh4.png",
    "description": "30A Golf Kingdom — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1016,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "A Spor SD",
    "slug": "a-spor-sd",
    "channelNumber": 717,
    "logoUrl": "https://i.imgur.com/ZhkZzLf.png",
    "description": "A Spor SD — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1017,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "ACC Digital Network",
    "slug": "acc-digital-network",
    "channelNumber": 718,
    "logoUrl": "https://i.imgur.com/V6Kaqha.png",
    "description": "ACC Digital Network — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1018,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "ADO TV",
    "slug": "ado-tv",
    "channelNumber": 719,
    "logoUrl": "https://i.imgur.com/pxFamLr.png",
    "description": "ADO TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1019,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels",
      "kids-channels"
    ]
  },
  {
    "name": "Africa 24 Sport",
    "slug": "africa-24-sport",
    "channelNumber": 720,
    "logoUrl": "https://i0.wp.com/africa24tv.com/wp-content/uploads/2023/12/LOGO-AFRICASPORT-4-HD-sans-fond.png?fit=512%2C107&ssl=1",
    "description": "Africa 24 Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1020,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels",
      "news-channels"
    ]
  },
  {
    "name": "Al Iraqia Sport",
    "slug": "al-iraqia-sport",
    "channelNumber": 721,
    "logoUrl": "https://i.imgur.com/DrrlxTO.png",
    "description": "Al Iraqia Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1021,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Alfa Sport",
    "slug": "alfa-sport",
    "channelNumber": 722,
    "logoUrl": "https://i.imgur.com/vhMPYIW.png",
    "description": "Alfa Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1022,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "AntenaPlay Events",
    "slug": "antenaplay-events",
    "channelNumber": 723,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/8/87/Antena_Play_symbol_white_2022.svg/revision/latest/scale-to-width-down/1000?cb=20251128201145",
    "description": "AntenaPlay Events — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1023,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "AntenaSport",
    "slug": "antenasport",
    "channelNumber": 724,
    "logoUrl": "https://cdn.as.ro/wp-content/themes/antenasport/images/icons-as/as.svg",
    "description": "AntenaSport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1024,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Arena4",
    "slug": "arena4",
    "channelNumber": 725,
    "logoUrl": "https://i.imgur.com/uAaQDr6.png",
    "description": "Arena4 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1025,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Arena Sport 1",
    "slug": "arena-sport-1",
    "channelNumber": 726,
    "logoUrl": "https://i.imgur.com/2qf67zW.png",
    "description": "Arena Sport 1 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1026,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Arena Sport 1 Premium",
    "slug": "arena-sport-1-premium",
    "channelNumber": 727,
    "logoUrl": "https://i.imgur.com/csv6YsL.png",
    "description": "Arena Sport 1 Premium — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1027,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Arena Sport 2",
    "slug": "arena-sport-2",
    "channelNumber": 728,
    "logoUrl": "https://i.imgur.com/Yq3Jf19.png",
    "description": "Arena Sport 2 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1028,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Arena Sport Premium M1",
    "slug": "arena-sport-premium-m1",
    "channelNumber": 729,
    "logoUrl": "https://tvarenasport.mk/wp-content/themes/tvarenasport-mk/assets/channels/arena-m1.png",
    "description": "Arena Sport Premium M1 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1029,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Arena Sport Premium M2",
    "slug": "arena-sport-premium-m2",
    "channelNumber": 730,
    "logoUrl": "https://tvarenasport.mk/wp-content/themes/tvarenasport-mk/assets/channels/arena-m2.png",
    "description": "Arena Sport Premium M2 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1030,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Arena Sport Premium M3",
    "slug": "arena-sport-premium-m3",
    "channelNumber": 731,
    "logoUrl": "https://tvarenasport.mk/wp-content/themes/tvarenasport-mk/assets/channels/arena-m3.png",
    "description": "Arena Sport Premium M3 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1031,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Arryadia",
    "slug": "arryadia",
    "channelNumber": 732,
    "logoUrl": "https://i.imgur.com/XjzK3gZ.png",
    "description": "Arryadia — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1032,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "AS3 Sport TV",
    "slug": "as3-sport-tv",
    "channelNumber": 733,
    "logoUrl": "https://i.ibb.co/bRmGbsyV/A3-SPORTTV.jpg",
    "description": "AS3 Sport TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1033,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "ATG Live",
    "slug": "atg-live",
    "channelNumber": 734,
    "logoUrl": "https://i.imgur.com/bPWFXkL.png",
    "description": "ATG Live — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1034,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Awapa Sports TV",
    "slug": "awapa-sports-tv",
    "channelNumber": 735,
    "logoUrl": "https://i.imgur.com/MNw5cJH.jpg",
    "description": "Awapa Sports TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1035,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "AyM Sports",
    "slug": "aym-sports",
    "channelNumber": 736,
    "logoUrl": "https://i.imgur.com/yu3Bpbd.png",
    "description": "AyM Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1036,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Azteca Deportes Network",
    "slug": "azteca-deportes-network",
    "channelNumber": 737,
    "logoUrl": "https://match-images.icdb.tv/5913207f2494844101287828e87625eb.jpg",
    "description": "Azteca Deportes Network — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1037,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Bahrain Sports 2",
    "slug": "bahrain-sports-2",
    "channelNumber": 738,
    "logoUrl": "https://i.imgur.com/ZkuZmIo.png",
    "description": "Bahrain Sports 2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1038,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Band Sports",
    "slug": "band-sports",
    "channelNumber": 739,
    "logoUrl": "https://i.imgur.com/EuPvzJe.png",
    "description": "Band Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1039,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "beIN Sports 1 Turk",
    "slug": "bein-sports-1-turk",
    "channelNumber": 740,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/2/27/BeinSports1.svg/revision/latest?cb=20230910184457",
    "description": "beIN Sports 1 Turk — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1040,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "beIN Sports USA",
    "slug": "bein-sports-usa",
    "channelNumber": 741,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d6/BeIN_Sports_logo_%28vertical_version%29.svg/500px-BeIN_Sports_logo_%28vertical_version%29.svg.png",
    "description": "beIN Sports USA — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1041,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "beIN SPORTS XTRA en Espanol",
    "slug": "bein-sports-xtra-en-espanol",
    "channelNumber": 742,
    "logoUrl": "https://i.imgur.com/V562tpO.png",
    "description": "beIN SPORTS XTRA en Espanol — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1042,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Belarus-5",
    "slug": "belarus-5",
    "channelNumber": 743,
    "logoUrl": "https://i.imgur.com/NJsRFud.png",
    "description": "Belarus-5 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1043,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Belarus-5 Internet",
    "slug": "belarus-5-internet",
    "channelNumber": 744,
    "logoUrl": "https://i.imgur.com/NJsRFud.png",
    "description": "Belarus-5 Internet — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1044,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Bellator MMA",
    "slug": "bellator-mma",
    "channelNumber": 745,
    "logoUrl": "https://i.imgur.com/VBKoLHk.png",
    "description": "Bellator MMA — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1045,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Bicolor+",
    "slug": "bicolor",
    "channelNumber": 746,
    "logoUrl": "https://img-evg3.tv360.bitel.com.pe/peru-image/2026/09/24/00/1790182833200/6a8e1eb7f5d6_640_360.png",
    "description": "Bicolor+ — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1046,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Bicolor+ Premium 2",
    "slug": "bicolor-premium-2",
    "channelNumber": 747,
    "logoUrl": "https://img-evg3.tv360.bitel.com.pe/peru-image/2026/09/24/03/1790194132371/1e57475a9a6b_640_360.png",
    "description": "Bicolor+ Premium 2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1047,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Bicolor+ Premium 3",
    "slug": "bicolor-premium-3",
    "channelNumber": 748,
    "logoUrl": "https://img-evg3.tv360.bitel.com.pe/peru-image/2026/09/24/03/1790194198636/d91910da3254_640_360.png",
    "description": "Bicolor+ Premium 3 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1048,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Bicolor+ Premium",
    "slug": "bicolor-premium",
    "channelNumber": 749,
    "logoUrl": "https://img-evg3.tv360.bitel.com.pe/peru-image/2026/09/24/00/1790183086681/1dff7002a22a_640_360.png",
    "description": "Bicolor+ Premium — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1049,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Billiard TV",
    "slug": "billiard-tv",
    "channelNumber": 750,
    "logoUrl": "https://i.imgur.com/BZijfKh.png",
    "description": "Billiard TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1050,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Boks TV",
    "slug": "boks-tv",
    "channelNumber": 751,
    "logoUrl": "https://i.imgur.com/R1UjyfX.png",
    "description": "Boks TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1051,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Brondby TV",
    "slug": "brondby-tv",
    "channelNumber": 752,
    "logoUrl": "https://images.pluto.tv/channels/685029cda1e091e16ff57fc8/colorLogoPNG_1750246109707.png",
    "description": "Brondby TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1052,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Canal do Inter",
    "slug": "canal-do-inter",
    "channelNumber": 753,
    "logoUrl": "https://i.imgur.com/TQFWEIS.png",
    "description": "Canal do Inter — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Italian",
    "isFeatured": false,
    "sortOrder": 1053,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Canal Showsport",
    "slug": "canal-showsport",
    "channelNumber": 754,
    "logoUrl": "https://i.imgur.com/0L9tW3Z.png",
    "description": "Canal Showsport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1054,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Canal+ Sport 2 SK",
    "slug": "canal-sport-2-sk",
    "channelNumber": 755,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/a/ab/CANAL%2B_SPORT_2.svg/revision/latest?cb=20241028202739",
    "description": "Canal+ Sport 2 SK — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1055,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Canal+ Sport 3 SK",
    "slug": "canal-sport-3-sk",
    "channelNumber": 756,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/4/4c/CANAL%2B_SPORT_3.svg/revision/latest?cb=20241028202810",
    "description": "Canal+ Sport 3 SK — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1056,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Canal+ Sport 4 SK",
    "slug": "canal-sport-4-sk",
    "channelNumber": 757,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/8/82/CANAL%2B_SPORT_4.svg/revision/latest?cb=20241028202820",
    "description": "Canal+ Sport 4 SK — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1057,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Canal+ Sport 5 SK",
    "slug": "canal-sport-5-sk",
    "channelNumber": 758,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/3/39/CANAL%2B_SPORT_5.svg/revision/latest?cb=20241028202829",
    "description": "Canal+ Sport 5 SK — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1058,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Canal+ Sport 6 SK",
    "slug": "canal-sport-6-sk",
    "channelNumber": 759,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/3/3b/Canal%2B_Sport_6.svg/revision/latest?cb=20251106141229",
    "description": "Canal+ Sport 6 SK — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1059,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Canal+ Sport 7 SK",
    "slug": "canal-sport-7-sk",
    "channelNumber": 760,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/0/03/Canal%2B_Sport_7.svg/revision/latest?cb=20251106141245",
    "description": "Canal+ Sport 7 SK — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1060,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Canal+ Sport 8 SK",
    "slug": "canal-sport-8-sk",
    "channelNumber": 761,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/6/64/Canal%2B_Sport_8.svg/revision/latest?cb=20251106141257",
    "description": "Canal+ Sport 8 SK — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1061,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Canal+ Sport",
    "slug": "canal-sport",
    "channelNumber": 762,
    "logoUrl": "https://i.imgur.com/EOXnU15.png",
    "description": "Canal+ Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1062,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Canal+ Sport SK",
    "slug": "canal-sport-sk",
    "channelNumber": 763,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/2/25/Canal%2B_Sport_2023.svg/revision/latest?cb=20230901182304",
    "description": "Canal+ Sport SK — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1063,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "CBC Sport",
    "slug": "cbc-sport",
    "channelNumber": 764,
    "logoUrl": "https://i.imgur.com/3mEdjuq.png",
    "description": "CBC Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1064,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "CBS Sports Golazo Network",
    "slug": "cbs-sports-golazo-network",
    "channelNumber": 765,
    "logoUrl": "https://i.imgur.com/eMjutHS.png",
    "description": "CBS Sports Golazo Network — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1065,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "CCTV-5+",
    "slug": "cctv-5",
    "channelNumber": 766,
    "logoUrl": "https://i.imgur.com/OK8mdJV.png",
    "description": "CCTV-5+ — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1066,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "CDN Deportes",
    "slug": "cdn-deportes",
    "channelNumber": 767,
    "logoUrl": "https://i.imgur.com/yU5LqTL.png",
    "description": "CDN Deportes — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1067,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Claro Sports",
    "slug": "claro-sports",
    "channelNumber": 768,
    "logoUrl": "https://i.imgur.com/n0kd17r.png",
    "description": "Claro Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1068,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Colimdo TV",
    "slug": "colimdo-tv",
    "channelNumber": 769,
    "logoUrl": "https://i.imgur.com/ZeUgLCa.png",
    "description": "Colimdo TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1069,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Combate",
    "slug": "combate",
    "channelNumber": 770,
    "logoUrl": "https://i.imgur.com/ZPYK5jr.png",
    "description": "Combate — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1070,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "CRTV (Chile)",
    "slug": "crtv-chile",
    "channelNumber": 771,
    "logoUrl": "https://i2.paste.pics/bf68b159547597c39574aec9dd7c626a.png",
    "description": "CRTV (Chile) — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 1071,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "CT Sport",
    "slug": "ct-sport",
    "channelNumber": 772,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/7/72/%C4%8CT_sport_logo.png/960px-%C4%8CT_sport_logo.png",
    "description": "CT Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1072,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "DAZN 1 Germany",
    "slug": "dazn-1-germany",
    "channelNumber": 773,
    "logoUrl": "https://i.imgur.com/2Z2EmZF.png",
    "description": "DAZN 1 Germany — Live Football broadcast (Germany).",
    "country": "Germany",
    "language": "German",
    "isFeatured": false,
    "sortOrder": 1073,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DAZN 1 Portugal",
    "slug": "dazn-1-portugal",
    "channelNumber": 774,
    "logoUrl": "https://i.imgur.com/2Z2EmZF.png",
    "description": "DAZN 1 Portugal — Live Football broadcast (Global).",
    "country": "Global",
    "language": "Portuguese",
    "isFeatured": false,
    "sortOrder": 1074,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DAZN 2 Germany",
    "slug": "dazn-2-germany",
    "channelNumber": 775,
    "logoUrl": "https://i.imgur.com/OGj3qf5.png",
    "description": "DAZN 2 Germany — Live Football broadcast (Germany).",
    "country": "Germany",
    "language": "German",
    "isFeatured": false,
    "sortOrder": 1075,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DAZN 3 Portugal",
    "slug": "dazn-3-portugal",
    "channelNumber": 776,
    "logoUrl": "https://i.imgur.com/2rXsq2m.png",
    "description": "DAZN 3 Portugal — Live Football broadcast (Global).",
    "country": "Global",
    "language": "Portuguese",
    "isFeatured": false,
    "sortOrder": 1076,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DAZN Combat",
    "slug": "dazn-combat",
    "channelNumber": 777,
    "logoUrl": "https://i.postimg.cc/VsW3Jsrz/logo-DAZN-Combat.png",
    "description": "DAZN Combat — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1077,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DAZN Darts x Pluto TV",
    "slug": "dazn-darts-x-pluto-tv",
    "channelNumber": 778,
    "logoUrl": "https://images.pluto.tv/channels/64b67f0424ade50008a3be17/colorLogoPNG.png",
    "description": "DAZN Darts x Pluto TV — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1078,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DAZN F1",
    "slug": "dazn-f1",
    "channelNumber": 779,
    "logoUrl": "https://i.imgur.com/yFCr5XX.png",
    "description": "DAZN F1 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1079,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DAZN Heldinnen x Pluto TV",
    "slug": "dazn-heldinnen-x-pluto-tv",
    "channelNumber": 780,
    "logoUrl": "https://images.pluto.tv/channels/64afe50c5dc16600087f3227/colorLogoPNG.png",
    "description": "DAZN Heldinnen x Pluto TV — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1080,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DeporTV",
    "slug": "deportv",
    "channelNumber": 781,
    "logoUrl": "https://i.imgur.com/THk9ARS.png",
    "description": "DeporTV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1081,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Digi Sport 1",
    "slug": "digi-sport-1",
    "channelNumber": 782,
    "logoUrl": "https://i.imgur.com/5zMxDYq.png",
    "description": "Digi Sport 1 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1082,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Digi Sport 2",
    "slug": "digi-sport-2",
    "channelNumber": 783,
    "logoUrl": "https://i.imgur.com/KWDUi3v.png",
    "description": "Digi Sport 2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1083,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Digi Sport 3",
    "slug": "digi-sport-3",
    "channelNumber": 784,
    "logoUrl": "https://i.imgur.com/T1ci5UK.png",
    "description": "Digi Sport 3 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1084,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Digi Sport 4",
    "slug": "digi-sport-4",
    "channelNumber": 785,
    "logoUrl": "https://i.imgur.com/Knj9I6f.png",
    "description": "Digi Sport 4 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1085,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "DiviSport",
    "slug": "divisport",
    "channelNumber": 786,
    "logoUrl": "https://i.logos-download.com/114030/29915-s5120-904df224e4c030fefcc45adda448b6e8.png/DiviSport_Logo_2023-s5120.png",
    "description": "DiviSport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1086,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Dong Nai TV 2",
    "slug": "dong-nai-tv-2",
    "channelNumber": 787,
    "logoUrl": "https://i.imgur.com/tNKPSkO.png",
    "description": "Dong Nai TV 2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1087,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels",
      "entertainment"
    ]
  },
  {
    "name": "DSports 2",
    "slug": "dsports-2",
    "channelNumber": 788,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/DIRECTV_Sports_2_Latin_America_%282018%29.svg/960px-DIRECTV_Sports_2_Latin_America_%282018%29.svg.png",
    "description": "DSports 2 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 1088,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "DSports",
    "slug": "dsports",
    "channelNumber": 789,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/DirecTV_Sports_Latin_America_%282018%29.png/960px-DirecTV_Sports_Latin_America_%282018%29.png",
    "description": "DSports — Live Football broadcast (Global).",
    "country": "Global",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 1089,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Dynamo Kyiv TV",
    "slug": "dynamo-kyiv-tv",
    "channelNumber": 790,
    "logoUrl": "https://i.imgur.com/ymxmyyG.png",
    "description": "Dynamo Kyiv TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1090,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "El-Heddaf TV",
    "slug": "el-heddaf-tv",
    "channelNumber": 791,
    "logoUrl": "https://i.imgur.com/cDkIDIA.png",
    "description": "El-Heddaf TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1091,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eleven Sports 1",
    "slug": "eleven-sports-1",
    "channelNumber": 792,
    "logoUrl": "https://i.imgur.com/AOu4FXH.png",
    "description": "Eleven Sports 1 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1092,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Eleven Sports 2",
    "slug": "eleven-sports-2",
    "channelNumber": 793,
    "logoUrl": "https://i.imgur.com/bTIRgqG.png",
    "description": "Eleven Sports 2 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1093,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Eleven Sports 3",
    "slug": "eleven-sports-3",
    "channelNumber": 794,
    "logoUrl": "https://i.imgur.com/bWjGol4.png",
    "description": "Eleven Sports 3 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1094,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Eleven Sports 4",
    "slug": "eleven-sports-4",
    "channelNumber": 795,
    "logoUrl": "https://i.imgur.com/SEKXaAW.png",
    "description": "Eleven Sports 4 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1095,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Equalympic",
    "slug": "equalympic",
    "channelNumber": 796,
    "logoUrl": "https://i.imgur.com/ixSj4H7.png",
    "description": "Equalympic — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1096,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Equidia",
    "slug": "equidia",
    "channelNumber": 797,
    "logoUrl": "https://i.imgur.com/QPpbRcZ.png",
    "description": "Equidia — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1097,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Esport3",
    "slug": "esport3",
    "channelNumber": 798,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9a/Esport3.svg/960px-Esport3.svg.png",
    "description": "Esport3 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1098,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Esport3 Originals",
    "slug": "esport3-originals",
    "channelNumber": 799,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9a/Esport3.svg/960px-Esport3.svg.png",
    "description": "Esport3 Originals — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1099,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 1",
    "slug": "eurosport-1",
    "channelNumber": 800,
    "logoUrl": "https://i.imgur.com/olQJgm7.png",
    "description": "Eurosport 1 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1100,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 1 Bulgaria",
    "slug": "eurosport-1-bulgaria",
    "channelNumber": 801,
    "logoUrl": "https://i.imgur.com/olQJgm7.png",
    "description": "Eurosport 1 Bulgaria — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1101,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 1 Italy",
    "slug": "eurosport-1-italy",
    "channelNumber": 802,
    "logoUrl": "https://i.imgur.com/olQJgm7.png",
    "description": "Eurosport 1 Italy — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Italian",
    "isFeatured": false,
    "sortOrder": 1102,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 1 Portugal",
    "slug": "eurosport-1-portugal",
    "channelNumber": 803,
    "logoUrl": "https://i.imgur.com/olQJgm7.png",
    "description": "Eurosport 1 Portugal — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Portuguese",
    "isFeatured": false,
    "sortOrder": 1103,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 1 Romania",
    "slug": "eurosport-1-romania",
    "channelNumber": 804,
    "logoUrl": "https://i.imgur.com/olQJgm7.png",
    "description": "Eurosport 1 Romania — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1104,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 1 Russia",
    "slug": "eurosport-1-russia",
    "channelNumber": 805,
    "logoUrl": "https://i.imgur.com/olQJgm7.png",
    "description": "Eurosport 1 Russia — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1105,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 1 Serbia",
    "slug": "eurosport-1-serbia",
    "channelNumber": 806,
    "logoUrl": "https://i.imgur.com/olQJgm7.png",
    "description": "Eurosport 1 Serbia — Live Other Sports broadcast (Serbia).",
    "country": "Serbia",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1106,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 1 Spain",
    "slug": "eurosport-1-spain",
    "channelNumber": 807,
    "logoUrl": "https://i.imgur.com/olQJgm7.png",
    "description": "Eurosport 1 Spain — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 1107,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 1 Turkiye",
    "slug": "eurosport-1-turkiye",
    "channelNumber": 808,
    "logoUrl": "https://i.imgur.com/olQJgm7.png",
    "description": "Eurosport 1 Turkiye — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1108,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 1 UK",
    "slug": "eurosport-1-uk",
    "channelNumber": 809,
    "logoUrl": "https://i.imgur.com/olQJgm7.png",
    "description": "Eurosport 1 UK — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1109,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 1 Polska",
    "slug": "eurosport-1-polska",
    "channelNumber": 810,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/e/e7/Eurosport_1_2022.svg/revision/latest?cb=20220806090310",
    "description": "Eurosport 1 Polska — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1110,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 2",
    "slug": "eurosport-2",
    "channelNumber": 811,
    "logoUrl": "https://i.imgur.com/f56dHgR.png",
    "description": "Eurosport 2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1111,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 2 Bulgaria",
    "slug": "eurosport-2-bulgaria",
    "channelNumber": 812,
    "logoUrl": "https://i.imgur.com/f56dHgR.png",
    "description": "Eurosport 2 Bulgaria — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1112,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 2 Germany",
    "slug": "eurosport-2-germany",
    "channelNumber": 813,
    "logoUrl": "https://i.imgur.com/f56dHgR.png",
    "description": "Eurosport 2 Germany — Live Other Sports broadcast (Germany).",
    "country": "Germany",
    "language": "German",
    "isFeatured": false,
    "sortOrder": 1113,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 2 Italy",
    "slug": "eurosport-2-italy",
    "channelNumber": 814,
    "logoUrl": "https://i.imgur.com/f56dHgR.png",
    "description": "Eurosport 2 Italy — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Italian",
    "isFeatured": false,
    "sortOrder": 1114,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 2 Portugal",
    "slug": "eurosport-2-portugal",
    "channelNumber": 815,
    "logoUrl": "https://i.imgur.com/f56dHgR.png",
    "description": "Eurosport 2 Portugal — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Portuguese",
    "isFeatured": false,
    "sortOrder": 1115,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 2 Russia",
    "slug": "eurosport-2-russia",
    "channelNumber": 816,
    "logoUrl": "https://i.imgur.com/f56dHgR.png",
    "description": "Eurosport 2 Russia — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1116,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 2 Spain",
    "slug": "eurosport-2-spain",
    "channelNumber": 817,
    "logoUrl": "https://i.imgur.com/f56dHgR.png",
    "description": "Eurosport 2 Spain — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 1117,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 2 Turkiye",
    "slug": "eurosport-2-turkiye",
    "channelNumber": 818,
    "logoUrl": "https://i.imgur.com/f56dHgR.png",
    "description": "Eurosport 2 Turkiye — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1118,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 2 Polska",
    "slug": "eurosport-2-polska",
    "channelNumber": 819,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/1/16/Eurosport_2_2022.svg/revision/latest?cb=20220417183127",
    "description": "Eurosport 2 Polska — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1119,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 3 Polska",
    "slug": "eurosport-3-polska",
    "channelNumber": 820,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/d/da/Eurosport_3_2022.svg/revision/latest?cb=20220418054130",
    "description": "Eurosport 3 Polska — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1120,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 4K Czechia",
    "slug": "eurosport-4k-czechia",
    "channelNumber": 821,
    "logoUrl": "https://web02.antik.sk/assets/img/channels/645a85b97a8257d6702639d6e540fe5b.svg",
    "description": "Eurosport 4K Czechia — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1121,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport 4 Polska",
    "slug": "eurosport-4-polska",
    "channelNumber": 822,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/a/ae/Eurosport_4_2022.svg/revision/latest?cb=20220418053934",
    "description": "Eurosport 4 Polska — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1122,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurosport",
    "slug": "eurosport",
    "channelNumber": 823,
    "logoUrl": "https://i.imgur.com/s4jDnJh.png",
    "description": "Eurosport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1123,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Eurovision Sport",
    "slug": "eurovision-sport",
    "channelNumber": 824,
    "logoUrl": "https://images.ctfassets.net/2b1dkanupt14/1A1Z8Gcn2NkbJRzTjxuj6h/2c14436cdc5b78e746a256e9f0c11a70/eurovision-icon.png",
    "description": "Eurovision Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1124,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Extreme Sports Channel",
    "slug": "extreme-sports-channel",
    "channelNumber": 825,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/en/thumb/f/f0/Extreme_Sports_Channel.svg/960px-Extreme_Sports_Channel.svg.png",
    "description": "Extreme Sports Channel — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1125,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "F1 Channel",
    "slug": "f1-channel",
    "channelNumber": 826,
    "logoUrl": "https://i.imgur.com/cjXzWsI.png",
    "description": "F1 Channel — Live Motorsport broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1126,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "Fast&FunBox",
    "slug": "fast-and-funbox",
    "channelNumber": 827,
    "logoUrl": "https://i.imgur.com/a9ZtP17.png",
    "description": "Fast&FunBox — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1127,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "FB TV",
    "slug": "fb-tv",
    "channelNumber": 828,
    "logoUrl": "https://i.imgur.com/qBVqtYd.png",
    "description": "FB TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1128,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "FCK Lovinderne",
    "slug": "fck-lovinderne",
    "channelNumber": 829,
    "logoUrl": "https://images.pluto.tv/channels/68ac5403de4a734954b5ab75/colorLogoPNG_1756124331035.png",
    "description": "FCK Lovinderne — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1129,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "FIFA+ Women",
    "slug": "fifa-women",
    "channelNumber": 830,
    "logoUrl": "https://i.imgur.com/xy9ZxVO.png",
    "description": "FIFA+ Women — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1130,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Fight Network",
    "slug": "fight-network",
    "channelNumber": 831,
    "logoUrl": "https://i.imgur.com/vlKPZHR.png",
    "description": "Fight Network — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1131,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "FightBox",
    "slug": "fightbox",
    "channelNumber": 832,
    "logoUrl": "https://i.imgur.com/mRsnztA.png",
    "description": "FightBox — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1132,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "FightBox Poland",
    "slug": "fightbox-poland",
    "channelNumber": 833,
    "logoUrl": "https://i.imgur.com/mRsnztA.png",
    "description": "FightBox Poland — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1133,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "FITE 24/7",
    "slug": "fite-24-7",
    "channelNumber": 834,
    "logoUrl": "https://i.imgur.com/ESV6qgH.png",
    "description": "FITE 24/7 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1134,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "FloHockey",
    "slug": "flohockey",
    "channelNumber": 835,
    "logoUrl": "https://images.fubo.tv/channel-config-ui/station-logos/on-dark/flohockey-white.png",
    "description": "FloHockey — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1135,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "FON TV",
    "slug": "fon-tv",
    "channelNumber": 836,
    "logoUrl": "https://play-lh.googleusercontent.com/J0YeRB884koVfecR2mp43Y2mbNtRVTSSOiq2U1gkITJ9IxzIM4VA71Rqbh3UlREI4mCnlxGHm4wxoujt5ZH1AQ",
    "description": "FON TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1136,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Formula 1 AntenaPlay",
    "slug": "formula-1-antenaplay",
    "channelNumber": 837,
    "logoUrl": "https://assets.antenaplay.ro/2024/02/23/XUKfJwir4MxNeP4nHtG7.png",
    "description": "Formula 1 AntenaPlay — Live Motorsport broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1137,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "Formula 2 AntenaPlay",
    "slug": "formula-2-antenaplay",
    "channelNumber": 838,
    "logoUrl": "https://assets.antenaplay.ro/2024/02/28/YW9VML2K4hpFUKMHme97.png",
    "description": "Formula 2 AntenaPlay — Live Motorsport broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1138,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "FOX",
    "slug": "fox",
    "channelNumber": 839,
    "logoUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/FOX_wordmark.svg/960px-FOX_wordmark.svg.png?utm_source=es.wikipedia.org&utm_campaign=index&utm_content=thumbnail",
    "description": "FOX — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1139,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "FOX Central",
    "slug": "fox-central",
    "channelNumber": 840,
    "logoUrl": "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/25/FOX_wordmark.svg/960px-FOX_wordmark.svg.png?utm_source=es.wikipedia.org&utm_campaign=index&utm_content=thumbnail",
    "description": "FOX Central — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1140,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Fox Deportes",
    "slug": "fox-deportes",
    "channelNumber": 841,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3b/FOX_Deportes_logo.png/960px-FOX_Deportes_logo.png",
    "description": "Fox Deportes — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1141,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Fox Sports",
    "slug": "fox-sports",
    "channelNumber": 842,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0c/FOX_Sports_logo.svg/960px-FOX_Sports_logo.svg.png",
    "description": "Fox Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1142,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Fox Sports News",
    "slug": "fox-sports-news",
    "channelNumber": 843,
    "logoUrl": "https://i.imgur.com/FhMQrJk.png",
    "description": "Fox Sports News — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1143,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels",
      "news-channels"
    ]
  },
  {
    "name": "FTV (Bolivia)",
    "slug": "ftv-bolivia",
    "channelNumber": 844,
    "logoUrl": "https://i.imgur.com/YOr1Oac.png",
    "description": "FTV (Bolivia) — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 1144,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "FUEL TV",
    "slug": "fuel-tv",
    "channelNumber": 845,
    "logoUrl": "https://i.imgur.com/I8mviBy.png",
    "description": "FUEL TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1145,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "FUEL TV AU",
    "slug": "fuel-tv-au",
    "channelNumber": 846,
    "logoUrl": "https://i.imgur.com/I8mviBy.png",
    "description": "FUEL TV AU — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1146,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "FUEL TV US",
    "slug": "fuel-tv-us",
    "channelNumber": 847,
    "logoUrl": "https://i.imgur.com/I8mviBy.png",
    "description": "FUEL TV US — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1147,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Futbol",
    "slug": "futbol",
    "channelNumber": 848,
    "logoUrl": "https://i.imgur.com/RngmCDn.png",
    "description": "Futbol — Live Football broadcast (Global).",
    "country": "Global",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 1148,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Futbol TV",
    "slug": "futbol-tv",
    "channelNumber": 849,
    "logoUrl": "https://i.ibb.co/h1gQSkbB/Futbol-TV.png",
    "description": "Futbol TV — Live Football broadcast (Global).",
    "country": "Global",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 1149,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "FUTV",
    "slug": "futv",
    "channelNumber": 850,
    "logoUrl": "https://i.imgur.com/f8BkLql.png",
    "description": "FUTV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1150,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Game+",
    "slug": "game",
    "channelNumber": 851,
    "logoUrl": "https://i.imgur.com/Lj69WbR.png",
    "description": "Game+ — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1151,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "GEM Fit",
    "slug": "gem-fit",
    "channelNumber": 852,
    "logoUrl": "https://i.imgur.com/7FQxaII.png",
    "description": "GEM Fit — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1152,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Glory Kickboxing Poland",
    "slug": "glory-kickboxing-poland",
    "channelNumber": 853,
    "logoUrl": "https://i.imgur.com/tS7Ub7i.png",
    "description": "Glory Kickboxing Poland — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1153,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Go3 Sport 1",
    "slug": "go3-sport-1",
    "channelNumber": 854,
    "logoUrl": "https://i.imgur.com/0eZa0qh.png",
    "description": "Go3 Sport 1 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1154,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Golazo Network",
    "slug": "golazo-network",
    "channelNumber": 855,
    "logoUrl": "https://images.pluto.tv/channels/63a0e33a45264d000850ed7e/colorLogoPNG_1731835813404.png",
    "description": "Golazo Network — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1155,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Golf +",
    "slug": "golf",
    "channelNumber": 856,
    "logoUrl": "https://i.imgur.com/WHnddkg.png",
    "description": "Golf + — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1156,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Hard Knocks",
    "slug": "hard-knocks",
    "channelNumber": 857,
    "logoUrl": "https://i.imgur.com/nt9B6jx.png",
    "description": "Hard Knocks — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1157,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "HBCU-GO Sports",
    "slug": "hbcu-go-sports",
    "channelNumber": 858,
    "logoUrl": "https://i.imgur.com/TY6sx5W.png",
    "description": "HBCU-GO Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1158,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Horse TV",
    "slug": "horse-tv",
    "channelNumber": 859,
    "logoUrl": "https://i.imgur.com/nK4UUX4.png",
    "description": "Horse TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1159,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "HTSpor TV",
    "slug": "htspor-tv",
    "channelNumber": 860,
    "logoUrl": "https://www.htspor.com/images/manifest/social-share-logo.png",
    "description": "HTSpor TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1160,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "HTV Sports",
    "slug": "htv-sports",
    "channelNumber": 861,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/vi/3/3f/HTV_THETHAO_2014.png",
    "description": "HTV Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1161,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "InTrouble",
    "slug": "introuble",
    "channelNumber": 862,
    "logoUrl": "https://i.imgur.com/a40chFI.png",
    "description": "InTrouble — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1162,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "IRIB 3",
    "slug": "irib-3",
    "channelNumber": 863,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/IRIB_TV3_LOGO.svg/960px-IRIB_TV3_LOGO.svg.png",
    "description": "IRIB 3 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1163,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "ITV Deportes",
    "slug": "itv-deportes",
    "channelNumber": 864,
    "logoUrl": "https://iili.io/J1kV1Bn.png",
    "description": "ITV Deportes — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1164,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels",
      "entertainment"
    ]
  },
  {
    "name": "Jiangsu Sports & Leisure Channel",
    "slug": "jiangsu-sports-and-leisure-channel",
    "channelNumber": 865,
    "logoUrl": "https://www.tvchinese.net/uploads/tv/jsty.jpg",
    "description": "Jiangsu Sports & Leisure Channel — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1165,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Jordan Sport",
    "slug": "jordan-sport",
    "channelNumber": 866,
    "logoUrl": "https://i.imgur.com/2EmrZPQ.png",
    "description": "Jordan Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Arabic",
    "isFeatured": false,
    "sortOrder": 1166,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "K19",
    "slug": "k19",
    "channelNumber": 867,
    "logoUrl": "https://i.imgur.com/l4atkvs.png",
    "description": "K19 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1167,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Kabaddi 24x7",
    "slug": "kabaddi-24x7",
    "channelNumber": 868,
    "logoUrl": "https://papaji.freetvindia.com/media/kabaddi_24x7.png",
    "description": "Kabaddi 24x7 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1168,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "KHL",
    "slug": "khl",
    "channelNumber": 869,
    "logoUrl": "https://i.imgur.com/RgdHdOV.png",
    "description": "KHL — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1169,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "KTV Sport",
    "slug": "ktv-sport",
    "channelNumber": 870,
    "logoUrl": "https://i.imgur.com/R1hGX1d.png",
    "description": "KTV Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1170,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "KTV Sport Plus",
    "slug": "ktv-sport-plus",
    "channelNumber": 871,
    "logoUrl": "https://i.imgur.com/l4oX0gf.png",
    "description": "KTV Sport Plus — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1171,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "L1",
    "slug": "l1",
    "channelNumber": 872,
    "logoUrl": "https://i.imgur.com/eRmXneK.png",
    "description": "L1 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1172,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "L1 Max",
    "slug": "l1-max",
    "channelNumber": 873,
    "logoUrl": "https://i.imgur.com/2fziU2B.png",
    "description": "L1 Max — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1173,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Lacrosse TV",
    "slug": "lacrosse-tv",
    "channelNumber": 874,
    "logoUrl": "https://yt3.googleusercontent.com/ytc/AIdro_m_xSJFydxZ9QBU-85OuchjmzS0Bo0_Tukmk7to8hBfyl8=s512-c-k-c0x00ffffff-no-rj",
    "description": "Lacrosse TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1174,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Lazio Style Channel HD",
    "slug": "lazio-style-channel-hd",
    "channelNumber": 875,
    "logoUrl": "https://i.imgur.com/vDB8HFq.png",
    "description": "Lazio Style Channel HD — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1175,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Loverseny kozvetites",
    "slug": "loverseny-kozvetites",
    "channelNumber": 876,
    "logoUrl": "https://i.imgur.com/IGajR6G.png",
    "description": "Loverseny kozvetites — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1176,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "LRT Plius",
    "slug": "lrt-plius",
    "channelNumber": 877,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/LRT_Plius_Logo_2022.svg/960px-LRT_Plius_Logo_2022.svg.png",
    "description": "LRT Plius — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1177,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "M4 Sport",
    "slug": "m4-sport",
    "channelNumber": 878,
    "logoUrl": "https://i.imgur.com/TQ4uJZk.png",
    "description": "M4 Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1178,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "M Sports",
    "slug": "m-sports",
    "channelNumber": 879,
    "logoUrl": "https://msports.pk/wp-content/uploads/2026/02/m-sports-300.png",
    "description": "M Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1179,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "M-Net Sport",
    "slug": "m-net-sport",
    "channelNumber": 880,
    "logoUrl": "https://i.imgur.com/7k8ar1Z.png",
    "description": "M-Net Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1180,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "MadeinBO TV",
    "slug": "madeinbo-tv",
    "channelNumber": 881,
    "logoUrl": "https://i.imgur.com/47X44DD.png",
    "description": "MadeinBO TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1181,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Maincast Cybersport",
    "slug": "maincast-cybersport",
    "channelNumber": 882,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/5/57/Maincast_%28HD_Logo%29_2024.png",
    "description": "Maincast Cybersport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1182,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Maincast Sport",
    "slug": "maincast-sport",
    "channelNumber": 883,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/5/57/Maincast_%28HD_Logo%29_2024.png",
    "description": "Maincast Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1183,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Match4",
    "slug": "match4",
    "channelNumber": 884,
    "logoUrl": "https://i.imgur.com/hzexBLX.png",
    "description": "Match4 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1184,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Match! Arena",
    "slug": "match-arena",
    "channelNumber": 885,
    "logoUrl": "https://i.imgur.com/udTzwzu.png",
    "description": "Match! Arena — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1185,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Match! Boets",
    "slug": "match-boets",
    "channelNumber": 886,
    "logoUrl": "https://i.imgur.com/DogOkA4.png",
    "description": "Match! Boets — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1186,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Match! Igra",
    "slug": "match-igra",
    "channelNumber": 887,
    "logoUrl": "https://i.imgur.com/5XWpF19.png",
    "description": "Match! Igra — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1187,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Match! Planeta",
    "slug": "match-planeta",
    "channelNumber": 888,
    "logoUrl": "https://i.imgur.com/vhyMb9D.png",
    "description": "Match! Planeta — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1188,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Match! Premier",
    "slug": "match-premier",
    "channelNumber": 889,
    "logoUrl": "https://i.imgur.com/GQPyHYK.png",
    "description": "Match! Premier — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1189,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Match! Strana",
    "slug": "match-strana",
    "channelNumber": 890,
    "logoUrl": "https://i.imgur.com/X02s2UE.png",
    "description": "Match! Strana — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1190,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Match! Ultra",
    "slug": "match-ultra",
    "channelNumber": 891,
    "logoUrl": "https://www.kartina.tv/media/news/images/News/SEO/kanal-match-ultra.jpg",
    "description": "Match! Ultra — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1191,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Max Sport 1",
    "slug": "max-sport-1",
    "channelNumber": 892,
    "logoUrl": "https://i.imgur.com/0ohnpql.png",
    "description": "Max Sport 1 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1192,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Max Sport 2",
    "slug": "max-sport-2",
    "channelNumber": 893,
    "logoUrl": "https://i.imgur.com/33m1wPN.png",
    "description": "Max Sport 2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1193,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Max Sport 3",
    "slug": "max-sport-3",
    "channelNumber": 894,
    "logoUrl": "https://i.imgur.com/eGiGgZ2.png",
    "description": "Max Sport 3 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1194,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Max Sport 4",
    "slug": "max-sport-4",
    "channelNumber": 895,
    "logoUrl": "https://i.imgur.com/7IxXX6f.png",
    "description": "Max Sport 4 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1195,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "MEGOGO Sport",
    "slug": "megogo-sport",
    "channelNumber": 896,
    "logoUrl": "https://i.imgur.com/5JmT4mW.png",
    "description": "MEGOGO Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1196,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Meridiano TV",
    "slug": "meridiano-tv",
    "channelNumber": 897,
    "logoUrl": "https://i.imgur.com/I6gsUqD.png",
    "description": "Meridiano TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1197,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "MLB",
    "slug": "mlb",
    "channelNumber": 898,
    "logoUrl": "https://i.imgur.com/ym3su2J.png",
    "description": "MLB — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1198,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "MMA TV",
    "slug": "mma-tv",
    "channelNumber": 899,
    "logoUrl": "https://i.imgur.com/Qxco1eW.png",
    "description": "MMA TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1199,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "MMA-TV.com",
    "slug": "mma-tv-com",
    "channelNumber": 900,
    "logoUrl": "https://i.imgur.com/QhdxNsB.png",
    "description": "MMA-TV.com — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1200,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "MNB Sport",
    "slug": "mnb-sport",
    "channelNumber": 901,
    "logoUrl": "https://i.imgur.com/z854PC3.png",
    "description": "MNB Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1201,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Monster Jam",
    "slug": "monster-jam",
    "channelNumber": 902,
    "logoUrl": "https://provider-static.plex.tv/epg/cms/production/23824964-562b-4498-9eaa-d6262cb7e0c3/Monster_Jam_Logo_on_Transparent_1500x1000_Casey_Murawski.png",
    "description": "Monster Jam — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1202,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Monterrico TV",
    "slug": "monterrico-tv",
    "channelNumber": 903,
    "logoUrl": "https://i.imgur.com/SuVO9T7.png",
    "description": "Monterrico TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1203,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "More Than Sports TV",
    "slug": "more-than-sports-tv",
    "channelNumber": 904,
    "logoUrl": "https://i.imgur.com/SLrjImc.png",
    "description": "More Than Sports TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1204,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Movistar Deportes",
    "slug": "movistar-deportes",
    "channelNumber": 905,
    "logoUrl": "https://i.imgur.com/Zt3iE86.png",
    "description": "Movistar Deportes — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1205,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "MRTV Sports",
    "slug": "mrtv-sports",
    "channelNumber": 906,
    "logoUrl": "https://i.imgur.com/cFTR4kC.png",
    "description": "MRTV Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1206,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Multivision Sports",
    "slug": "multivision-sports",
    "channelNumber": 907,
    "logoUrl": "https://i.imgur.com/wLjSSo2.jpg",
    "description": "Multivision Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1207,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "N Sports",
    "slug": "n-sports",
    "channelNumber": 908,
    "logoUrl": "https://i.imgur.com/7QnJojr.png",
    "description": "N Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1208,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Nautical Channel",
    "slug": "nautical-channel",
    "channelNumber": 909,
    "logoUrl": "https://i.imgur.com/2ByDyzL.png",
    "description": "Nautical Channel — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1209,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "NBA AntenaPlay",
    "slug": "nba-antenaplay",
    "channelNumber": 910,
    "logoUrl": "https://assets.antenaplay.ro/2024/10/25/HmBMStln2f1qwN0tAXpG.png",
    "description": "NBA AntenaPlay — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1210,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "NBC Sports NOW",
    "slug": "nbc-sports-now",
    "channelNumber": 911,
    "logoUrl": "https://i.imgur.com/EzNf2Yx.png",
    "description": "NBC Sports NOW — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1211,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "NFL Channel",
    "slug": "nfl-channel",
    "channelNumber": 912,
    "logoUrl": "https://i.imgur.com/mPGtwAP.png",
    "description": "NFL Channel — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1212,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "NHL AntenaPlay",
    "slug": "nhl-antenaplay",
    "channelNumber": 913,
    "logoUrl": "https://assets.antenaplay.ro/2024/10/25/SN0nevshXwKDcZ2Tw1jm.png",
    "description": "NHL AntenaPlay — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1213,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "NHL Network",
    "slug": "nhl-network",
    "channelNumber": 914,
    "logoUrl": "https://i.imgur.com/UNZ8bef.png",
    "description": "NHL Network — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1214,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Okko Futbol",
    "slug": "okko-futbol",
    "channelNumber": 915,
    "logoUrl": "https://xml-epgservice.cdnvideo.ru/EPGService/hs/xmldata/852f4b92-cae5-463e-aad6-cd8844c5a49/logo/8986.png",
    "description": "Okko Futbol — Live Football broadcast (Global).",
    "country": "Global",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 1215,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Okko Prajm Sport",
    "slug": "okko-prajm-sport",
    "channelNumber": 916,
    "logoUrl": "https://i.imgur.com/kQq5DMU.png",
    "description": "Okko Prajm Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1216,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Olympic Channel",
    "slug": "olympic-channel",
    "channelNumber": 917,
    "logoUrl": "https://i.imgur.com/wPQVVtj.png",
    "description": "Olympic Channel — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1217,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Oman Sports TV",
    "slug": "oman-sports-tv",
    "channelNumber": 918,
    "logoUrl": "https://i.imgur.com/1omi7p8.png",
    "description": "Oman Sports TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1218,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "One 2",
    "slug": "one-2",
    "channelNumber": 919,
    "logoUrl": "https://i.imgur.com/JQLhYEs.png",
    "description": "One 2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1219,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "One Golf",
    "slug": "one-golf",
    "channelNumber": 920,
    "logoUrl": "https://i.imgur.com/7JhaEW5.png",
    "description": "One Golf — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1220,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "ORF Sport+",
    "slug": "orf-sport",
    "channelNumber": 921,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/de/ORF_Sport%2B.svg/960px-ORF_Sport%2B.svg.png",
    "description": "ORF Sport+ — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1221,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Ovacion TV",
    "slug": "ovacion-tv",
    "channelNumber": 922,
    "logoUrl": "https://i.imgur.com/7Xndgxk.png",
    "description": "Ovacion TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1222,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Overtime",
    "slug": "overtime",
    "channelNumber": 923,
    "logoUrl": "https://i.imgur.com/9S9k4IK.png",
    "description": "Overtime — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1223,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pac-12 Insider",
    "slug": "pac-12-insider",
    "channelNumber": 924,
    "logoUrl": "https://i.imgur.com/736QREy.png",
    "description": "Pac-12 Insider — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1224,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "PBR RidePass",
    "slug": "pbr-ridepass",
    "channelNumber": 925,
    "logoUrl": "https://i.imgur.com/gUxH97E.png",
    "description": "PBR RidePass — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1225,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Persiana Fight",
    "slug": "persiana-fight",
    "channelNumber": 926,
    "logoUrl": "/assets/channel-logos/vexora-live.png",
    "description": "Persiana Fight — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1226,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "PFL MMA",
    "slug": "pfl-mma",
    "channelNumber": 927,
    "logoUrl": "https://provider-static.plex.tv/epg/cms/production/96dd0531-b500-4bd4-93ca-763cbf46defe/1500x1000_PFL_SHIELD_DARK_BG_-_Allie_Dinsmore.png",
    "description": "PFL MMA — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1227,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "PGA Tour",
    "slug": "pga-tour",
    "channelNumber": 928,
    "logoUrl": "https://i.imgur.com/J0TY9dG.png",
    "description": "PGA Tour — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1228,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pickleball TV",
    "slug": "pickleball-tv",
    "channelNumber": 929,
    "logoUrl": "https://pickleballtv.com/wp-content/themes/bootscore-child-main/img/logo/full-logo.svg",
    "description": "Pickleball TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1229,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "PK Sports",
    "slug": "pk-sports",
    "channelNumber": 930,
    "logoUrl": "https://i.imgur.com/qtbSnrY.png",
    "description": "PK Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1230,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pluto TV Competition",
    "slug": "pluto-tv-competition",
    "channelNumber": 931,
    "logoUrl": "https://images.pluto.tv/channels/603fde9026ecbf0007752c2c/colorLogoPNG.png",
    "description": "Pluto TV Competition — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1231,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pluto TV Deportes",
    "slug": "pluto-tv-deportes",
    "channelNumber": 932,
    "logoUrl": "https://images.pluto.tv/channels/5dcde07af1c85b0009b18651/colorLogoPNG_1766080575034.png",
    "description": "Pluto TV Deportes — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1232,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pluto TV E-Sports",
    "slug": "pluto-tv-e-sports",
    "channelNumber": 933,
    "logoUrl": "https://images.pluto.tv/channels/5ff3934600d4c7000733ff49/colorLogoPNG.png",
    "description": "Pluto TV E-Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1233,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pluto TV Esportes",
    "slug": "pluto-tv-esportes",
    "channelNumber": 934,
    "logoUrl": "https://images.pluto.tv/channels/5f32d2db0af67400077f29c4/colorLogoSVG_1780355759776.svg",
    "description": "Pluto TV Esportes — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1234,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pluto TV Fishing",
    "slug": "pluto-tv-fishing",
    "channelNumber": 935,
    "logoUrl": "https://images.pluto.tv/channels/619e1874e0d3a7000729a036/colorLogoPNG.png",
    "description": "Pluto TV Fishing — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1235,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pluto TV Handboll Highlights",
    "slug": "pluto-tv-handboll-highlights",
    "channelNumber": 936,
    "logoUrl": "https://images.pluto.tv/channels/68dfa3e2cc3c6cd904052c41/colorLogoPNG_1761838923264.png",
    "description": "Pluto TV Handboll Highlights — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1236,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pluto TV Snooker 900 (Sweden) DK",
    "slug": "pluto-tv-snooker-900-sweden-dk",
    "channelNumber": 937,
    "logoUrl": "https://images.pluto.tv/channels/68ac5543a1ac0c90f2c8943e/colorLogoPNG_1760517341343.png",
    "description": "Pluto TV Snooker 900 (Sweden) DK — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1237,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Pluto TV Sport (Sweden) NO",
    "slug": "pluto-tv-sport-sweden-no",
    "channelNumber": 938,
    "logoUrl": "https://images.pluto.tv/channels/6357f3de3643ba0007bc0b50/colorLogoPNG_1746816938506.png",
    "description": "Pluto TV Sport (Sweden) NO — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1238,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Polsat Sport Fight",
    "slug": "polsat-sport-fight",
    "channelNumber": 939,
    "logoUrl": "https://i.imgur.com/8x1FV3o.png",
    "description": "Polsat Sport Fight — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1239,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Premier Sports 2",
    "slug": "premier-sports-2",
    "channelNumber": 940,
    "logoUrl": "https://i.imgur.com/UQeXWd2.png",
    "description": "Premier Sports 2 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1240,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Premier Sports",
    "slug": "premier-sports",
    "channelNumber": 941,
    "logoUrl": "https://i.imgur.com/BURPHzI.png",
    "description": "Premier Sports — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1241,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Prima Sport 1",
    "slug": "prima-sport-1",
    "channelNumber": 942,
    "logoUrl": "https://static.wikia.nocookie.net/tvfanon6528/images/5/52/Prima_Sport_1_%282022-.n.v.%29.png/revision/latest/scale-to-width-down/1000?cb=20240205121905",
    "description": "Prima Sport 1 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1242,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Prima Sport 2",
    "slug": "prima-sport-2",
    "channelNumber": 943,
    "logoUrl": "https://i.imgur.com/hROcepe.png",
    "description": "Prima Sport 2 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1243,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Prima Sport 4",
    "slug": "prima-sport-4",
    "channelNumber": 944,
    "logoUrl": "https://i.imgur.com/lqaIIhc.png",
    "description": "Prima Sport 4 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1244,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Prima Sport 5 HD",
    "slug": "prima-sport-5-hd",
    "channelNumber": 945,
    "logoUrl": "https://www.media-max.ro/wp-content/uploads/2022/11/Prima-Sport-5-HD-disponibil-in-grila-Vodafone.jpg",
    "description": "Prima Sport 5 HD — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1245,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Prima Sport PPV 1",
    "slug": "prima-sport-ppv-1",
    "channelNumber": 946,
    "logoUrl": "https://www.primaplay.ro/uploads/thumb/publisher/b05ce5d64523401d0fc3225c5b629019.png",
    "description": "Prima Sport PPV 1 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1246,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Prima Sport PPV 2",
    "slug": "prima-sport-ppv-2",
    "channelNumber": 947,
    "logoUrl": "https://www.primaplay.ro/uploads/thumb/publisher/a8c4cd410038eab9d207fd2f15d4d1ce.png",
    "description": "Prima Sport PPV 2 — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1247,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "QazSport",
    "slug": "qazsport",
    "channelNumber": 948,
    "logoUrl": "https://i.imgur.com/UDJ0P5Q.png",
    "description": "QazSport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1248,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Racer Network",
    "slug": "racer-network",
    "channelNumber": 949,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/en/7/74/Racer_Network.jpg",
    "description": "Racer Network — Live Motorsport broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1249,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "Racing.com",
    "slug": "racing-com",
    "channelNumber": 950,
    "logoUrl": "https://i.imgur.com/Q55HX1O.png",
    "description": "Racing.com — Live Motorsport broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1250,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "Radio Turrialba TV Sports",
    "slug": "radio-turrialba-tv-sports",
    "channelNumber": 951,
    "logoUrl": "https://i.imgur.com/2ZcUXbE.png",
    "description": "Radio Turrialba TV Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1251,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Radio TV Serie A",
    "slug": "radio-tv-serie-a",
    "channelNumber": 952,
    "logoUrl": "https://www.legaseriea.it/assets/radiotv-logo.svg",
    "description": "Radio TV Serie A — Live Football broadcast (Global).",
    "country": "Global",
    "language": "Italian",
    "isFeatured": false,
    "sortOrder": 1252,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Realitatea Sportiva",
    "slug": "realitatea-sportiva",
    "channelNumber": 953,
    "logoUrl": "https://i.imgur.com/BaEyZto.png",
    "description": "Realitatea Sportiva — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1253,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "REV'N Action",
    "slug": "rev-n-action",
    "channelNumber": 954,
    "logoUrl": "https://i.imgur.com/xsm8mMd.png",
    "description": "REV'N Action — Live Motorsport broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1254,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "RTSH Sport",
    "slug": "rtsh-sport",
    "channelNumber": 955,
    "logoUrl": "https://i.imgur.com/J6NKXyJ.png",
    "description": "RTSH Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1255,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Russian Extreme",
    "slug": "russian-extreme",
    "channelNumber": 956,
    "logoUrl": "https://i.imgur.com/hJK7mOW.png",
    "description": "Russian Extreme — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1256,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Russian Extreme Ultra",
    "slug": "russian-extreme-ultra",
    "channelNumber": 957,
    "logoUrl": "https://i.imgur.com/Dk8VbAc.png",
    "description": "Russian Extreme Ultra — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1257,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "S Sport 2",
    "slug": "s-sport-2",
    "channelNumber": 958,
    "logoUrl": "https://i.imgur.com/2jIItAy.png",
    "description": "S Sport 2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1258,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Setanta Sports 1 Eurasia",
    "slug": "setanta-sports-1-eurasia",
    "channelNumber": 959,
    "logoUrl": "https://i.imgur.com/zlJK7ca.png",
    "description": "Setanta Sports 1 Eurasia — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1259,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Setanta Sports 2 Eurasia",
    "slug": "setanta-sports-2-eurasia",
    "channelNumber": 960,
    "logoUrl": "https://i.imgur.com/ouHunnK.png",
    "description": "Setanta Sports 2 Eurasia — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1260,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Setanta Sports",
    "slug": "setanta-sports",
    "channelNumber": 961,
    "logoUrl": "https://scontent.flwo7-1.fna.fbcdn.net/v/t39.30808-6/364716463_853281776306116_3365262792418742642_n.jpg?stp=dst-webp_p843x403_q70&_nc_cat=109&ccb=1-7&_nc_sid=cc3e7e&_nc_ohc=cdryMbRE2MwQ7kNvwFeyihF&_nc_oc=Adqncj9xKrtg2aNKgZmuX6LGZlSfpAmh_HQEEkBciEg1tXwQqFuMtohNjM8-Z8hU_Ho&_nc_zt=23&_nc_ht=scontent.flwo7-1.fna&_nc_gid=nGCZSHk6GKFYzjwKY-aGWw&_nc_ss=7b289&oh=00_AQFswjCYfEBKcXRO2DpTL1Dz7arAN-82K47gi8qtwljzrw&oe=6A862750",
    "description": "Setanta Sports — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1261,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Setanta Sports+ Georgia",
    "slug": "setanta-sports-georgia",
    "channelNumber": 962,
    "logoUrl": "https://i.imgur.com/ZtoZQUV.png",
    "description": "Setanta Sports+ Georgia — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1262,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Setanta Sports+ Ukraine",
    "slug": "setanta-sports-ukraine",
    "channelNumber": 963,
    "logoUrl": "https://i.imgur.com/gHAP4p0.png",
    "description": "Setanta Sports+ Ukraine — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1263,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Shandong TV Sports Channel",
    "slug": "shandong-tv-sports-channel",
    "channelNumber": 964,
    "logoUrl": "https://i.imgur.com/zX4RxvG.png",
    "description": "Shandong TV Sports Channel — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1264,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sharjah Sports",
    "slug": "sharjah-sports",
    "channelNumber": 965,
    "logoUrl": "https://i.imgur.com/CsEElsJ.png",
    "description": "Sharjah Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Arabic",
    "isFeatured": false,
    "sortOrder": 1265,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "SKI TV",
    "slug": "ski-tv",
    "channelNumber": 966,
    "logoUrl": "https://i.imgur.com/S6qgwLG.png",
    "description": "SKI TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1266,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sky Racing 2",
    "slug": "sky-racing-2",
    "channelNumber": 967,
    "logoUrl": "https://i.imgur.com/TxQvFnQ.png",
    "description": "Sky Racing 2 — Live Motorsport broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1267,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "Sky Sport 1",
    "slug": "sky-sport-1",
    "channelNumber": 968,
    "logoUrl": "https://i.imgur.com/ThJHEuN.png",
    "description": "Sky Sport 1 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1268,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sky Sport 2",
    "slug": "sky-sport-2",
    "channelNumber": 969,
    "logoUrl": "https://i.imgur.com/cu8yB69.png",
    "description": "Sky Sport 2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1269,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sky Sport 3",
    "slug": "sky-sport-3",
    "channelNumber": 970,
    "logoUrl": "https://i.imgur.com/XYp3Ua3.png",
    "description": "Sky Sport 3 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1270,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sky Sport 4",
    "slug": "sky-sport-4",
    "channelNumber": 971,
    "logoUrl": "https://i.imgur.com/KUXs7SQ.png",
    "description": "Sky Sport 4 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1271,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sky Sport 7",
    "slug": "sky-sport-7",
    "channelNumber": 972,
    "logoUrl": "https://i.imgur.com/iuTNWh4.png",
    "description": "Sky Sport 7 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1272,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sky Sport 8",
    "slug": "sky-sport-8",
    "channelNumber": 973,
    "logoUrl": "https://i.imgur.com/8YjqlRv.png",
    "description": "Sky Sport 8 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1273,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sky Sport 9",
    "slug": "sky-sport-9",
    "channelNumber": 974,
    "logoUrl": "https://i.imgur.com/9fLRHSg.png",
    "description": "Sky Sport 9 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1274,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sky Sport F1 (Germany)",
    "slug": "sky-sport-f1-germany",
    "channelNumber": 975,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/Sky_Sport_F1_-_Logo_2020.svg/960px-Sky_Sport_F1_-_Logo_2020.svg.png",
    "description": "Sky Sport F1 (Germany) — Live Motorsport broadcast (Global).",
    "country": "Global",
    "language": "German",
    "isFeatured": false,
    "sortOrder": 1275,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "Sky Sport Golf",
    "slug": "sky-sport-golf",
    "channelNumber": 976,
    "logoUrl": "https://i.imgur.com/nhhbHvs.png",
    "description": "Sky Sport Golf — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1276,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sky Sport Mix",
    "slug": "sky-sport-mix",
    "channelNumber": 977,
    "logoUrl": "https://i.imgur.com/erx02nr.png",
    "description": "Sky Sport Mix — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1277,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sky Sport News",
    "slug": "sky-sport-news",
    "channelNumber": 978,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/de/thumb/c/cc/Sky_Sport_News_2020.svg/960px-Sky_Sport_News_2020.svg.png",
    "description": "Sky Sport News — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1278,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels",
      "news-channels"
    ]
  },
  {
    "name": "Sky Sport Select",
    "slug": "sky-sport-select",
    "channelNumber": 979,
    "logoUrl": "https://i.imgur.com/6x2anTA.png",
    "description": "Sky Sport Select — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1279,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sky Sport Tennis",
    "slug": "sky-sport-tennis",
    "channelNumber": 980,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Sky_Sport_Tennis.svg/960px-Sky_Sport_Tennis.svg.png",
    "description": "Sky Sport Tennis — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1280,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sky Sport Top Event",
    "slug": "sky-sport-top-event",
    "channelNumber": 981,
    "logoUrl": "https://i.imgur.com/kQ6cVNx.png",
    "description": "Sky Sport Top Event — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1281,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "SOS Kanal Plus",
    "slug": "sos-kanal-plus",
    "channelNumber": 982,
    "logoUrl": "https://i.imgur.com/9SD40uH.png",
    "description": "SOS Kanal Plus — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1282,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sport 1 Baltic",
    "slug": "sport-1-baltic",
    "channelNumber": 983,
    "logoUrl": "https://i.imgur.com/aBY7QK4.png",
    "description": "Sport 1 Baltic — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1283,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sport 3",
    "slug": "sport-3",
    "channelNumber": 984,
    "logoUrl": "https://i.imgur.com/qkvavfH.png",
    "description": "Sport 3 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1284,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sport 4",
    "slug": "sport-4",
    "channelNumber": 985,
    "logoUrl": "https://i.imgur.com/xW6oGIx.png",
    "description": "Sport 4 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1285,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sport 5",
    "slug": "sport-5",
    "channelNumber": 986,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/c/c5/Sport5UA.jpg",
    "description": "Sport 5 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1286,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sport Total FM",
    "slug": "sport-total-fm",
    "channelNumber": 987,
    "logoUrl": "https://sptfm.ro/wp-content/uploads/2021/05/logo-sport-total-fm-01.png",
    "description": "Sport Total FM — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1287,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sport TV1",
    "slug": "sport-tv1",
    "channelNumber": 988,
    "logoUrl": "https://i.imgur.com/YWic36u.png",
    "description": "Sport TV1 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1288,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sport TV2",
    "slug": "sport-tv2",
    "channelNumber": 989,
    "logoUrl": "https://i.imgur.com/0jSR6yG.png",
    "description": "Sport TV2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1289,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sport TV5",
    "slug": "sport-tv5",
    "channelNumber": 990,
    "logoUrl": "https://i.imgur.com/4w4vuad.png",
    "description": "Sport TV5 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1290,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sport TV6",
    "slug": "sport-tv6",
    "channelNumber": 991,
    "logoUrl": "https://i.imgur.com/qmlQkyI.png",
    "description": "Sport TV6 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1291,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sport TV7",
    "slug": "sport-tv7",
    "channelNumber": 992,
    "logoUrl": "https://i.imgur.com/2HmCAm5.png",
    "description": "Sport TV7 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1292,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sport TV",
    "slug": "sport-tv",
    "channelNumber": 993,
    "logoUrl": "https://www.beltelecom.by/sites/default/files/styles/200200/public/tv-channels/2025-10/sporttv.png",
    "description": "Sport TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1293,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sport+ Qazaqstan",
    "slug": "sport-qazaqstan",
    "channelNumber": 994,
    "logoUrl": "https://i.imgur.com/vIV7x6n.png",
    "description": "Sport+ Qazaqstan — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1294,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sportitalia 24",
    "slug": "sportitalia-24",
    "channelNumber": 995,
    "logoUrl": "https://i.imgur.com/RSwnoLn.png",
    "description": "Sportitalia 24 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Italian",
    "isFeatured": false,
    "sortOrder": 1295,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sportitalia",
    "slug": "sportitalia",
    "channelNumber": 996,
    "logoUrl": "https://i.imgur.com/0CJGGgd.png",
    "description": "Sportitalia — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Italian",
    "isFeatured": false,
    "sortOrder": 1296,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sportitalia Motori",
    "slug": "sportitalia-motori",
    "channelNumber": 997,
    "logoUrl": "https://i.imgur.com/hu56Ya5.png",
    "description": "Sportitalia Motori — Live Motorsport broadcast (Global).",
    "country": "Global",
    "language": "Italian",
    "isFeatured": false,
    "sortOrder": 1297,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "motorsport-channels"
    ]
  },
  {
    "name": "Sportitalia Solocalcio",
    "slug": "sportitalia-solocalcio",
    "channelNumber": 998,
    "logoUrl": "https://i.imgur.com/hu56Ya5.png",
    "description": "Sportitalia Solocalcio — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Italian",
    "isFeatured": false,
    "sortOrder": 1298,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sportivnyy",
    "slug": "sportivnyy",
    "channelNumber": 999,
    "logoUrl": "https://i.imgur.com/ujS6mMo.png",
    "description": "Sportivnyy — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1299,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "SportsMax News",
    "slug": "sportsmax-news",
    "channelNumber": 1000,
    "logoUrl": "https://i.imgur.com/IjN1Nhm.png",
    "description": "SportsMax News — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1300,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels",
      "news-channels"
    ]
  },
  {
    "name": "SporTV 2",
    "slug": "sportv-2",
    "channelNumber": 1001,
    "logoUrl": "https://i.imgur.com/pBiUnb2.png",
    "description": "SporTV 2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1301,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "SporTV 3",
    "slug": "sportv-3",
    "channelNumber": 1002,
    "logoUrl": "https://i.imgur.com/mWOR8pi.png",
    "description": "SporTV 3 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1302,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sporty TV",
    "slug": "sporty-tv",
    "channelNumber": 1003,
    "logoUrl": "https://i.imgur.com/Wz5bQKx.jpeg",
    "description": "Sporty TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1303,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Sqala TV",
    "slug": "sqala-tv",
    "channelNumber": 1004,
    "logoUrl": "https://i.imgur.com/DJ05m8s.png",
    "description": "Sqala TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1304,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Stadium",
    "slug": "stadium",
    "channelNumber": 1005,
    "logoUrl": "https://i.imgur.com/SnZOiER.png",
    "description": "Stadium — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1305,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Start Triumf",
    "slug": "start-triumf",
    "channelNumber": 1006,
    "logoUrl": "https://i.imgur.com/L9jTieL.png",
    "description": "Start Triumf — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1306,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Strongman",
    "slug": "strongman",
    "channelNumber": 1007,
    "logoUrl": "https://i.imgur.com/bVQBF6R.png",
    "description": "Strongman — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1307,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Strongman UK",
    "slug": "strongman-uk",
    "channelNumber": 1008,
    "logoUrl": "https://i.imgur.com/bVQBF6R.png",
    "description": "Strongman UK — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1308,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Strongman Champions League",
    "slug": "strongman-champions-league",
    "channelNumber": 1009,
    "logoUrl": "https://images-0.rakuten.tv/storage/global-live-channel/translation/artwork/30ccc088-dca7-4458-ad5a-328fef06e1ca-width200-quality90.png",
    "description": "Strongman Champions League — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1309,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "SuperTennis",
    "slug": "supertennis",
    "channelNumber": 1010,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/it/thumb/6/6a/SuperTennis_-_Logo_2016.svg/960px-SuperTennis_-_Logo_2016.svg.png",
    "description": "SuperTennis — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Italian",
    "isFeatured": false,
    "sortOrder": 1310,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Suspilne. Sport",
    "slug": "suspilne-sport",
    "channelNumber": 1011,
    "logoUrl": "https://i.imgur.com/16IhU0M.png",
    "description": "Suspilne. Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1311,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Swerve Combat",
    "slug": "swerve-combat",
    "channelNumber": 1012,
    "logoUrl": "https://i.imgur.com/eFZh7aG.png",
    "description": "Swerve Combat — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1312,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Swerve Sports",
    "slug": "swerve-sports",
    "channelNumber": 1013,
    "logoUrl": "https://i.imgur.com/GT0Yi2T.png",
    "description": "Swerve Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1313,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Talent TV",
    "slug": "talent-tv",
    "channelNumber": 1014,
    "logoUrl": "https://talenttv.lk/logo-footer.png",
    "description": "Talent TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1314,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "talkSPORT",
    "slug": "talksport",
    "channelNumber": 1015,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/en/9/9d/Talksport_logo.png",
    "description": "talkSPORT — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1315,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TAP Sports",
    "slug": "tap-sports",
    "channelNumber": 1016,
    "logoUrl": "https://i.imgur.com/4GmuJMD.png",
    "description": "TAP Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1316,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TDM Sports",
    "slug": "tdm-sports",
    "channelNumber": 1017,
    "logoUrl": "https://i.imgur.com/AsWLf8S.png",
    "description": "TDM Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1317,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Teledeporte",
    "slug": "teledeporte",
    "channelNumber": 1018,
    "logoUrl": "https://i.ibb.co/0jxLdjnY/TDP.png",
    "description": "Teledeporte — Live Football broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1318,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "Tennis Channel 2",
    "slug": "tennis-channel-2",
    "channelNumber": 1019,
    "logoUrl": "https://image-resizer-cloud-cdn.api.cms.amdvids.com/image/7382296F-97F6-4450-B77B-8FE331FC04F6/3-1x1.png",
    "description": "Tennis Channel 2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1319,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Tennis Channel",
    "slug": "tennis-channel",
    "channelNumber": 1020,
    "logoUrl": "https://i.imgur.com/tsljAnY.png",
    "description": "Tennis Channel — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1320,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "The Cycling Channel",
    "slug": "the-cycling-channel",
    "channelNumber": 1021,
    "logoUrl": "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTpbjHW_j4DfsuAn4278ebtzhibMvY7KSOyow&s",
    "description": "The Cycling Channel — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1321,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Tigo Sports (Bolivia)",
    "slug": "tigo-sports-bolivia",
    "channelNumber": 1022,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3b/Tigo_Sports_2025.png/960px-Tigo_Sports_2025.png",
    "description": "Tigo Sports (Bolivia) — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 1322,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels",
      "english-channels"
    ]
  },
  {
    "name": "TJK TV 2",
    "slug": "tjk-tv-2",
    "channelNumber": 1023,
    "logoUrl": "https://i.imgur.com/3zHdkYG.png",
    "description": "TJK TV 2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1323,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TJK TV",
    "slug": "tjk-tv",
    "channelNumber": 1024,
    "logoUrl": "https://i.imgur.com/3zHdkYG.png",
    "description": "TJK TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1324,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Tour Spot TV",
    "slug": "tour-spot-tv",
    "channelNumber": 1025,
    "logoUrl": "https://imgur.com/khj869k.png",
    "description": "Tour Spot TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1325,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TR Sport",
    "slug": "tr-sport",
    "channelNumber": 1026,
    "logoUrl": "https://i.imgur.com/ELXmaqg.png",
    "description": "TR Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1326,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TRT Spor",
    "slug": "trt-spor",
    "channelNumber": 1027,
    "logoUrl": "https://i.imgur.com/6tv0zxh.png",
    "description": "TRT Spor — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1327,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TRT Spor Yildiz",
    "slug": "trt-spor-yildiz",
    "channelNumber": 1028,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/ce/TRT_Spor_Y%C4%B1ld%C4%B1z_Logo.svg/960px-TRT_Spor_Y%C4%B1ld%C4%B1z_Logo.svg.png",
    "description": "TRT Spor Yildiz — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1328,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TSN4",
    "slug": "tsn4",
    "channelNumber": 1029,
    "logoUrl": "https://i.imgur.com/qJyAWU8.png",
    "description": "TSN4 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1329,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TSN The Ocho",
    "slug": "tsn-the-ocho",
    "channelNumber": 1030,
    "logoUrl": "https://tvpnlogopus.samsungcloud.tv/platform/image/sourcelogo/vc/00/02/34/CA1400003R3_20240709T002034SQUARE.png",
    "description": "TSN The Ocho — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1330,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Turf Movil",
    "slug": "turf-movil",
    "channelNumber": 1031,
    "logoUrl": "https://i.imgur.com/TwIe4lK.png",
    "description": "Turf Movil — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1331,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Turkmenistan Sport",
    "slug": "turkmenistan-sport",
    "channelNumber": 1032,
    "logoUrl": "https://i.imgur.com/n6vITLu.png",
    "description": "Turkmenistan Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1332,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TV Cuatro 4.3",
    "slug": "tv-cuatro-4-3",
    "channelNumber": 1033,
    "logoUrl": "https://i.imgur.com/Of044Jx.png",
    "description": "TV Cuatro 4.3 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1333,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TVMatic Fight",
    "slug": "tvmatic-fight",
    "channelNumber": 1034,
    "logoUrl": "https://i.imgur.com/l5PBcKN.png",
    "description": "TVMatic Fight — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1334,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TVR Sport",
    "slug": "tvr-sport",
    "channelNumber": 1035,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/TVR_Sport_Logo_2023.svg/960px-TVR_Sport_Logo_2023.svg.png",
    "description": "TVR Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1335,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TVRI Sport",
    "slug": "tvri-sport",
    "channelNumber": 1036,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/TVRI_Sport_2022.svg/960px-TVRI_Sport_2022.svg.png",
    "description": "TVRI Sport — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1336,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TVS Bowling Network",
    "slug": "tvs-bowling-network",
    "channelNumber": 1037,
    "logoUrl": "https://www.watchyour.tv/channels/logo/tvs-bowling-network.jpg",
    "description": "TVS Bowling Network — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1337,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TVS Boxing",
    "slug": "tvs-boxing",
    "channelNumber": 1038,
    "logoUrl": "https://i.imgur.com/30ZoF75.png",
    "description": "TVS Boxing — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1338,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TVS Classic Sports",
    "slug": "tvs-classic-sports",
    "channelNumber": 1039,
    "logoUrl": "https://i.imgur.com/auR0Mi6.png",
    "description": "TVS Classic Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1339,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TVS Sports",
    "slug": "tvs-sports",
    "channelNumber": 1040,
    "logoUrl": "https://i.imgur.com/Lwwq62E.png",
    "description": "TVS Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1340,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TVS Sports Bureau",
    "slug": "tvs-sports-bureau",
    "channelNumber": 1041,
    "logoUrl": "/assets/channel-logos/vexora-live.png",
    "description": "TVS Sports Bureau — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1341,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TVS Turbo",
    "slug": "tvs-turbo",
    "channelNumber": 1042,
    "logoUrl": "https://i.imgur.com/7zYIbU1.png",
    "description": "TVS Turbo — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1342,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "TVS Women Sports",
    "slug": "tvs-women-sports",
    "channelNumber": 1043,
    "logoUrl": "https://i.imgur.com/8hC4PfF.png",
    "description": "TVS Women Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1343,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Unbeaten",
    "slug": "unbeaten",
    "channelNumber": 1044,
    "logoUrl": "https://i.imgur.com/LmkNt3v.png",
    "description": "Unbeaten — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1344,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "UPL.TV",
    "slug": "upl-tv",
    "channelNumber": 1045,
    "logoUrl": "https://s4.vcdn.biz/static/f/9219528031/image.jpg",
    "description": "UPL.TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1345,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Varzesh TV",
    "slug": "varzesh-tv",
    "channelNumber": 1046,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/fa/thumb/f/f5/Iribvarzesh2022.png/960px-Iribvarzesh2022.png",
    "description": "Varzesh TV — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1346,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Vinh Long TV 4",
    "slug": "vinh-long-tv-4",
    "channelNumber": 1047,
    "logoUrl": "https://i.imgur.com/ARhIkvR.png",
    "description": "Vinh Long TV 4 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1347,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels",
      "entertainment"
    ]
  },
  {
    "name": "Vital Drive",
    "slug": "vital-drive",
    "channelNumber": 1048,
    "logoUrl": "https://i.imgur.com/XoR9zLh.png",
    "description": "Vital Drive — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1348,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Volleyball",
    "slug": "volleyball",
    "channelNumber": 1049,
    "logoUrl": "https://smotreshka.server-img.lfstrm.tv/images/media/59/20/592021ab74bddb93907e2b18997215a9.png",
    "description": "Volleyball — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1349,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Voyo Events",
    "slug": "voyo-events",
    "channelNumber": 1050,
    "logoUrl": "https://static.wikia.nocookie.net/logopedia/images/d/df/Voyo_2026.svg/revision/latest/scale-to-width-down/1000?cb=20261006171646",
    "description": "Voyo Events — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1350,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "VTV6",
    "slug": "vtv6",
    "channelNumber": 1051,
    "logoUrl": "https://upload.wikimedia.org/wikipedia/commons/4/4e/VTV6_new_logo_2026.webp",
    "description": "VTV6 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1351,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "WAPA-TV 4.2",
    "slug": "wapa-tv-4-2",
    "channelNumber": 1052,
    "logoUrl": "https://i.imgur.com/5WNBFmp.png",
    "description": "WAPA-TV 4.2 — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1352,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Willow Sports",
    "slug": "willow-sports",
    "channelNumber": 1053,
    "logoUrl": "https://provider-static.plex.tv/epg/cms/production/acf3d1d8-c53e-49ca-86e9-0d9410b106b4/Willow_Sports_dark_Background_1500_1000_color.png",
    "description": "Willow Sports — Live Cricket broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1353,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "cricket-channels"
    ]
  },
  {
    "name": "Win Sports",
    "slug": "win-sports",
    "channelNumber": 1054,
    "logoUrl": "https://i.imgur.com/DuSSrHV.png",
    "description": "Win Sports — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1354,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "Win+ Futbol",
    "slug": "win-futbol",
    "channelNumber": 1055,
    "logoUrl": "https://i.imgur.com/0UN87vB.png",
    "description": "Win+ Futbol — Live Football broadcast (Global).",
    "country": "Global",
    "language": "Spanish",
    "isFeatured": false,
    "sortOrder": 1355,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "football-channels"
    ]
  },
  {
    "name": "World Poker Tour",
    "slug": "world-poker-tour",
    "channelNumber": 1056,
    "logoUrl": "https://i.imgur.com/98kLMjj.png",
    "description": "World Poker Tour — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1356,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "World Poker Tour Germany",
    "slug": "world-poker-tour-germany",
    "channelNumber": 1057,
    "logoUrl": "https://i.imgur.com/98kLMjj.png",
    "description": "World Poker Tour Germany — Live Other Sports broadcast (Germany).",
    "country": "Germany",
    "language": "German",
    "isFeatured": false,
    "sortOrder": 1357,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "international-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "World Poker Tour UK",
    "slug": "world-poker-tour-uk",
    "channelNumber": 1058,
    "logoUrl": "https://i.imgur.com/98kLMjj.png",
    "description": "World Poker Tour UK — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1358,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "unknown",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels"
    ]
  },
  {
    "name": "YES",
    "slug": "yes",
    "channelNumber": 1059,
    "logoUrl": "https://i.imgur.com/HARIGQl.png",
    "description": "YES — Live Other Sports broadcast (Global).",
    "country": "Global",
    "language": "English",
    "isFeatured": false,
    "sortOrder": 1359,
    "placements": [
      "homepage_live",
      "sports_bar"
    ],
    "currentHealthStatus": "healthy",
    "categories": [
      "english-channels",
      "sports-channels",
      "other-sports-channels",
      "entertainment"
    ]
  }
];

const SEED_NEW_STREAMS = [
  {
    "channelSlug": "fifa-plus",
    "label": "Source 1",
    "streamUrl": "https://d2w9q46ikgrcwx.cloudfront.net/v1/sysdata_s_p_a_fifa_7/samsungheadend_us/V00000002/0/HLS/playlist_3000k_20260604T024843.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 740,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "rmtv",
    "label": "Source 1",
    "streamUrl": "https://rmtv.akamaized.net/hls/live/2043154/rmtv-en-web/bitrate_3.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 523,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "fifa-argentina",
    "label": "Source 1",
    "streamUrl": "https://6c849fb3.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/TEctbXhfRklGQVBsdXNTcGFuaXNoLTFfSExT/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 4069,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "fifa-usa",
    "label": "Source 1",
    "streamUrl": "https://d2w9q46ikgrcwx.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-of5cbk3sav3w5/v1/sysdata_s_p_a_fifa_7/samsungheadend_us/latest/main/hls/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 2407,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "tyc-sports-argentina",
    "label": "Source 1",
    "streamUrl": "https://amg26268-amg26268c14-freelivesports-emea-10267.playouts.now.amagi.tv/ts-us-e2-n2/playlist/amg26268-sportsstudio-tycsports-freelivesportsemea/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1723,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "t-sports-hd",
    "label": "Source 3",
    "streamUrl": "http://27.124.71.27/T-Sports/index.m3u8",
    "priority": 2,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 135,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "t-sports-2",
    "label": "Source 1",
    "streamUrl": "https://tvsen7.aynaott.com/tsports-hd/index.m3u8?e=1779283784&u=78be6644-0a65-48ec-81a4-089ac65a2619&token=3b4c5a2cfa872fa7f91ffbfb4aa0f658",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 3290,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tudn-mexico",
    "label": "Source 1",
    "streamUrl": "http://177.10.184.60:8002/play/a013/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 493,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "bein-sports-1",
    "label": "Source 1",
    "streamUrl": "http://27.124.71.27/beIN_Sports_1/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 120,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "bein-sports-2",
    "label": "Source 1",
    "streamUrl": "http://27.124.71.27/beIN_Sports_2/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 61,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "bein-sports-3",
    "label": "Source 1",
    "streamUrl": "http://27.124.71.27/beIN_Sports_3/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 60,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "bein-sports-xtra-1080p",
    "label": "Source 1",
    "streamUrl": "https://bein-esp-xumo.amagi.tv/playlistR1080p.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 127,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "bein-sports-xtra-720p",
    "label": "Source 1",
    "streamUrl": "https://bein-esp-xumo.amagi.tv/playlistR720P.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1204,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "star-jalsha",
    "label": "Source 3",
    "streamUrl": "https://yupptvcatchupire.yuppcdn.net/preview/starjalsha/1800.m3u8",
    "priority": 3,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1278,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "zee-bangla-hd",
    "label": "Source 3",
    "streamUrl": "http://main.epgmaker.com/live/y49sz6KMQs/6115263489/536.ts",
    "priority": 3,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 3636,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "colors-bangla",
    "label": "Source 3",
    "streamUrl": "http://main.epgmaker.com/live/y49sz6KMQs/6115263489/532.ts",
    "priority": 3,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sun-bangla",
    "label": "Source 1",
    "streamUrl": "http://27.124.71.27/Sun_Bangla/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 61,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "sony-aath",
    "label": "Source 2",
    "streamUrl": "https://edge2.roarzone.net:8447/roarzone/edge3/sonyaath/index.m3u8?token=c1bbca22ab088b19c0bba490f6f74c67dcff3a88-61933a142add01f3550129205ce90895-1781061323-1781050523",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 3353,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "g-series-drama",
    "label": "Source 1",
    "streamUrl": "https://vods2.aynaott.com/gseriesDrama/tracks-v1a1/mono.ts.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "srk-tv",
    "label": "Source 1",
    "streamUrl": "https://srknowapp.ncare.live/srktvhlswodrm/srktv.stream/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "jalsha-movies",
    "label": "Source 1",
    "streamUrl": "http://198.195.239.50:8095/JalshaMovies/tracks-v1a1/mono.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "action-hollywood",
    "label": "Source 1",
    "streamUrl": "https://cdn-apse1-prod.tsv2.amagi.tv/linear/amg01076-lightningintern-actionhollywood-samsungnz/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1982,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "9x-tashan",
    "label": "Source 2",
    "streamUrl": "https://wiselp.wiseplayout.com/9X_Tashan/master.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 472,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "9x-jhakaas",
    "label": "Source 2",
    "streamUrl": "https://wiselp.wiseplayout.com/9X_Jhakaas/master.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 460,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "sangeet-bangla",
    "label": "Source 2",
    "streamUrl": "https://cdn-4.pishow.tv/live/1143/master.m3u8",
    "priority": 2,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": 404,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bengali-beats",
    "label": "Source 1",
    "streamUrl": "https://tplay.live/originals/bengali-beats/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "albanian-music",
    "label": "Source 1",
    "streamUrl": "https://albportal.net/albkanalemusic.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 4033,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "nick-bangla",
    "label": "Source 1",
    "streamUrl": "http://103.204.43.87:8080/live/1/1/275.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sonic-bangla",
    "label": "Source 1",
    "streamUrl": "http://103.204.43.87:8080/live/1/1/274.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "mr-bean-animated",
    "label": "Source 1",
    "streamUrl": "https://amg00627-amg00627c29-rakuten-it-3989.playouts.now.amagi.tv/playlist/amg00627-banijayfast-mrbeanitcc-rakutenit/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 637,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "duronto-tv",
    "label": "Source 2",
    "streamUrl": "https://tvsen6.aynaott.com/durontotv-live/index.m3u8?e=1779283757&u=78be6644-0a65-48ec-81a4-089ac65a2619&token=3da514e08a15c80daed60a18b3f423fa",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 269,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "btv-sports-feed",
    "label": "Source 1",
    "streamUrl": "https://owrcovcrpy.gpcdn.net/bpk-tv/1709/output/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 265,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "ayna-tv",
    "label": "Source 1",
    "streamUrl": "https://app24.jagobd.com.bd/c3VydmVyX8RpbEU9Mi8xNy8yMFDEEHGcfRgzQ6NTAgdEoaeFzbF92YWxIZTO0U0ezN1IzMyfvcEdsEfeDeKiNkVN3PTOmdFseWRtaW51aiPhnPTI2/ayna.stream/tracks-v1a1/mono.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "ananda-tv",
    "label": "Source 2",
    "streamUrl": "https://tvsen6.aynaott.com/anandatv/index.m3u8?e=1779283759&u=78be6644-0a65-48ec-81a4-089ac65a2619&token=504b9350b4703116ca4ab20e4013288e",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 87,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "banglavision",
    "label": "Source 2",
    "streamUrl": "https://owrcovcrpy.gpcdn.net/bpk-tv/1715/output/1715-audio_113452_eng=113200-video=1181200.m3u8",
    "priority": 2,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 66,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bijoy-tv",
    "label": "Source 1",
    "streamUrl": "https://tvsen6.aynaott.com/bijoytv/index.m3u8?e=1780662760&u=78be6644-0a65-48ec-81a4-089ac65a2619&token=3ce64c165e70832dc446d5fe776bb64b",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 87,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "boishakhi-tv",
    "label": "Source 2",
    "streamUrl": "https://tvsen6.aynaott.com/boishakhitv/index.m3u8?e=1779283755&u=78be6644-0a65-48ec-81a4-089ac65a2619&token=f3f4ec98ffbd9567c21e8b2ee98e32d5",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 88,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bangla-tv",
    "label": "Source 1",
    "streamUrl": "https://tvsen6.aynaott.com/banglatv/index.m3u8?e=1779283758&u=78be6644-0a65-48ec-81a4-089ac65a2619&token=f3e9e2737e35147900c0f4add619ead6",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 85,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "channel-i",
    "label": "Source 1",
    "streamUrl": "https://tvsen6.aynaott.com/channeli/index.m3u8?e=1779283749&u=78be6644-0a65-48ec-81a4-089ac65a2619&token=1d2782c406bc6c9f853716c3dc41a439",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 87,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "channel-one-tv",
    "label": "Source 1",
    "streamUrl": "https://app24.jagobd.com.bd/c3VydmVyX8RpbEU9Mi8xNy8yMFDEEHGcfRgzQ6NTAgdEoaeFzbF92YWxIZTO0U0ezN1IzMyfvcEdsEfeDeKiNkVN3PTOmdFseWRtaW51aiPhnPTI2/channel1bd.stream/tracks-v1a1/mono.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1953,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "channel-9",
    "label": "Source 1",
    "streamUrl": "https://owrcovcrpy.gpcdn.net/bpk-tv/1729/output/1729-audio_113592_eng=113200-video=1181200.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 65,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "channel-s-bangladesh",
    "label": "Source 2",
    "streamUrl": "https://app.ncare.live/live-orgin/channels.stream/live-orgin/channels.stream/chunks.m3u8",
    "priority": 2,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 233,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "deepto-tv",
    "label": "Source 1",
    "streamUrl": "https://byphdgllyk.gpcdn.net/hls/deeptotv/0_1/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 254,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "desh-tv",
    "label": "Source 1",
    "streamUrl": "https://tvsen6.aynaott.com/deshtv/tracks-v1a1/mono.ts.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 85,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "ekushey-tv",
    "label": "Source 2",
    "streamUrl": "https://tvsen6.aynaott.com/etv/tracks-v1a1/mono.ts.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 87,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "global-tv",
    "label": "Source 1",
    "streamUrl": "https://app24.jagobd.com.bd/c3VydmVyX8RpbEU9Mi8xNy8yMFDEEHGcfRgzQ6NTAgdEoaeFzbF92YWxIZTO0U0ezN1IzMyfvcEdsEfeDeKiNkVN3PTOmdFseWRtaW51aiPhnPTI2/Global-tv.stream/tracks-v1a1/mono.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "degraded",
    "healthScore": 56,
    "responseTimeMs": 962,
    "lastHttpStatus": 200,
    "lastError": "Verified media playlist (4 segments reachable)",
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "gazi-tv",
    "label": "Source 2",
    "streamUrl": "https://app24.jagobd.com.bd/c3VydmVyX8RpbEU9Mi8xNy8yMFDEEHGcfRgzQ6NTAgdEoaeFzbF92YWxIZTO0U0ezN1IzMyfvcEdsEfeDeKiNkVN3PTOmdFseWRtaW51aiPhnPTI2/gazibdz.stream/tracks-v1a1/mono.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 94,
    "responseTimeMs": 958,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "maasranga-tv",
    "label": "Source 2",
    "streamUrl": "https://owrcovcrpy.gpcdn.net/bpk-tv/1722/output/1722.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 66,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "mohona-tv",
    "label": "Source 1",
    "streamUrl": "https://app24.jagobd.com.bd/c3VydmVyX8RpbEU9Mi8xNy8yMFDEEHGcfRgzQ6NTAgdEoaeFzbF92YWxIZTO0U0ezN1IzMyfvcEdsEfeDeKiNkVN3PTOmdFseWRtaW51aiPhnPTI2/mohonatv.stream/tracks-v1a1/mono.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "my-tv",
    "label": "Source 2",
    "streamUrl": "https://tvsen6.aynaott.com/mytv/index.m3u8?e=1779283760&u=78be6644-0a65-48ec-81a4-089ac65a2619&token=0a2ae0189a44e789d3fecffe5a474ec3",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 85,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "nexus-tv",
    "label": "Source 2",
    "streamUrl": "https://tvsen6.aynaott.com/nexustv/tracks-v1a1/mono.ts.m3u8",
    "priority": 2,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 85,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "ntv-bangla",
    "label": "Source 2",
    "streamUrl": "https://owrcovcrpy.gpcdn.net/bpk-tv/1716/output/1716-audio_113462_eng=113200-video=1181200.m3u8",
    "priority": 2,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 66,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "rtv",
    "label": "Source 2",
    "streamUrl": "https://tvsen6.aynaott.com/rtv/tracks-v1a1/mono.ts.m3u8",
    "priority": 1,
    "dynamicPriority": 2,
    "healthStatus": "degraded",
    "healthScore": 60,
    "responseTimeMs": 365,
    "lastHttpStatus": 200,
    "lastError": "Verified media playlist (6 segments reachable)",
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "sa-tv",
    "label": "Source 1",
    "streamUrl": "https://tvsen6.aynaott.com/satv/index.m3u8?e=1779283757&u=78be6644-0a65-48ec-81a4-089ac65a2619&token=336f19de5e4aacae753d7524d86d1a89",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 84,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "thikana-tv",
    "label": "Source 1",
    "streamUrl": "https://5dd3981940faa.streamlock.net:443/thikanatv/thikanatv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 249,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "somoy-tv-sports-feed",
    "label": "Source 1",
    "streamUrl": "https://owrcovcrpy.gpcdn.net/bpk-tv/1702/output/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 66,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "atn-news",
    "label": "Source 1",
    "streamUrl": "https://tvsen5.aynaott.com/atnbangla/index.m3u8?e=1779283752&u=78be6644-0a65-48ec-81a4-089ac65a2619&token=e20058ae495a80a83ec09cb9d82b9253",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "degraded",
    "healthScore": 60,
    "responseTimeMs": 343,
    "lastHttpStatus": 200,
    "lastError": "Verified master playlist (1 ABR variants, 6 segments)",
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "channel-24",
    "label": "Source 1",
    "streamUrl": "https://owrcovcrpy.gpcdn.net/bpk-tv/1703/output/1703-audio_113332_eng=113200-video=2202800.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 65,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dbc-news",
    "label": "Source 2",
    "streamUrl": "https://owrcovcrpy.gpcdn.net/bpk-tv/1728/output/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 66,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "ekhon-tv",
    "label": "Source 2",
    "streamUrl": "https://tvsen6.aynaott.com/ekhontv/tracks-v1a1/mono.ts.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 85,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "ekattor-tv",
    "label": "Source 1",
    "streamUrl": "https://owrcovcrpy.gpcdn.net/bpk-tv/1705/output/1705.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 65,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "independent-tv",
    "label": "Source 1",
    "streamUrl": "https://tvsen6.aynaott.com/independenttv/tracks-v1a1/mono.ts.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 85,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "jago-news-24",
    "label": "Source 1",
    "streamUrl": "https://app.ncare.live/live-orgin/jagonews24.stream/live-orgin/jagonews24.stream/chunks.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 204,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "jamuna-tv",
    "label": "Source 1",
    "streamUrl": "https://tvsen6.aynaott.com/jamunatv/index.m3u8?e=1779283771&u=78be6644-0a65-48ec-81a4-089ac65a2619&token=2592d440f00d65738bd7f6c5158ce486",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 87,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "news24-bd",
    "label": "Source 1",
    "streamUrl": "https://owrcovcrpy.gpcdn.net/bpk-tv/1708/output/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 65,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "star-news",
    "label": "Source 2",
    "streamUrl": "https://owrcovcrpy.gpcdn.net/bpk-tv/1710/output/1710-audio_113402_eng=113200-video=1181200.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 65,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "republic-bangla",
    "label": "Source 2",
    "streamUrl": "https://vg-republictvlive.akamaized.net/v1/manifest/611d79b11b77e2f571934fd80ca1413453772ac7/vglive-sk-456368/06e5afc2-a022-4e51-9131-4e33a6207c5c/1.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 183,
    "lastHttpStatus": 400,
    "lastError": "HTTP 400 Bad Request",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "discovery-bangla",
    "label": "Source 1",
    "streamUrl": "http://103.180.212.191:3500/live/573.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bbc-earth",
    "label": "Source 1",
    "streamUrl": "https://amg00793-amg00793c6-xumo-us-2669.playouts.now.amagi.tv/BBCStudios-BBCEarthA-hls/playlist540p.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 888,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "aci-sport-tv-sd",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://webstream.multistream.it/memfs/e2cb3629-c1a2-495b-b43a-9eb386f04ed8.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3960,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "american-ninja-warrior",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d4whmvwm0rdvi.cloudfront.net/10007/99951318/hls/master.m3u8?ads._fw_app_bundle=web.xumo.com&ads._fw_app_store_url=&ads._fw_content_category=&ads._fw_content_genre=&ads._fw_content_language=en&ads._fw_content_rating=&ads._fw_coppa=0&ads._fw_deviceMake=GitHubAction&ads._fw_deviceType=3-Connected_TV&ads._fw_device_model=PythonScript&ads._fw_did=a5090924-15b1-4b7f-b6cd-2f06e2ba51e1&ads._fw_is_lat=0&ads._fw_us_privacy=&ads._fw_vcid2=512116:a5090924-15b1-4b7f-b6cd-2f06e2ba51e1&ads.afid=405342864&ads.appName=XumoPlay&ads.appVersion=1.0.0&ads.asnw=169843&ads.channelId=99951318&ads.csid=xumo_web_NBCUAmericanNinjaWarrior_ssai_cro&ads.sfid=19647852&ads.xumo_channelId=99951318&ads.xumo_contentId=4063&ads.xumo_contentName=NBCUAmericanNinjaWarrior&ads.xumo_providerId=4063&ads.xumo_providerName=NBCUAmericanNinjaWarrior",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 2955,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "astrahan-ru-sport",
    "label": "Source 1 (720p)",
    "streamUrl": "https://streaming.astrakhan.ru/astrakhanrusporthd/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 2356,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "bein-sports-xtra",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://bein-xtra-bein.amagi.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 4458,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "bek-sports-west",
    "label": "Source 1 (720p)",
    "streamUrl": "https://cdn3.wowza.com/5/ZWQ1K2NYTmpFbGsr/BEK-WOWZA-1/smil:BEKPRIMEW.smil/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 2551,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "cricket-gold",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://streams2.sofast.tv/ptnr-yupptv/title-cricketgold/v1/master/611d79b11b77e2f571934fd80ca1413453772ac7/b2048bb8-1686-4432-aa50-647245383e0c/manifest.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 866,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "crtv-sports-and-entertainment-sd",
    "label": "Source 1 (360p)",
    "streamUrl": "https://live1.acangroup.org:1929/publiclive/crtv_sport/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 2479,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "dd-sports",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d3qs3d2rkhfqrt.cloudfront.net/out/v1/b17adfe543354fdd8d189b110617cddd/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 2867,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "draftkings-network",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://na.linear.zype.com/e0bd0e23-a958-4e43-8164-4f2fef8876a8/fd3614bd-90bf-4530-a277-65ae3a1720c8-zype/live.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1741,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "eurosport-1-czechia",
    "label": "Source 1",
    "streamUrl": "http://88.212.7.14/live/test_esp1_hevc_tizen/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1643,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "eurosport-1-germany",
    "label": "Source 1",
    "streamUrl": "http://90.183.52.46:4000/play/a06v/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3646,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "eurosport-1-hungary",
    "label": "Source 1",
    "streamUrl": "http://88.212.7.14/live/esp1_hun/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1641,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "eurosport-2-czechia",
    "label": "Source 1",
    "streamUrl": "http://88.212.7.14/live/test_esp2_hevc_tizen/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1641,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "eurosport-2-hungary",
    "label": "Source 1",
    "streamUrl": "http://88.212.7.14/live/esp2_hun/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 321,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "eurosport-2-romania",
    "label": "Source 1",
    "streamUrl": "http://89.44.231.73:7000/eurosport2",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3703,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "eurosport-2-uk",
    "label": "Source 1 (540p)",
    "streamUrl": "https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_2_en/live.livx/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 2281,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "floracing",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://amg02278-amg02278c1-flosports-worldwide-7592.playouts.now.amagi.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1524,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "ftf-sports",
    "label": "Source 1 (720p)",
    "streamUrl": "https://1593604785.rsc.cdn77.org/FTF/FTF_SCTE.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1506,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "golf-channel-latin-america",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://15.204.246.24:8080/GolfChannelHD/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1459,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "inter-tv-italy",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d3k8wzt41aflvx.cloudfront.net/INTERTV/Live.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 2023,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "l-equipe",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://dq37unyetkpcz.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-m04j89j7k5gtp/LEquipe_FR.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 4304,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "marquee-sports-network",
    "label": "Source 1 (576p)",
    "streamUrl": "https://tvsen6.aynaott.com/MarqueeSportsNetwork/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1283,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "mutv",
    "label": "Source 1 (720p)",
    "streamUrl": "https://fastly.live.brightcove.com/6374054671112/eu-west-1/6058004203001/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJob3N0IjoiYXplMnp5LmVncmVzcy55ODN1ZWIiLCJhY2NvdW50X2lkIjoiNjA1ODAwNDIwMzAwMSIsImVobiI6ImZhc3RseS5saXZlLmJyaWdodGNvdmUuY29tIiwiaXNzIjoiYmxpdmUtcGxheWJhY2stc291cmNlLWFwaSIsInN1YiI6InBhdGhtYXB0b2tlbiIsImF1ZCI6WyI2MDU4MDA0MjAzMDAxIl0sImp0aSI6IjYzNzQwNTQ2NzExMTIifQ.3FmuTna3DAmY7xlhK5fk6LMrosrtrR5VsU2QOgYO5y4/playlist-hls.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3958,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "nhra-tv",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d265y4sk8257lt.cloudfront.net/nh.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 956,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pickleball-now",
    "label": "Source 1 (Geo-blocked, 720p)",
    "streamUrl": "https://distro-timesgroup.vgcdn.net/vglive-sk-843549/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1114,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-handbold-highlights",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-68dfa431cc3c6cd904053100.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 270,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-handbold-live",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-6618f54baec96800081525ec.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 266,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-handboll-live",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-686faf533ffa5e0c912688e7.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 286,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-snooker-900-sweden-no",
    "label": "Source 1 (720p)",
    "streamUrl": "https://jmp2.uk/plu-68ac55fe3efb41cd979a6877.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 306,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-snooker-900-united-states",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-639b4f75d3d35c0007d37b30.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3317,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-sport-germany",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-608030eff4b6f70007e1684c.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 281,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-sport-germany",
    "label": "Source 2",
    "streamUrl": "https://jmp2.uk/plu-62cd74e38f6f0d000798cd93.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 274,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-sport-sweden-dk",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-6357f3de3643ba0007bc0b50.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3298,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pokergo",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-5fc54366b04b2300072e31af.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3342,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "prima-sport-3",
    "label": "Source 1 (576p)",
    "streamUrl": "http://91.235.165.117:8001/play/a07z/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3621,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "prima-sport-czechia",
    "label": "Source 1",
    "streamUrl": "http://rpprod.hbbtv.cdn.cra.cz:8080/hbbTV/prima_sport/live_mq?offsetSeconds=0",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1656,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "prime-syria",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://cdn.bestream.io/prime/prime.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 995,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "racer-international",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://amg00378-mavtv-amg00378c2-rakuten-us-1048.playouts.now.amagi.tv/playlist/amg00378-mavtvfast-motorsportsnetwork-rakutenus/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 472,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "racer-select",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://amg00378-amg00378c4-freelivesports-emea-5637.playouts.now.amagi.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3464,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "rally-tv",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://rally-tv-live.akamaized.net/hls/live/2117704/RallyTV-Pri/master.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 4245,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "real-madrid-tv",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://90.163.85.113:8093/stream/26/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 634,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "real-madrid-tv-english",
    "label": "Source 1",
    "streamUrl": "http://88.212.15.50/live/real_madrid_tv/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1646,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "red-bull-tv-au",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://db34cc6127ac459db55cab5f97cd66b9.mediatailor.us-west-2.amazonaws.com/v1/master/ba62fe743df0fe93366eba3a257d792884136c7f/LINEAR-680-WORBAUENFAST-WHALETVPLUS/680/whaletvplus/hls/master/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 541,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "red-bull-tv-br",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d03ae6b5c6724c24867e97a3dc04934a.mediatailor.us-west-2.amazonaws.com/v1/master/ba62fe743df0fe93366eba3a257d792884136c7f/LINEAR-1026-WORBBRPTFAST-WHALETVPLUS/1026/hls/master/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1547,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "red-bull-tv-de",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://46cfeb23c7f74853bba7a256655a3119.mediatailor.us-west-2.amazonaws.com/v1/master/ba62fe743df0fe93366eba3a257d792884136c7f/LINEAR-582-WORBDACHDEFAST-WHALETVPLUS/582/whaletvplus/hls/master/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 783,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "red-bull-tv-es",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://886bd3fbc782459f8de7555d32d7e9ce.mediatailor.us-west-2.amazonaws.com/v1/master/ba62fe743df0fe93366eba3a257d792884136c7f/LINEAR-957-WORBLATAMESFAST-WHALETVPLUS/957/whaletvplus/hls/master/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 553,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "red-bull-tv-sd",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 118,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "red-bull-tv-uk",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://1a3566cb46914c5499fbc86fbc4ac87e.mediatailor.us-west-2.amazonaws.com/v1/master/ba62fe743df0fe93366eba3a257d792884136c7f/LINEAR-932-WORBUKENFAST-WHALETVPLUS/932/whaletvplus/hls/master/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1330,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "red-bull-tv-us",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://0b73ace69ebb45eaa249bb87837cb958.mediatailor.us-west-2.amazonaws.com/v1/master/ba62fe743df0fe93366eba3a257d792884136c7f/LINEAR-644-WORBUSENFAST-LG_US/644/lgtv/hls/master/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1886,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "right-now-tv",
    "label": "Source 1 (720p)",
    "streamUrl": "https://a-cdn.klowdtv.com/live2/rightnowtv_720p/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 750,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "san-marino-rtv-sport",
    "label": "Source 1 (720p)",
    "streamUrl": "https://d2hrvno5bw6tg2.cloudfront.net/smrtv-ch02/smil:ch-02.smil/master.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1548,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "setanta-sports-3",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://85.117.61.84/setanta3/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1717,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "sky-racing-1",
    "label": "Source 1 (720p)",
    "streamUrl": "https://636ffd31f0e12.streamlock.net/RacingStream1/RacingStream1/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 26,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "slopes-tv",
    "label": "Source 1 (720p)",
    "streamUrl": "https://stream-us-east-1.getpublica.com/playlist.m3u8?network_id=2241",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 986,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "spiler-1",
    "label": "Source 1",
    "streamUrl": "http://88.212.7.14/live/spiler1/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 643,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "spiler-2",
    "label": "Source 1",
    "streamUrl": "http://88.212.7.14/live/spiler2/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1643,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "sport1-czech-republic",
    "label": "Source 1",
    "streamUrl": "http://88.212.15.50/live/test_sport1_25p/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 323,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "sport1-czech-republic",
    "label": "Source 2",
    "streamUrl": "http://88.212.7.14/live/sport1_cz_avc_25p/playlist.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 643,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "sport1-czech-republic",
    "label": "Source 3",
    "streamUrl": "http://88.212.7.14/live/sport1_hun/index.m3u8",
    "priority": 3,
    "dynamicPriority": 3,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 319,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "sport1-czech-republic",
    "label": "Source 4",
    "streamUrl": "http://rpprod.hbbtv.cdn.cra.cz:8080/hbbTV/cme-sk-sport1-sk/live_fullhd",
    "priority": 4,
    "dynamicPriority": 4,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 324,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "sport2",
    "label": "Source 1",
    "streamUrl": "http://88.212.15.50/live/test_sport_2/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 324,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "sport2",
    "label": "Source 2",
    "streamUrl": "http://88.212.7.14/live/sport2_cz_avc_25p/playlist.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 319,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "sport-slovakia",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://88.212.15.50/live/test_rtvs_sport_hevc/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 322,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "sport-extra",
    "label": "Source 1 (576p)",
    "streamUrl": "http://91.235.165.117:8001/play/a087/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 613,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "sportsgrid",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://sportsgrid-tribal.amagi.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 958,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "trace-sport-stars",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://lightning-tracesport-samsungau.amagi.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 798,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "trace-sport-stars-russia",
    "label": "Source 1 (720p)",
    "streamUrl": "https://stream8.cinerama.uz/1274/tracks-v1a1/mono.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 2183,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "tyc-sports-usa",
    "label": "Source 1",
    "streamUrl": "http://45.170.130.224:8000/play/a020/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 684,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "viju-sport",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://stream8.cinerama.uz/1229/tracks-v1a1/mono.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 393,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "voyo-sport-1",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://89.45.22.101:8011/play/1/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1668,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "world-of-freesports",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://mainstreammedia-worldoffreesportsintl-rakuten.amagi.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 804,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "world-poker-tour-poland",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d39g1vxj2ef6in.cloudfront.net/v1/master/3fec3e5cac39a52b2132f9c66c83dae043dc17d4/prod-rakuten-stitched/playlist.m3u8?ads.xumo_channelId=88883102",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3205,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "xfc-tv",
    "label": "Source 1 (720p)",
    "streamUrl": "https://stream-us-east-1.getpublica.com/playlist.m3u8?network_id=2247",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 2231,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "fifa2-4k",
    "label": "Source 1",
    "streamUrl": "https://1nyaler.streamhostingcdn.top/stream/94/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 927,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fifa-1",
    "label": "Source 1",
    "streamUrl": "https://1nyaler.streamhostingcdn.top/stream/23/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 925,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "coze-tv-fifa-world-cup-2026",
    "label": "Source 1",
    "streamUrl": "https://dfr80qz435crc.cloudfront.net/MNOP/Amagi/Caze/Caze_TV_BR/1080p-vtt/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 32,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bein-tv",
    "label": "Source 1",
    "streamUrl": "https://andro.226503.xyz/checklist/androstreamlivebs3.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"andro.226503.xyz\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fifa-2",
    "label": "Source 1",
    "streamUrl": "https://1nyaler.streamhostingcdn.top/stream/20/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 930,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "caze-tv-1",
    "label": "Source 1",
    "streamUrl": "https://dfr80qz435crc.cloudfront.net/MNOP/Amagi/Caze/Caze_TV_BR/Caze_TV.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 27,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fifa-english",
    "label": "Source 1",
    "streamUrl": "https://a62dad94.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWV1X0ZJRkFQbHVzRW5nbGlzaF9ITFM/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3729,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "fifa-french",
    "label": "Source 1",
    "streamUrl": "https://37b4c228.wurl.com/manifest/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWZyX0ZJRkFQbHVzRnJlbmNoX0hMUw/6f5437c5-e015-4754-8476-c8c6d27d3a55/1.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fifa-france",
    "label": "Source 1",
    "streamUrl": "https://37b4c228.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWZyX0ZJRkFQbHVzRnJlbmNoX0hMUw/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fifa-germany",
    "label": "Source 1",
    "streamUrl": "https://4397879b.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWRlX0ZJRkFQbHVzR2VybWFuX0hMUw/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fifa-italy",
    "label": "Source 1",
    "streamUrl": "https://5d95f7d7.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWl0X0ZJRkFQbHVzSXRhbGlhbl9ITFM/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fifa-brazil",
    "label": "Source 1",
    "streamUrl": "https://e3be9ac5.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/TEctYnJfRklGQVBsdXNQb3J0dWd1ZXNlX0hMUw/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fifa-spain",
    "label": "Source 1",
    "streamUrl": "https://d63fabad.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWVzX0ZJRkFQbHVzU3BhbmlzaF9ITFM/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fox-sports-2",
    "label": "Source 1",
    "streamUrl": "https://tvsen7.aynaott.com/foxsports2/index.m3u8?e=1779283790&u=78be6644-0a65-48ec-81a4-089ac65a2619&token=cbb7f40b4af7be51a91e0629a5ac7238",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6503,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tyc-sports-2-argentina",
    "label": "Source 1",
    "streamUrl": "http://cdn.tv-rds.workers.dev/TYCSPT.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tyc-sports-3-argentina",
    "label": "Source 1",
    "streamUrl": "http://daleplaytv.vip:80//live/4nd9wbtu/c5hrn9eFhfsa/81252.ts",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 1424,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tyc-sports-4-argentina",
    "label": "Source 1",
    "streamUrl": "http://tv.zeuspro.xyz:8080/peterordonez/OKEtJocXkL/157580",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"tv.zeuspro.xyz\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tyc-sports-5-argentina",
    "label": "Source 1",
    "streamUrl": "http://redworld.pro:8880/56974081590w/A8TsKszFcs6n/327918",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dsports-1-argentina",
    "label": "Source 1",
    "streamUrl": "http://cablemaxsigloxxi.com:8000/play/a0l4/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dsports-2-argentina",
    "label": "Source 1",
    "streamUrl": "https://cors-proxy.cooks.fyi/http://147.135.114.221:8001/play/a00m/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"cors-proxy.cooks.fyi\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dsports-3-argentina",
    "label": "Source 1",
    "streamUrl": "http://147.135.114.221:8001/play/a00m/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 230,
    "lastHttpStatus": null,
    "lastError": "fetch failed",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dsports-4-argentina",
    "label": "Source 1",
    "streamUrl": "http://rlatinop.com:8880/Jhoselin102030xd1011/SQDyyTdV2z6x/526169",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dsports-5-argentina",
    "label": "Source 1",
    "streamUrl": "http://redworld.pro:8880/56974081590w/A8TsKszFcs6n/428666",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "vivo-tv",
    "label": "Source 1",
    "streamUrl": "http://rlatinop.com:8880/Jhoselin102030xd1011/SQDyyTdV2z6x/527938",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dazn-1-hd",
    "label": "Source 1",
    "streamUrl": "http://znty.dyndns.org:5010/hls/eleven1.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dazn-2-hd",
    "label": "Source 1",
    "streamUrl": "http://znty.dyndns.org:5010/hls/eleven2.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dazn-3-hd",
    "label": "Source 1",
    "streamUrl": "http://znty.dyndns.org:5010/hls/eleven3.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dazn-4-hd",
    "label": "Source 1",
    "streamUrl": "http://znty.dyndns.org:5010/hls/eleven4.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dazn-5-hd",
    "label": "Source 1",
    "streamUrl": "http://znty.dyndns.org:5010/hls/eleven5.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bein-sports-1-france",
    "label": "Source 1",
    "streamUrl": "http://145.239.5.177/559/mpegts",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bein-sports-2-france",
    "label": "Source 1",
    "streamUrl": "http://145.239.5.177:80/559/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 3610,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bein-sports-1-serbia",
    "label": "Source 1",
    "streamUrl": "http://ua.online24.pm/play/1101/350B326FB34F4B8/video.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6505,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bein-sports-2-serbia",
    "label": "Source 1",
    "streamUrl": "http://ua.online24.pm/play/1102/350B326FB34F4B8/video.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 5923,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "tudn-b-1080-mexico",
    "label": "Source 1",
    "streamUrl": "https://streaming.alwaysdata.net/tudn.php",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bein-sports-1",
    "label": "Source 2",
    "streamUrl": "https://andro.226503.xyz/checklist/androstreamlivebs1.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"andro.226503.xyz\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bein-sports-2",
    "label": "Source 2",
    "streamUrl": "https://andro.226503.xyz/checklist/androstreamlivebs2.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"andro.226503.xyz\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bein-sports-hd-4",
    "label": "Source 2",
    "streamUrl": "https://andro.226503.xyz/checklist/androstreamlivebs4.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"andro.226503.xyz\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "euro-sports-hd",
    "label": "Source 1",
    "streamUrl": "https://stream.ottplus.bd/live/euro_sports_hd_abr/live/euro_sports_hd/chunks.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"stream.ottplus.bd\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "espn",
    "label": "Source 4",
    "streamUrl": "https://tvsen5.aynaott.com/espn/index.m3u8",
    "priority": 4,
    "dynamicPriority": 4,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tsn-1",
    "label": "Source 1",
    "streamUrl": "https://tvsen7.aynaott.com/tsn1/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tsn-2",
    "label": "Source 1",
    "streamUrl": "https://tvsen7.aynaott.com/tsn2/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tsn-3",
    "label": "Source 1",
    "streamUrl": "https://tvsen7.aynaott.com/tsn3/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "cricbuzz-hd",
    "label": "Source 1",
    "streamUrl": "http://4kgood.org:80/live/4o48up5evz/r4fiast66u/1163988.ts",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "willow-hd-tv",
    "label": "Source 2",
    "streamUrl": "https://tvsen5.aynaott.com/willowhd/index.m3u8?e=1779283803&u=78be6644-0a65-48ec-81a4-089ac65a2619&token=2fe7bf4f892cf09f80087b8146545bad",
    "priority": 2,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "star-sports-1-hd",
    "label": "Source 2",
    "streamUrl": "https://tvsen7.aynaott.com/sspts1/tracks-v1a1/mono.ts.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "star-sports-1-hd",
    "label": "Source 3",
    "streamUrl": "https://tvsen7.aynaott.com/sspts1/index.m3u8",
    "priority": 3,
    "dynamicPriority": 3,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "cricket-gold",
    "label": "Source 2",
    "streamUrl": "https://streams2.sofast.tv/ptnr-yupptv/title-cricketgold/v1/manifest/611d79b11b77e2f571934fd80ca1413453772ac7/b2048bb8-1686-4432-aa50-647245383e0c/bfc6a36e-c250-4afe-b6c9-2bc57855bb7d/4.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 4907,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "a-sports-hd",
    "label": "Source 1",
    "streamUrl": "https://tvsen6.aynaott.com/asports/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "ptv-sports",
    "label": "Source 2",
    "streamUrl": "https://tvsen5.aynaott.com/PtvSports/index.m3u8",
    "priority": 2,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "goldmines",
    "label": "Source 2",
    "streamUrl": "https://cdn-2.pishow.tv/live/1459/master.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 1254,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "goldmines-movies",
    "label": "Source 2",
    "streamUrl": "https://cdn-2.pishow.tv/live/1461/master.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 82,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "goldmines-bollywood",
    "label": "Source 2",
    "streamUrl": "https://tvsen6.aynaott.com/GoldminesBollywood/index.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "hindi-classic-24",
    "label": "Source 1",
    "streamUrl": "https://vods2.aynaott.com/hindimovies/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "south-indian-movies",
    "label": "Source 1",
    "streamUrl": "https://live20.bozztv.com/giatvplayout7/giatv-209593/tracks-v1a1/mono.ts.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sony-max",
    "label": "Source 1",
    "streamUrl": "https://edge2.roarzone.net:8447/roarzone/edge3/sony_max_hd/index.m3u8?token=0acbc3381f074f74cd7db448c566c55fe7592a3c-efc9e16855524918b6a0e514aaddd012-1781061322-1781050522",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 3335,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sony-max-2",
    "label": "Source 1",
    "streamUrl": "https://edge2.roarzone.net:8447/roarzone/edge3/sonymax_2/index.m3u8?token=1ae6cc9578f7e8a9fbeb42b32a9ea6e19c246ec6-aa37a828978035cc1450f0721cf5f067-1781061322-1781050522",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 3336,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "star-gold",
    "label": "Source 1",
    "streamUrl": "http://198.195.239.50:8095/StarGold/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "party-universe",
    "label": "Source 1",
    "streamUrl": "https://nomawnoijl.gpcdn.net/akash/partyuniverse/chunks.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 3250,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "party-universe-b",
    "label": "Source 1",
    "streamUrl": "https://nomawnoijl.gpcdn.net/akash/partyuniverse/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "motu-patlu",
    "label": "Source 1",
    "streamUrl": "https://live20.bozztv.com/giatvplayout7/giatv-209622/tracks-v1a1/mono.ts.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tom-and-jerry-tv",
    "label": "Source 1",
    "streamUrl": "https://live20.bozztv.com/giatvplayout7/giatv-208314/tracks-v1a1/mono.ts.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6499,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bantul-the-great",
    "label": "Source 1",
    "streamUrl": "https://live20.bozztv.com/giatvplayout7/giatv-209869/tracks-v1a1/mono.ts.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 423,
    "lastHttpStatus": null,
    "lastError": "fetch failed",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "doraemon-tv",
    "label": "Source 1",
    "streamUrl": "https://live20.bozztv.com/giatvplayout7/giatv-209902/tracks-v1a1/mono.ts.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 419,
    "lastHttpStatus": null,
    "lastError": "fetch failed",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "oggy-and-the-cockroaches",
    "label": "Source 1",
    "streamUrl": "https://live20.bozztv.com/giatvplayout7/giatv-210728/tracks-v1a1/mono.ts.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 416,
    "lastHttpStatus": null,
    "lastError": "fetch failed",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "cartoon-network",
    "label": "Source 1",
    "streamUrl": "https://tvsen5.aynaott.com/cartoonnetwork/tracks-v1a1/mono.ts.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 281,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "gopal-bhar-tv",
    "label": "Source 1",
    "streamUrl": "https://live20.bozztv.com/giatvplayout7/giatv-209611/tracks-v1a1/mono.ts.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 1419,
    "lastHttpStatus": null,
    "lastError": "fetch failed",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "asian-tv",
    "label": "Source 1",
    "streamUrl": "https://mtlivestream.com/hls/asian/ytlive/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"mtlivestream.com\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "discovery-hindi",
    "label": "Source 1",
    "streamUrl": "http://103.180.212.191:3500/live/3428.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "nat-geo-tv",
    "label": "Source 4",
    "streamUrl": "http://202.70.146.135:8000/play/a05o/index.m3u8",
    "priority": 4,
    "dynamicPriority": 4,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 537,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "adventure-earth",
    "label": "Source 1",
    "streamUrl": "https://autentic-adventure-earth-1-eu.rakuten.wurl.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 858,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "wild-earth",
    "label": "Source 1",
    "streamUrl": "https://wildearth-plex.amagi.tv/master.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 683,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "animal-planet-hd",
    "label": "Source 3",
    "streamUrl": "https://tiger-hub.vercel.app@vodzong.mjunoon.tv:8087/streamtest/Animal-Planet-158-3/playlist.m3u8",
    "priority": 3,
    "dynamicPriority": 3,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 0,
    "lastHttpStatus": null,
    "lastError": "Request cannot be constructed from a URL that includes credentials: https://tiger-hub.vercel.app@vodzong.mjunoon.tv:8087/streamtest/Animal-Planet-158-3/playlist.m3u8",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "5gold",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://r.il.cdn-redge.media/livehls/oil/freetv/live/sport_5_gold/live.livx/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "5live",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://r.il.cdn-redge.media/livehls/oil/freetv/live/sport_5_live/live.livx/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 2469,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "5max",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://r.il.cdn-redge.media/livehls/oil/freetv/live/sport_5_max/live.livx/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3592,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "5plus",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://r.il.cdn-redge.media/livehls/oil/freetv/live/sport_5_plus/live.livx/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "5sport-4k",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://r.il.cdn-redge.media/livehls/oil/freetv/live/sport_5_4k_avc/live.livx/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 2470,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "5sport-4k",
    "label": "Source 2",
    "streamUrl": "https://r.il.cdn-redge.media/livehls/oil/freetv/live/sport_5/live.livx/playlist.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "5stars",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://r.il.cdn-redge.media/livehls/oil/freetv/live/sport_5_starz/live.livx/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "30a-golf-kingdom",
    "label": "Source 1 (720p)",
    "streamUrl": "https://30a-tv.com/feeds/vidaa/golf.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 978,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "a-spor-sd",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://rnttwmjcin.turknet.ercdn.net/lcpmvefbyo/aspor/aspor.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 2460,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "acc-digital-network",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://raycom-accdn-firetv.amagi.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 290,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "ado-tv",
    "label": "Source 1 (720p)",
    "streamUrl": "https://strhls.streamakaci.tv/ortb/ortb2-multi/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "africa-24-sport",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://africa24.vedge.infomaniak.com/livecast/ik:africa24sport/manifest.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "al-iraqia-sport",
    "label": "Source 1 (720p)",
    "streamUrl": "https://imn-live.esite-lab.com/hls/iraqia-sports-1.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "alfa-sport",
    "label": "Source 1 (Not 24/7, 1080p)",
    "streamUrl": "https://dev.aftermind.xyz/edge-hls/unitrust/alfasports/index.m3u8?token=8TXWzhY3h6jrzqEqx",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "antenaplay-events",
    "label": "Source 1 (Not 24/7, 576p)",
    "streamUrl": "https://live77cdn2.antenaplay.ro/live2_sdi03/live2_sdi03_3000k.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "antenasport",
    "label": "Source 1",
    "streamUrl": "https://stream1.antenaplay.ro/as/AS.ro/chunklist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "arena4",
    "label": "Source 1",
    "streamUrl": "http://88.212.7.14/live/arena4/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 648,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "arena-sport-1",
    "label": "Source 1",
    "streamUrl": "http://88.212.15.50/live/test_arenasport/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 650,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "arena-sport-1-premium",
    "label": "Source 1",
    "streamUrl": "http://telekomsrbije.com:2095/play/lhpjmkfVyhON1JAiZCx7vhWLdkJ_3C0RZgs4W19uhl8S3kU0l__4SxERjFMDgcT6",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "arena-sport-2",
    "label": "Source 1",
    "streamUrl": "http://88.212.15.50/live/test_arenasport_dva/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 650,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "arena-sport-premium-m1",
    "label": "Source 1",
    "streamUrl": "http://telekomsrbije.com:2095/play/lhpjmkfVyhON1JAiZCx7vgvje3t-Jiqa5d94ZBmKAqQgIFxl-Ch6B37eGpkVDb28",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "arena-sport-premium-m2",
    "label": "Source 1",
    "streamUrl": "http://telekomsrbije.com:2095/play/lhpjmkfVyhON1JAiZCx7vgvje3t-Jiqa5d94ZBmKAqR25sVNOuyj97sUY8aJBFf4",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "arena-sport-premium-m3",
    "label": "Source 1",
    "streamUrl": "http://telekomsrbije.com:2095/play/lhpjmkfVyhON1JAiZCx7vgvje3t-Jiqa5d94ZBmKAqSVr5S9_a_TNo_sg7gE1yvH",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "arryadia",
    "label": "Source 1 (720p)",
    "streamUrl": "http://149.100.11.252:8000/play/a065/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "as3-sport-tv",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://streamtv.as3sport.online:3394/hybrid/play.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "atg-live",
    "label": "Source 1 (720p)",
    "streamUrl": "https://kanal75xto-llhls.akamaized.net/live/Data/atg-kanal-15-02a-rr/HLS-Legacy-HL/atg-kanal-15-02a-rr.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 443,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "awapa-sports-tv",
    "label": "Source 1 (Not 24/7, 1080p)",
    "streamUrl": "https://mgv-awapa.akamaized.net/hls/live/2104282/MGV_CHANNEL15/master.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "aym-sports",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://168.196.127.137:6001/play/a06v/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "azteca-deportes-network",
    "label": "Source 1 (720p)",
    "streamUrl": "http://38.194.226.190:8000/play/a02r/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 1211,
    "lastHttpStatus": null,
    "lastError": "fetch failed",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bahrain-sports-1",
    "label": "Source 1 (Not 24/7, 720p)",
    "streamUrl": "https://5c7b683162943.streamlock.net/live/ngrp:sportsone_all/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bahrain-sports-2",
    "label": "Source 1 (Not 24/7, 720p)",
    "streamUrl": "https://5c7b683162943.streamlock.net/live/ngrp:bahrainsportstwo_all/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "band-sports",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://cdn-5.nxplay.com.br/BAND_SPORTS/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bein-sports-1",
    "label": "Source 3",
    "streamUrl": "https://vg162.adcdsd123321.shop/7.m3u8",
    "priority": 3,
    "dynamicPriority": 3,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 1795,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bein-sports-1-turk",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://vuvuu-geil-m3u8.yaskar661.workers.dev/?url=https%3A%2F%2Fvavoo.to%2Fvavoo-iptv%2Fplay%2F300113394ceebba66c8ad",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bein-sports-usa",
    "label": "Source 1 (576p)",
    "streamUrl": "https://tvsen6.aynaott.com/beinsports/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bein-sports-xtra-en-espanol",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://dc1644a9jazgj.cloudfront.net/beIN_Sports_Xtra_Espanol.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 15,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "belarus-5",
    "label": "Source 1 (Not 24/7, 1080p)",
    "streamUrl": "https://ngtrk.dc.beltelecom.by/ngtrk/smil:belarus5.smil/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "belarus-5",
    "label": "Source 2 (1080p)",
    "streamUrl": "http://178.124.179.122:8080/BT5/index.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "belarus-5-internet",
    "label": "Source 1 (Not 24/7, 1080p)",
    "streamUrl": "https://edge59.dc.beltelecom.by/ngtrk/smil:belarus5int.smil/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bellator-mma",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-5ebc8688f3697d00072f7cf8.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bicolor",
    "label": "Source 1 (720p)",
    "streamUrl": "https://live-evg10.tv360.bitel.com.pe/bitel/bicolorfree_abr/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "bicolor-premium-2",
    "label": "Source 1 (720p)",
    "streamUrl": "https://live-evg10.tv360.bitel.com.pe/bitel/bicolorpremium2_abr/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 519,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "bicolor-premium-3",
    "label": "Source 1 (720p)",
    "streamUrl": "https://live-evg10.tv360.bitel.com.pe/bitel/bicolorpremium3_abr/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3742,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "bicolor-premium",
    "label": "Source 1 (Geo-blocked)",
    "streamUrl": "https://live-evg10.tv360.bitel.com.pe/bitel/bicolorpremium_abr/bitel/bicolorpremium_720p/chunks.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "billiard-tv",
    "label": "Source 1 (Geo-blocked, 1080p)",
    "streamUrl": "https://pb-wm04vonaerv0k.akamaized.net/billi.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "boks-tv",
    "label": "Source 1 (720p)",
    "streamUrl": "http://31.148.48.15/Boks_TV/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "brondby-tv",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-685029cda1e091e16ff57fc8.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "canal-do-inter",
    "label": "Source 1 (Not 24/7, 720p)",
    "streamUrl": "https://video01.soultv.com.br/internacional/internacional/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"video01.soultv.com.br\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "canal-showsport",
    "label": "Source 1 (720p)",
    "streamUrl": "https://livestream.lumpentv.com.ar/hls/lumpen.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "canal-sport-2-sk",
    "label": "Source 1",
    "streamUrl": "http://rpprod.hbbtv.cdn.cra.cz:8080/hbbTV/cme-sk-canal-plus-sport2/live_fullhd?offsetSeconds=0",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "canal-sport-3-sk",
    "label": "Source 1",
    "streamUrl": "http://rpprod.hbbtv.cdn.cra.cz:8080/hbbTV/cme-sk-canal-plus-sport3/live_fullhd?offsetSeconds=0",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "canal-sport-4-sk",
    "label": "Source 1",
    "streamUrl": "http://rpprod.hbbtv.cdn.cra.cz:8080/hbbTV/cme-sk-canal-plus-sport4/live_fullhd?offsetSeconds=0",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "canal-sport-5-sk",
    "label": "Source 1",
    "streamUrl": "http://rpprod.hbbtv.cdn.cra.cz:8080/hbbTV/cme-sk-canal-plus-sport5/live_fullhd?offsetSeconds=0",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "canal-sport-6-sk",
    "label": "Source 1",
    "streamUrl": "http://rpprod.hbbtv.cdn.cra.cz:8080/hbbTV/cme-sk-canal-plus-sport6/live_fullhd?offsetSeconds=0",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "canal-sport-7-sk",
    "label": "Source 1",
    "streamUrl": "http://rpprod.hbbtv.cdn.cra.cz:8080/hbbTV/cme-sk-canal-plus-sport7/live_fullhd?offsetSeconds=0",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "canal-sport-8-sk",
    "label": "Source 1",
    "streamUrl": "http://rpprod.hbbtv.cdn.cra.cz:8080/hbbTV/cme-sk-canal-plus-sport8/live_fullhd?offsetSeconds=0",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "canal-sport",
    "label": "Source 1 (Geo-blocked, 1080p)",
    "streamUrl": "http://tv.streambox.fr/live/testlivestream/testlivestream/31.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "canal-sport-sk",
    "label": "Source 1",
    "streamUrl": "http://rpprod.hbbtv.cdn.cra.cz:8080/hbbTV/cme-sk-canal-plus-sport/live_fullhd?offsetSeconds=0",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "cbc-sport",
    "label": "Source 1 (Geo-blocked)",
    "streamUrl": "https://cbcsports-live.lg.mncdn.com/cbcsports_live/cbcsports/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "cbs-sports-golazo-network",
    "label": "Source 1 (720p)",
    "streamUrl": "https://dai.google.com/linear/hls/event/7f3Wv6f7QEKfQna22jHqLQ/master.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "cbs-sports-hq",
    "label": "Source 1 (720p)",
    "streamUrl": "https://jmp2.uk/plu-5e9f2c05172a0f0007db4786.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "cctv-5",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://php.jdshipin.com/TVOD/iptv.php?id=cctv5p",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "cdn-deportes",
    "label": "Source 1 (Not 24/7, 720p)",
    "streamUrl": "https://hls.tvabierta.net/hls/036.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 706,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "claro-sports",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://45.171.64.30:6060/play/a00w/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "colimdo-tv",
    "label": "Source 1 (720p)",
    "streamUrl": "https://cnn.livestreaminggroup.info:3132/live/colimdotvlive.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "combate",
    "label": "Source 1 (720p)",
    "streamUrl": "http://143.14.134.107/167/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "crtv-chile",
    "label": "Source 1 (720p)",
    "streamUrl": "https://stmv2.voxtvhd.com.br/crtvchile/crtvchile/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "ct-sport",
    "label": "Source 1 (720p)",
    "streamUrl": "http://88.212.15.50/live/test_ctsport_25p/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dazn-1-germany",
    "label": "Source 1",
    "streamUrl": "http://45.142.104.86/stream/25/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dazn-1-portugal",
    "label": "Source 1",
    "streamUrl": "http://50.7.120.34:8080/DAZN1/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dazn-2-germany",
    "label": "Source 1",
    "streamUrl": "http://45.142.104.86/stream/15/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dazn-3-portugal",
    "label": "Source 1 (720p)",
    "streamUrl": "http://23.237.104.106:8080/DAZN_3/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dazn-combat",
    "label": "Source 1 (684p)",
    "streamUrl": "https://jmp2.uk/plu-64d626ac9b414d000820e2fc.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dazn-darts-x-pluto-tv",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-64b67f0424ade50008a3be17.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dazn-f1",
    "label": "Source 1",
    "streamUrl": "https://tvorb.net/ZTV/6918-live.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"tvorb.net\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dazn-heldinnen-x-pluto-tv",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-64afe50c5dc16600087f3227.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dd-sports",
    "label": "Source 2 (1080p)",
    "streamUrl": "https://cdn.pishow.tv/ott/live/1161/master.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "deportv",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://158.172.155.130:8000/play/a09y/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6503,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "digi-sport-1",
    "label": "Source 1 (576i)",
    "streamUrl": "https://rundle.tv/proxy5.php?src=https%3A%2F%2Fkuruk1.xn--okq6e.shop%2Fkuk1%2Fusergendx419snx12kdgwqrnd.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "digi-sport-2",
    "label": "Source 1 (576i)",
    "streamUrl": "https://rundle.tv/proxy5.php?src=https%3A%2F%2Fkuruk1.xn--okq6e.shop%2Fkuk2%2Fusergendx0ul1ltsDx9lgcdwqrnd-got.htm",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "digi-sport-3",
    "label": "Source 1 (576i)",
    "streamUrl": "https://rundle.tv/proxy5.php?src=https%3A%2F%2Fpulse1.sanseny001.shop%2Fkuk3%2Fusergendxt1v7slq2rnd-got.htm",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "digi-sport-4",
    "label": "Source 1 (576i)",
    "streamUrl": "https://rundle.tv/proxy5.php?src=https%3A%2F%2Fpulse1.sanseny001.shop%2Fkuk4%2Fusergendk9g3ks42t3n-got.htm",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "divisport",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/457/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dong-nai-tv-2",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://freem3u.xyz/api/live/play.m3u8?vid=255",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dsports-2",
    "label": "Source 1",
    "streamUrl": "http://45.134.141.161:2200/ARG/DTV_SP2/tracks-v1a1/mono.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dsports",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://38.187.7.252:8000/play/a03d/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "dynamo-kyiv-tv",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/396/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "el-heddaf-tv",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://live.elheddaftv.com:8081/elheddaftv/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 1225,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eleven-sports-1",
    "label": "Source 1",
    "streamUrl": "http://92.114.85.87:8002/play/a00e/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eleven-sports-2",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://92.114.85.87:8002/play/a00f/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eleven-sports-3",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://92.114.85.87:8002/play/a00g/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 616,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "eleven-sports-4",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://92.114.85.87:8002/play/a00h/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "equalympic",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/485/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 923,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "equidia",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://raw.githubusercontent.com/Paradise-91/ParaTV/main/streams/equidia/live2.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "espn-2-latin-america-colombia",
    "label": "Source 2 (1080p)",
    "streamUrl": "http://38.211.118.56:50002/play/a0fa/index.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "espn-latin-america-mexico",
    "label": "Source 2",
    "streamUrl": "https://lilac19.pontiscloud.com/live/gt/ESPN/index.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "esport3",
    "label": "Source 1 (Geo-blocked, 1080p)",
    "streamUrl": "https://directes-tv-cat.3catdirectes.cat/live-content/esport3-hls/master.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "esport3-originals",
    "label": "Source 1 (Not 24/7, 1080p)",
    "streamUrl": "https://directes-tv-int.3catdirectes.cat/live-content/esport3-hls/master.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 913,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "eurosport-1",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_1/live.livx/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-1-bulgaria",
    "label": "Source 1",
    "streamUrl": "http://213.91.179.28:8000/play/a05y",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-1-italy",
    "label": "Source 1 (720p)",
    "streamUrl": "https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_1_it/live.livx/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-1-portugal",
    "label": "Source 1",
    "streamUrl": "http://185.228.163.146:8000/play/a03z/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-1-romania",
    "label": "Source 1",
    "streamUrl": "http://89.44.231.73:7000/eurosport",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3695,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "eurosport-1-russia",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://s7.iptv-24.net/1439/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-1-serbia",
    "label": "Source 1",
    "streamUrl": "http://87.238.211.217:2209/stream/99/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-1-spain",
    "label": "Source 1 (576p)",
    "streamUrl": "http://45.134.141.161:2200/ARG/Eurosport_1_HD/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-1-turkiye",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://vavoo.alwaysdata.net/resolver.php?url=https%3A%2F%2Fvavoo.to%2Fvavoo-iptv%2Fplay%2F207886293750ec015d3e85",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-1-uk",
    "label": "Source 1 (720p)",
    "streamUrl": "https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_1_en/live.livx/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-1-polska",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://57.128.210.196:8080/264/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-2",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_2/live.livx/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-2-bulgaria",
    "label": "Source 1",
    "streamUrl": "http://213.91.179.28:8000/play/a04b",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-2-germany",
    "label": "Source 1",
    "streamUrl": "http://46.244.99.71:8181/stream/74/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-2-italy",
    "label": "Source 1 (540p)",
    "streamUrl": "https://r.eu.cdn-redge.media/livehls/oeu/mt/live/eurosport_2_it/live.livx/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6508,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-2-portugal",
    "label": "Source 1",
    "streamUrl": "http://185.228.163.146:8000/play/a048/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-2-russia",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://s7.iptv-24.net/1452/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-2-spain",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://45.134.141.161:2200/ARG/Eurosport_2_HD/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-2-turkiye",
    "label": "Source 1",
    "streamUrl": "https://andro.mangeinde4.lat/checklist/androstreamlivees2.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"andro.mangeinde4.lat\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-2-polska",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://57.128.210.196:8080/263/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-3-polska",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://vuvuu-geil-m3u8.yaskar661.workers.dev/?url=https%3A%2F%2Fvavoo.to%2Fvavoo-iptv%2Fplay%2F5121596371c5191ed9b35",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 327,
    "lastHttpStatus": 429,
    "lastError": "HTTP 429 Too Many Requests",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-4k-czechia",
    "label": "Source 1",
    "streamUrl": "http://88.212.15.50/live/esp_4k_atk/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport-4-polska",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://vuvuu-geil-m3u8.yaskar661.workers.dev/?url=https%3A%2F%2Fvavoo.to%2Fvavoo-iptv%2Fplay%2F2896573317d9d69e0e2d72",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurosport",
    "label": "Source 1",
    "streamUrl": "http://103.253.74.210:7070/stream/122/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "eurovision-sport",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://amg26268-amg26268c34-amgplt0018.playout.now3.amagi.tv/ts-us-e2-n1/playlist/amg26268-amg26268c34-amgplt0018/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 993,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "extreme-sports-channel",
    "label": "Source 1 (576p)",
    "streamUrl": "http://46.32.176.50/extremesport/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "f1-channel",
    "label": "Source 1 (Geo-blocked, 1080p)",
    "streamUrl": "https://amg12058-c15studio-amg12058c1-lg-us-5787.playouts.now.amagi.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fast-and-funbox",
    "label": "Source 1",
    "streamUrl": "https://dash3.antik.sk/live/test_fast_and_funbox_medium_atk/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fb-tv",
    "label": "Source 1 (720p)",
    "streamUrl": "http://1hskrdto.rocketcdn.com/fenerbahcetv.smil/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1691,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "fck-lovinderne",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-68ac5403de4a734954b5ab75.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fifa-plus",
    "label": "Source 2 (1080p)",
    "streamUrl": "https://95cedebd.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/Vml6aW9fRklGQVBsdXNFbmdsaXNoX0hMUw/playlist.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fifa-women",
    "label": "Source 1 (720p)",
    "streamUrl": "https://cffda8ff.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/U2Ftc3VuZy1nYl9GSUZBUGx1c3dvbWVuX0hMUw/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fight-network",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d12a2vxqkkh1bo.cloudfront.net/hls/main.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fightbox",
    "label": "Source 1 (720p)",
    "streamUrl": "https://webtvstream.bhtelecom.ba/fightbox.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fightbox",
    "label": "Source 2",
    "streamUrl": "https://nosignal1.antenaplay.ro/hls/fightbox-hd/index.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fightbox-poland",
    "label": "Source 1 (576i)",
    "streamUrl": "http://92.114.85.87:8003/play/a00b/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fite-24-7",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d3d85c7qkywguj.cloudfront.net/scheduler/scheduleMaster/263.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "flohockey",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://amg02278-amg02278c2-flosports-worldwide-9916.playouts.now.amagi.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fon-tv",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://fonstreams.mediacdn.ru/stream/fontvclear/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "formula-1-antenaplay",
    "label": "Source 1 (Not 24/7, 576p)",
    "streamUrl": "https://stream1.antenaplay.ro/promo/formula-1-qatar-27-2911/chunklist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "formula-2-antenaplay",
    "label": "Source 1 (Not 24/7, 576i)",
    "streamUrl": "https://stream1.antenaplay.ro/promo/formula-2-qatar/chunklist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fox",
    "label": "Source 1",
    "streamUrl": "https://lilac19.pontiscloud.com/live/gt/FOX/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fox-central",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://181.78.106.127:5000/play/a009/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fox-deportes",
    "label": "Source 1 (720p)",
    "streamUrl": "https://live-manifest.production-public.tubi.io/live/d906efca-1302-4e29-b0d9-9a1d7a305d69/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fox-sports-2",
    "label": "Source 2 (720p)",
    "streamUrl": "https://tvsen7.aynascope.net/foxsports2/index.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fox-sports",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://138.59.227.20:8000/play/a085/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fox-sports",
    "label": "Source 2",
    "streamUrl": "http://45.184.109.10/live/69393EAE6ADBC65A68F942022362A202/1552.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fox-sports-news",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://skynewsau-live-premium.akamaized.net/hls/live/2105307/foxsportsnews/live_1080p.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 292,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "ftv-bolivia",
    "label": "Source 1 (720p)",
    "streamUrl": "https://master.tucableip.com/ftvhd/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fubo-sports-network",
    "label": "Source 3 (1080p)",
    "streamUrl": "https://dnf08l6u6uxnz.cloudfront.net/master.m3u8",
    "priority": 3,
    "dynamicPriority": 3,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fubo-sports-network",
    "label": "Source 4 (1080p)",
    "streamUrl": "http://107.167.16.138/fubosportsnetwork/index.m3u8?token=test",
    "priority": 4,
    "dynamicPriority": 4,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fuel-tv",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://amg01074-fueltv-fueltvemeaen-rakuten-b6j62.amagi.tv/hls/amagi_hls_data_rakutenAA-fueltvemeaen/CDN/master.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1503,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "fuel-tv-au",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://amg01074-fueltv-fueltvau-samsungau-g09kq.amagi.tv/playlist/amg01074-fueltv-fueltvau-samsungau/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "fuel-tv-us",
    "label": "Source 1 (Geo-blocked, 1080p)",
    "streamUrl": "https://amg01074-fueltv-amg01074c1-firetv-us-3150.playouts.now.amagi.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "futbol",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://185.121.1.163:8083/FootballHD/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "futbol-tv",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream3.cinerama.uz/1010/tracks-v1a1/mono.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "futv",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://45.228.234.9:8000/play/a06o/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "game",
    "label": "Source 1 (720p)",
    "streamUrl": "https://a-cdn.klowdtv.com/live2/fntsy_720p/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "gem-fit",
    "label": "Source 1",
    "streamUrl": "https://ca-rt.onetv.app/gemfit/index-0.m3u8?token=onetv202",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "glory-kickboxing-poland",
    "label": "Source 1 (720p)",
    "streamUrl": "https://6f972d29.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWV1X0dsb3J5S2lja2JveGluZ19ITFM/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "go3-sport-1",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/416/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "golazo-network",
    "label": "Source 1 (720p)",
    "streamUrl": "https://jmp2.uk/plu-63a0e33a45264d000850ed7e.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "golf",
    "label": "Source 1 (Geo-blocked, 1080p)",
    "streamUrl": "http://tv.streambox.fr/live/testlivestream/testlivestream/49.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "golf-channel",
    "label": "Source 1",
    "streamUrl": "https://dash4.antik.sk/live/test_golf_channel/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "golf-channel",
    "label": "Source 2 (576p)",
    "streamUrl": "https://tvsen6.aynaott.com/golfchannel/index.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "hard-knocks",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d3uyzhwvmemdyf.cloudfront.net/v1/master/9d062541f2ff39b5c0f48b743c6411d25f62fc25/Hard-Knocks-DistroTV/109.m3u8?ads.vf=6pOF6kgy418",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "hbcu-go-sports",
    "label": "Source 1 (720p)",
    "streamUrl": "https://a-cdn.klowdtv.com/live3/hbcugo_720p/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "horse-tv",
    "label": "Source 1 (720p)",
    "streamUrl": "https://a-cdn.klowdtv.com/live2/horsetv_720p/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "htspor-tv",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://ciner.daioncdn.net/ht-spor/ht-spor.m3u8?app=web",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "htv-sports",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://dethich.pw/htvthethao/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "introuble",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://amg00861-amg00861c6-stirr-us-8229.playouts.now.amagi.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "irib-3",
    "label": "Source 1 (1082p)",
    "streamUrl": "https://ncdn.telewebion.ir/tv3/live/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "itv-deportes",
    "label": "Source 1 (720p)",
    "streamUrl": "https://thm-it-roku.otteravision.com/thm/it/it.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "jiangsu-sports-and-leisure-channel",
    "label": "Source 1 (576p)",
    "streamUrl": "http://183.207.248.71/gitv/live1/G_JSTY/G_JSTY",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "jordan-sport",
    "label": "Source 1 (Geo-blocked, 1080p)",
    "streamUrl": "https://jrtv-live.ercdn.net/jordansporthd/jordansporthd.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "k19",
    "label": "Source 1",
    "streamUrl": "https://1853185335.rsc.cdn77.org/K192/tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "kabaddi-24x7",
    "label": "Source 1 (720p)",
    "streamUrl": "https://samitaorigin.tangotv.in/KABADDI24X7/SAMITAORIGIN/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "khl",
    "label": "Source 1 (720p)",
    "streamUrl": "http://31.148.48.15/KHL_TV/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "ktv-sport",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://kwtspta.cdn.mangomolo.com/sp/smil:sp.stream.smil/chunklist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3910,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "ktv-sport-plus",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://kwtsplta.cdn.mangomolo.com/spl/smil:spl.stream.smil/chunklist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "l1",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://45.4.1.201:8000/play/a1ai/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "l1-max",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://190.93.224.42/LIGA-1-MAX/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "lacrosse-tv",
    "label": "Source 1 (720p)",
    "streamUrl": "https://a-cdn.klowdtv.com/live2/lsn_720p/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "lazio-style-channel-hd",
    "label": "Source 1 (720p)",
    "streamUrl": "https://distribution.sportitalialive.it/origin/laziostyle_abr/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "loverseny-kozvetites",
    "label": "Source 1 (420p)",
    "streamUrl": "http://87.229.103.60:1935/liverelay/loverseny2.sdp/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "lrt-plius",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/353/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "m4-sport",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://88.212.7.14/live/uatlmvixrr/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "m-sports",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://cdn.rabta.stream/M-Sports/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "m-net-sport",
    "label": "Source 1 (720p)",
    "streamUrl": "http://ares.mnet.mk/hls/mnet-sport.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "madeinbo-tv",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://srvx1.selftv.video/dmchannel/live/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "maincast-cybersport",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/487/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 926,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "maincast-sport",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/490/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "match4",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://141.94.193.53/Match4_HD/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "match-arena",
    "label": "Source 1 (720p)",
    "streamUrl": "http://31.148.48.15/Match_Arena_HD/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "match-boets",
    "label": "Source 1 (576p)",
    "streamUrl": "http://stream.mcquack.net/112/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 338,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "match-igra",
    "label": "Source 1 (720p)",
    "streamUrl": "http://31.148.48.15/Match_Igra_HD/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "match-planeta",
    "label": "Source 1 (576p)",
    "streamUrl": "http://s1.merlive.am/matchplaneta/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 3742,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "match-premier",
    "label": "Source 1 (576p)",
    "streamUrl": "http://185.23.80.23:8080/MATCH_PREMIER/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "match-strana",
    "label": "Source 1 (720p)",
    "streamUrl": "http://31.148.48.15/Match_Strana/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "match-ultra",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://31.148.5.241/kanal_3/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 4915,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "max-sport-1",
    "label": "Source 1 (720p)",
    "streamUrl": "http://213.91.179.28:8000/play/a0as",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1682,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "max-sport-2",
    "label": "Source 1 (720p)",
    "streamUrl": "http://213.91.179.28:8000/play/a0at",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 693,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "max-sport-3",
    "label": "Source 1 (720p)",
    "streamUrl": "http://213.91.179.28:8000/play/a0ar",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1683,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "max-sport-4",
    "label": "Source 1",
    "streamUrl": "http://213.91.179.28:8000/play/a05n",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1687,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "megogo-sport",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://5.188.159.128:8070/megogo_sport/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 626,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "meridiano-tv",
    "label": "Source 1 (576p)",
    "streamUrl": "http://181.78.8.199:8000/play/a0fr/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 902,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "mlb",
    "label": "Source 1 (720p)",
    "streamUrl": "https://jmp2.uk/plu-5e66968a70f34c0007d050be.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1147,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "mma-tv",
    "label": "Source 1 (576p)",
    "streamUrl": "http://31.148.48.15/M1_Global/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "mma-tv-com",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://stream8.cinerama.uz/1226/tracks-v1a1/mono.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "mnb-sport",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://live.mnb.mn/hls/mnb_sport.stream.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 296,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "monster-jam",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://wurlspacemob.global.transmit.live/hls/6791101f0b2848c81efe74d7/v1/answermedia_monsterjam_1/vizio_us/latest/main/hls/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 275,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "monterrico-tv",
    "label": "Source 1",
    "streamUrl": "https://h.jcp.live.opencaster.com/play_src/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "more-than-sports-tv",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://mts1.iptv-playoutcenter.de/mts/mts-web/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1570,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "movistar-deportes",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://195.178.110.110/movistar/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "mrtv-sports",
    "label": "Source 1 (Not 24/7)",
    "streamUrl": "https://mrtvott.com/cache/MRTV-SPORT/master.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "multivision-sports",
    "label": "Source 1 (Not 24/7, 720p)",
    "streamUrl": "https://stream.digitalgt.com:3605/live/multivisionsportslive.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 930,
    "lastHttpStatus": 500,
    "lastError": "HTTP 500 Internal Server Error",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "n-sports",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://ogc-nsprt-tcl-roku-syndication.otteravision.com/ogc/nsprt/nsprt.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"ogc-nsprt-tcl-roku-syndication.otteravision.com\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "nautical-channel",
    "label": "Source 1 (720p)",
    "streamUrl": "https://a-cdn.klowdtv.com/live2/nautical_720p/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "nba-antenaplay",
    "label": "Source 1 (576p)",
    "streamUrl": "https://stream1.antenaplay.ro/promo/nba-meci/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "nba-tv",
    "label": "Source 1 (720p)",
    "streamUrl": "http://23.237.104.106:8080/USA_NBA/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "nbc-sports-now",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d4whmvwm0rdvi.cloudfront.net/10007/99993008/hls/master.m3u8?ads.xumo_channelId=99993008",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1956,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "nfl-channel",
    "label": "Source 1 (720p)",
    "streamUrl": "https://jmp2.uk/plu-5ced7d5df64be98e07ed47b6.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6503,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "nfl-network",
    "label": "Source 1 (576p)",
    "streamUrl": "https://tvsen6.aynaott.com/nfl/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "nhl-antenaplay",
    "label": "Source 1 (Not 24/7, 576p)",
    "streamUrl": "https://stream1.antenaplay.ro/promo/nhl-2911/chunklist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "nhl-network",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://nhl-firetv.amagi.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1225,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "okko-futbol",
    "label": "Source 1 (576p)",
    "streamUrl": "http://178.124.179.122:8080/Setanta1/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 667,
    "lastHttpStatus": 400,
    "lastError": "HTTP 400 Bad Request",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "okko-prajm-sport",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/493/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 1922,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "olympic-channel",
    "label": "Source 1 (Geo-blocked, 1080p)",
    "streamUrl": "https://ocshls-2-olympicchannel.akamaized.net/ocshls/OCTV_1.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 373,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "oman-sports-tv",
    "label": "Source 1 (Not 24/7, 1080p)",
    "streamUrl": "https://partneta.cdn.mgmlcdn.com/omsport/smil:omsport.stream.smil/chunklist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 415,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "one-2",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://r.il.cdn-redge.media/livehls/oil/freetv/live/one_2/live.livx/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 5381,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "one-golf",
    "label": "Source 1 (720p)",
    "streamUrl": "http://162.250.201.58:6211/pk/ONEGOLF/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "orf-sport",
    "label": "Source 1",
    "streamUrl": "https://test02.mdn.ors.at/orf/orfs/qxa/manifest.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 4565,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "ovacion-tv",
    "label": "Source 1 (Not 24/7, 720p)",
    "streamUrl": "http://cdn2.ujjina.com:1935/iptvovacion1/liveovacion1tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 2482,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "overtime",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d1a8aq6t30gkqj.cloudfront.net/v1/amc_overtime_1/samsungheadend_us/latest/main/hls/playlist_hd.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 208,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pac-12-insider",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://pac12-firetv.amagi.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1672,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pbr-ridepass",
    "label": "Source 1 (720p)",
    "streamUrl": "https://jmp2.uk/plu-60d39387706fe50007fda8e8.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3955,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "persiana-fight",
    "label": "Source 1",
    "streamUrl": "https://fighthls.persiana.live/hls/stream.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 4862,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pfl-mma",
    "label": "Source 1 (720p)",
    "streamUrl": "https://jmp2.uk/plu-64f6180130ab3300083d896b.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 3986,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pga-tour",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d11k1mnrgfposz.cloudfront.net/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 4785,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pickleball-tv",
    "label": "Source 1 (Geo-blocked, 1080p)",
    "streamUrl": "https://amg27547-amg27547c1-amgplt0022.playout.now3.amagi.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 1125,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "pk-sports",
    "label": "Source 1 (720p)",
    "streamUrl": "https://lbgo.bozztv.com/ssh101/ssh101/pksportshd/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"lbgo.bozztv.com\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "pluto-tv-competition",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-603fde9026ecbf0007752c2c.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1536,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-deportes",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-5dcde07af1c85b0009b18651.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 4875,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-e-sports",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-5ff3934600d4c7000733ff49.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 491,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-esportes",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-5f32d2db0af67400077f29c4.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 6391,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-fishing",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-619e1874e0d3a7000729a036.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 507,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-handboll-highlights",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-68dfa3e2cc3c6cd904052c41.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 948,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-snooker-900-united-states",
    "label": "Source 2 (720p)",
    "streamUrl": "https://jmp2.uk/plu-68ac56363efb41cd979a8005.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1017,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-snooker-900-sweden-dk",
    "label": "Source 1 (720p)",
    "streamUrl": "https://jmp2.uk/plu-68ac55bb3efb41cd979a65ec.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 1338,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "pluto-tv-sport-sweden-no",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-6357f33cb51d2d00077927c6.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 287,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "polsat-sport-fight",
    "label": "Source 1",
    "streamUrl": "http://92.114.85.87:8016/play/a00b/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 649,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "premier-sports-2",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://amg19223-amg19223c4-amgplt0351.playout.now3.amagi.tv/playlist/amg19223-amg19223c4-amgplt0351/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 31,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "premier-sports",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://amg19223-amg19223c3-amgplt0351.playout.now3.amagi.tv/playlist/amg19223-amg19223c3-amgplt0351/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 19,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "prima-sport-1",
    "label": "Source 1 (576p)",
    "streamUrl": "http://91.235.165.117:8001/play/a07x/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 622,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "prima-sport-1",
    "label": "Source 2",
    "streamUrl": "https://rundle.tv/proxy5.php?src=https%3A%2F%2Firon1.xn--x2rw19a.space%2Fpuk1%2Fusergenrx0cir27aq-got.htm",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 5757,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "prima-sport-2",
    "label": "Source 1 (576p)",
    "streamUrl": "http://91.235.165.117:8001/play/a07y/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 613,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "prima-sport-2",
    "label": "Source 2",
    "streamUrl": "https://rundle.tv/proxy5.php?src=https%3A%2F%2Firon1.xn--x2rw19a.space%2Fpuk2%2Fusergenrnd0clv03fyt-got.htm",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 5840,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "prima-sport-3",
    "label": "Source 2",
    "streamUrl": "https://rundle.tv/proxy5.php?src=https%3A%2F%2Firon1.xn--x2rw19a.space%2Fpuk3%2Fusergenrx4t0l8sybkr-got.htm",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 5898,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "prima-sport-4",
    "label": "Source 1 (576p)",
    "streamUrl": "http://91.235.165.117:8001/play/a080/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "prima-sport-4",
    "label": "Source 2",
    "streamUrl": "https://rundle.tv/proxy5.php?src=https%3A%2F%2Fpulse1.sanseny001.shop%2Fpuk4%2Fusergendx3j2x4tqrnd-got.htm",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "prima-sport-5-hd",
    "label": "Source 1",
    "streamUrl": "https://rundle.tv/proxy5.php?src=https%3A%2F%2Fpulse1.sanseny001.shop%2Fpuk5%2Fusergen0grnd8l2y6gw-got.htm",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "prima-sport-ppv-1",
    "label": "Source 1",
    "streamUrl": "https://rundle.tv/proxy5.php?src=https%3A%2F%2Fpulse1.sanseny001.shop%2Fpuki1%2Fusergendx6kal0r2bsm-got.htm",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "prima-sport-ppv-2",
    "label": "Source 1",
    "streamUrl": "https://rundle.tv/proxy5.php?src=https%3A%2F%2Fpulse1.sanseny001.shop%2Fpuki2%2Fusergendxpk2s6utg0l-got.htm",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "qazsport",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/72/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 335,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "racer-network",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://amg00378-mavtv-amg00378c2-samsung-au-1790.playouts.now.amagi.tv/playlist/amg00378-mavtvfast-motorsportsnetwork-samsungau/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 1774,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "racing-com",
    "label": "Source 1 (720p)",
    "streamUrl": "https://racingvic-i.akamaized.net/hls/live/598695/racingvic/index1500.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "radio-turrialba-tv-sports",
    "label": "Source 1 (Not 24/7, 720p)",
    "streamUrl": "https://live-stream.iblups.com/live/a5ae024a1bbc4a05a68debbc9d379db6bb6a6da3.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"live-stream.iblups.com\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "radio-tv-serie-a",
    "label": "Source 1",
    "streamUrl": "https://legaseriea-live-prd.cdn.netrw.it/out/v1/s-prd/ch-01-prd-s-v2/hls-ch-01-prd-s-hd/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "realitatea-sportiva",
    "label": "Source 1 (720p)",
    "streamUrl": "https://stream.realitatea.net/realitatea/sportiva_md/ts:playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "red-bull-tv-sd",
    "label": "Source 2 (1080p)",
    "streamUrl": "https://3ea22335.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWdiX1JlZEJ1bGxUVl9ITFM/playlist.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "rev-n-action",
    "label": "Source 1 (Geo-blocked, 720p)",
    "streamUrl": "https://freecast-lukentvlive.vgcdn.net/out/v1/a4f31f297fc5440f814bd2cffd77e689/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 272,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "rtsh-sport",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://178.33.11.6:8696/live/rtshsport/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "russian-extreme",
    "label": "Source 1 (576p)",
    "streamUrl": "http://31.148.48.15/Russkiy_Ekstrim/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "russian-extreme-ultra",
    "label": "Source 1 (1440p)",
    "streamUrl": "http://46.53.200.153:7777/play/test_krask1/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "s-sport-2",
    "label": "Source 1",
    "streamUrl": "https://bcovlive-a.akamaihd.net/29c60f23ea4840ba8726925a77fcfd0b/eu-central-1/6415845530001/profile_0/chunklist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "setanta-sports-1-eurasia",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/234/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "setanta-sports-2-eurasia",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/235/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "setanta-sports",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/313/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "setanta-sports-georgia",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://85.117.61.84/setanta2/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "setanta-sports-ukraine",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/390/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "shandong-tv-sports-channel",
    "label": "Source 1 (Geo-blocked, 1080p)",
    "streamUrl": "http://livealone302.iqilu.com/iqilu/typd.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sharjah-sports",
    "label": "Source 1 (Geo-blocked, 1080p)",
    "streamUrl": "https://svs.itworkscdn.net/smc4sportslive/smc4tv.smil/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "ski-tv",
    "label": "Source 1 (Not 24/7, 1080p)",
    "streamUrl": "https://d2xeo83q8fcni6.cloudfront.net/v1/master/9d062541f2ff39b5c0f48b743c6411d25f62fc25/SkiTV-SportsTribal/193.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"d2xeo83q8fcni6.cloudfront.net\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-racing-2",
    "label": "Source 1 (Geo-blocked, 720p)",
    "streamUrl": "https://skylivetab-new.akamaized.net/hls/live/2038781/sky2/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-sport-1",
    "label": "Source 1",
    "streamUrl": "http://37.49.224.5/stream/44/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-sport-2",
    "label": "Source 1",
    "streamUrl": "http://37.49.224.5/stream/45/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-sport-3",
    "label": "Source 1",
    "streamUrl": "http://37.49.224.5/stream/46/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-sport-4",
    "label": "Source 1",
    "streamUrl": "http://37.49.224.5/stream/51/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-sport-7",
    "label": "Source 1",
    "streamUrl": "http://37.49.224.5/stream/50/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 528,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-sport-8",
    "label": "Source 1",
    "streamUrl": "http://37.49.224.5/stream/70/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-sport-9",
    "label": "Source 1",
    "streamUrl": "http://37.49.224.5/stream/52/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 263,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-sport-f1-germany",
    "label": "Source 1",
    "streamUrl": "http://94.130.48.67:8042/stream/51/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 1631,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 FORBIDDEN",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-sport-f1-germany",
    "label": "Source 2",
    "streamUrl": "https://vuvuu-geil-m3u8.yaskar661.workers.dev/?url=https%3A%2F%2Fvavoo.to%2Fvavoo-iptv%2Fplay%2F22890389722acc4573933d",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 52,
    "lastHttpStatus": 429,
    "lastError": "HTTP 429 Too Many Requests",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-sport-golf",
    "label": "Source 1",
    "streamUrl": "http://94.130.48.67:8042/stream/56/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-sport-mix",
    "label": "Source 1",
    "streamUrl": "http://94.130.48.67:8042/stream/53/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-sport-news",
    "label": "Source 1",
    "streamUrl": "http://94.130.48.67:8042/stream/49/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 1635,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 FORBIDDEN",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-sport-select",
    "label": "Source 1",
    "streamUrl": "http://37.49.224.5/stream/53/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 263,
    "lastHttpStatus": 404,
    "lastError": "HTTP 404 Not Found",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-sport-tennis",
    "label": "Source 1",
    "streamUrl": "http://94.130.48.67:8042/stream/55/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 320,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 FORBIDDEN",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sky-sport-top-event",
    "label": "Source 1",
    "streamUrl": "http://94.130.48.67:8042/stream/50/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sos-kanal-plus",
    "label": "Source 1 (720p)",
    "streamUrl": "https://53be5ef2d13aa.streamlock.net/soskanalplus/soskanalplus.stream/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport1-czech-republic",
    "label": "Source 5 (540p)",
    "streamUrl": "https://r.eu.cdn-redge.media/livehls/oeu/mt/live/sport1/live.livx/playlist.m3u8",
    "priority": 5,
    "dynamicPriority": 5,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport1-czech-republic",
    "label": "Source 6 (576p)",
    "streamUrl": "http://stream.mcquack.net/391/index.m3u8",
    "priority": 6,
    "dynamicPriority": 6,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport-1-baltic",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/461/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport2",
    "label": "Source 3",
    "streamUrl": "http://88.212.7.14/live/sport2_hun/index.m3u8",
    "priority": 3,
    "dynamicPriority": 3,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport2",
    "label": "Source 4",
    "streamUrl": "http://rpprod.hbbtv.cdn.cra.cz:8080/hbbTV/cme-sk-sport2-sk/live_fullhd",
    "priority": 4,
    "dynamicPriority": 4,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport2",
    "label": "Source 5 (1080p)",
    "streamUrl": "http://stream.mcquack.net/392/index.m3u8",
    "priority": 5,
    "dynamicPriority": 5,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport-3",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/393/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport-4",
    "label": "Source 1 (576p)",
    "streamUrl": "http://stream.mcquack.net/394/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport-5",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/212/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 919,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport-slovakia",
    "label": "Source 2 (Not 24/7, 480p)",
    "streamUrl": "https://st2.mediabay.tv/KG_KTRK-Sport/index.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport-slovakia",
    "label": "Source 3 (1080p)",
    "streamUrl": "https://stream8.cinerama.uz/1004/tracks-v1a1/mono.m3u8",
    "priority": 3,
    "dynamicPriority": 3,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport-total-fm",
    "label": "Source 1 (576i)",
    "streamUrl": "https://livesptfm.com/SPTFM/Live/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport-tv1",
    "label": "Source 1",
    "streamUrl": "http://znty.dyndns.org:5010/hls/stv1.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport-tv2",
    "label": "Source 1",
    "streamUrl": "http://znty.dyndns.org:5010/hls/stv2.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport-tv5",
    "label": "Source 1",
    "streamUrl": "http://znty.dyndns.org:5010/hls/stv5.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport-tv6",
    "label": "Source 1",
    "streamUrl": "http://zntx.dyndns.org:8085/hls/stv6.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport-tv7",
    "label": "Source 1",
    "streamUrl": "http://zntx.dyndns.org:8085/hls/stv7.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport-tv",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://178.124.179.122:8080/SportTV/mpegts",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport-tv",
    "label": "Source 2",
    "streamUrl": "http://znty.dyndns.org:5010/hls/sportv+.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sport-qazaqstan",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://fs.uplink.kz/sport+/mono.m3u8?token=onlinetv",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sportitalia-24",
    "label": "Source 1 (Geo-blocked, 720p)",
    "streamUrl": "https://di-yx2saj20.vo.lswcdn.net/sportitalia/smil:silive24.smil/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 262,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sportitalia",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://edge-001.streamup.eu/sportitalia/sihd_abr/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sportitalia-motori",
    "label": "Source 1 (Geo-blocked, 720p)",
    "streamUrl": "https://di-yx2saj20.vo.lswcdn.net/sportitalia/smil:simotori.smil/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sportitalia-solocalcio",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://distribution.sportitalialive.it/sportitalia/sisolocalcio_abr/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sportivnyy",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://live-3.otcnet.ru/sportivny/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sportsmax-news",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://181.79.86.130:8000/play/a081/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sportv-2",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://195.178.110.110/sportv2/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 3531,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sportv-3",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://195.178.110.110/sportv3/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sporty-tv",
    "label": "Source 1",
    "streamUrl": "https://dash2.antik.sk/live/sporty_tv/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "sqala-tv",
    "label": "Source 1 (720p)",
    "streamUrl": "https://live-evg8.tv360.bitel.com.pe/bitel/studiotvhuanta/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 933,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "stadium",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://wurl120sports.global.transmit.live/hls/6865b0ce3b41686108809e5a/v1/stadium_gracenote/vizio_us/latest/main/hls/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "start-triumf",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://bl.webcaster.pro/media/playlist/free_fe8dc1b768a84b8b0333db826471f17e_hd/33_85479982/1080p/8666c3e935faf6ef47ffd601e8e48868/4821408969.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "strongman",
    "label": "Source 1 (720p)",
    "streamUrl": "https://rightsboosterltd-scl-2-eu.rakuten.wurl.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 4567,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "strongman-uk",
    "label": "Source 1 (720p)",
    "streamUrl": "https://rightsboosterltd-scl-1-eu.rakuten.wurl.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "strongman-champions-league",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://rightsboosterltd-scl-1-us.xumo.wurl.tv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "supertennis",
    "label": "Source 1",
    "streamUrl": "http://57.128.225.206/stream/7/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "suspilne-sport",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://stream.mcquack.net/444/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "swerve-combat",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://linear-253.frequency.stream/mt/roku/253/hls/master/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "swerve-sports",
    "label": "Source 1 (720p)",
    "streamUrl": "https://a-cdn.klowdtv.com/live3/swervewomenssports_720p/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "talent-tv",
    "label": "Source 1 (720p)",
    "streamUrl": "http://live.talenttv.lk:8080/hls/x8kd5n3tm8e8lsv/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "talksport",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://af7a8b4e.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/TEctZ2JfdGFsa1NQT1JUX0hMUw/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tap-sports",
    "label": "Source 1 (Geo-blocked, 1080p)",
    "streamUrl": "https://amg19223-amg19223c2-amgplt0351.playout.now3.amagi.tv/playlist/amg19223-amg19223c2-amgplt0351/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tdm-sports",
    "label": "Source 1 (720p)",
    "streamUrl": "https://live3.tdm.com.mo/ch4/sport_ch4.live/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "teledeporte",
    "label": "Source 1 (Geo-blocked, 720p)",
    "streamUrl": "https://rtvelivestream.rtve.es/rtvesec/tdp/tdp_main.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tennis-channel-2",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://mumbai-edge.smartplaytv.in/Tennis2/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tennis-channel",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://cdn-ue1-prod.tsv2.amagi.tv/linear/amg01444-tennischannelth-tennischannelnl-samsungnl/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tennis-channel-2",
    "label": "Source 2 (720p)",
    "streamUrl": "https://jmp2.uk/plu-681109b688b9d85d0938c6ba.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "the-cycling-channel",
    "label": "Source 1",
    "streamUrl": "https://cyclingtv.playout.vju.tv/cyclingtv/main.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"cyclingtv.playout.vju.tv\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tigo-sports-bolivia",
    "label": "Source 1 (Geo-blocked, 720p)",
    "streamUrl": "https://dipdxjic51jcl.cloudfront.net/out/v1/81f769d780694be488d85811331c8a4f/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tigo-sports-bolivia",
    "label": "Source 2 (1080p)",
    "streamUrl": "http://45.167.2.101:8000/play/a0pp/index.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 3256,
    "lastHttpStatus": null,
    "lastError": "fetch failed",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tigo-sports-bolivia",
    "label": "Source 3 (1080p)",
    "streamUrl": "http://168.196.127.137:6001/play/a0ay/index.m3u8",
    "priority": 3,
    "dynamicPriority": 3,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tigo-sports-bolivia",
    "label": "Source 4 (1280p)",
    "streamUrl": "https://stmv7.voxtvhd.com.br/xxvideo/xxvideo/playlist.m3u8",
    "priority": 4,
    "dynamicPriority": 4,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tjk-tv-2",
    "label": "Source 1 (Not 24/7, 1080p)",
    "streamUrl": "https://tjktv-live.tjk.org/tjktv2/tjktv2.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tjk-tv",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://tjktv-live.tjk.org/tjktv.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tour-spot-tv",
    "label": "Source 1 (Not 24/7, 1280p)",
    "streamUrl": "https://fox.hostlagarto.com:8081/toursporttv/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tr-sport",
    "label": "Source 1 (480p)",
    "streamUrl": "https://livetr.teleromagna.it/mia/live/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "trace-sport-stars",
    "label": "Source 2",
    "streamUrl": "https://channels.trace.plus/Traceprod/TRACE_SPORT_STARS_sd/index.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 69,
    "lastHttpStatus": 200,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "trt-spor",
    "label": "Source 1 (720p)",
    "streamUrl": "https://corestream.siteyaptim.live/trt-spor/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": "Unable to resolve source hostname \"corestream.siteyaptim.live\".",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "trt-spor-yildiz",
    "label": "Source 1 (Geo-blocked, 1440p)",
    "streamUrl": "https://trt.daioncdn.net/trtspor-yildiz/master.m3u8?app=web&platform=trtspor",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tsn4",
    "label": "Source 1 (720p)",
    "streamUrl": "http://109.104.153.220/TSN-4/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tsn-the-ocho",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d3pnbvng3bx2nj.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-rds8g35qfqrnv/TSN_The_Ocho.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "turf-movil",
    "label": "Source 1 (720p)",
    "streamUrl": "https://tvturf4.janus.cl/playlist/stream.m3u8?d=w&id=",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "turkmenistan-sport",
    "label": "Source 1 (Not 24/7, 406p)",
    "streamUrl": "https://alpha.tv.online.tm/hls/ch004.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tv-cuatro-4-3",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://5ca3e84a76d30.streamlock.net/tv43gto/tv43gto.smil/.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tvmatic-fight",
    "label": "Source 1 (720p)",
    "streamUrl": "http://cdn.tvmatic.net/fight.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tvr-sport",
    "label": "Source 1 (1440p)",
    "streamUrl": "https://tvr-sport.lg.mncdn.com/tvrsport/smil:tvrsport.smil/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tvri-sport",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://202.150.172.59/TVRISport/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 3036,
    "lastHttpStatus": 403,
    "lastError": "HTTP 403 Forbidden",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tvs-bowling-network",
    "label": "Source 1 (720p)",
    "streamUrl": "https://rpn.bozztv.com/gusa/gusa-tvsbowling/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tvs-boxing",
    "label": "Source 1 (360p)",
    "streamUrl": "https://rpn.bozztv.com/gusa/gusa-tvsboxing/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tvs-classic-sports",
    "label": "Source 1 (360p)",
    "streamUrl": "https://rpn.bozztv.com/gusa/gusa-tvs/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tvs-sports",
    "label": "Source 1 (Not 24/7, 720p)",
    "streamUrl": "https://rpn.bozztv.com/gusa/gusa-tvssports/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tvs-sports-bureau",
    "label": "Source 1 (720p)",
    "streamUrl": "https://rpn.bozztv.com/gusa/gusa-tvssportsbureau/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tvs-turbo",
    "label": "Source 1 (360p)",
    "streamUrl": "https://rpn.bozztv.com/gusa/gusa-tvsturbo/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "tvs-women-sports",
    "label": "Source 1 (720p)",
    "streamUrl": "https://rpn.bozztv.com/gusa/gusa-tvswsn/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "unbeaten",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d1t5afz6qed3xk.cloudfront.net/Unbeaten.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "upl-tv",
    "label": "Source 1",
    "streamUrl": "http://dtv.vol.net.ua/UPL-TV/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "usa-network",
    "label": "Source 1 (720p)",
    "streamUrl": "http://200.32.231.178/USA_NETWORK/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "varzesh-tv",
    "label": "Source 1 (1082p)",
    "streamUrl": "https://ncdn.telewebion.ir/varzesh/live/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "viju-sport",
    "label": "Source 2 (1080p)",
    "streamUrl": "http://46.53.200.153:7777/play/a01l/index.m3u8",
    "priority": 2,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "vinh-long-tv-4",
    "label": "Source 1 (720p)",
    "streamUrl": "https://dethich.pw/thvl4/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "vital-drive",
    "label": "Source 1",
    "streamUrl": "https://autopilot.catcast.tv/content/37909/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "volleyball",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://fonbet.mediacdn.ru/live/volleyball/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "voyo-events",
    "label": "Source 1 (Not 24/7, 576i)",
    "streamUrl": "http://rpprod.hbbtv.cdn.cra.cz:8080/hbbTV/cme-ro-protv-plus5/live_fullhd?offsetSeconds=0",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "vtv6",
    "label": "Source 1 (720p)",
    "streamUrl": "https://dethich.pw/vtv6/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "wapa-tv-4-2",
    "label": "Source 1 (Not 24/7, 720p)",
    "streamUrl": "https://wapa.hostless.app/WAPA-TV-4-2.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "willow-hd-tv",
    "label": "Source 3 (720p)",
    "streamUrl": "http://tvsen5.aynascope.net/willowhd/index.m3u8",
    "priority": 3,
    "dynamicPriority": 2,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "willow-sports",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d36r8jifhgsk5j.cloudfront.net/Willow_TV.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "win-sports",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://138.121.15.230:9002/WIN-SPORT/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6502,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "win-futbol",
    "label": "Source 1 (1080p)",
    "streamUrl": "http://181.78.12.119:16123/play/ch19/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6500,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "world-poker-tour",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://d2e00kr7m9coe4.cloudfront.net/scheduler/scheduleMaster/406.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "world-poker-tour-germany",
    "label": "Source 1",
    "streamUrl": "https://jmp2.uk/plu-5ad9b7aae738977e2c312132.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "world-poker-tour-uk",
    "label": "Source 1 (1080p)",
    "streamUrl": "https://amg00477-samsungelectron-worldpokertour-samsunguk-81igb.amagi.tv/playlist/amg00477-samsungelectron-worldpokertour-samsunguk/playlist.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": 6501,
    "lastHttpStatus": null,
    "lastError": "Request timed out after 6500ms",
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "yes",
    "label": "Source 1",
    "streamUrl": "https://customer-ujex1meek7koqd9x.cloudflarestream.com/4f0b316cdb0fbb7f8ca93860ed11d38b/manifest/video.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "healthy",
    "healthScore": 92,
    "responseTimeMs": 2041,
    "lastHttpStatus": 204,
    "lastError": null,
    "videoOk": true,
    "audioOk": true
  },
  {
    "channelSlug": "btv-national",
    "label": "Source 1",
    "streamUrl": "https://owrcovcrpy.gpcdn.net/bpk-tv/1709/output/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": null,
    "videoOk": false,
    "audioOk": false
  },
  {
    "channelSlug": "somoy-news-tv",
    "label": "Source 1",
    "streamUrl": "https://owrcovcrpy.gpcdn.net/bpk-tv/1702/output/index.m3u8",
    "priority": 1,
    "dynamicPriority": 1,
    "healthStatus": "unknown",
    "healthScore": 72,
    "responseTimeMs": null,
    "lastHttpStatus": null,
    "lastError": null,
    "videoOk": false,
    "audioOk": false
  }
];

export async function syncExpandedBanglaSportsM3uOnce(): Promise<void> {
  const existingSettings = await db.select().from(systemSettings);
  const marker = existingSettings.find((s) => s.key === MARKER_KEY);
  if (marker?.value === 'true') return;

  const existingCats = await db.select().from(channelCategories);
  const catIdBySlug = new Map(existingCats.map((c) => [c.slug, c.id]));

  for (const catDef of SEED_CATEGORIES) {
    const foundId = catIdBySlug.get(catDef.slug);
    if (foundId) {
      await db
        .update(channelCategories)
        .set({ isActive: true, language: catDef.language, categoryType: catDef.categoryType })
        .where(eq(channelCategories.id, foundId));
    } else {
      const [inserted] = await db
        .insert(channelCategories)
        .values({
          name: catDef.name,
          slug: catDef.slug,
          description: catDef.description,
          language: catDef.language,
          categoryType: catDef.categoryType,
          sortOrder: catDef.sortOrder,
          isActive: true,
        })
        .returning();
      catIdBySlug.set(catDef.slug, inserted.id);
    }
  }

  const allChannels = await db.select().from(channels);
  const chBySlug = new Map(allChannels.map((c) => [c.slug, c]));
  const existingAssigns = await db.select().from(channelCategoryAssignments);
  const assignSet = new Set(existingAssigns.map((a) => `${a.channelId}:${a.categoryId}`));
  const existingStreams = await db.select().from(channelStreams);
  const streamUrlsByCh = new Map<number, Set<string>>();
  for (const st of existingStreams) {
    const set = streamUrlsByCh.get(st.channelId) || new Set<string>();
    set.add(st.streamUrl);
    streamUrlsByCh.set(st.channelId, set);
  }

  async function linkCategories(chId: number, catSlugs: string[]) {
    for (const slug of catSlugs) {
      const catId = catIdBySlug.get(slug);
      if (!catId) continue;
      const key = `${chId}:${catId}`;
      if (!assignSet.has(key)) {
        await db.insert(channelCategoryAssignments).values({ channelId: chId, categoryId: catId }).onConflictDoNothing();
        assignSet.add(key);
      }
    }
  }

  for (const link of SEED_EXISTING_LINKS) {
    const ch = chBySlug.get(link.slug);
    if (!ch) continue;
    if (link.language === 'Bangla' && ch.language !== 'Bangla') {
      await db.update(channels).set({ language: 'Bangla' }).where(eq(channels.id, ch.id));
    }
    await linkCategories(ch.id, link.categories);
  }

  for (const chDef of SEED_NEW_CHANNELS) {
    let target = chBySlug.get(chDef.slug);
    if (!target) {
      const [inserted] = await db
        .insert(channels)
        .values({
          name: chDef.name,
          slug: chDef.slug,
          channelNumber: chDef.channelNumber,
          logoUrl: chDef.logoUrl || '/assets/channel-logos/vexora-live.png',
          description: chDef.description || '',
          country: chDef.country || 'Global',
          language: chDef.language || 'English',
          isFeatured: Boolean(chDef.isFeatured),
          isPublished: true,
          showOnHomepage: true,
          showOnLiveTv: true,
          sortOrder: chDef.sortOrder,
          placements: chDef.placements || ['homepage_live'],
          currentHealthStatus: chDef.currentHealthStatus || 'unknown',
          autoFailoverEnabled: true,
          lastCheckedAt: new Date(),
        })
        .returning();
      target = inserted;
      chBySlug.set(inserted.slug, inserted);
      streamUrlsByCh.set(inserted.id, new Set());
      await db
        .insert(channelPlacements)
        .values({
          channelId: inserted.id,
          placementKey: (chDef.placements || []).includes('sports_bar') ? 'sports_bar' : 'homepage_live',
          sortOrder: chDef.sortOrder,
        })
        .onConflictDoNothing();
    }
    await linkCategories(target.id, chDef.categories);
  }

  for (const stDef of SEED_NEW_STREAMS) {
    const ch = chBySlug.get(stDef.channelSlug);
    if (!ch) continue;
    const urls = streamUrlsByCh.get(ch.id) || new Set<string>();
    if (urls.has(stDef.streamUrl)) continue;
    const [insertedStream] = await db
      .insert(channelStreams)
      .values({
        channelId: ch.id,
        label: stDef.label,
        streamUrl: stDef.streamUrl,
        priority: stDef.priority,
        configuredOrder: stDef.priority,
        manualPriority: stDef.priority,
        dynamicPriority: stDef.dynamicPriority || stDef.priority,
        isActive: true,
        healthStatus: stDef.healthStatus,
        healthScore: stDef.healthScore,
        responseTimeMs: stDef.responseTimeMs,
        lastHttpStatus: stDef.lastHttpStatus,
        lastError: stDef.lastError,
        videoOk: stDef.videoOk,
        audioOk: stDef.audioOk,
        lastCheckedAt: new Date(),
      })
      .returning();
    urls.add(stDef.streamUrl);
    streamUrlsByCh.set(ch.id, urls);
    if (!ch.activeStreamId) {
      await db
        .update(channels)
        .set({ activeStreamId: insertedStream.id, currentHealthStatus: stDef.healthStatus })
        .where(eq(channels.id, ch.id));
      ch.activeStreamId = insertedStream.id;
    }
  }

  await db
    .insert(systemSettings)
    .values({
      key: MARKER_KEY,
      value: 'true',
      category: 'system',
      description: 'Expanded Bangla channels and full M3U import',
    })
    .onConflictDoUpdate({
      target: systemSettings.key,
      set: { value: 'true', updatedAt: new Date() },
    });
}
