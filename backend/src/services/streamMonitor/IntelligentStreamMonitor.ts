import os from 'node:os';
import { asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '../../../../database/index.ts';
import {
  channels,
  channelStreams,
  streamFailoverEvents,
  streamHealthLogs,
  systemSettings,
} from '../../../../database/schema/index.ts';
import { appCache } from '../cache.ts';
import { automaticFailoverManager } from './AutomaticFailoverManager.ts';
import { liveRelayCache } from './LiveRelayCache.ts';
import { playbackSessionManager } from './PlaybackSessionManager.ts';
import { sourcePriorityManager } from './SourcePriorityManager.ts';
import { sourceRecoveryManager } from './SourceRecoveryManager.ts';
import {
  formatPublicSourceName,
  sanitizePublicError,
  toCanonicalHealthStatus,
  toMonitorState,
} from './sourceNaming.ts';
import { streamHealthChecker } from './StreamHealthChecker.ts';
import { streamMonitoringLogger } from './StreamMonitoringLogger.ts';
import { StreamMonitoringScheduler } from './StreamMonitoringScheduler.ts';
import { probeSemaphore } from './StreamProbeService.ts';
import type { MonitorConfig, PublicLiveSource } from './types.ts';

const DEFAULT_CONFIG: MonitorConfig = {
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
};

export class IntelligentStreamMonitor {
  private scheduler: StreamMonitoringScheduler;
  private cachedConfig: { value: MonitorConfig; expiresAt: number } | null = null;
  private inFlightStreams = new Set<number>();
  private inFlightChannels = new Set<number>();

  constructor() {
    this.scheduler = new StreamMonitoringScheduler({
      getConfig: () => this.getConfig(),
      checkChannel: async (channelId, opts) => {
        await this.checkChannel(channelId, {
          mode: 'scheduled',
          deepProbe: opts.deepProbe,
        });
      },
    });
  }

  async start(): Promise<void> {
    const cfg = await this.getConfig();
    probeSemaphore.setMaxConcurrency(cfg.maxConcurrency);
    await this.scheduler.start();
  }

  stop(): void {
    this.scheduler.stop();
  }

  async getConfig(forceRefresh = false): Promise<MonitorConfig> {
    const now = Date.now();
    if (!forceRefresh && this.cachedConfig && this.cachedConfig.expiresAt > now) {
      return this.cachedConfig.value;
    }

    const rows = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.category, 'streaming'));

    const map = new Map(rows.map((r) => [r.key, r.value]));
    const num = (key: string, fallback: number, min: number, max: number) => {
      const parsed = Number(map.get(key));
      if (!Number.isFinite(parsed)) return fallback;
      return Math.max(min, Math.min(max, Math.round(parsed)));
    };
    const bool = (key: string, fallback: boolean) => {
      const raw = map.get(key);
      if (raw === undefined) return fallback;
      return raw !== 'false' && raw !== '0';
    };

    const config: MonitorConfig = {
      enabled: bool('live_monitor_enabled', DEFAULT_CONFIG.enabled),
      autoFailoverEnabled: bool(
        'live_monitor_auto_failover_enabled',
        DEFAULT_CONFIG.autoFailoverEnabled
      ),
      activeIntervalSec: num(
        'live_monitor_active_interval_sec',
        DEFAULT_CONFIG.activeIntervalSec,
        5,
        120
      ),
      standbyIntervalSec: num(
        'live_monitor_standby_interval_sec',
        DEFAULT_CONFIG.standbyIntervalSec,
        10,
        600
      ),
      deepProbeIntervalSec: num(
        'live_monitor_deep_probe_interval_sec',
        DEFAULT_CONFIG.deepProbeIntervalSec,
        30,
        1800
      ),
      hysteresisMargin: num(
        'live_monitor_hysteresis_margin',
        DEFAULT_CONFIG.hysteresisMargin,
        5,
        50
      ),
      stabilityChecks: num(
        'live_monitor_stability_checks',
        DEFAULT_CONFIG.stabilityChecks,
        1,
        10
      ),
      recoveryThreshold: num(
        'live_monitor_recovery_threshold',
        DEFAULT_CONFIG.recoveryThreshold,
        1,
        10
      ),
      cooldownSec: num('live_monitor_cooldown_sec', DEFAULT_CONFIG.cooldownSec, 10, 600),
      maxConcurrency: num('live_monitor_max_concurrency', DEFAULT_CONFIG.maxConcurrency, 1, 24),
      connectTimeoutMs: num(
        'live_monitor_connect_timeout_ms',
        DEFAULT_CONFIG.connectTimeoutMs,
        1500,
        15000
      ),
      validationTimeoutMs: num(
        'live_monitor_validation_timeout_ms',
        DEFAULT_CONFIG.validationTimeoutMs,
        1500,
        15000
      ),
      probeRetries: num('live_monitor_probe_retries', DEFAULT_CONFIG.probeRetries, 0, 2),
    };

    probeSemaphore.setMaxConcurrency(config.maxConcurrency);
    this.cachedConfig = { value: config, expiresAt: now + 10_000 };
    return config;
  }

  async updateConfig(partial: Partial<MonitorConfig>): Promise<MonitorConfig> {
    const current = await this.getConfig(true);
    const merged: MonitorConfig = {
      enabled: partial.enabled ?? current.enabled,
      autoFailoverEnabled: partial.autoFailoverEnabled ?? current.autoFailoverEnabled,
      activeIntervalSec: Math.max(
        5,
        Math.min(120, Math.round(partial.activeIntervalSec ?? current.activeIntervalSec))
      ),
      standbyIntervalSec: Math.max(
        10,
        Math.min(600, Math.round(partial.standbyIntervalSec ?? current.standbyIntervalSec))
      ),
      deepProbeIntervalSec: Math.max(
        30,
        Math.min(1800, Math.round(partial.deepProbeIntervalSec ?? current.deepProbeIntervalSec))
      ),
      hysteresisMargin: Math.max(
        5,
        Math.min(50, Math.round(partial.hysteresisMargin ?? current.hysteresisMargin))
      ),
      stabilityChecks: Math.max(
        1,
        Math.min(10, Math.round(partial.stabilityChecks ?? current.stabilityChecks))
      ),
      recoveryThreshold: Math.max(
        1,
        Math.min(10, Math.round(partial.recoveryThreshold ?? current.recoveryThreshold))
      ),
      cooldownSec: Math.max(
        10,
        Math.min(600, Math.round(partial.cooldownSec ?? current.cooldownSec))
      ),
      maxConcurrency: Math.max(
        1,
        Math.min(24, Math.round(partial.maxConcurrency ?? current.maxConcurrency))
      ),
      connectTimeoutMs: Math.max(
        1500,
        Math.min(15000, Math.round(partial.connectTimeoutMs ?? current.connectTimeoutMs))
      ),
      validationTimeoutMs: Math.max(
        1500,
        Math.min(15000, Math.round(partial.validationTimeoutMs ?? current.validationTimeoutMs))
      ),
      probeRetries: Math.max(
        0,
        Math.min(2, Math.round(partial.probeRetries ?? current.probeRetries))
      ),
    };

    const entries: Array<[string, string]> = [
      ['live_monitor_enabled', String(merged.enabled)],
      ['live_monitor_auto_failover_enabled', String(merged.autoFailoverEnabled)],
      ['live_monitor_active_interval_sec', String(merged.activeIntervalSec)],
      ['live_monitor_standby_interval_sec', String(merged.standbyIntervalSec)],
      ['live_monitor_deep_probe_interval_sec', String(merged.deepProbeIntervalSec)],
      ['live_monitor_hysteresis_margin', String(merged.hysteresisMargin)],
      ['live_monitor_stability_checks', String(merged.stabilityChecks)],
      ['live_monitor_recovery_threshold', String(merged.recoveryThreshold)],
      ['live_monitor_cooldown_sec', String(merged.cooldownSec)],
      ['live_monitor_max_concurrency', String(merged.maxConcurrency)],
      ['live_monitor_connect_timeout_ms', String(merged.connectTimeoutMs)],
      ['live_monitor_validation_timeout_ms', String(merged.validationTimeoutMs)],
      ['live_monitor_probe_retries', String(merged.probeRetries)],
    ];

    for (const [key, value] of entries) {
      await db
        .insert(systemSettings)
        .values({ key, value, category: 'streaming', description: 'Live monitor setting' })
        .onConflictDoUpdate({
          target: systemSettings.key,
          set: { value, updatedAt: new Date() },
        });
    }

    this.cachedConfig = { value: merged, expiresAt: Date.now() + 10_000 };
    probeSemaphore.setMaxConcurrency(merged.maxConcurrency);
    if (this.scheduler.isRunning()) {
      await this.scheduler.restart();
    }
    return merged;
  }

  async recomputeChannelHealth(
    channelId: number,
    options?: { forceTimestampUpdate?: boolean }
  ): Promise<'healthy' | 'degraded' | 'offline' | 'unknown'> {
    const [[prevChannel], streams] = await Promise.all([
      db
        .select({
          currentHealthStatus: channels.currentHealthStatus,
          lastCheckedAt: channels.lastCheckedAt,
        })
        .from(channels)
        .where(eq(channels.id, channelId)),
      db
        .select()
        .from(channelStreams)
        .where(eq(channelStreams.channelId, channelId))
        .orderBy(asc(channelStreams.dynamicPriority), asc(channelStreams.priority)),
    ]);

    const active = streams.filter((s) => s.isActive);
    let nextStatus: 'healthy' | 'degraded' | 'offline' | 'unknown' = 'unknown';

    if (active.length === 0) {
      nextStatus = 'offline';
    } else if (active.some((s) => s.healthStatus === 'healthy')) {
      const anyFailed = active.some((s) => s.healthStatus === 'offline');
      nextStatus = anyFailed ? 'degraded' : 'healthy';
    } else if (active.some((s) => s.healthStatus === 'degraded')) {
      nextStatus = 'degraded';
    } else if (active.every((s) => s.healthStatus === 'unknown')) {
      nextStatus = 'unknown';
    } else {
      nextStatus = 'offline';
    }

    const now = new Date();
    const statusChanged = !prevChannel || prevChannel.currentHealthStatus !== nextStatus;
    const syncAgeMs = prevChannel?.lastCheckedAt
      ? now.getTime() - new Date(prevChannel.lastCheckedAt).getTime()
      : Number.MAX_SAFE_INTEGER;

    if (statusChanged || options?.forceTimestampUpdate || syncAgeMs >= 120_000) {
      await db
        .update(channels)
        .set({
          currentHealthStatus: nextStatus,
          lastCheckedAt: now,
          updatedAt: now,
        })
        .where(eq(channels.id, channelId));
    }

    if (statusChanged) {
      appCache.invalidatePrefix('channels:');
      appCache.invalidatePrefix('homepage:');
    }
    return nextStatus;
  }

  async checkSingleStream(
    streamId: number,
    options?: {
      mode?: 'scheduled' | 'manual_test' | 'failover_verify';
      deepProbe?: boolean;
      allowLoopbackForTests?: boolean;
      skipPriorityEval?: boolean;
    }
  ) {
    const mode = options?.mode ?? 'scheduled';
    const [stream] = await db.select().from(channelStreams).where(eq(channelStreams.id, streamId));
    if (!stream) {
      throw new Error('Stream not found');
    }

    if (this.inFlightStreams.has(streamId)) {
      const channelStatus = await this.recomputeChannelHealth(stream.channelId);
      return {
        stream,
        probe: {
          isPlayable: stream.healthStatus === 'healthy' || stream.healthStatus === 'degraded',
          healthStatus: (stream.healthStatus === 'unknown' ? 'offline' : stream.healthStatus) as
            | 'healthy'
            | 'degraded'
            | 'offline',
          responseTimeMs: stream.responseTimeMs || 0,
          httpStatus: stream.lastHttpStatus,
          details: stream.lastError || 'Check already in progress',
          playlistInfo: (stream.playlistDetails as any) || {
            type: 'invalid',
            variants: 0,
            segments: 0,
          },
        },
        logEntry: null,
        channelStatus,
        failover: null,
      };
    }

    this.inFlightStreams.add(streamId);
    try {
      const config = await this.getConfig();
      const previousStatus = stream.healthStatus;

      const verdict = await streamHealthChecker.checkSource({
        streamUrl: stream.streamUrl,
        deepProbe: options?.deepProbe ?? mode === 'manual_test',
        previousMediaSequence: stream.lastMediaSequence,
        previousStaleCount: stream.staleSequenceCount,
        allowLoopbackForTests: options?.allowLoopbackForTests,
        connectTimeoutMs: config.connectTimeoutMs,
        validationTimeoutMs: config.validationTimeoutMs,
        retries:
          stream.healthStatus === 'offline' && mode === 'scheduled' ? 0 : config.probeRetries,
      });

      const recovery = sourceRecoveryManager.evaluateRecovery({
        previousStatus,
        previousConsecutiveSuccesses: stream.consecutiveSuccesses || 0,
        previousConsecutiveFailures: stream.consecutiveFailures || 0,
        verdict,
        config,
        bypassThreshold: mode === 'manual_test',
      });

      const now = new Date();
      const cooldownCleared = recovery.effectiveStatus === 'healthy' ? null : stream.cooldownUntil;
      const nextLastError =
        recovery.effectiveStatus === 'healthy' ? null : recovery.recoveryNote || verdict.details;

      const statusChanged = previousStatus !== recovery.effectiveStatus;
      const errorChanged = (stream.lastError || null) !== (nextLastError || null);
      const countersChanged =
        (stream.consecutiveFailures || 0) !== recovery.consecutiveFailures ||
        (stream.consecutiveSuccesses || 0) !== recovery.consecutiveSuccesses ||
        (stream.staleSequenceCount || 0) !== verdict.staleSequenceCount;
      const seqChanged =
        (verdict.mediaSequenceKey ?? stream.lastMediaSequence ?? null) !==
        (stream.lastMediaSequence ?? null);
      const latencyShifted =
        stream.responseTimeMs == null ||
        Math.abs(verdict.responseTimeMs - stream.responseTimeMs) >
          Math.max(250, stream.responseTimeMs * 0.25);
      const syncAgeMs = stream.lastCheckedAt
        ? now.getTime() - new Date(stream.lastCheckedAt).getTime()
        : Number.MAX_SAFE_INTEGER;
      const syncExpired = syncAgeMs >= 120_000;
      const cooldownChanged =
        (cooldownCleared ? new Date(cooldownCleared).getTime() : null) !==
        (stream.cooldownUntil ? new Date(stream.cooldownUntil).getTime() : null);

      const shouldPersistStream =
        mode === 'manual_test' ||
        statusChanged ||
        recovery.recoveredNow ||
        errorChanged ||
        countersChanged ||
        seqChanged ||
        latencyShifted ||
        syncExpired ||
        cooldownChanged;

      let updated = stream;
      if (shouldPersistStream) {
        const [saved] = await db
          .update(channelStreams)
          .set({
            healthStatus: recovery.effectiveStatus,
            responseTimeMs: verdict.responseTimeMs,
            startupDelayMs: verdict.startupDelayMs,
            lastHttpStatus: verdict.httpStatus,
            lastError: nextLastError,
            videoOk: verdict.videoOk,
            audioOk: verdict.audioOk,
            lastCheckedAt: now,
            lastTransitionAt:
              statusChanged || recovery.recoveredNow ? now : stream.lastTransitionAt,
            lastSuccessAt: verdict.isPlayable ? now : stream.lastSuccessAt,
            lastFailureAt: !verdict.isPlayable ? now : stream.lastFailureAt,
            lastRecoveryAt: recovery.recoveredNow ? now : stream.lastRecoveryAt,
            cooldownUntil: cooldownCleared,
            consecutiveFailures: recovery.consecutiveFailures,
            consecutiveSuccesses: recovery.consecutiveSuccesses,
            lastMediaSequence: verdict.mediaSequenceKey ?? stream.lastMediaSequence,
            staleSequenceCount: verdict.staleSequenceCount,
            playlistDetails: verdict.playlistInfo as unknown as Record<string, unknown>,
            updatedAt: now,
          })
          .where(eq(channelStreams.id, stream.id))
          .returning();
        if (saved) updated = saved;
      }

      let eventType = mode === 'manual_test' ? 'manual_test' : 'checked';
      if (previousStatus !== 'offline' && recovery.effectiveStatus === 'offline') {
        eventType = 'failed';
      } else if (recovery.recoveredNow) {
        eventType = 'recovered';
      }

      const shouldLogEvent =
        mode === 'manual_test' ||
        statusChanged ||
        recovery.recoveredNow ||
        eventType === 'failed' ||
        eventType === 'recovered';

      const logEntry = shouldLogEvent
        ? await streamMonitoringLogger.logHealthEvent({
            channelId: stream.channelId,
            streamId: stream.id,
            eventType,
            previousStatus,
            newStatus: recovery.effectiveStatus,
            responseTimeMs: verdict.responseTimeMs,
            httpStatus: verdict.httpStatus,
            isPlayableHls: verdict.isPlayable,
            details: recovery.recoveryNote || verdict.details,
          })
        : null;

      let failoverResult: {
        switched: boolean;
        fromStreamId: number | null;
        toStreamId: number | null;
        affectedSessions: number;
      } | null = null;

      if (!options?.skipPriorityEval) {
        const [ch] = await db
          .select()
          .from(channels)
          .where(eq(channels.id, stream.channelId));

        const isActiveStream = ch?.activeStreamId === stream.id;
        if (isActiveStream && recovery.effectiveStatus === 'offline') {
          failoverResult = await automaticFailoverManager.handleFailureAndFailover({
            channelId: stream.channelId,
            failedStreamId: stream.id,
            triggerType: 'automatic',
            reason: verdict.details,
            config,
          });
        } else {
          const evalRes = await sourcePriorityManager.evaluateAndPersistChannelPriorities(
            stream.channelId,
            config
          );
          if (evalRes.switched && evalRes.activeStreamId && ch) {
            const streamsAfter = await db
              .select()
              .from(channelStreams)
              .where(eq(channelStreams.channelId, stream.channelId))
              .orderBy(asc(channelStreams.dynamicPriority));
            const publicSources = automaticFailoverManager.buildPublicSources(
              ch.name,
              streamsAfter,
              evalRes.activeStreamId
            );
            const activeSource = publicSources.find((s) => s.id === evalRes.activeStreamId) || null;
            const eventKind = evalRes.restoredPrimary ? 'priority_update' : 'failover';
            const affected = playbackSessionManager.broadcastChannelEvent(stream.channelId, {
              type: eventKind,
              channelId: stream.channelId,
              activeStreamId: evalRes.activeStreamId,
              activeSourceIndex: activeSource?.sourceIndex ?? null,
              activeDisplayName: activeSource?.displayName ?? null,
              reason: evalRes.reason,
              sources: publicSources,
              timestamp: new Date().toISOString(),
            });
            await streamMonitoringLogger.logFailoverEvent({
              channelId: stream.channelId,
              fromStreamId: evalRes.previousActiveStreamId,
              toStreamId: evalRes.activeStreamId,
              triggerType: 'automatic',
              reason: evalRes.reason,
              fromScore: evalRes.previousActiveStreamId
                ? evalRes.scoresByStreamId.get(evalRes.previousActiveStreamId) ?? null
                : null,
              toScore: evalRes.scoresByStreamId.get(evalRes.activeStreamId) ?? null,
              affectedSessions: affected,
            });
            failoverResult = {
              switched: true,
              fromStreamId: evalRes.previousActiveStreamId,
              toStreamId: evalRes.activeStreamId,
              affectedSessions: affected,
            };
          } else if (statusChanged && ch) {
            const streamsAfter = await db
              .select()
              .from(channelStreams)
              .where(eq(channelStreams.channelId, stream.channelId))
              .orderBy(asc(channelStreams.dynamicPriority));
            const publicSources = automaticFailoverManager.buildPublicSources(
              ch.name,
              streamsAfter,
              ch.activeStreamId ?? null
            );
            const activeSource = publicSources.find((s) => s.id === ch.activeStreamId) || null;
            playbackSessionManager.broadcastChannelEvent(stream.channelId, {
              type: 'source_status',
              channelId: stream.channelId,
              activeStreamId: ch.activeStreamId ?? null,
              activeSourceIndex: activeSource?.sourceIndex ?? null,
              activeDisplayName: activeSource?.displayName ?? null,
              sources: publicSources,
              timestamp: new Date().toISOString(),
            });
          }
        }
      }

      const [latestStream] = await db
        .select()
        .from(channelStreams)
        .where(eq(channelStreams.id, stream.id));
      const channelStatus = await this.recomputeChannelHealth(stream.channelId, {
        forceTimestampUpdate: mode === 'manual_test' || statusChanged,
      });

      return {
        stream: latestStream || updated,
        probe: {
          isPlayable: verdict.isPlayable,
          healthStatus: recovery.effectiveStatus,
          canonicalHealthStatus: toCanonicalHealthStatus(recovery.effectiveStatus),
          responseTimeMs: verdict.responseTimeMs,
          startupDelayMs: verdict.startupDelayMs,
          httpStatus: verdict.httpStatus,
          videoOk: verdict.videoOk,
          audioOk: verdict.audioOk,
          details: recovery.recoveryNote || verdict.details,
          playlistInfo: verdict.playlistInfo,
        },
        logEntry,
        channelStatus,
        failover: failoverResult,
      };
    } finally {
      this.inFlightStreams.delete(streamId);
    }
  }

  async checkChannel(
    channelId: number,
    options?: {
      mode?: 'scheduled' | 'manual_test';
      deepProbe?: boolean;
      allowLoopbackForTests?: boolean;
    }
  ) {
    if (this.inFlightChannels.has(channelId) && options?.mode !== 'manual_test') {
      const channelStatus = await this.recomputeChannelHealth(channelId);
      return { results: [], failover: null, channelStatus };
    }

    this.inFlightChannels.add(channelId);
    try {
      const mode = options?.mode ?? 'scheduled';
      const [ch] = await db.select().from(channels).where(eq(channels.id, channelId));
      if (!ch) throw new Error('Channel not found');

      const streamRows = await db
        .select()
        .from(channelStreams)
        .where(eq(channelStreams.channelId, channelId))
        .orderBy(asc(channelStreams.dynamicPriority), asc(channelStreams.priority), asc(channelStreams.id));

      const activeRows = streamRows.filter((s) => s.isActive);
      const previousActiveId = ch.activeStreamId ?? activeRows[0]?.id ?? null;

      // Check all active sources in parallel (bounded by ProbeSemaphore) without triggering premature partial failover
      const results = await Promise.all(
        activeRows.map((s) =>
          this.checkSingleStream(s.id, {
            mode,
            deepProbe: options?.deepProbe,
            allowLoopbackForTests: options?.allowLoopbackForTests,
            skipPriorityEval: true,
          })
        )
      );

      const config = await this.getConfig();
      const updatedStreams = await db
        .select()
        .from(channelStreams)
        .where(eq(channelStreams.channelId, channelId))
        .orderBy(asc(channelStreams.dynamicPriority), asc(channelStreams.priority), asc(channelStreams.id));

      const activeRowAfter = updatedStreams.find((s) => s.id === previousActiveId);
      const activeFailed = !activeRowAfter || activeRowAfter.healthStatus === 'offline';

      let failover: {
        switched: boolean;
        fromStreamId: number | null;
        toStreamId: number | null;
        affectedSessions: number;
      } | null = null;

      if (activeFailed && previousActiveId) {
        failover = await automaticFailoverManager.handleFailureAndFailover({
          channelId,
          failedStreamId: previousActiveId,
          triggerType: 'automatic',
          reason: activeRowAfter?.lastError || 'Active stream failed health check',
          config,
          applyCooldown: true,
        });
      } else {
        const evalRes = await sourcePriorityManager.evaluateAndPersistChannelPriorities(
          channelId,
          config
        );
        if (evalRes.switched && evalRes.activeStreamId) {
          const refreshedStreams = await db
            .select()
            .from(channelStreams)
            .where(eq(channelStreams.channelId, channelId))
            .orderBy(asc(channelStreams.dynamicPriority));
          const publicSources = automaticFailoverManager.buildPublicSources(
            ch.name,
            refreshedStreams,
            evalRes.activeStreamId
          );
          const activeSource = publicSources.find((s) => s.id === evalRes.activeStreamId) || null;
          const eventKind = evalRes.restoredPrimary ? 'priority_update' : 'failover';
          const affected = playbackSessionManager.broadcastChannelEvent(channelId, {
            type: eventKind,
            channelId,
            activeStreamId: evalRes.activeStreamId,
            activeSourceIndex: activeSource?.sourceIndex ?? null,
            activeDisplayName: activeSource?.displayName ?? null,
            reason: evalRes.reason,
            sources: publicSources,
            timestamp: new Date().toISOString(),
          });
          await streamMonitoringLogger.logFailoverEvent({
            channelId,
            fromStreamId: evalRes.previousActiveStreamId,
            toStreamId: evalRes.activeStreamId,
            triggerType: 'automatic',
            reason: evalRes.reason,
            fromScore: evalRes.previousActiveStreamId
              ? evalRes.scoresByStreamId.get(evalRes.previousActiveStreamId) ?? null
              : null,
            toScore: evalRes.scoresByStreamId.get(evalRes.activeStreamId) ?? null,
            affectedSessions: affected,
          });
          failover = {
            switched: true,
            fromStreamId: evalRes.previousActiveStreamId,
            toStreamId: evalRes.activeStreamId,
            affectedSessions: affected,
          };
        }
      }

      const channelStatus = await this.recomputeChannelHealth(channelId, {
        forceTimestampUpdate: mode === 'manual_test',
      });
      this.scheduler.markSweepCompleted();
      return { results, failover, channelStatus };
    } finally {
      this.inFlightChannels.delete(channelId);
    }
  }

  async retryFailedSources(options?: {
    channelId?: number;
    allowLoopbackForTests?: boolean;
  }) {
    const failedRows = options?.channelId
      ? await db
          .select()
          .from(channelStreams)
          .where(eq(channelStreams.channelId, options.channelId))
      : await db
          .select()
          .from(channelStreams)
          .where(inArray(channelStreams.healthStatus, ['offline', 'degraded', 'unknown']));

    const targetRows = failedRows.filter(
      (s) => s.isActive && s.healthStatus !== 'healthy'
    );

    if (targetRows.length === 0) {
      return {
        retriedCount: 0,
        recoveredCount: 0,
        stillDownCount: 0,
        results: [],
      };
    }

    // Clear cooldowns prior to re-probe so recovered sources can re-enter healthy tier
    await Promise.all(
      targetRows.map((s) =>
        db
          .update(channelStreams)
          .set({ cooldownUntil: null, updatedAt: new Date() })
          .where(eq(channelStreams.id, s.id))
      )
    );

    const results = await Promise.all(
      targetRows.map((s) =>
        this.checkSingleStream(s.id, {
          mode: 'manual_test',
          deepProbe: false,
          allowLoopbackForTests: options?.allowLoopbackForTests,
          skipPriorityEval: true,
        })
      )
    );

    const touchedChannels = Array.from(new Set(targetRows.map((s) => s.channelId)));
    const cfg = await this.getConfig();
    for (const chId of touchedChannels) {
      await sourcePriorityManager.evaluateAndPersistChannelPriorities(chId, cfg);
      await this.recomputeChannelHealth(chId, { forceTimestampUpdate: true });
    }

    this.scheduler.markSweepCompleted();

    return {
      retriedCount: results.length,
      recoveredCount: results.filter((r) => r.probe.healthStatus === 'healthy').length,
      stillDownCount: results.filter((r) => r.probe.healthStatus !== 'healthy').length,
      results: results.map((r) => ({
        streamId: r.stream.id,
        channelId: r.stream.channelId,
        healthStatus: r.probe.healthStatus,
        canonicalHealthStatus: toCanonicalHealthStatus(r.probe.healthStatus),
        responseTimeMs: r.probe.responseTimeMs,
      })),
    };
  }

  async runFullSweep(options?: { deepProbe?: boolean; allowLoopbackForTests?: boolean }) {
    const activeChannels = await db
      .select()
      .from(channels)
      .where(eq(channels.isPublished, true))
      .orderBy(asc(channels.sortOrder), asc(channels.id));

    const results: Array<{
      streamId: number;
      channelId: number;
      status: string;
      responseTimeMs: number;
    }> = [];

    const cfg = await this.getConfig();
    const concurrency = Math.max(2, Math.min(cfg.maxConcurrency, 12));
    let cursor = 0;

    const workers = Array.from(
      { length: Math.min(concurrency, Math.max(1, activeChannels.length)) },
      async () => {
        while (true) {
          const idx = cursor;
          cursor += 1;
          if (idx >= activeChannels.length) break;
          const ch = activeChannels[idx];
          try {
            const chRes = await this.checkChannel(ch.id, {
              mode: 'scheduled',
              deepProbe: options?.deepProbe ?? false,
              allowLoopbackForTests: options?.allowLoopbackForTests,
            });
            for (const r of chRes.results) {
              results.push({
                streamId: r.stream.id,
                channelId: r.stream.channelId,
                status: r.probe.healthStatus,
                responseTimeMs: r.probe.responseTimeMs,
              });
            }
          } catch (err) {
            console.error(`[IntelligentStreamMonitor] Sweep error for channel ${ch.id}:`, err);
          }
        }
      }
    );

    await Promise.all(workers);

    this.scheduler.markSweepCompleted();
    return {
      checkedCount: results.length,
      healthyCount: results.filter((r) => r.status === 'healthy').length,
      degradedCount: results.filter((r) => r.status === 'degraded').length,
      offlineCount: results.filter((r) => r.status === 'offline').length,
      results,
    };
  }

  async setPrimaryStream(channelId: number, streamId: number) {
    const [ch] = await db.select().from(channels).where(eq(channels.id, channelId));
    if (!ch) throw new Error('Channel not found');

    const streamRows = await db
      .select()
      .from(channelStreams)
      .where(eq(channelStreams.channelId, channelId))
      .orderBy(asc(channelStreams.configuredOrder), asc(channelStreams.id));

    const target = streamRows.find((s) => s.id === streamId);
    if (!target) throw new Error('Stream not found for this channel');

    const previousActiveId = ch.activeStreamId ?? null;
    const now = new Date();

    for (const s of streamRows) {
      await db
        .update(channelStreams)
        .set({
          isPrimaryLocked: s.id === streamId,
          ...(s.id === streamId ? { isActive: true, cooldownUntil: null } : {}),
          updatedAt: now,
        })
        .where(eq(channelStreams.id, s.id));
    }

    await db
      .update(channels)
      .set({
        activeStreamId: streamId,
        failoverCount:
          previousActiveId && previousActiveId !== streamId
            ? (ch.failoverCount || 0) + 1
            : ch.failoverCount,
        lastFailoverAt: previousActiveId && previousActiveId !== streamId ? now : ch.lastFailoverAt,
        updatedAt: now,
      })
      .where(eq(channels.id, channelId));

    const cfg = await this.getConfig();
    await sourcePriorityManager.evaluateAndPersistChannelPriorities(channelId, cfg, {
      allowAutoSwitch: true,
    });

    const refreshed = await db
      .select()
      .from(channelStreams)
      .where(eq(channelStreams.channelId, channelId))
      .orderBy(asc(channelStreams.dynamicPriority), asc(channelStreams.priority));

    const publicSources = automaticFailoverManager.buildPublicSources(
      ch.name,
      refreshed,
      streamId
    );
    const activeSrc = publicSources.find((s) => s.id === streamId) || null;
    const affectedSessions = playbackSessionManager.broadcastChannelEvent(channelId, {
      type: 'failover',
      channelId,
      activeStreamId: streamId,
      activeSourceIndex: activeSrc?.sourceIndex ?? null,
      activeDisplayName: activeSrc?.displayName ?? null,
      reason: 'Administrator set primary source',
      sources: publicSources,
      timestamp: now.toISOString(),
    });

    await streamMonitoringLogger.logFailoverEvent({
      channelId,
      fromStreamId: previousActiveId,
      toStreamId: streamId,
      triggerType: 'manual_override',
      reason: 'Admin manual Set as Primary',
      fromScore: streamRows.find((s) => s.id === previousActiveId)?.healthScore ?? null,
      toScore: target.healthScore ?? null,
      affectedSessions,
    });

    appCache.invalidatePrefix('channels:');
    appCache.invalidatePrefix('homepage:');

    return {
      channelId,
      activeStreamId: streamId,
      sources: publicSources,
      affectedSessions,
    };
  }

  async reportPlayerFailure(params: {
    channelId: number;
    streamId: number;
    reason: string;
    nextStreamId?: number | null;
  }) {
    const { channelId, streamId, reason, nextStreamId } = params;
    const [stream] = await db
      .select()
      .from(channelStreams)
      .where(eq(channelStreams.id, streamId));

    if (!stream || stream.channelId !== channelId) {
      throw new Error('Stream not found');
    }

    const prevStatus = stream.healthStatus;
    const now = new Date();
    const nextFailures = (stream.consecutiveFailures || 0) + 1;
    const nextStatus = nextFailures >= 2 ? 'offline' : 'degraded';

    await db
      .update(channelStreams)
      .set({
        healthStatus: nextStatus,
        lastError: reason,
        consecutiveFailures: nextFailures,
        consecutiveSuccesses: 0,
        lastFailureAt: now,
        lastCheckedAt: now,
        ...(prevStatus !== nextStatus ? { lastTransitionAt: now } : {}),
        updatedAt: now,
      })
      .where(eq(channelStreams.id, stream.id));

    await streamMonitoringLogger.logHealthEvent({
      channelId,
      streamId,
      eventType: 'player_failover',
      previousStatus: prevStatus,
      newStatus: nextStatus,
      isPlayableHls: false,
      details: nextStreamId
        ? `${reason} — Player failed over to stream #${nextStreamId}`
        : reason,
    });

    const cfg = await this.getConfig();
    const failover = await automaticFailoverManager.handleFailureAndFailover({
      channelId,
      failedStreamId: streamId,
      triggerType: 'player_report',
      reason,
      config: cfg,
      applyCooldown: true,
    });

    await this.recomputeChannelHealth(channelId, { forceTimestampUpdate: true });
    const publicInfo = await this.getPublicSourcesForChannel(channelId);
    return {
      recorded: true,
      failover,
      ...publicInfo,
    };
  }

  async getPublicSourcesForChannel(channelId: number): Promise<{
    channelId: number;
    channelName: string;
    activeStreamId: number | null;
    preferredSource: PublicLiveSource | null;
    fallbackSources: PublicLiveSource[];
    sources: PublicLiveSource[];
  }> {
    const [ch] = await db.select().from(channels).where(eq(channels.id, channelId));
    if (!ch) throw new Error('Channel not found');

    const streamRows = await db
      .select()
      .from(channelStreams)
      .where(eq(channelStreams.channelId, channelId))
      .orderBy(asc(channelStreams.dynamicPriority), asc(channelStreams.priority), asc(channelStreams.id));

    const sources = automaticFailoverManager.buildPublicSources(
      ch.name,
      streamRows,
      ch.activeStreamId ?? null
    );
    const activeStreamId =
      ch.activeStreamId && sources.some((s) => s.id === ch.activeStreamId)
        ? ch.activeStreamId
        : sources[0]?.id ?? null;

    const preferredSource =
      sources.find((s) => s.id === activeStreamId) || sources[0] || null;
    const fallbackSources = preferredSource
      ? sources.filter((s) => s.id !== preferredSource.id)
      : [];

    return {
      channelId: ch.id,
      channelName: ch.name,
      activeStreamId,
      preferredSource,
      fallbackSources,
      sources,
    };
  }

  async prewarmChannels(channelIds: number[]): Promise<void> {
    const uniqueIds = Array.from(
      new Set(channelIds.filter((id) => Number.isInteger(id) && id > 0))
    ).slice(0, 3);
    if (uniqueIds.length === 0) return;

    const [channelRows, streamRows] = await Promise.all([
      db.select().from(channels).where(inArray(channels.id, uniqueIds)),
      db
        .select()
        .from(channelStreams)
        .where(inArray(channelStreams.channelId, uniqueIds))
        .orderBy(asc(channelStreams.dynamicPriority), asc(channelStreams.priority), asc(channelStreams.id)),
    ]);

    const chById = new Map(channelRows.map((c) => [c.id, c]));
    const streamsByCh = new Map<number, Array<typeof channelStreams.$inferSelect>>();
    for (const s of streamRows) {
      if (!s.isActive) continue;
      const arr = streamsByCh.get(s.channelId);
      if (arr) arr.push(s);
      else streamsByCh.set(s.channelId, [s]);
    }

    await Promise.all(
      uniqueIds.map(async (chId) => {
        const ch = chById.get(chId);
        const list = streamsByCh.get(chId) || [];
        if (!ch || list.length === 0) return;

        const preferred =
          (ch.activeStreamId
            ? list.find((s) => s.id === ch.activeStreamId && s.healthStatus !== 'offline')
            : null) ||
          list.find((s) => s.healthStatus !== 'offline') ||
          null;

        if (!preferred || !preferred.streamUrl) return;
        const ok = await liveRelayCache.prewarmStream(preferred.id, preferred.streamUrl);
        if (!ok && list.length > 1) {
          const backup = list.find(
            (s) => s.id !== preferred.id && s.healthStatus !== 'offline' && s.streamUrl
          );
          if (backup?.streamUrl) {
            void liveRelayCache.prewarmStream(backup.id, backup.streamUrl).catch(() => {});
          }
          if (!this.inFlightStreams.has(preferred.id)) {
            void this.checkSingleStream(preferred.id, { mode: 'failover_verify' }).catch(() => {});
          }
        }
      })
    );
  }

  async getAdminDashboard(filters?: { status?: string; search?: string }) {
    const [config, channelRows, streamRows, failoverRows, recentHealthRows] = await Promise.all([
      this.getConfig(),
      db.select().from(channels).orderBy(asc(channels.sortOrder), asc(channels.channelNumber)),
      db
        .select()
        .from(channelStreams)
        .orderBy(asc(channelStreams.dynamicPriority), asc(channelStreams.priority), asc(channelStreams.id)),
      db
        .select()
        .from(streamFailoverEvents)
        .orderBy(desc(streamFailoverEvents.createdAt))
        .limit(40),
      db
        .select()
        .from(streamHealthLogs)
        .orderBy(desc(streamHealthLogs.checkedAt))
        .limit(60),
    ]);

    const streamsByChannel = new Map<number, Array<typeof channelStreams.$inferSelect>>();
    for (const s of streamRows) {
      const arr = streamsByChannel.get(s.channelId);
      if (arr) arr.push(s);
      else streamsByChannel.set(s.channelId, [s]);
    }

    const totalChannels = channelRows.length;
    const totalSources = streamRows.length;
    const healthySources = streamRows.filter((s) => s.isActive && s.healthStatus === 'healthy').length;
    const unstableSources = streamRows.filter((s) => s.isActive && s.healthStatus === 'degraded').length;
    const offlineSources = streamRows.filter((s) => !s.isActive || s.healthStatus === 'offline').length;
    const totalFailovers = channelRows.reduce((acc, c) => acc + (c.failoverCount || 0), 0);

    const statusFilter = (filters?.status || 'all').toLowerCase();
    const search = (filters?.search || '').trim().toLowerCase();

    const channelNameById = new Map(channelRows.map((c) => [c.id, c.name]));
    const streamById = new Map(streamRows.map((s) => [s.id, s]));

    const enrichedChannels = channelRows
      .map((ch) => {
        const chStreams = (streamsByChannel.get(ch.id) || []).map((s, idx) => {
          const sourceIndex =
            s.configuredOrder && s.configuredOrder > 0 ? s.configuredOrder : idx + 1;
          const configuredPriority = s.manualPriority || s.priority || sourceIndex;
          const effectivePriority = s.dynamicPriority || idx + 1;
          return {
            ...s,
            sourceIndex,
            displayName: formatPublicSourceName(ch.name, sourceIndex),
            configuredPriority,
            effectivePriority,
            canonicalHealthStatus: toCanonicalHealthStatus(s.healthStatus),
            monitorState: toMonitorState(s.healthStatus),
            sanitizedError: sanitizePublicError(s.lastError),
          };
        });

        const activeStream =
          chStreams.find((s) => s.id === ch.activeStreamId) || chStreams[0] || null;
        const activeViewers = playbackSessionManager.getActiveSessionCount(ch.id);

        return {
          id: ch.id,
          name: ch.name,
          slug: ch.slug,
          channelNumber: ch.channelNumber,
          logoUrl: ch.logoUrl,
          isPublished: ch.isPublished,
          currentHealthStatus: ch.currentHealthStatus,
          canonicalHealthStatus: toCanonicalHealthStatus(ch.currentHealthStatus),
          monitorState: toMonitorState(ch.currentHealthStatus),
          activeStreamId: activeStream?.id ?? null,
          activeSourceName: activeStream?.displayName ?? null,
          autoFailoverEnabled: ch.autoFailoverEnabled !== false,
          failoverCount: ch.failoverCount || 0,
          lastFailoverAt: ch.lastFailoverAt,
          lastCheckedAt: ch.lastCheckedAt,
          activeViewers,
          healthyCount: chStreams.filter((s) => s.isActive && s.healthStatus === 'healthy').length,
          unstableCount: chStreams.filter((s) => s.isActive && s.healthStatus === 'degraded').length,
          offlineCount: chStreams.filter((s) => !s.isActive || s.healthStatus === 'offline').length,
          streams: chStreams,
        };
      })
      .filter((ch) => {
        if (search) {
          const hit =
            ch.name.toLowerCase().includes(search) ||
            String(ch.channelNumber).includes(search) ||
            ch.streams.some(
              (s) =>
                s.displayName.toLowerCase().includes(search) ||
                s.streamUrl.toLowerCase().includes(search)
            );
          if (!hit) return false;
        }
        if (statusFilter === 'healthy') {
          return ch.currentHealthStatus === 'healthy' || ch.healthyCount > 0;
        }
        if (statusFilter === 'unstable' || statusFilter === 'degraded') {
          return ch.currentHealthStatus === 'degraded' || ch.unstableCount > 0;
        }
        if (statusFilter === 'offline' || statusFilter === 'down') {
          return ch.currentHealthStatus === 'offline' || ch.offlineCount > 0;
        }
        return true;
      });

    const recentFailovers = failoverRows.map((ev) => {
      const chName = channelNameById.get(ev.channelId) || `Channel #${ev.channelId}`;
      const fromStream = ev.fromStreamId ? streamById.get(ev.fromStreamId) : null;
      const toStream = ev.toStreamId ? streamById.get(ev.toStreamId) : null;
      return {
        ...ev,
        channelName: chName,
        fromSourceName: fromStream
          ? formatPublicSourceName(chName, fromStream.configuredOrder || 1)
          : null,
        toSourceName: toStream
          ? formatPublicSourceName(chName, toStream.configuredOrder || 1)
          : null,
      };
    });

    const recentLogs = recentHealthRows.map((log) => {
      const chName = channelNameById.get(log.channelId) || `Channel #${log.channelId}`;
      const streamRow = streamById.get(log.streamId);
      return {
        ...log,
        channelName: chName,
        sourceName: streamRow
          ? formatPublicSourceName(chName, streamRow.configuredOrder || 1)
          : `Stream #${log.streamId}`,
      };
    });

    const mem = process.memoryUsage();
    const loadAvg = os.loadavg();

    return {
      kpis: {
        totalChannels,
        totalSources,
        healthySources,
        unstableSources,
        offlineSources,
        activeSessions: playbackSessionManager.getActiveSessionCount(),
        autoFailoverCount: totalFailovers,
        lastCheckAt: this.scheduler.getLastSweepAt(),
        schedulerRunning: this.scheduler.isRunning(),
      },
      resourceUsage: {
        memoryRssMb: Math.round(mem.rss / (1024 * 1024)),
        heapUsedMb: Math.round(mem.heapUsed / (1024 * 1024)),
        cpuLoad1m: Number((loadAvg[0] || 0).toFixed(2)),
        activeProbeWorkers: probeSemaphore.getActiveCount(),
      },
      config,
      channels: enrichedChannels,
      recentFailovers,
      recentLogs,
    };
  }
}

export const intelligentStreamMonitor = new IntelligentStreamMonitor();
