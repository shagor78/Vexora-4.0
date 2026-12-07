export interface WebSeriesEpisodeSeed {
  episodeNumber: number;
  title: string;
  hlsUrl: string;
}

export interface WebSeriesSeasonSeed {
  seasonNumber: number;
  title: string;
  episodes: WebSeriesEpisodeSeed[];
}

export interface WebSeriesSeed {
  title: string;
  mediaSlug: string;
  releaseYear: number;
  language: string;
  hlsUrl: string;
  seasons: WebSeriesSeasonSeed[];
}

export const WEB_SERIES_CATALOG: WebSeriesSeed[] = [
  {
    "title": "Ab Hoga Hisaab",
    "mediaSlug": "ab-hoga-hisaab",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Ab_Hoga_Hisaab_S01/Ab_Hoga_Hisaab_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Ab Hoga Hisaab S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Ab_Hoga_Hisaab_S01/Ab_Hoga_Hisaab_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Ab Hoga Hisaab S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Ab_Hoga_Hisaab_S01/Ab_Hoga_Hisaab_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Ab Hoga Hisaab S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Ab_Hoga_Hisaab_S01/Ab_Hoga_Hisaab_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Ab Hoga Hisaab S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Ab_Hoga_Hisaab_S01/Ab_Hoga_Hisaab_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Ab Hoga Hisaab S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Ab_Hoga_Hisaab_S01/Ab_Hoga_Hisaab_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Ab Hoga Hisaab S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Ab_Hoga_Hisaab_S01/Ab_Hoga_Hisaab_S01E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Ab Hoga Hisaab S01E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Ab_Hoga_Hisaab_S01/Ab_Hoga_Hisaab_S01E07.mp4/index.m3u8"
          },
          {
            "episodeNumber": 8,
            "title": "Ab Hoga Hisaab S01E08",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Ab_Hoga_Hisaab_S01/Ab_Hoga_Hisaab_S01E08.mp4/index.m3u8"
          },
          {
            "episodeNumber": 9,
            "title": "Ab Hoga Hisaab S01E09",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Ab_Hoga_Hisaab_S01/Ab_Hoga_Hisaab_S01E09.mp4/index.m3u8"
          },
          {
            "episodeNumber": 10,
            "title": "Ab Hoga Hisaab S01E10",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Ab_Hoga_Hisaab_S01/Ab_Hoga_Hisaab_S01E10.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Adarsh Baal Vidyalaya",
    "mediaSlug": "adarsh-baal-vidyalaya",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Adarsh_Baal_Vidyalaya/Adarsh_Baal_Vidyalaya_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Adarsh Baal Vidyalaya S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Adarsh_Baal_Vidyalaya/Adarsh_Baal_Vidyalaya_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Adarsh Baal Vidyalaya S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Adarsh_Baal_Vidyalaya/Adarsh_Baal_Vidyalaya_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Adarsh Baal Vidyalaya S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Adarsh_Baal_Vidyalaya/Adarsh_Baal_Vidyalaya_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Adarsh Baal Vidyalaya S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Adarsh_Baal_Vidyalaya/Adarsh_Baal_Vidyalaya_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Adarsh Baal Vidyalaya S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Adarsh_Baal_Vidyalaya/Adarsh_Baal_Vidyalaya_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Adarsh Baal Vidyalaya S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Adarsh_Baal_Vidyalaya/Adarsh_Baal_Vidyalaya_S01E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Adarsh Baal Vidyalaya S01E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Adarsh_Baal_Vidyalaya/Adarsh_Baal_Vidyalaya_S01E07.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Brown",
    "mediaSlug": "brown",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Brown/Brown_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Brown S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Brown/Brown_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Brown S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Brown/Brown_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Brown S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Brown/Brown_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Brown S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Brown/Brown_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Brown S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Brown/Brown_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Brown S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Brown/Brown_S01E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Brown S01E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Brown/Brown_S01E07.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Exam",
    "mediaSlug": "exam",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Exam/Exam_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Exam S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Exam/Exam_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Exam S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Exam/Exam_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Exam S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Exam/Exam_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Exam S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Exam/Exam_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Exam S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Exam/Exam_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Exam S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Exam/Exam_S01E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Exam S01E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Exam/Exam_S01E07.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Glory",
    "mediaSlug": "glory",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Glory/Glory_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Glory S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Glory/Glory_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Glory S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Glory/Glory_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Glory S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Glory/Glory_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Glory S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Glory/Glory_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Glory S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Glory/Glory_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Glory S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Glory/Glory_S01E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Glory S01E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Glory/Glory_S01E07.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Hathras 16 Days",
    "mediaSlug": "hathras-16-days",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Hathras_16_Days/Hathras_16_Days_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Hathras 16 Days S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Hathras_16_Days/Hathras_16_Days_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Hathras 16 Days S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Hathras_16_Days/Hathras_16_Days_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Hathras 16 Days S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Hathras_16_Days/Hathras_16_Days_S01E03.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Inspector Avinash",
    "mediaSlug": "inspector-avinash",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Inspector_Avinash/Inspector_Avinash_S02E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 2,
        "title": "Season 02",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Inspector Avinash S02E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Inspector_Avinash/Inspector_Avinash_S02E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Inspector Avinash S02E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Inspector_Avinash/Inspector_Avinash_S02E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Inspector Avinash S02E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Inspector_Avinash/Inspector_Avinash_S02E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Inspector Avinash S02E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Inspector_Avinash/Inspector_Avinash_S02E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Inspector Avinash S02E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Inspector_Avinash/Inspector_Avinash_S02E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Inspector Avinash S02E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Inspector_Avinash/Inspector_Avinash_S02E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Inspector Avinash S02E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Inspector_Avinash/Inspector_Avinash_S02E07.mp4/index.m3u8"
          },
          {
            "episodeNumber": 8,
            "title": "Inspector Avinash S02E08",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Inspector_Avinash/Inspector_Avinash_S02E08.mp4/index.m3u8"
          },
          {
            "episodeNumber": 9,
            "title": "Inspector Avinash S02E09",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Inspector_Avinash/Inspector_Avinash_S02E09.mp4/index.m3u8"
          },
          {
            "episodeNumber": 10,
            "title": "Inspector Avinash S02E10",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Inspector_Avinash/Inspector_Avinash_S02E10.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Kaptaan",
    "mediaSlug": "kaptaan",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kaptaan/Kaptaan_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Kaptaan S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kaptaan/Kaptaan_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Kaptaan S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kaptaan/Kaptaan_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Kaptaan S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kaptaan/Kaptaan_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Kaptaan S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kaptaan/Kaptaan_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Kaptaan S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kaptaan/Kaptaan_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Kaptaan S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kaptaan/Kaptaan_S01E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Kaptaan S01E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kaptaan/Kaptaan_S01E07.mp4/index.m3u8"
          },
          {
            "episodeNumber": 8,
            "title": "Kaptaan S01E08",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kaptaan/Kaptaan_S01E08.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Kasaragod Embassy",
    "mediaSlug": "kasaragod-embassy",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kasaragod_Embassy/Kasaragod_Embassy_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Kasaragod Embassy S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kasaragod_Embassy/Kasaragod_Embassy_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Kasaragod Embassy S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kasaragod_Embassy/Kasaragod_Embassy_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Kasaragod Embassy S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kasaragod_Embassy/Kasaragod_Embassy_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Kasaragod Embassy S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kasaragod_Embassy/Kasaragod_Embassy_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Kasaragod Embassy S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kasaragod_Embassy/Kasaragod_Embassy_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Kasaragod Embassy S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kasaragod_Embassy/Kasaragod_Embassy_S01E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Kasaragod Embassy S01E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Kasaragod_Embassy/Kasaragod_Embassy_S01E07.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Lingam",
    "mediaSlug": "lingam",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Lingam/Lingam_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Lingam S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Lingam/Lingam_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Lingam S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Lingam/Lingam_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Lingam S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Lingam/Lingam_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Lingam S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Lingam/Lingam_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Lingam S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Lingam/Lingam_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Lingam S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Lingam/Lingam_S01E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Lingam S01E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Lingam/Lingam_S01E07.mp4/index.m3u8"
          },
          {
            "episodeNumber": 8,
            "title": "Lingam S01E08",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Lingam/Lingam_S01E08.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Maa Ka Sum",
    "mediaSlug": "maa-ka-sum",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maa_Ka_Sum/Ma_Ka_Sum_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Maa Ka Sum S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maa_Ka_Sum/Ma_Ka_Sum_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Maa Ka Sum S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maa_Ka_Sum/Ma_Ka_Sum_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Maa Ka Sum S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maa_Ka_Sum/Ma_Ka_Sum_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Maa Ka Sum S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maa_Ka_Sum/Ma_Ka_Sum_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Maa Ka Sum S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maa_Ka_Sum/Ma_Ka_Sum_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Maa Ka Sum S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maa_Ka_Sum/Ma_Ka_Sum_S01E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Maa Ka Sum S01E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maa_Ka_Sum/Ma_Ka_Sum_S01E07.mp4/index.m3u8"
          },
          {
            "episodeNumber": 8,
            "title": "Maa Ka Sum S01E08",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maa_Ka_Sum/Ma_Ka_Sum_S01E08.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Maamla Legal Hai",
    "mediaSlug": "maamla-legal-hai",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maamla_Legal_Hai/Maamla_Legal_Hai_S02E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 2,
        "title": "Season 02",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Maamla Legal Hai S02E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maamla_Legal_Hai/Maamla_Legal_Hai_S02E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Maamla Legal Hai S02E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maamla_Legal_Hai/Maamla_Legal_Hai_S02E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Maamla Legal Hai S02E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maamla_Legal_Hai/Maamla_Legal_Hai_S02E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Maamla Legal Hai S02E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maamla_Legal_Hai/Maamla_Legal_Hai_S02E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Maamla Legal Hai S02E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maamla_Legal_Hai/Maamla_Legal_Hai_S02E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Maamla Legal Hai S02E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maamla_Legal_Hai/Maamla_Legal_Hai_S02E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Maamla Legal Hai S02E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maamla_Legal_Hai/Maamla_Legal_Hai_S02E07.mp4/index.m3u8"
          },
          {
            "episodeNumber": 8,
            "title": "Maamla Legal Hai S02E08",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Maamla_Legal_Hai/Maamla_Legal_Hai_S02E08.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Matka King",
    "mediaSlug": "matka-king",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Matka_King/Matka_King_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Matka King S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Matka_King/Matka_King_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Matka King S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Matka_King/Matka_King_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Matka King S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Matka_King/Matka_King_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Matka King S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Matka_King/Matka_King_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Matka King S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Matka_King/Matka_King_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Matka King S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Matka_King/Matka_King_S01E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Matka King S01E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Matka_King/Matka_King_S01E07.mp4/index.m3u8"
          },
          {
            "episodeNumber": 8,
            "title": "Matka King S01E08",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Matka_King/Matka_King_S01E08.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Musafir Cafe",
    "mediaSlug": "musafir-cafe",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Musafir_Cafe/Musafir_Cafe_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Musafir Cafe S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Musafir_Cafe/Musafir_Cafe_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Musafir Cafe S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Musafir_Cafe/Musafir_Cafe_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Musafir Cafe S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Musafir_Cafe/Musafir_Cafe_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Musafir Cafe S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Musafir_Cafe/Musafir_Cafe_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Musafir Cafe S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Musafir_Cafe/Musafir_Cafe_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Musafir Cafe S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Musafir_Cafe/Musafir_Cafe_S01E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Musafir Cafe S01E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Musafir_Cafe/Musafir_Cafe_S01E07.mp4/index.m3u8"
          },
          {
            "episodeNumber": 8,
            "title": "Musafir Cafe S01E08",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Musafir_Cafe/Musafir_Cafe_S01E08.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Muthassi",
    "mediaSlug": "muthassi",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/muthassi/Muthassi_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Muthassi S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/muthassi/Muthassi_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Muthassi S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/muthassi/Muthassi_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Muthassi S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/muthassi/Muthassi_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Muthassi S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/muthassi/Muthassi_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Muthassi S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/muthassi/Muthassi_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Muthassi S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/muthassi/Muthassi_S01E06.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Muthu Alias Kaattaan",
    "mediaSlug": "muthu-alias-kaattaan",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Muthu_alias_kaattaan/Muthu_Alias_Kaattaan_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Muthu Alias Kaattaan S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Muthu_alias_kaattaan/Muthu_Alias_Kaattaan_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Muthu Alias Kaattaan S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Muthu_alias_kaattaan/Muthu_Alias_Kaattaan_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Muthu Alias Kaattaan S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Muthu_alias_kaattaan/Muthu_Alias_Kaattaan_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Muthu Alias Kaattaan S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Muthu_alias_kaattaan/Muthu_Alias_Kaattaan_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Muthu Alias Kaattaan S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Muthu_alias_kaattaan/Muthu_Alias_Kaattaan_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Muthu Alias Kaattaan S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Muthu_alias_kaattaan/Muthu_Alias_Kaattaan_S01E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Muthu Alias Kaattaan S01E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Muthu_alias_kaattaan/Muthu_Alias_Kaattaan_S01E07.mp4/index.m3u8"
          },
          {
            "episodeNumber": 8,
            "title": "Muthu Alias Kaattaan S01E08",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Muthu_alias_kaattaan/Muthu_Alias_Kaattaan_S01E08.mp4/index.m3u8"
          },
          {
            "episodeNumber": 9,
            "title": "Muthu Alias Kaattaan S01E09",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Muthu_alias_kaattaan/Muthu_Alias_Kaattaan_S01E09.mp4/index.m3u8"
          },
          {
            "episodeNumber": 10,
            "title": "Muthu Alias Kaattaan S01E10",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Muthu_alias_kaattaan/Muthu_Alias_Kaattaan_S01E10.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Operation Safed Sagar",
    "mediaSlug": "operation-safed-sagar",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Operation_Safed_Sagar/Operation_Safed_Sagar_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Operation Safed Sagar S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Operation_Safed_Sagar/Operation_Safed_Sagar_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Operation Safed Sagar S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Operation_Safed_Sagar/Operation_Safed_Sagar_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Operation Safed Sagar S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Operation_Safed_Sagar/Operation_Safed_Sagar_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Operation Safed Sagar S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Operation_Safed_Sagar/Operation_Safed_Sagar_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Operation Safed Sagar S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Operation_Safed_Sagar/Operation_Safed_Sagar_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Operation Safed Sagar S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Operation_Safed_Sagar/Operation_Safed_Sagar_S01E06.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Perfect Family",
    "mediaSlug": "perfect-family",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/perfect-family/Perfect_Family_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Perfect Family S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/perfect-family/Perfect_Family_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Perfect Family S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/perfect-family/Perfect_Family_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Perfect Family S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/perfect-family/Perfect_Family_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Perfect Family S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/perfect-family/Perfect_Family_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Perfect Family S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/perfect-family/Perfect_Family_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Perfect Family S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/perfect-family/Perfect_Family_S01E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Perfect Family S01E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/perfect-family/Perfect_Family_S01E07.mp4/index.m3u8"
          },
          {
            "episodeNumber": 8,
            "title": "Perfect Family S01E08",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/perfect-family/Perfect_Family_S01E08.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Raktanchal",
    "mediaSlug": "raktanchal",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Raktanchai/Raktanchal_S03E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 3,
        "title": "Season 03",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Raktanchal S03E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Raktanchai/Raktanchal_S03E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Raktanchal S03E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Raktanchai/Raktanchal_S03E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Raktanchal S03E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Raktanchai/Raktanchal_S03E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Raktanchal S03E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Raktanchai/Raktanchal_S03E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Raktanchal S03E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Raktanchai/Raktanchal_S03E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Raktanchal S03E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Raktanchai/Raktanchal_S03E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Raktanchal S03E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Raktanchai/Raktanchal_S03E07.mp4/index.m3u8"
          },
          {
            "episodeNumber": 8,
            "title": "Raktanchal S03E08",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Raktanchai/Raktanchal_S03E08.mp4/index.m3u8"
          },
          {
            "episodeNumber": 9,
            "title": "Raktanchal S03E09",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Raktanchai/Raktanchal_S03E09.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Sapne Vs Everyone",
    "mediaSlug": "sapne-vs-everyone",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Sapne_Vs_Everyone/Sapne_Vs_Everyone_S02E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 2,
        "title": "Season 02",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Sapne Vs Everyone S02E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Sapne_Vs_Everyone/Sapne_Vs_Everyone_S02E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Sapne Vs Everyone S02E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Sapne_Vs_Everyone/Sapne_Vs_Everyone_S02E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Sapne Vs Everyone S02E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Sapne_Vs_Everyone/Sapne_Vs_Everyone_S02E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Sapne Vs Everyone S02E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Sapne_Vs_Everyone/Sapne_Vs_Everyone_S02E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Sapne Vs Everyone S02E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Sapne_Vs_Everyone/Sapne_Vs_Everyone_S02E05.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "Satrangi Badle Ka Khel",
    "mediaSlug": "satrangi-badle-ka-khel",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Satrangi_Badle_Ka_Khel/Satrangi_Badle_Ka_Khel_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "Satrangi Badle Ka Khel S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Satrangi_Badle_Ka_Khel/Satrangi_Badle_Ka_Khel_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "Satrangi Badle Ka Khel S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Satrangi_Badle_Ka_Khel/Satrangi_Badle_Ka_Khel_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "Satrangi Badle Ka Khel S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Satrangi_Badle_Ka_Khel/Satrangi_Badle_Ka_Khel_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "Satrangi Badle Ka Khel S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Satrangi_Badle_Ka_Khel/Satrangi_Badle_Ka_Khel_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "Satrangi Badle Ka Khel S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Satrangi_Badle_Ka_Khel/Satrangi_Badle_Ka_Khel_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "Satrangi Badle Ka Khel S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Satrangi_Badle_Ka_Khel/Satrangi_Badle_Ka_Khel_S01E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "Satrangi Badle Ka Khel S01E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/Satrangi_Badle_Ka_Khel/Satrangi_Badle_Ka_Khel_S01E07.mp4/index.m3u8"
          }
        ]
      }
    ]
  },
  {
    "title": "The Pyramid Scheme",
    "mediaSlug": "the-pyramid-scheme",
    "releaseYear": 2025,
    "language": "Hindi",
    "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/The_Pyramid_Scheme/The_Pyramid_Scheme_S01E01.mp4/index.m3u8",
    "seasons": [
      {
        "seasonNumber": 1,
        "title": "Season 01",
        "episodes": [
          {
            "episodeNumber": 1,
            "title": "The Pyramid Scheme S01E01",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/The_Pyramid_Scheme/The_Pyramid_Scheme_S01E01.mp4/index.m3u8"
          },
          {
            "episodeNumber": 2,
            "title": "The Pyramid Scheme S01E02",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/The_Pyramid_Scheme/The_Pyramid_Scheme_S01E02.mp4/index.m3u8"
          },
          {
            "episodeNumber": 3,
            "title": "The Pyramid Scheme S01E03",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/The_Pyramid_Scheme/The_Pyramid_Scheme_S01E03.mp4/index.m3u8"
          },
          {
            "episodeNumber": 4,
            "title": "The Pyramid Scheme S01E04",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/The_Pyramid_Scheme/The_Pyramid_Scheme_S01E04.mp4/index.m3u8"
          },
          {
            "episodeNumber": 5,
            "title": "The Pyramid Scheme S01E05",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/The_Pyramid_Scheme/The_Pyramid_Scheme_S01E05.mp4/index.m3u8"
          },
          {
            "episodeNumber": 6,
            "title": "The Pyramid Scheme S01E06",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/The_Pyramid_Scheme/The_Pyramid_Scheme_S01E06.mp4/index.m3u8"
          },
          {
            "episodeNumber": 7,
            "title": "The Pyramid Scheme S01E07",
            "hlsUrl": "https://tvsen1.aynaott.com/vod//tvshows/hindi_series/The_Pyramid_Scheme/The_Pyramid_Scheme_S01E07.mp4/index.m3u8"
          }
        ]
      }
    ]
  }
];
