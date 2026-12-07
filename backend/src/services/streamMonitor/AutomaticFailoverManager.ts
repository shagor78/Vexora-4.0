import { asc, eq } from 'drizzle-orm';
import { db } from '../../../../database/index.ts';
import { channels, channelStreams } from '../../../../database/schema/index.ts';
import { playbackSessionManager } from './PlaybackSessionManager.ts';
import { sourcePriorityManager } from './SourcePriorityManager.ts';
import {
  formatPublicSourceName,
  sanitizePublicError,
  toCanonicalHealthStatus,
  toMonitorState,
} from './sourceNaming.ts';
import { streamMonitoringLogger } from './StreamMonitoringLogger.ts';
import type { MonitorConfig, PublicLiveSource } from './types.ts';

function toIsoStringOrNull(val: Date | string | null | undefined): string | null {
  if (!val) return null;
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val.toISOString();
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export class AutomaticFailoverManager {
  buildPublicSources(
    channelName: string,
    streams: Array<typeof channelStreams.$inferSelect>,
    activeStreamId: number | null
  ): PublicLiveSource[] {
    const activeOnly = streams
      .filter((s) => s.isActive)
      .sort(
        (a, b) =>
          (a.dynamicPriority || a.priority || 999) - (b.dynamicPriority || b.priority || 999) ||
          (a.manualPriority || a.priority || 999) - (b.manualPriority || b.priority || 999) ||
          a.id - b.id
      );

    return activeOnly.map((s, idx) => {
      const sourceIndex = s.configuredOrder && s.configuredOrder > 0 ? s.configuredOrder : idx + 1;
      const configuredPriority = s.manualPriority || s.priority || sourceIndex;
      const effectivePriority = s.dynamicPriority || idx + 1;
      const healthStatus = (s.healthStatus as PublicLiveSource['healthStatus']) || 'unknown';
      return {
        id: s.id,
        channelId: s.channelId,
        sourceIndex,
        displayName: formatPublicSourceName(channelName, sourceIndex),
        configuredPriority,
        effectivePriority,
        dynamicPriority: effectivePriority,
        priority: configuredPriority,
        healthStatus,
        canonicalHealthStatus: toCanonicalHealthStatus(healthStatus),
        monitorState: toMonitorState(healthStatus),
        healthScore: typeof s.healthScore === 'number' ? s.healthScore : 80,
        isPrimaryLocked: Boolean(s.isPrimaryLocked),
        isActiveSource: activeStreamId ? s.id === activeStreamId : idx === 0,
        responseTimeMs: s.responseTimeMs ?? null,
        startupDelayMs: s.startupDelayMs ?? null,
        lastCheckedAt: toIsoStringOrNull(s.lastCheckedAt),
        lastTransitionAt: toIsoStringOrNull(s.lastTransitionAt),
        playbackUrl: `/api/live/streams/${s.id}/manifest.m3u8`,
        lastError: sanitizePublicError(s.lastError),
      };
    });
  }

  async handleFailureAndFailover(params: {
    channelId: number;
    failedStreamId: number;
    triggerType: 'automatic' | 'player_report' | 'manual_override';
    reason: string;
    config: MonitorConfig;
    applyCooldown?: boolean;
  }): Promise<{
    switched: boolean;
    fromStreamId: number | null;
    toStreamId: number | null;
    affectedSessions: number;
  }> {
    const { channelId, failedStreamId, triggerType, reason, config, applyCooldown = true } = params;

    const [failedRow] = await db
      .select()
      .from(channelStreams)
      .where(eq(channelStreams.id, failedStreamId));

    const fromScore = failedRow?.healthScore ?? null;

    if (failedRow && applyCooldown) {
      const shouldCooldown =
        triggerType === 'player_report' || (failedRow.consecutiveFailures || 0) >= 2;
      if (shouldCooldown) {
        const cooldownUntil = new Date(Date.now() + Math.max(15, config.cooldownSec) * 1000);
        await db
          .update(channelStreams)
          .set({
            cooldownUntil,
            isPrimaryLocked: false,
            updatedAt: new Date(),
          })
          .where(eq(channelStreams.id, failedRow.id));
      }
    }

    const evalRes = await sourcePriorityManager.evaluateAndPersistChannelPriorities(
      channelId,
      config,
      { allowAutoSwitch: true }
    );

    const [ch] = await db.select().from(channels).where(eq(channels.id, channelId));
    const updatedStreams = await db
      .select()
      .from(channelStreams)
      .where(eq(channelStreams.channelId, channelId))
      .orderBy(asc(channelStreams.dynamicPriority), asc(channelStreams.priority), asc(channelStreams.id));

    const publicSources = ch
      ? this.buildPublicSources(ch.name, updatedStreams, evalRes.activeStreamId)
      : [];

    if (evalRes.switched && evalRes.activeStreamId) {
      const now = new Date();
      await db
        .update(channels)
        .set({
          failoverCount: (ch?.failoverCount || 0) + 1,
          lastFailoverAt: now,
          updatedAt: now,
        })
        .where(eq(channels.id, channelId));

      if (failedRow) {
        await db
          .update(channelStreams)
          .set({
            failoverCount: (failedRow.failoverCount || 0) + 1,
            updatedAt: now,
          })
          .where(eq(channelStreams.id, failedRow.id));
      }

      const targetSource = publicSources.find((s) => s.id === evalRes.activeStreamId) || null;
      const affectedSessions = playbackSessionManager.broadcastChannelEvent(channelId, {
        type: 'failover',
        channelId,
        activeStreamId: evalRes.activeStreamId,
        activeSourceIndex: targetSource?.sourceIndex ?? null,
        activeDisplayName: targetSource?.displayName ?? null,
        reason: sanitizePublicError(reason) || 'Switched to healthy backup source',
        sources: publicSources,
        timestamp: now.toISOString(),
      });

      const toScore = evalRes.scoresByStreamId.get(evalRes.activeStreamId) ?? null;

      await streamMonitoringLogger.logFailoverEvent({
        channelId,
        fromStreamId: evalRes.previousActiveStreamId,
        toStreamId: evalRes.activeStreamId,
        triggerType,
        reason,
        fromScore,
        toScore,
        affectedSessions,
      });

      return {
        switched: true,
        fromStreamId: evalRes.previousActiveStreamId,
        toStreamId: evalRes.activeStreamId,
        affectedSessions,
      };
    }

    // Check if channel lost all healthy/degraded playable sources
    const activeStreams = updatedStreams.filter((s) => s.isActive);
    if (ch && activeStreams.length > 0 && !activeStreams.some((s) => s.healthStatus === 'healthy')) {
      await streamMonitoringLogger.logCriticalChannelOutage(
        channelId,
        ch.name,
        activeStreams.length
      );
    }

    return {
      switched: false,
      fromStreamId: evalRes.previousActiveStreamId,
      toStreamId: evalRes.activeStreamId,
      affectedSessions: 0,
    };
  }
}

export const automaticFailoverManager = new AutomaticFailoverManager();
