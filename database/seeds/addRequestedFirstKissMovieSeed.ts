import { eq } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  contentCategories,
  contentCategoryAssignments,
  contentPlacements,
  contents,
  systemSettings,
} from '../schema/index.ts';

const FIRST_KISS_ENTRY = {
  title: '1st Kiss',
  slug: '1st-kiss-2025',
  hlsUrl:
    'http://10.16.100.212/iccftps12/iccftps12sasd9/Movies/Japanese/1st Kiss (2025) 1080p BluRay.mp4',
  posterUrl: '/assets/movie-posters/1st-kiss-2025.jpg',
  backdropUrl: '/assets/movie-posters/1st-kiss-2025.jpg',
  synopsis:
    'After losing her husband in a sudden accident, a grieving woman unexpectedly travels back fifteen years to rekindle the love that started it all.',
  releaseDate: '2025-02-07',
  releaseYear: 2025,
  durationMinutes: 124,
  rating: 'PG-13',
  maturityScore: '8.4',
  language: 'Japanese',
  country: 'Japan',
  categorySlugs: ['drama-romance'],
  placements: ['trending', 'recently_added'],
};

export async function syncAddRequestedFirstKissMovieOnce(): Promise<void> {
  const markerKey = 'add_requested_1st_kiss_movie_v1';
  const [done] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, markerKey));
  if (done?.value === 'true') return;

  const [existing] = await db
    .select()
    .from(contents)
    .where(eq(contents.slug, FIRST_KISS_ENTRY.slug));

  let contentId: number;
  if (existing) {
    contentId = existing.id;
    await db
      .update(contents)
      .set({
        title: FIRST_KISS_ENTRY.title,
        hlsUrl: FIRST_KISS_ENTRY.hlsUrl,
        posterUrl: FIRST_KISS_ENTRY.posterUrl,
        backdropUrl: FIRST_KISS_ENTRY.backdropUrl,
        synopsis: FIRST_KISS_ENTRY.synopsis,
        releaseDate: FIRST_KISS_ENTRY.releaseDate,
        releaseYear: FIRST_KISS_ENTRY.releaseYear,
        durationMinutes: FIRST_KISS_ENTRY.durationMinutes,
        rating: FIRST_KISS_ENTRY.rating,
        maturityScore: FIRST_KISS_ENTRY.maturityScore,
        language: FIRST_KISS_ENTRY.language,
        country: FIRST_KISS_ENTRY.country,
        placements: FIRST_KISS_ENTRY.placements,
        tags: ['drama-romance', 'japanese'],
        isFeatured: true,
        isRecentlyAdded: true,
        isPublished: true,
        updatedAt: new Date(),
      })
      .where(eq(contents.id, existing.id));
  } else {
    const [inserted] = await db
      .insert(contents)
      .values({
        title: FIRST_KISS_ENTRY.title,
        slug: FIRST_KISS_ENTRY.slug,
        synopsis: FIRST_KISS_ENTRY.synopsis,
        contentType: 'movie',
        posterUrl: FIRST_KISS_ENTRY.posterUrl,
        backdropUrl: FIRST_KISS_ENTRY.backdropUrl,
        hlsUrl: FIRST_KISS_ENTRY.hlsUrl,
        releaseDate: FIRST_KISS_ENTRY.releaseDate,
        releaseYear: FIRST_KISS_ENTRY.releaseYear,
        durationMinutes: FIRST_KISS_ENTRY.durationMinutes,
        rating: FIRST_KISS_ENTRY.rating,
        maturityScore: FIRST_KISS_ENTRY.maturityScore,
        language: FIRST_KISS_ENTRY.language,
        country: FIRST_KISS_ENTRY.country,
        director: 'Ayuko Tsukahara',
        castList: ['Takako Matsu', 'Hokuto Matsumura'],
        tags: ['drama-romance', 'japanese'],
        placements: FIRST_KISS_ENTRY.placements,
        isFeatured: true,
        isRecentlyAdded: true,
        isPublished: true,
        sortOrder: 1,
        viewCount: 5400,
      })
      .returning();
    contentId = inserted.id;
  }

  // Ensure active category assignment ('drama-romance')
  const allCats = await db.select().from(contentCategories);
  const existingAssignments = await db
    .select()
    .from(contentCategoryAssignments)
    .where(eq(contentCategoryAssignments.contentId, contentId));
  const assignedCatIds = new Set(existingAssignments.map((a) => a.categoryId));

  for (const catSlug of FIRST_KISS_ENTRY.categorySlugs) {
    const cat = allCats.find((c) => c.slug === catSlug);
    if (cat && !assignedCatIds.has(cat.id)) {
      await db.insert(contentCategoryAssignments).values({
        contentId,
        categoryId: cat.id,
      });
      assignedCatIds.add(cat.id);
    }
  }

  // Ensure placement records
  const existingPlacements = await db
    .select()
    .from(contentPlacements)
    .where(eq(contentPlacements.contentId, contentId));
  const placementKeys = new Set(existingPlacements.map((p) => p.placementKey));

  for (let i = 0; i < FIRST_KISS_ENTRY.placements.length; i++) {
    const placementKey = FIRST_KISS_ENTRY.placements[i];
    if (!placementKeys.has(placementKey)) {
      await db.insert(contentPlacements).values({
        contentId,
        placementKey,
        sortOrder: i + 1,
      });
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
      description: 'Added requested movie 1st Kiss (2025) to catalog',
    });
  }

  console.log(`[Seed] Added requested movie "${FIRST_KISS_ENTRY.title}" (${FIRST_KISS_ENTRY.slug}).`);
}
