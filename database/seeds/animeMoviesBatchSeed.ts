import { eq, or } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  contentCategories,
  contentCategoryAssignments,
  contentPlacements,
  contents,
  systemSettings,
} from '../schema/index.ts';

interface AnimeMovieEntry {
  title: string;
  slug: string;
  posterUrl: string;
  backdropUrl: string;
  hlsUrl: string;
  releaseYear: number;
  releaseDate: string;
  durationMinutes: number;
  rating: string;
  maturityScore: string;
  language: string;
  country: string;
  director: string;
  synopsis: string;
  tags: string[];
}

const ANIME_MOVIES_BATCH: ReadonlyArray<AnimeMovieEntry> = [
  {
    title: '5 Centimeters Per Second',
    slug: '5-centimeters-per-second-2007',
    posterUrl: '/assets/movie-posters/5-centimeters-per-second-2007.jpg',
    backdropUrl: '/assets/movie-backdrops/5-centimeters-per-second-2007.jpg',
    hlsUrl:
      'https://vods2.aynaott.com/vod/movies/anime/5_Centimeters_Per_Second_(2007).mp4/index.m3u8',
    releaseYear: 2007,
    releaseDate: '2007-03-03',
    durationMinutes: 63,
    rating: 'PG',
    maturityScore: '8.1',
    language: 'Japanese',
    country: 'Japan',
    director: 'Makoto Shinkai',
    synopsis:
      'Three interconnected stories follow Takaki Tono and Akari Shinohara across seasons of distance, nostalgia, and unspoken love.',
    tags: ['anime', 'anime-movies', 'romance', '2007'],
  },
  {
    title: 'Arrietty',
    slug: 'arrietty-2010',
    posterUrl: '/assets/movie-posters/arrietty-2010.png',
    backdropUrl: '/assets/movie-backdrops/arrietty-2010.jpg',
    hlsUrl: 'https://vods2.aynaott.com/vod/movies/anime/Arrietty_(2010).mp4/index.m3u8',
    releaseYear: 2010,
    releaseDate: '2010-07-17',
    durationMinutes: 94,
    rating: 'G',
    maturityScore: '7.9',
    language: 'Japanese',
    country: 'Japan',
    director: 'Hiromasa Yonebayashi',
    synopsis:
      'Living secretly beneath the floorboards of a quiet country house, fourteen-year-old Borrower Arrietty forms a fragile friendship with a human boy.',
    tags: ['anime', 'anime-movies', 'fantasy', '2010'],
  },
  {
    title: 'Frozen',
    slug: 'frozen-2013',
    posterUrl: '/assets/movie-posters/frozen-2013.jpg',
    backdropUrl: '/assets/movie-backdrops/frozen-2013.jpg',
    hlsUrl: 'https://vods2.aynaott.com/vod/movies/anime/Frozen_(2013).mp4/index.m3u8',
    releaseYear: 2013,
    releaseDate: '2013-11-27',
    durationMinutes: 102,
    rating: 'PG',
    maturityScore: '7.5',
    language: 'English',
    country: 'USA',
    director: 'Chris Buck, Jennifer Lee',
    synopsis:
      'When newly crowned Queen Elsa accidentally plunges the kingdom of Arendelle into eternal winter, her fearless sister Anna sets out to bring her home.',
    tags: ['anime', 'anime-movies', 'family', '2013'],
  },
  {
    title: 'Khumba',
    slug: 'khumba-2013',
    posterUrl: '/assets/movie-posters/khumba-2013.jpg',
    backdropUrl: '/assets/movie-backdrops/khumba-2013.jpg',
    hlsUrl: 'https://vods2.aynaott.com/vod/movies/anime/Khumba_(2013).mp4/index.m3u8',
    releaseYear: 2013,
    releaseDate: '2013-10-25',
    durationMinutes: 85,
    rating: 'PG',
    maturityScore: '6.4',
    language: 'English',
    country: 'South Africa',
    director: 'Anthony Silverston',
    synopsis:
      'Born with only half his stripes, a brave young zebra journeys across the Karoo desert in search of the legendary waterhole to earn his full coat.',
    tags: ['anime', 'anime-movies', 'adventure', '2013'],
  },
  {
    title: 'Monsters University',
    slug: 'monsters-university-2013',
    posterUrl: '/assets/movie-posters/monsters-university-2013.jpg',
    backdropUrl: '/assets/movie-backdrops/monsters-university-2013.jpg',
    hlsUrl:
      'https://vods2.aynaott.com/vod/movies/anime/Monsters_University_(2013).mp4/index.m3u8',
    releaseYear: 2013,
    releaseDate: '2013-06-21',
    durationMinutes: 104,
    rating: 'G',
    maturityScore: '7.4',
    language: 'English',
    country: 'USA',
    director: 'Dan Scanlon',
    synopsis:
      'Long before becoming top scarers at Monsters, Inc., fierce rivals Mike Wazowski and James P. Sullivan must unite to survive university.',
    tags: ['anime', 'anime-movies', 'comedy', '2013'],
  },
  {
    title: 'I Want to Eat Your Pancreas',
    slug: 'i-want-to-eat-your-pancreas-2018',
    posterUrl: '/assets/movie-posters/i-want-to-eat-your-pancreas-2018.jpg',
    backdropUrl: '/assets/movie-backdrops/i-want-to-eat-your-pancreas-2018.jpg',
    hlsUrl:
      'https://vods2.aynaott.com/vod/movies/anime/I_Want_to_Eat_Your_Pancreas_(2018).mp4/index.m3u8',
    releaseYear: 2018,
    releaseDate: '2018-09-01',
    durationMinutes: 108,
    rating: 'PG-13',
    maturityScore: '8.5',
    language: 'Japanese',
    country: 'Japan',
    director: 'Shinichiro Ushijima',
    synopsis:
      'A reserved high school boy discovers his spirited classmate Sakura is hiding a terminal illness, forging an unforgettable bond over her final months.',
    tags: ['anime', 'anime-movies', 'drama', '2018'],
  },
  {
    title: 'Koe No Katachi',
    slug: 'koe-no-katachi-2016',
    posterUrl: '/assets/movie-posters/koe-no-katachi-2016.jpg',
    backdropUrl: '/assets/movie-backdrops/koe-no-katachi-2016.jpg',
    hlsUrl:
      'https://vods2.aynaott.com/vod/movies/anime/Koe_No_katachi_(2016).mp4/index.m3u8',
    releaseYear: 2016,
    releaseDate: '2016-09-17',
    durationMinutes: 130,
    rating: 'PG-13',
    maturityScore: '8.7',
    language: 'Japanese',
    country: 'Japan',
    director: 'Naoko Yamada',
    synopsis:
      'A Silent Voice (Koe No Katachi): Haunted by remorse, a former school bully seeks out the deaf girl he once tormented in hopes of making amends.',
    tags: ['anime', 'anime-movies', 'a silent voice', '2016'],
  },
  {
    title: "Okko's Inn",
    slug: 'okkos-inn-2018',
    posterUrl: '/assets/movie-posters/okkos-inn-2018.jpg',
    backdropUrl: '/assets/movie-backdrops/okkos-inn-2018.jpg',
    hlsUrl: 'https://vods2.aynaott.com/vod/movies/anime/Okkos_Inn_(2018).mp4/index.m3u8',
    releaseYear: 2018,
    releaseDate: '2018-09-21',
    durationMinutes: 94,
    rating: 'PG',
    maturityScore: '7.5',
    language: 'Japanese',
    country: 'Japan',
    director: 'Kitaro Kosaka',
    synopsis:
      "After losing her parents, young Oriko moves to her grandmother's traditional hot spring inn, where friendly spirits help her grow into the next innkeeper.",
    tags: ['anime', 'anime-movies', 'fantasy', '2018'],
  },
  {
    title: 'The Garden of Words',
    slug: 'the-garden-of-words-2013',
    posterUrl: '/assets/movie-posters/the-garden-of-words-2013.png',
    backdropUrl: '/assets/movie-backdrops/the-garden-of-words-2013.jpg',
    hlsUrl:
      'https://vods2.aynaott.com/vod/movies/anime/The_Garden_Of_Words_(2013).mp4/index.m3u8',
    releaseYear: 2013,
    releaseDate: '2013-05-31',
    durationMinutes: 46,
    rating: 'PG-13',
    maturityScore: '7.8',
    language: 'Japanese',
    country: 'Japan',
    director: 'Makoto Shinkai',
    synopsis:
      'An aspiring shoemaker and a mysterious older woman meet beneath a rain-drenched pavilion in Shinjuku Gyoen Garden during rainy Tokyo mornings.',
    tags: ['anime', 'anime-movies', 'romance', '2013'],
  },
  {
    title: 'The Wind Rises',
    slug: 'the-wind-rises-2013',
    posterUrl: '/assets/movie-posters/the-wind-rises-2013.jpg',
    backdropUrl: '/assets/movie-backdrops/the-wind-rises-2013.jpg',
    hlsUrl:
      'https://vods2.aynaott.com/vod/movies/anime/The_Wind_Rises_(2013).mp4/index.m3u8',
    releaseYear: 2013,
    releaseDate: '2013-07-20',
    durationMinutes: 126,
    rating: 'PG-13',
    maturityScore: '8.0',
    language: 'Japanese',
    country: 'Japan',
    director: 'Hayao Miyazaki',
    synopsis:
      'Inspired by the life of aviation designer Jiro Horikoshi, a young dreamer strives to craft beautiful airplanes against a turbulent twentieth-century backdrop.',
    tags: ['anime', 'anime-movies', 'drama', '2013'],
  },
  {
    title: 'Your Name',
    slug: 'your-name-2016',
    posterUrl: '/assets/movie-posters/your-name-2016.png',
    backdropUrl: '/assets/movie-backdrops/your-name-2016.jpg',
    hlsUrl: 'https://vods2.aynaott.com/vod/movies/anime/Your_Name_(2016).mp4/index.m3u8',
    releaseYear: 2016,
    releaseDate: '2016-08-26',
    durationMinutes: 106,
    rating: 'PG',
    maturityScore: '8.8',
    language: 'Japanese',
    country: 'Japan',
    director: 'Makoto Shinkai',
    synopsis:
      'Mitsuha, a rural shrine maiden, and Taki, a Tokyo high schooler, mysteriously begin swapping bodies in their dreams as a fateful comet approaches Earth.',
    tags: ['anime', 'anime-movies', 'romance', '2016'],
  },
];

