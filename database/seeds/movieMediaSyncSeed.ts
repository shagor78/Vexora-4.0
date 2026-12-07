import fs from 'node:fs';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { flushDatabaseSync, db } from '../index.ts';
import { contents, systemSettings } from '../schema/index.ts';
import { invalidatePublicCatalogCaches } from '../../backend/src/services/cache.ts';

function resolveAssetFolders() {
  const cwd = process.cwd();
  return {
    frontendPublic: path.resolve(cwd, 'frontend/public'),
    rootPublic: path.resolve(cwd, 'public'),
    uploadsDir: path.resolve(cwd, 'backend/uploads'),
    frontendSrc: path.resolve(cwd, 'frontend'),
  };
}

function assetExistsOnDisk(urlPath: string | null | undefined): boolean {
  const clean = (urlPath || '').trim();
  if (!clean) return false;
  if (/^https?:\/\//i.test(clean) || clean.startsWith('data:')) return true;
  const folders = resolveAssetFolders();
  if (clean.startsWith('/assets/')) {
    const rel = clean.slice(1);
    return (
      fs.existsSync(path.join(folders.frontendPublic, rel)) ||
      fs.existsSync(path.join(folders.rootPublic, rel))
    );
  }
  if (clean.startsWith('/uploads/')) {
    return fs.existsSync(path.join(folders.uploadsDir, clean.slice('/uploads/'.length)));
  }
  if (clean.startsWith('/src/assets/')) {
    return fs.existsSync(path.join(folders.frontendSrc, clean.slice(1)));
  }
  return false;
}

function buildAssetFileIndex(subDir: string): Map<string, string> {
  const folders = resolveAssetFolders();
  const map = new Map<string, string>();
  for (const baseDir of [folders.frontendPublic, folders.rootPublic]) {
    const fullDir = path.join(baseDir, 'assets', subDir);
    if (!fs.existsSync(fullDir)) continue;
    for (const file of fs.readdirSync(fullDir)) {
      const ext = path.extname(file).toLowerCase();
      if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) continue;
      const stem = path.basename(file, ext).toLowerCase();
      if (!map.has(stem)) {
        map.set(stem, `/assets/${subDir}/${file}`);
      }
    }
  }
  return map;
}

function lookupBySlugOrBase(index: Map<string, string>, slug: string): string | null {
  const exact = index.get(slug.toLowerCase());
  if (exact) return exact;
  const stripped = slug.toLowerCase().replace(/-\d{4}$/, '');
  if (stripped && index.has(stripped)) {
    return index.get(stripped)!;
  }
  return null;
}

export async function syncMovieMediaBackdropsOnce(): Promise<void> {
  const markerKey = 'movie_media_backdrop_repair_v1';
  const [done] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, markerKey));
  if (done?.value === 'true') return;

  const backdropIndex = buildAssetFileIndex('movie-backdrops');
  const posterIndex = buildAssetFileIndex('movie-posters');

  const movieRows = await db
    .select()
    .from(contents)
    .where(eq(contents.contentType, 'movie'));

  let updatedCount = 0;

  for (const movie of movieRows) {
    const curPoster = (movie.posterUrl || '').trim();
    const curBackdrop = (movie.backdropUrl || '').trim();

    const posterValid = assetExistsOnDisk(curPoster);
    const backdropValid = assetExistsOnDisk(curBackdrop);

    const diskBackdrop = lookupBySlugOrBase(backdropIndex, movie.slug);
    const diskPoster = lookupBySlugOrBase(posterIndex, movie.slug);

    const isPortraitBackdrop =
      curBackdrop.startsWith('/assets/movie-posters/') ||
      curBackdrop.startsWith('/assets/posters/');

    let nextPoster = curPoster;
    if (!posterValid) {
      nextPoster = diskPoster || (backdropValid ? curBackdrop : diskBackdrop || '');
    }

    let nextBackdrop = curBackdrop;
    if (diskBackdrop && (!backdropValid || isPortraitBackdrop || !curBackdrop.includes('backdrop'))) {
      nextBackdrop = diskBackdrop;
    } else if (!backdropValid) {
      nextBackdrop = nextPoster || '';
    }

    if (nextPoster !== curPoster || nextBackdrop !== curBackdrop) {
      await db
        .update(contents)
        .set({
          posterUrl: nextPoster,
          backdropUrl: nextBackdrop,
          updatedAt: new Date(),
        })
        .where(eq(contents.id, movie.id));
      updatedCount += 1;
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
      description: 'Linked landscape backdrops and cleared broken local media paths for movies',
    });
  }

  invalidatePublicCatalogCaches();
  flushDatabaseSync();
  console.log(`[Seed] Synced landscape backdrops & repaired media paths on ${updatedCount} movies.`);
}
