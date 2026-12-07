import fs from 'node:fs';
import path from 'node:path';
import type { CacheMeta, HLSCacheManager } from './HLSCacheManager.ts';
import type { StreamingSessionManager } from './StreamingSessionManager.ts';

export class StreamCleanupService {
  private timer: NodeJS.Timeout | null = null;

  constructor(
    private readonly cacheManager: HLSCacheManager,
    private readonly sessionManager: StreamingSessionManager
  ) {}

  runCleanup(): { removedCacheEntries: number; prunedSessions: number } {
    const cacheRoot = this.cacheManager.getRootDir();
    let removedCacheEntries = 0;
    let prunedSessions = 0;
    const now = Date.now();

    if (fs.existsSync(cacheRoot)) {
      const entries = fs.readdirSync(cacheRoot, { withFileTypes: true }).filter((d) => d.isDirectory());
      for (const entry of entries) {
        const dirPath = path.join(cacheRoot, entry.name);
        const metaPath = path.join(dirPath, '.meta.json');
        let shouldDelete = false;

        if (!fs.existsSync(metaPath)) {
          const stats = fs.statSync(dirPath);
          if (now - stats.mtimeMs > 30 * 60 * 1000) {
            shouldDelete = true;
          }
        } else {
          try {
            const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as CacheMeta;
            const incompleteStale = !meta.complete && now - meta.createdAt > 30 * 60 * 1000;
            const expired = now > meta.expiresAt;
            if (incompleteStale || expired) {
              shouldDelete = true;
            }
          } catch {
            shouldDelete = true;
          }
        }

        if (shouldDelete) {
          fs.rmSync(dirPath, { recursive: true, force: true });
          removedCacheEntries += 1;
        }
      }
    }

    for (const session of this.sessionManager.listAll()) {
      if (now > session.expiresAt || (session.status === 'failed' && now - session.updatedAt > 15 * 60 * 1000)) {
        this.sessionManager.delete(session.sessionId);
        prunedSessions += 1;
      }
    }

    return { removedCacheEntries, prunedSessions };
  }

  startScheduler(intervalMs = 15 * 60 * 1000): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      try {
        this.runCleanup();
      } catch (err) {
        console.error('[StreamCleanupService] Cleanup error:', err);
      }
    }, intervalMs);
    this.timer.unref?.();
  }

  stopScheduler(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
