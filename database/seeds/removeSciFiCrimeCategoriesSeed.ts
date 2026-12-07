import { eq, inArray } from 'drizzle-orm';
import { db } from '../index.ts';
import {
  contentCategories,
  contentCategoryAssignments,
  homepageSections,
  systemSettings,
} from '../schema/index.ts';

const TARGET_SLUGS = new Set([
  'sci-fi-mystery',
  'scifi-mystery',
  'crime-mystery',
  'series-crime-mystery',
]);

const TARGET_NAMES = new Set(['Sci-Fi & Mystery', 'Crime & Mystery']);

export async function syncRemoveSciFiCrimeCategoriesOnce(): Promise<void> {
  const markerKey = 'remove_scifi_crime_mystery_categories_v1';
  const [done] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, markerKey));
  if (done?.value === 'true') return;

  const allCats = await db.select().from(contentCategories);
  const matchingCats = allCats.filter(
    (c) => TARGET_SLUGS.has(c.slug) || TARGET_NAMES.has(c.name)
  );

  if (matchingCats.length > 0) {
    const ids = matchingCats.map((c) => c.id);
    await db
      .delete(contentCategoryAssignments)
      .where(inArray(contentCategoryAssignments.categoryId, ids));
    await db
      .delete(contentCategories)
      .where(inArray(contentCategories.id, ids));
  }

  const allSections = await db.select().from(homepageSections);
  const matchingSecIds = allSections
    .filter((s) => s.categoryFilter && TARGET_SLUGS.has(s.categoryFilter))
    .map((s) => s.id);
  if (matchingSecIds.length > 0) {
    await db
      .delete(homepageSections)
      .where(inArray(homepageSections.id, matchingSecIds));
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
      description: 'Removed Sci-Fi & Mystery and Crime & Mystery categories',
    });
  }

  console.log(
    `[Seed] Removed Sci-Fi & Mystery / Crime & Mystery categories (count=${matchingCats.length}).`
  );
}
