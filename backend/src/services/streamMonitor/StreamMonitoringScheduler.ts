import { asc, eq } from 'drizzle-orm';
import { db } from '../../../../database/index.ts';
import { channels, channelStreams } from '../../../../database/schema/index.ts';
import { playbackSessionManager } from './PlaybackSessionManager.ts';
import type { MonitorConfig } from './types.ts';

export interface SchedulerCallbacks {
  getConfig: () => Promise<MonitorConfig>;
  checkChannel: (channelId: number, options: { deepProbe: boolean }) => Promise<void>;
}

export class StreamMonitoringScheduler {
  private callbacks: SchedulerCallbacks;
  private activeTimer: NodeJS.Timeout | null = null;
  private standbyTimer: NodeJS.Timeout | null = null;
  private warmupTimer: NodeJS.Timeout | null = null;
  private runningActiveTick = false;
  private runningStandbyTick = false;
  private checkingChannels = new Set<number>();
  private lastDeepProbeByChannel = new Map<number, number>();
  private lastSweepAt: string | null = null;
  private active = false;

  constructor(callbacks: SchedulerCallbacks) {
    this.callbacks = callbacks;
  }

  async start(): Promise<void> {
    if (this.active) return;
    this.active = true;
    playbackSessionManager.startCleanupTimer();

    const cfg = await this.callbacks.getConfig().catch(() => ({
      enabled: true,
      autoFailoverEnabled: true,
      activeIntervalSec: 15,
      standbyIntervalSec: 30,
      deepProbeIntervalSec: 180,
      hysteresisMargin: 15,
      stabilityChecks: 2,
      recoveryThreshold: 3,
      cooldownSec: 90,
      maxConcurrency: 8,
      connectTimeoutMs: 8000,
      validationTimeoutMs: 8000,
      probeRetries: 1,
    }));

    if (!cfg.enabled) return;

    const activeMs = Math.max(5000, cfg.activeIntervalSec * 1000);
    const standbyMs = Math.max(10000, cfg.standbyIntervalSec * 1000);

    this.activeTimer = setInterval(() => {
      void this.runActiveChannelsTick();
    }, activeMs);
    this.activeTimer.unref();

    this.standbyTimer = setInterval(() => {
      void this.runStandbyBatchTick();
    }, standbyMs);
    this.standbyTimer.unref();

    if (process.env.NODE_ENV !== 'test') {
      this.warmupTimer = setTimeout(() => {
        this.warmupTimer = null;
        void this.runStandbyBatchTick();
      }, 5000);
      this.warmupTimer.unref();
    }
  }

  stop(): void {
    this.active = false;
    if (this.warmupTimer) {
      clearTimeout(this.warmupTimer);
      this.warmupTimer = null;
    }
    if (this.activeTimer) {
      clearInterval(this.activeTimer);
      this.activeTimer = null;
    }
    if (this.standbyTimer) {
      clearInterval(this.standbyTimer);
      this.standbyTimer = null;
    }
    playbackSessionManager.stopCleanupTimer();
  }

  async restart(): Promise<void> {
    this.stop();
    await this.start();
  }

  isRunning(): boolean {
    return this.active;
  }

  getLastSweepAt(): string | null {
    return this.lastSweepAt;
  }

  markSweepCompleted() {
    this.lastSweepAt = new Date().toISOString();
  }

  private async runWorkerPool(
    channelIds: number[],
    concurrency: number,
    yieldBetweenMs = 0
  ): Promise<void> {
    if (channelIds.length === 0) return;
    let cursor = 0;
    const workerCount = Math.max(1, Math.min(concurrency, channelIds.length));

    const workers = Array.from({ length: workerCount }, async () => {
      while (this.active) {
        const idx = cursor;
        cursor += 1;
        if (idx >= channelIds.length) break;

        const chId = channelIds[idx];
        if (this.checkingChannels.has(chId)) continue;

        this.checkingChannels.add(chId);
        try {
          // Background sweeps use lightweight HTTP/HLS playlist + segment verification (never spawn ffmpeg subprocesses)
          await this.callbacks.checkChannel(chId, { deepProbe: false }).catch((err) => {
            console.error(`[IntelligentStreamMonitor] Channel ${chId} check error:`, err);
          });
        } finally {
          this.checkingChannels.delete(chId);
        }

        if (yieldBetweenMs > 0) {
          await new Promise((r) => setTimeout(r, yieldBetweenMs));
        }
      }
    });

    await Promise.all(workers);
  }

