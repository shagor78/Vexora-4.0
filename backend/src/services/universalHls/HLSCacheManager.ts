import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { UPLOADS_DIR } from '../../config/env.ts';

export const DEFAULT_CACHE_TTL_MS =
  Math.max(1, Number(process.env.HLS_CACHE_TTL_HOURS) || 6) * 60 * 60 * 1000;

export function getHlsCacheRootDir(): string {
  const configured = (process.env.HLS_CACHE_DIR || '').trim();
  const root = configured ? path.resolve(configured) : path.resolve(UPLOADS_DIR, 'hls-cache');
  if (!fs.existsSync(root)) {
    fs.mkdirSync(root, { recursive: true });
  }
  return root;
}

export interface CacheMeta {
  cacheKey: string;
  redactedSourceUrl: string;
  profile: string;
  createdAt: number;
  lastAccessedAt: number;
  expiresAt: number;
  complete: boolean;
}

export class HLSCacheManager {
  private readonly cacheRoot: string;

  constructor(cacheRoot?: string) {
    this.cacheRoot = cacheRoot ? path.resolve(cacheRoot) : getHlsCacheRootDir();
    if (!fs.existsSync(this.cacheRoot)) {
      fs.mkdirSync(this.cacheRoot, { recursive: true });
    }
  }

  getRootDir(): string {
    return this.cacheRoot;
  }

  computeCacheKey(normalizedUrl: string, profile: string, preferHevc = false): string {
    return crypto
      .createHash('sha256')
      .update(`${normalizedUrl}::${profile}::hevc=${preferHevc ? '1' : '0'}`)
      .digest('hex')
      .slice(0, 32);
  }

  getCacheDir(cacheKey: string): string {
    const safeKey = cacheKey.replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeKey) throw new Error('Invalid cache key');
    const resolved = path.resolve(this.cacheRoot, safeKey);
    if (!resolved.startsWith(this.cacheRoot + path.sep)) {
      throw new Error('Cache path traversal rejected');
    }
    return resolved;
  }

  resolveSafeFilePath(cacheDir: string, relativePath: string): string {
    const cleaned = String(relativePath || '')
      .replace(/\\/g, '/')
      .replace(/^\/+/, '');
    if (!cleaned || cleaned.includes('\0') || cleaned.includes('..')) {
      throw new Error('Invalid HLS segment or playlist path');
    }
    const resolvedDir = path.resolve(cacheDir);
    if (!resolvedDir.startsWith(this.cacheRoot + path.sep)) {
      throw new Error('Cache directory outside allowed root');
    }
    const target = path.resolve(resolvedDir, cleaned);
    if (!target.startsWith(resolvedDir + path.sep)) {
      throw new Error('Path traversal outside HLS session directory rejected');
    }
    return target;
  }

  getValidCachedEntry(cacheKey: string): { cacheDir: string; masterPlaylistPath: string; meta: CacheMeta } | null {
    const cacheDir = this.getCacheDir(cacheKey);
    const metaPath = path.join(cacheDir, '.meta.json');
    const masterPath = path.join(cacheDir, 'master.m3u8');

    if (!fs.existsSync(metaPath) || !fs.existsSync(masterPath)) {
      return null;
    }

    try {
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as CacheMeta;
      if (Date.now() > meta.expiresAt) {
        return null;
      }
      meta.lastAccessedAt = Date.now();
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));
      return { cacheDir, masterPlaylistPath: masterPath, meta };
    } catch {
      return null;
    }
  }

  prepareCacheDir(cacheKey: string, redactedSourceUrl: string, profile: string): string {
    const cacheDir = this.getCacheDir(cacheKey);
    if (!fs.existsSync(cacheDir)) {
      fs.mkdirSync(cacheDir, { recursive: true });
    }
    const now = Date.now();
    const meta: CacheMeta = {
      cacheKey,
      redactedSourceUrl,
      profile,
      createdAt: now,
      lastAccessedAt: now,
      expiresAt: now + DEFAULT_CACHE_TTL_MS,
      complete: false,
    };
    fs.writeFileSync(path.join(cacheDir, '.meta.json'), JSON.stringify(meta, null, 2));
    return cacheDir;
  }

  markComplete(cacheKey: string): void {
    const cacheDir = this.getCacheDir(cacheKey);
    const metaPath = path.join(cacheDir, '.meta.json');
    if (!fs.existsSync(metaPath)) return;
    try {
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as CacheMeta;
      meta.complete = true;
      meta.lastAccessedAt = Date.now();
      meta.expiresAt = Date.now() + DEFAULT_CACHE_TTL_MS;
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2));
    } catch {
      // Ignore metadata update failure
    }
  }

  removeEntry(cacheKey: string): boolean {
    const cacheDir = this.getCacheDir(cacheKey);
    if (!fs.existsSync(cacheDir)) return false;
    fs.rmSync(cacheDir, { recursive: true, force: true });
    return true;
  }

  getDiskUsageSummary(): { entryCount: number; totalBytes: number; cacheRoot: string } {
    if (!fs.existsSync(this.cacheRoot)) {
      return { entryCount: 0, totalBytes: 0, cacheRoot: this.cacheRoot };
    }
    const entries = fs.readdirSync(this.cacheRoot, { withFileTypes: true }).filter((d) => d.isDirectory());
    let totalBytes = 0;

    const sumDir = (dir: string) => {
      for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, item.name);
        if (item.isDirectory()) sumDir(full);
        else if (item.isFile()) {
          try {
            totalBytes += fs.statSync(full).size;
          } catch {}
        }
      }
    };

    for (const d of entries) {
      sumDir(path.join(this.cacheRoot, d.name));
    }
    return { entryCount: entries.length, totalBytes, cacheRoot: this.cacheRoot };
  }
}