export async function syncAnimeMoviesBatchOnce(): Promise<void> {
  const markerKey = 'anime_movies_batch_v2';
  const [done] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, markerKey));
  if (done?.value === 'true') return;

  // Ensure Anime Movies category exists and is active
  let [animeCat] = await db
    .select()
    .from(contentCategories)
    .where(eq(contentCategories.slug, 'anime-movies'));

  if (!animeCat) {
    const [createdCat] = await db
      .insert(contentCategories)
      .values({
        name: 'Anime Movies',
        slug: 'anime-movies',
        description: 'Curated animated and anime feature films',
        contentType: 'all',
        sortOrder: 36,
        isActive: true,
      })
      .returning();
    animeCat = createdCat;
  } else if (!animeCat.isActive) {
    await db
      .update(contentCategories)
      .set({ isActive: true })
      .where(eq(contentCategories.id, animeCat.id));
  }

  for (let idx = 0; idx < ANIME_MOVIES_BATCH.length; idx += 1) {
    const entry = ANIME_MOVIES_BATCH[idx];
    const [existing] = await db
      .select()
      .from(contents)
      .where(or(eq(contents.slug, entry.slug), eq(contents.hlsUrl, entry.hlsUrl)));

    let contentId: number;
    if (existing) {
      contentId = existing.id;
      await db
        .update(contents)
        .set({
          title: entry.title,
          hlsUrl: entry.hlsUrl,
          posterUrl: existing.posterUrl || entry.posterUrl,
          backdropUrl: existing.backdropUrl || entry.backdropUrl,
          contentType: 'movie',
          releaseDate: existing.releaseDate || entry.releaseDate,
          releaseYear: existing.releaseYear || entry.releaseYear,
          durationMinutes: existing.durationMinutes || entry.durationMinutes,
          rating: existing.rating || entry.rating,
          maturityScore: existing.maturityScore || entry.maturityScore,
          language: existing.language || entry.language,
          country: existing.country || entry.country,
          director: existing.director || entry.director,
          synopsis: existing.synopsis || entry.synopsis,
          tags: Array.from(new Set([...(existing.tags || []), ...entry.tags])),
          placements: Array.from(new Set([...(existing.placements || []), 'recently_added'])),
          isRecentlyAdded: true,
          isPublished: true,
          updatedAt: new Date(),
        })
        .where(eq(contents.id, existing.id));
    } else {
      const [inserted] = await db
        .insert(contents)
        .values({
          title: entry.title,
          slug: entry.slug,
          synopsis: entry.synopsis,
          contentType: 'movie',
          posterUrl: entry.posterUrl,
          backdropUrl: entry.backdropUrl,
          hlsUrl: entry.hlsUrl,
          releaseDate: entry.releaseDate,
          releaseYear: entry.releaseYear,
          durationMinutes: entry.durationMinutes,
          rating: entry.rating,
          maturityScore: entry.maturityScore,
          language: entry.language,
          country: entry.country,
          director: entry.director,
          castList: [],
          tags: entry.tags,
          placements: ['recently_added'],
          isFeatured: false,
          isRecentlyAdded: true,
          isPublished: true,
          sortOrder: idx + 1,
          viewCount: 1200 + (ANIME_MOVIES_BATCH.length - idx) * 150,
        })
        .returning();
      contentId = inserted.id;
    }

    const existingAssignments = await db
      .select()
      .from(contentCategoryAssignments)
      .where(eq(contentCategoryAssignments.contentId, contentId));
    if (!existingAssignments.some((a) => a.categoryId === animeCat.id)) {
      await db
        .insert(contentCategoryAssignments)
        .values({ contentId, categoryId: animeCat.id })
        .onConflictDoNothing();
    }

    const existingPlacements = await db
      .select()
      .from(contentPlacements)
      .where(eq(contentPlacements.contentId, contentId));
    if (!existingPlacements.some((p) => p.placementKey === 'recently_added')) {
      await db
        .insert(contentPlacements)
        .values({ contentId, placementKey: 'recently_added', sortOrder: idx + 1 })
        .onConflictDoNothing();
    }
  }

  if (done) {
    await db
      .update(systemSettings)
      .set({ value: 'true', updatedAt: new Date() })
      .where(eq(systemSettings.key, markerKey));
  } else {
    await db.insert(systemSettings).values({
      key: markerKey,
      value: 'true',
      category: 'system',
      description: 'Added 11 requested anime movies to the Anime Movies category',
    });
  }

  console.log(`[Seed] Synced ${ANIME_MOVIES_BATCH.length} anime movies into Anime Movies category.`);
}
