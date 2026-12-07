import { asc, eq } from 'drizzle-orm';
import { db } from '../../../../database/index.ts';
import { channels, channelStreams } from '../../../../database/schema/index.ts';
import type { MonitorConfig, PriorityEvaluationResult } from './types.ts';

interface StreamCandidate {
  row: typeof channelStreams.$inferSelect;
  score: number;
  tier: number;
  configuredPriority: number;
}

export class SourcePriorityManager {
  computeHealthScore(
    stream: typeof channelStreams.$inferSelect,
    nowMs = Date.now()
  ): number {
    if (!stream.isActive) return 0;

    const status = stream.healthStatus || 'unknown';
    const responseMs = stream.responseTimeMs ?? 600;
    const startupMs = stream.startupDelayMs ?? responseMs;
    const inCooldown = Boolean(
      stream.cooldownUntil && new Date(stream.cooldownUntil).getTime() > nowMs
    );

    if (status === 'offline') {
      const penalty = Math.min(12, (stream.consecutiveFailures || 0) * 3);
      return Math.max(0, 15 - penalty);
    }

    if (status === 'unknown') {
      const penalty = Math.min(20, (stream.consecutiveFailures || 0) * 5);
      return Math.max(40, 78 - penalty);
    }

    let score = status === 'healthy' ? 74 : 42;

    if (stream.videoOk) score += 10;
    if (stream.audioOk) score += 5;

    // Latency bonus (0..6 pts)
    if (responseMs <= 400) score += 6;
    else if (responseMs <= 1000) score += 4;
    else if (responseMs <= 2200) score += 2;
    else if (responseMs > 4000) score -= 5;

    // Startup delay bonus (0..5 pts)
    if (startupMs <= 600) score += 5;
    else if (startupMs <= 1500) score += 3;
    else if (startupMs <= 3000) score += 1;
    else if (startupMs > 4500) score -= 4;

    // Stability & penalty factors
    score -= Math.min(20, (stream.consecutiveFailures || 0) * 6);
    score -= Math.min(12, (stream.failoverCount || 0) * 2);
    score -= Math.min(12, (stream.staleSequenceCount || 0) * 3);
    if (inCooldown) score -= 22;

    if (status === 'degraded') {
      return Math.max(18, Math.min(64, Math.round(score)));
    }
    return Math.max(25, Math.min(100, Math.round(score)));
  }

  private getTier(stream: typeof channelStreams.$inferSelect, nowMs: number): number {
    if (!stream.isActive) return 4;
    const inCooldown = Boolean(
      stream.cooldownUntil && new Date(stream.cooldownUntil).getTime() > nowMs
    );
    if (stream.healthStatus === 'healthy') {
      return inCooldown ? 2 : 0;
    }
    if (stream.healthStatus === 'unknown') return 1;
    if (stream.healthStatus === 'degraded') return 2;
    return 3; // offline / down
  }

  private getConfiguredPriority(stream: typeof channelStreams.$inferSelect, fallbackIdx: number): number {
    if (stream.manualPriority && stream.manualPriority > 0) return stream.manualPriority;
    if (stream.priority && stream.priority > 0) return stream.priority;
    if (stream.configuredOrder && stream.configuredOrder > 0) return stream.configuredOrder;
    return fallbackIdx + 1;
  }

