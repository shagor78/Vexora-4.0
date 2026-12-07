import { and, eq } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  contentCategories,
  contentCategoryAssignments,
  contents,
  homepageSections,
  systemSettings,
} from '../schema/index.ts';
import { INDONESIAN_MOVIES_CATALOG } from './indonesianMoviesCatalog.ts';

const NEW_MOVIE_CATEGORIES = [
  {
    name: 'Classic Cinema',
    slug: 'classic-cinema',
    sortOrder: 8,
    isActive: true,
  },
  {
    name: 'Horror & Suspense',
    slug: 'horror-thriller',
    sortOrder: 9,
    isActive: true,
  },
  {
    name: 'Indonesian Movies',
    slug: 'indonesian-movies',
    sortOrder: 19,
    isActive: true,
  },
  {
    name: 'Japanese Movies',
    slug: 'japanese-movies',
    sortOrder: 20,
    isActive: true,
  },
  {
    name: 'Korean Movies',
    slug: 'korean-movies',
    sortOrder: 21,
    isActive: true,
  },
  {
    name: 'Anime Movies',
    slug: 'anime-movies',
    sortOrder: 22,
    isActive: true,
  },
];

export async function syncIndonesianMoviesAndHomeCategoriesOnce(): Promise<void> {
  const markerKey = 'indonesian_asian_home_categories_v1';
  const [done] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, markerKey));
  if (done?.value === 'true') return;

  // 1. Ensure all requested movie categories exist in content_categories
  const allCats = await db.select().from(contentCategories);
  const catBySlug = new Map<string, number>();
  for (const c of allCats) {
    catBySlug.set(c.slug, c.id);
  }

  for (const catSpec of NEW_MOVIE_CATEGORIES) {
    if (!catBySlug.has(catSpec.slug)) {
      const [inserted] = await db
        .insert(contentCategories)
        .values({
          name: catSpec.name,
          slug: catSpec.slug,
          sortOrder: catSpec.sortOrder,
          isActive: catSpec.isActive,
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

  // 2. Insert or update all 40 Indonesian movies without duplicating existing records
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

  for (let i = 0; i < INDONESIAN_MOVIES_CATALOG.length; i++) {
    const entry = INDONESIAN_MOVIES_CATALOG[i];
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
          maturityScore: '8.2',
          language: 'Indonesian',
          country: 'Indonesia',
          director: '',
          castList: [],
          tags: entry.categorySlugs,
          isFeatured: Boolean(entry.isFeatured),
          isRecentlyAdded: entry.releaseYear >= 2024,
          isPublished: true,
          sortOrder: i + 1,
          viewCount: entry.isFeatured ? 5000 : 1200,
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
          language: 'Indonesian',
          country: 'Indonesia',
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

  // 3. Configure Home sections preserving core 5 + adding Horror & Suspense, Classic Cinema, Indonesian/Japanese/Korean/Anime Movies
  const targetHomeSections = [
    {
      title: 'Latest Content',
      subtitle: 'Newest releases across Movies, Drama & Web Series',
      slug: 'latest-content',
      sectionType: 'latest_content',
      layoutStyle: 'rail',
      selectionMode: 'auto',
      placementKey: '',
      categoryFilter: '',
      languageFilter: '',
      contentTypeFilter: 'all',
      viewAllLink: '/movies',
      showRecentlyAddedRibbon: true,
      maxItems: 12,
      sortOrder: 1,
      isActive: true,
    },
    {
      title: 'Trending Movies',
      subtitle: 'Most-watched cinema releases this week',
      slug: 'featured-movies',
      sectionType: 'movies',
      layoutStyle: 'rail',
      selectionMode: 'auto',
      placementKey: 'trending',
      categoryFilter: '',
      languageFilter: '',
      contentTypeFilter: 'movie',
      viewAllLink: '/movies',
      showRecentlyAddedRibbon: false,
      maxItems: 12,
      sortOrder: 2,
      isActive: true,
    },
    {
      title: 'Horror & Suspense',
      subtitle: 'Supernatural chills, slashers & edge-of-your-seat suspense',
      slug: 'horror-suspense-section',
      sectionType: 'movies',
      layoutStyle: 'rail',
      selectionMode: 'auto',
      placementKey: '',
      categoryFilter: 'horror-thriller',
      languageFilter: '',
      contentTypeFilter: 'movie',
      viewAllLink: '/movies?category=horror-thriller',
      showRecentlyAddedRibbon: false,
      maxItems: 12,
      sortOrder: 3,
      isActive: true,
    },
    {
      title: 'Indonesian Movies',
      subtitle: 'Acclaimed Indonesian horror, action & drama cinema',
      slug: 'indonesian-movies-section',
      sectionType: 'movies',
      layoutStyle: 'rail',
      selectionMode: 'auto',
      placementKey: '',
      categoryFilter: 'indonesian-movies',
      languageFilter: '',
      contentTypeFilter: 'movie',
      viewAllLink: '/movies?category=indonesian-movies',
      showRecentlyAddedRibbon: true,
      maxItems: 12,
      sortOrder: 4,
      isActive: true,
    },
    {
      title: 'Japanese Movies',
      subtitle: 'Japanese cinema & feature films',
      slug: 'japanese-movies-section',
      sectionType: 'movies',
      layoutStyle: 'rail',
      selectionMode: 'auto',
      placementKey: '',
      categoryFilter: 'japanese-movies',
      languageFilter: '',
      contentTypeFilter: 'movie',
      viewAllLink: '/movies?category=japanese-movies',
      showRecentlyAddedRibbon: false,
      maxItems: 12,
      sortOrder: 5,
      isActive: true,
    },
    {
      title: 'Korean Movies',
      subtitle: 'Korean thrillers, action & acclaimed cinema',
      slug: 'korean-movies-section',
      sectionType: 'movies',
      layoutStyle: 'rail',
      selectionMode: 'auto',
      placementKey: '',
      categoryFilter: 'korean-movies',
      languageFilter: '',
      contentTypeFilter: 'movie',
      viewAllLink: '/movies?category=korean-movies',
      showRecentlyAddedRibbon: false,
      maxItems: 12,
      sortOrder: 6,
      isActive: true,
    },
    {
      title: 'Anime Movies',
      subtitle: 'Animated feature films & Japanese anime cinema',
      slug: 'anime-movies-section',
      sectionType: 'movies',
      layoutStyle: 'rail',
      selectionMode: 'auto',
      placementKey: '',
      categoryFilter: 'anime-movies',
      languageFilter: '',
      contentTypeFilter: 'movie',
      viewAllLink: '/movies?category=anime-movies',
      showRecentlyAddedRibbon: false,
      maxItems: 12,
      sortOrder: 7,
      isActive: true,
    },
    {
      title: 'Classic Cinema',
      subtitle: 'Timeless classics and iconic cult films',
      slug: 'classic-cinema-section',
      sectionType: 'movies',
      layoutStyle: 'rail',
      selectionMode: 'auto',
      placementKey: '',
      categoryFilter: 'classic-cinema',
      languageFilter: '',
      contentTypeFilter: 'movie',
      viewAllLink: '/movies?category=classic-cinema',
      showRecentlyAddedRibbon: false,
      maxItems: 12,
      sortOrder: 8,
      isActive: true,
    },
    {
      title: 'Latest Drama',
      subtitle: 'Newest serialized dramas and Bangla natok',
      slug: 'latest-drama',
      sectionType: 'drama',
      layoutStyle: 'rail',
      selectionMode: 'auto',
      placementKey: 'recently_added',
      categoryFilter: '',
      languageFilter: '',
      contentTypeFilter: 'drama',
      viewAllLink: '/drama',
      showRecentlyAddedRibbon: true,
      maxItems: 12,
      sortOrder: 9,
      isActive: true,
    },
    {
      title: 'Kids & Family',
      subtitle: 'Animated movies, cartoons & family series',
      slug: 'kids-family-section',
      sectionType: 'kids_family',
      layoutStyle: 'rail',
      selectionMode: 'auto',
      placementKey: 'kids_family',
      categoryFilter: 'kids-family',
      languageFilter: '',
      contentTypeFilter: '',
      viewAllLink: '/movies?category=kids-family',
      showRecentlyAddedRibbon: false,
      maxItems: 12,
      sortOrder: 10,
      isActive: true,
    },
    {
      title: 'Recommended For You',
      subtitle: 'Curated picks tailored to your viewing activity',
      slug: 'recommended-for-you',
      sectionType: 'recommended',
      layoutStyle: 'rail',
      selectionMode: 'auto',
      placementKey: '',
      categoryFilter: '',
      languageFilter: '',
      contentTypeFilter: '',
      viewAllLink: '/movies',
      showRecentlyAddedRibbon: false,
      maxItems: 12,
      sortOrder: 11,
      isActive: true,
    },
  ];

  for (const sec of targetHomeSections) {
    const [existing] = await db
      .select()
      .from(homepageSections)
      .where(eq(homepageSections.slug, sec.slug));
    if (existing) {
      await db
        .update(homepageSections)
        .set({ ...sec, updatedAt: new Date() })
        .where(eq(homepageSections.id, existing.id));
    } else {
      await db.insert(homepageSections).values(sec);
    }
  }

  const keepSlugs = new Set(targetHomeSections.map((s) => s.slug));
  const allSections = await db.select().from(homepageSections);
  for (const row of allSections) {
    if (!keepSlugs.has(row.slug) && row.isActive) {
      await db
        .update(homepageSections)
        .set({ isActive: false, updatedAt: new Date() })
        .where(and(eq(homepageSections.id, row.id)));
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
      description: 'Synced Indonesian movies, new Asian/Anime categories, and updated Home sections',
    });
  }

  console.log(
    `[Seed] Indonesian movies & Home categories sync complete (inserted=${insertedCount}, updated=${updatedCount}).`
  );
}