  async runActiveChannelsTick(): Promise<void> {
    if (!this.active || this.runningActiveTick) return;
    this.runningActiveTick = true;
    try {
      const cfg = await this.callbacks.getConfig();
      if (!cfg.enabled) return;

      const activeChannelIds = playbackSessionManager.getActiveChannelIds();
      if (activeChannelIds.length === 0) return;

      await this.runWorkerPool(
        activeChannelIds,
        Math.max(2, Math.min(cfg.maxConcurrency, 6)),
        0
      );
      this.lastSweepAt = new Date().toISOString();
    } finally {
      this.runningActiveTick = false;
    }
  }

  async runStandbyBatchTick(): Promise<void> {
    if (!this.active || this.runningStandbyTick) return;
    this.runningStandbyTick = true;
    try {
      const cfg = await this.callbacks.getConfig();
      if (!cfg.enabled) return;

      const [allPublished, activeStreams] = await Promise.all([
        db
          .select({
            id: channels.id,
            currentHealthStatus: channels.currentHealthStatus,
            lastCheckedAt: channels.lastCheckedAt,
          })
          .from(channels)
          .where(eq(channels.isPublished, true))
          .orderBy(asc(channels.sortOrder), asc(channels.id)),
        db
          .select({
            channelId: channelStreams.channelId,
            consecutiveFailures: channelStreams.consecutiveFailures,
            healthStatus: channelStreams.healthStatus,
          })
          .from(channelStreams)
          .where(eq(channelStreams.isActive, true)),
      ]);

      if (allPublished.length === 0) return;

      const streamCountByChannel = new Map<number, number>();
      const allDeadByChannel = new Map<number, boolean>();
      for (const s of activeStreams) {
        streamCountByChannel.set(s.channelId, (streamCountByChannel.get(s.channelId) || 0) + 1);
        const prevAllDead = allDeadByChannel.get(s.channelId) ?? true;
        const isConfirmedDead = s.healthStatus === 'offline' && (s.consecutiveFailures || 0) >= 3;
        allDeadByChannel.set(s.channelId, prevAllDead && isConfirmedDead);
      }

      const now = Date.now();
      const activeSet = new Set(playbackSessionManager.getActiveChannelIds());
      const standbyIds = allPublished
        .filter((ch) => {
          if (activeSet.has(ch.id)) return false;
          // Skip channels with zero active streams
          if (!streamCountByChannel.get(ch.id)) return false;
          // Re-check persistently offline standby channels at a gentler 120s cadence so live viewers keep full network headroom
          if (
            allDeadByChannel.get(ch.id) &&
            ch.lastCheckedAt &&
            now - new Date(ch.lastCheckedAt).getTime() < 120_000
          ) {
            return false;
          }
          return true;
        })
        .map((c) => c.id);

      if (standbyIds.length === 0) return;

      const hasActiveViewers = activeSet.size > 0;
      const channelConcurrency = hasActiveViewers
        ? Math.max(1, Math.min(cfg.maxConcurrency, 2))
        : Math.max(2, Math.min(cfg.maxConcurrency, 3));
      const yieldMs = hasActiveViewers ? 60 : 25;
      await this.runWorkerPool(standbyIds, channelConcurrency, yieldMs);
      this.lastSweepAt = new Date().toISOString();
    } finally {
      this.runningStandbyTick = false;
    }
  }
}