  async evaluateAndPersistChannelPriorities(
    channelId: number,
    config: MonitorConfig,
    options?: { allowAutoSwitch?: boolean }
  ): Promise<PriorityEvaluationResult> {
    const [ch] = await db.select().from(channels).where(eq(channels.id, channelId));
    const streamRows = await db
      .select()
      .from(channelStreams)
      .where(eq(channelStreams.channelId, channelId))
      .orderBy(
        asc(channelStreams.manualPriority),
        asc(channelStreams.priority),
        asc(channelStreams.configuredOrder),
        asc(channelStreams.id)
      );

    if (!ch || streamRows.length === 0) {
      return {
        channelId,
        activeStreamId: ch?.activeStreamId ?? null,
        switched: false,
        restoredPrimary: false,
        previousActiveStreamId: ch?.activeStreamId ?? null,
        reason: 'No configured streams',
        scoresByStreamId: new Map(),
        prioritiesByStreamId: new Map(),
      };
    }

    const nowMs = Date.now();
    const candidates: StreamCandidate[] = streamRows.map((row, idx) => ({
      row,
      score: this.computeHealthScore(row, nowMs),
      tier: this.getTier(row, nowMs),
      configuredPriority: this.getConfiguredPriority(row, idx),
    }));

    // Rank strictly:
    // Tier 0: healthy (not in cooldown) -> primaryLocked first -> admin configuredPriority asc -> latency asc -> score desc -> configuredOrder asc
    // Tier 1: unknown -> configuredPriority asc -> score desc
    // Tier 2: degraded / cooldown -> score desc -> configuredPriority asc
    // Tier 3: offline / down -> configuredPriority asc
    // Tier 4: inactive
    candidates.sort((a, b) => {
      if (a.tier !== b.tier) return a.tier - b.tier;

      if (a.tier === 0) {
        const lockA = a.row.isPrimaryLocked ? 0 : 1;
        const lockB = b.row.isPrimaryLocked ? 0 : 1;
        if (lockA !== lockB) return lockA - lockB;

        if (a.configuredPriority !== b.configuredPriority) {
          return a.configuredPriority - b.configuredPriority;
        }

        const latA = a.row.responseTimeMs ?? Number.MAX_SAFE_INTEGER;
        const latB = b.row.responseTimeMs ?? Number.MAX_SAFE_INTEGER;
        if (latA !== latB) return latA - latB;

        if (b.score !== a.score) return b.score - a.score;
      } else {
        if (b.score !== a.score) return b.score - a.score;
        if (a.configuredPriority !== b.configuredPriority) {
          return a.configuredPriority - b.configuredPriority;
        }
      }

      const ordA = a.row.configuredOrder || a.row.id;
      const ordB = b.row.configuredOrder || b.row.id;
      return ordA - ordB || a.row.id - b.row.id;
    });

    const previousActiveStreamId = ch.activeStreamId ?? null;
    const currentActive = candidates.find((c) => c.row.id === previousActiveStreamId) || null;
    const topCandidate = candidates.find((c) => c.row.isActive) || candidates[0];

    let chosen = currentActive;
    let reason = 'Retained current active primary source';
    let restoredPrimary = false;
    const allowAutoSwitch =
      (options?.allowAutoSwitch ?? true) &&
      ch.autoFailoverEnabled !== false &&
      config.autoFailoverEnabled;

    if (!chosen || !chosen.row.isActive) {
      chosen = topCandidate;
      reason = 'Selected best available initial source';
    } else if (topCandidate && topCandidate.row.id !== chosen.row.id) {
      const currentIsHealthy = chosen.tier === 0 && chosen.row.healthStatus === 'healthy';

      if (topCandidate.row.isPrimaryLocked && topCandidate.tier === 0) {
        chosen = topCandidate;
        reason = 'Admin primary lock active on healthy source';
      } else if (!currentIsHealthy && allowAutoSwitch) {
        const isOffline = chosen.row.healthStatus === 'offline' || chosen.tier >= 3;
        if (
          isOffline ||
          topCandidate.tier < chosen.tier ||
          topCandidate.score >= chosen.score + config.hysteresisMargin
        ) {
          chosen = topCandidate;
          reason =
            currentActive?.row.healthStatus === 'offline'
              ? 'Primary source went offline; switched to best healthy backup'
              : 'Primary source degraded; switched to healthier backup';
        }
      } else if (
        currentIsHealthy &&
        allowAutoSwitch &&
        !chosen.row.isPrimaryLocked &&
        topCandidate.tier === 0 &&
        topCandidate.configuredPriority < chosen.configuredPriority
      ) {
        // Configured higher-priority source (e.g. P1) has verified recovery; restore effective priority cleanly
        chosen = topCandidate;
        restoredPrimary = true;
        reason = `Restored configured priority P${topCandidate.configuredPriority} source after healthy recovery`;
      }
    }

    // Order effective runtime priorities placing chosen active stream at P1 while NEVER mutating admin configured priority
    const ordered = [
      ...(chosen ? [chosen] : []),
      ...candidates.filter((c) => !chosen || c.row.id !== chosen.row.id),
    ];

    const scoresByStreamId = new Map<number, number>();
    const prioritiesByStreamId = new Map<number, number>();

    for (let i = 0; i < ordered.length; i += 1) {
      const cand = ordered[i];
      const nextEffectivePriority = i + 1;
      scoresByStreamId.set(cand.row.id, cand.score);
      prioritiesByStreamId.set(cand.row.id, nextEffectivePriority);

      if (
        cand.row.healthScore !== cand.score ||
        cand.row.dynamicPriority !== nextEffectivePriority
      ) {
        await db
          .update(channelStreams)
          .set({
            healthScore: cand.score,
            dynamicPriority: nextEffectivePriority,
            updatedAt: new Date(),
          })
          .where(eq(channelStreams.id, cand.row.id));
      }
    }

    const nextActiveId = chosen?.row.id ?? null;
    const switched = Boolean(nextActiveId && nextActiveId !== previousActiveStreamId);

    if (switched || ch.activeStreamId !== nextActiveId) {
      await db
        .update(channels)
        .set({
          activeStreamId: nextActiveId,
          updatedAt: new Date(),
        })
        .where(eq(channels.id, channelId));
    }

    return {
      channelId,
      activeStreamId: nextActiveId,
      switched,
      restoredPrimary,
      previousActiveStreamId,
      reason,
      scoresByStreamId,
      prioritiesByStreamId,
    };
  }
}

export const sourcePriorityManager = new SourcePriorityManager();
