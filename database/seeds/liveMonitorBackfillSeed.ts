import { asc, eq } from 'drizzle-orm';
import { db } from '../index.ts';
import { channels, channelStreams, systemSettings } from '../schema/index.ts';

const DEFAULT_MONITOR_SETTINGS: Array<{ key: string; value: string; description: string }> = [
  {
    key: 'live_monitor_enabled',
    value: 'true',
    description: 'Enable continuous background monitoring for Live TV sources',
  },
  {
    key: 'live_monitor_auto_failover_enabled',
    value: 'true',
    description: 'Automatically switch Live TV active source when the primary stream fails',
  },
  {
    key: 'live_monitor_active_interval_sec',
    value: '12',
    description: 'Check interval in seconds for channels with active viewing sessions',
  },
  {
    key: 'live_monitor_standby_interval_sec',
    value: '30',
    description: 'Check interval in seconds for all active Live TV sources',
  },
  {
    key: 'live_monitor_deep_probe_interval_sec',
    value: '180',
    description: 'Interval in seconds for deep FFprobe/FFmpeg video & audio verification',
  },
  {
    key: 'live_monitor_hysteresis_margin',
    value: '15',
    description: 'Minimum health score advantage required before swapping a healthy primary source',
  },
  {
    key: 'live_monitor_stability_checks',
    value: '2',
    description: 'Consecutive checks a higher-scoring backup must outperform before priority promotion',
  },
  {
    key: 'live_monitor_recovery_threshold',
    value: '3',
    description: 'Consecutive successful checks required before an offline source is marked recovered',
  },
  {
    key: 'live_monitor_cooldown_sec',
    value: '90',
    description: 'Cooldown duration in seconds applied to sources after repeated failures',
  },
  {
    key: 'live_monitor_max_concurrency',
    value: '8',
    description: 'Maximum concurrent stream probes allowed during background monitoring sweeps',
  },
  {
    key: 'live_monitor_connect_timeout_ms',
    value: '8000',
    description: 'Upstream connection timeout in milliseconds for Live TV stream probes',
  },
  {
    key: 'live_monitor_validation_timeout_ms',
    value: '8000',
    description: 'Variant playlist and segment validation timeout in milliseconds',
  },
];

function initialScoreForStatus(status: string | null | undefined): number {
  if (status === 'healthy') return 95;
  if (status === 'degraded') return 55;
  if (status === 'offline') return 10;
  return 80;
}

