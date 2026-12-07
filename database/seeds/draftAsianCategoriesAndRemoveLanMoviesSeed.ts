import { eq, inArray } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  contentCategories,
  contentCategoryAssignments,
  contentPlacements,
  contents,
  favorites,
  heroSliderItems,
  homepageSectionItems,
  homepageSections,
  systemSettings,
  watchHistory,
} from '../schema/index.ts';

const DRAFT_CATEGORY_SLUGS = new Set([
  'indonesian-movies',
  'japanese-movies',
  'korean-movies',
]);

const DRAFT_SECTION_SLUGS = new Set([
  'indonesian-movies-section',
  'japanese-movies-section',
  'korean-movies-section',
]);

export async function syncDraftAsianCategoriesAndRemoveLanMoviesOnce(): Promise<void> {
  const markerKey = 'draft_asian_categories_remove_lan_movies_v1';
  const [done] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, markerKey));
  if (done?.value === 'true') return;

  // 1. Remove contents with private 10.16.100.x LAN URLs and their relational references
  const allContents = await db
    .select({ id: contents.id, hlsUrl: contents.hlsUrl })
    .from(contents);

  const lanContentIds = allContents
    .filter((c) => /^http:\/\/10\.16\.100\./i.test((c.hlsUrl || '').trim()))
    .map((c) => c.id);

  if (lanContentIds.length > 0) {
    await db
      .delete(contentCategoryAssignments)
      .where(inArray(contentCategoryAssignments.contentId, lanContentIds));
    await db
      .delete(contentPlacements)
      .where(inArray(contentPlacements.contentId, lanContentIds));
    await db
      .delete(homepageSectionItems)
      .where(inArray(homepageSectionItems.contentId, lanContentIds));
    await db
      .delete(heroSliderItems)
      .where(inArray(heroSliderItems.contentId, lanContentIds));
    await db
      .delete(watchHistory)
      .where(inArray(watchHistory.contentId, lanContentIds));
    await db
      .delete(favorites)
      .where(inArray(favorites.contentId, lanContentIds));
    await db.delete(contents).where(inArray(contents.id, lanContentIds));
  }

  // 2. Draft (isActive = false) Japanese, Korean, and Indonesian categories
  const allCategories = await db.select().from(contentCategories);
  const draftCatIds = allCategories
    .filter((cat) => DRAFT_CATEGORY_SLUGS.has(cat.slug))
    .map((cat) => cat.id);

  if (draftCatIds.length > 0) {
    await db
      .update(contentCategories)
      .set({ isActive: false })
      .where(inArray(contentCategories.id, draftCatIds));
  }

  // 3. Draft (isActive = false) corresponding Home sections
  const allSections = await db.select().from(homepageSections);
  const draftSectionIds = allSections
    .filter(
      (sec) =>
        DRAFT_SECTION_SLUGS.has(sec.slug) ||
        (sec.categoryFilter && DRAFT_CATEGORY_SLUGS.has(sec.categoryFilter))
    )
    .map((sec) => sec.id);

  if (draftSectionIds.length > 0) {
    await db
      .update(homepageSections)
      .set({ isActive: false, updatedAt: new Date() })
      .where(inArray(homepageSections.id, draftSectionIds));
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
      description: 'Removed 10.16.100.x LAN movies and set Indonesian, Japanese, Korean categories as drafts',
    });
  }

  console.log(
    `[Seed] Removed ${lanContentIds.length} 10.16.100.x movies and drafted ${draftCatIds.length} categories / ${draftSectionIds.length} home sections.`
  );
}
