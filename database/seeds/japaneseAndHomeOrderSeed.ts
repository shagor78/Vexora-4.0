import { eq } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  contentCategories,
  contentCategoryAssignments,
  contents,
  homepageSections,
  systemSettings,
} from '../schema/index.ts';
import { JAPANESE_MOVIES_CATALOG } from './japaneseMoviesCatalog.ts';

export async function syncJapaneseMoviesAndHomeOrderOnce(): Promise<void> {
  const markerKey = 'japanese_movies_bangla_drama_order_v1';
  const [done] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, markerKey));
  if (done?.value === 'true') return;

  // 1. Ensure required category IDs exist
  const allCats = await db.select().from(contentCategories);
  const catBySlug = new Map<string, number>();
  for (const c of allCats) {
    catBySlug.set(c.slug, c.id);
  }

  const requiredCats = [
    { name: 'Japanese Movies', slug: 'japanese-movies', sortOrder: 20 },
    { name: 'Korean Movies', slug: 'korean-movies', sortOrder: 21 },
    { name: 'Anime Movies', slug: 'anime-movies', sortOrder: 22 },
  ];

  for (const catSpec of requiredCats) {
    if (!catBySlug.has(catSpec.slug)) {
      const [inserted] = await db
        .insert(contentCategories)
        .values({
          name: catSpec.name,
          slug: catSpec.slug,
          sortOrder: catSpec.sortOrder,
          isActive: true,
        })
        .returning();
      catBySlug.set(inserted.slug, inserted.id);
    } else {
      await db
        .update(contentCategories)
        .set({ name: catSpec.name, isActive: true })
        .where(eq(contentCategories.slug, catSpec.slug));
    }
  }

  // 2. Upsert all 30 Japanese movies cleanly without overwriting unrelated records
  const existingContents = await db.select().from(contents);
  const contentBySlug = new Map<string, (typeof existingContents)[number]>();
  for (const row of existingContents) {
    contentBySlug.set(row.slug, row);
  }

  const existingAssignments = await db.select().from(contentCategoryAssignments);
  const assignedPairs = new Set<string>(
    existingAssignments.map((a) => `${a.contentId}:${a.categoryId}`)
  );

  let insertedCount = 0;
  let updatedCount = 0;

  for (let i = 0; i < JAPANESE_MOVIES_CATALOG.length; i++) {
    const entry = JAPANESE_MOVIES_CATALOG[i];
    const existing = contentBySlug.get(entry.slug);
    let contentId: number;

    if (!existing) {
      const [inserted] = await db
        .insert(contents)
        .values({
          title: entry.title,
          slug: entry.slug,
          synopsis: entry.synopsis,
          contentType: 'movie',
          posterUrl: entry.posterUrl,
          backdropUrl: entry.posterUrl,
          hlsUrl: entry.hlsUrl,
          releaseYear: entry.releaseYear,
          durationMinutes: entry.durationMinutes,
          rating: entry.rating,
          maturityScore: '8.3',
          language: 'Japanese',
          country: 'Japan',
          director: '',
          castList: [],
          tags: entry.categorySlugs,
          isFeatured: Boolean(entry.isFeatured),
          isRecentlyAdded: entry.releaseYear >= 2023,
          isPublished: true,
          sortOrder: i + 1,
          viewCount: entry.isFeatured ? 5200 : 1400,
        })
        .returning();
      contentId = inserted.id;
      contentBySlug.set(entry.slug, inserted);
      insertedCount++;
    } else {
      contentId = existing.id;
      await db
        .update(contents)
        .set({
          posterUrl: entry.posterUrl,
          backdropUrl: entry.posterUrl,
          hlsUrl: entry.hlsUrl,
          language: 'Japanese',
          country: 'Japan',
          releaseYear: entry.releaseYear,
          isPublished: true,
          updatedAt: new Date(),
        })
        .where(eq(contents.id, existing.id));
      updatedCount++;
    }

    for (const catSlug of entry.categorySlugs) {
      const catId = catBySlug.get(catSlug);
      if (!catId) continue;
      const pairKey = `${contentId}:${catId}`;
      if (!assignedPairs.has(pairKey)) {
        await db.insert(contentCategoryAssignments).values({
          contentId,
          categoryId: catId,
        });
        assignedPairs.add(pairKey);
      }
    }
  }

  // 3. Reorder Home sections so Bangla Drama sits immediately below Latest Content,
  //    and keep initial rail size rich (24) while supporting full-catalog '>' arrow browsing.
  const orderedSections = [
    {
      slug: 'latest-content',
      title: 'Latest Content',
      subtitle: 'Newest releases across Movies, Drama & Web Series',
      sortOrder: 1,
      maxItems: 24,
      languageFilter: '',
    },
    {
      slug: 'latest-drama',
      title: 'Bangla Drama',
      subtitle: 'Newest Bangla Natok, Eid Specials & Dramas',
      sortOrder: 2,
      maxItems: 24,
      languageFilter: 'Bangla',
    },
    {
      slug: 'featured-movies',
      title: 'Trending Movies',
      subtitle: 'Most-watched cinema releases this week',
      sortOrder: 3,
      maxItems: 24,
      languageFilter: '',
    },
    {
      slug: 'horror-suspense-section',
      title: 'Horror & Suspense',
      subtitle: 'Supernatural chills, slashers & edge-of-your-seat suspense',
      sortOrder: 4,
      maxItems: 24,
      languageFilter: '',
    },
    {
      slug: 'indonesian-movies-section',
      title: 'Indonesian Movies',
      subtitle: 'Acclaimed Indonesian horror, action & drama cinema',
      sortOrder: 5,
      maxItems: 24,
      languageFilter: '',
    },
    {
      slug: 'japanese-movies-section',
      title: 'Japanese Movies',
      subtitle: 'Japanese cinema & feature films',
      sortOrder: 6,
      maxItems: 24,
      languageFilter: '',
    },
    {
      slug: 'korean-movies-section',
      title: 'Korean Movies',
      subtitle: 'Korean thrillers, action & acclaimed cinema',
      sortOrder: 7,
      maxItems: 24,
      languageFilter: '',
    },
    {
      slug: 'anime-movies-section',
      title: 'Anime Movies',
      subtitle: 'Animated feature films & Japanese anime cinema',
      sortOrder: 8,
      maxItems: 24,
      languageFilter: '',
    },
    {
      slug: 'classic-cinema-section',
      title: 'Classic Cinema',
      subtitle: 'Timeless classics and iconic cult films',
      sortOrder: 9,
      maxItems: 24,
      languageFilter: '',
    },
    {
      slug: 'kids-family-section',
      title: 'Kids & Family',
      subtitle: 'Animated movies, cartoons & family series',
      sortOrder: 10,
      maxItems: 24,
      languageFilter: '',
    },
    {
      slug: 'recommended-for-you',
      title: 'Recommended For You',
      subtitle: 'Curated picks tailored to your viewing activity',
      sortOrder: 11,
      maxItems: 24,
      languageFilter: '',
    },
  ];

  for (const spec of orderedSections) {
    const [existing] = await db
      .select()
      .from(homepageSections)
      .where(eq(homepageSections.slug, spec.slug));
    if (existing) {
      await db
        .update(homepageSections)
        .set({
          title: spec.title,
          subtitle: spec.subtitle,
          sortOrder: spec.sortOrder,
          maxItems: spec.maxItems,
          languageFilter: spec.languageFilter,
          isActive: true,
          updatedAt: new Date(),
        })
        .where(eq(homepageSections.id, existing.id));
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
      description: 'Synced 30 Japanese movies and placed Bangla Drama directly below Latest Content',
    });
  }

  console.log(
    `[Seed] Japanese movies & Bangla Drama Home order sync complete (inserted=${insertedCount}, updated=${updatedCount}).`
  );
}