export async function syncLiveMonitorDefaultsOnce(): Promise<void> {
  const existingSettings = await db.select().from(systemSettings);
  const existingKeys = new Set(existingSettings.map((s) => s.key));

  for (const item of DEFAULT_MONITOR_SETTINGS) {
    if (!existingKeys.has(item.key)) {
      await db
        .insert(systemSettings)
        .values({
          key: item.key,
          value: item.value,
          category: 'streaming',
          description: item.description,
        })
        .onConflictDoNothing();
    }
  }

  const v3MarkerKey = 'live_monitor_defaults_v3';
  if (existingSettings.find((s) => s.key === v3MarkerKey)?.value !== 'true') {
    const standbyRow = existingSettings.find((s) => s.key === 'live_monitor_standby_interval_sec');
    if (standbyRow && standbyRow.value === '45') {
      await db
        .update(systemSettings)
        .set({ value: '30', updatedAt: new Date() })
        .where(eq(systemSettings.key, 'live_monitor_standby_interval_sec'));
    }
    const concRow = existingSettings.find((s) => s.key === 'live_monitor_max_concurrency');
    if (concRow && concRow.value === '4') {
      await db
        .update(systemSettings)
        .set({ value: '8', updatedAt: new Date() })
        .where(eq(systemSettings.key, 'live_monitor_max_concurrency'));
    }
    await db
      .insert(systemSettings)
      .values({
        key: v3MarkerKey,
        value: 'true',
        category: 'system',
        description: 'Upgraded default monitor sweep interval to 30s and concurrency to 8',
      })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: { value: 'true', updatedAt: new Date() },
      });
  }

  const v4MarkerKey = 'live_monitor_defaults_v4';
  if (existingSettings.find((s) => s.key === v4MarkerKey)?.value !== 'true') {
    for (const timeoutKey of ['live_monitor_connect_timeout_ms', 'live_monitor_validation_timeout_ms']) {
      await db
        .insert(systemSettings)
        .values({
          key: timeoutKey,
          value: '8000',
          category: 'streaming',
          description: 'Live stream probe timeout (ms)',
        })
        .onConflictDoUpdate({
          target: systemSettings.key,
          set: { value: '8000', updatedAt: new Date() },
        });
    }

    // Clear false degraded/cooldown flags caused by earlier local FFmpeg decode latency checks
    await db
      .update(channelStreams)
      .set({
        cooldownUntil: null,
        consecutiveFailures: 0,
        updatedAt: new Date(),
      })
      .where(eq(channelStreams.isActive, true));

    const falseDegraded = await db
      .select({ id: channelStreams.id, lastError: channelStreams.lastError })
      .from(channelStreams)
      .where(eq(channelStreams.healthStatus, 'degraded'));
    for (const row of falseDegraded) {
      if ((row.lastError || '').startsWith('Verified ')) {
        await db
          .update(channelStreams)
          .set({
            healthStatus: 'healthy',
            healthScore: 92,
            lastError: null,
            updatedAt: new Date(),
          })
          .where(eq(channelStreams.id, row.id));
      }
    }

    const transientOffline = await db
      .select({ id: channelStreams.id, lastError: channelStreams.lastError })
      .from(channelStreams)
      .where(eq(channelStreams.healthStatus, 'offline'));
    for (const row of transientOffline) {
      const msg = row.lastError || '';
      if (
        msg.includes('timed out') ||
        msg.includes('Media segment') ||
        msg.includes('Master variant') ||
        msg.includes('Recovering')
      ) {
        await db
          .update(channelStreams)
          .set({
            healthStatus: 'unknown',
            healthScore: 80,
            lastError: null,
            updatedAt: new Date(),
          })
          .where(eq(channelStreams.id, row.id));
      }
    }

    await db
      .update(channels)
      .set({
        currentHealthStatus: 'unknown',
        updatedAt: new Date(),
      })
      .where(eq(channels.currentHealthStatus, 'offline'));

    await db
      .insert(systemSettings)
      .values({
        key: v4MarkerKey,
        value: 'true',
        category: 'system',
        description: 'Upgraded timeouts to 8000ms and cleared stale false-degraded/cooldown states',
      })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: { value: 'true', updatedAt: new Date() },
      });
  }

  const markerKey = 'live_monitor_defaults_v2';
  const marker = existingSettings.find((s) => s.key === markerKey);
  if (marker?.value === 'true') return;

  const [allChannels, allStreams] = await Promise.all([
    db.select().from(channels).orderBy(asc(channels.id)),
    db
      .select()
      .from(channelStreams)
      .orderBy(asc(channelStreams.channelId), asc(channelStreams.priority), asc(channelStreams.id)),
  ]);

  const streamsByChannel = new Map<number, Array<typeof channelStreams.$inferSelect>>();
  for (const s of allStreams) {
    const arr = streamsByChannel.get(s.channelId);
    if (arr) arr.push(s);
    else streamsByChannel.set(s.channelId, [s]);
  }

  for (const ch of allChannels) {
    const list = streamsByChannel.get(ch.id) || [];
    const seenDyn = new Set<number>();
    const hasDuplicateDyn = list.some((s) => {
      const p = s.dynamicPriority || 1;
      if (seenDyn.has(p)) return true;
      seenDyn.add(p);
      return false;
    });

    // Rank healthy first for initial dynamic priority, keep configuredOrder deterministic by original priority/id
    const healthOrdered = [...list].sort((a, b) => {
      const rank = (st: string) => (st === 'healthy' ? 0 : st === 'unknown' ? 1 : st === 'degraded' ? 2 : 3);
      const rDiff = rank(a.healthStatus) - rank(b.healthStatus);
      if (rDiff !== 0) return rDiff;
      return (a.priority || 999) - (b.priority || 999) || a.id - b.id;
    });
    const dynRankById = new Map(healthOrdered.map((s, idx) => [s.id, idx + 1]));

    for (let idx = 0; idx < list.length; idx += 1) {
      const s = list[idx];
      const targetOrder = idx + 1;
      const nextDyn = hasDuplicateDyn
        ? dynRankById.get(s.id) || targetOrder
        : s.dynamicPriority > 0
        ? s.dynamicPriority
        : dynRankById.get(s.id) || targetOrder;
      const needsUpdate =
        !s.configuredOrder ||
        s.configuredOrder <= 0 ||
        !s.dynamicPriority ||
        s.dynamicPriority <= 0 ||
        !s.manualPriority ||
        s.manualPriority <= 0 ||
        hasDuplicateDyn;
      if (needsUpdate) {
        const basePriority = s.priority && s.priority > 0 ? s.priority : targetOrder;
        await db
          .update(channelStreams)
          .set({
            configuredOrder: s.configuredOrder > 0 ? s.configuredOrder : targetOrder,
            manualPriority: s.manualPriority > 0 ? s.manualPriority : basePriority,
            dynamicPriority: nextDyn,
            healthScore: initialScoreForStatus(s.healthStatus),
            videoOk: s.healthStatus === 'healthy',
            audioOk: s.healthStatus === 'healthy',
          })
          .where(eq(channelStreams.id, s.id));
      }
    }

    if (!ch.activeStreamId && list.length > 0) {
      const preferred =
        list.find((s) => s.isActive && s.healthStatus === 'healthy') ||
        list.find((s) => s.isActive) ||
        list[0];
      if (preferred) {
        await db
          .update(channels)
          .set({
            activeStreamId: preferred.id,
            autoFailoverEnabled: ch.autoFailoverEnabled ?? true,
          })
          .where(eq(channels.id, ch.id));
      }
    }
  }

  await db
    .insert(systemSettings)
    .values({
      key: markerKey,
      value: 'true',
      category: 'system',
      description: 'Backfilled Live TV intelligent monitoring order, priorities, and defaults',
    })
    .onConflictDoUpdate({
      target: systemSettings.key,
      set: { value: 'true', updatedAt: new Date() },
    });
}
