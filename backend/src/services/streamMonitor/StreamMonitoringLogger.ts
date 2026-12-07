import { db } from '../../../../database/index.ts';
import {
  streamFailoverEvents,
  streamHealthLogs,
  systemErrorLogs,
} from '../../../../database/schema/index.ts';

export class StreamMonitoringLogger {
  async logHealthEvent(params: {
    channelId: number;
    streamId: number;
    eventType: string;
    previousStatus: string;
    newStatus: string;
    responseTimeMs?: number | null;
    httpStatus?: number | null;
    isPlayableHls: boolean;
    details: string;
  }) {
    const [entry] = await db
      .insert(streamHealthLogs)
      .values({
        channelId: params.channelId,
        streamId: params.streamId,
        eventType: params.eventType,
        previousStatus: params.previousStatus,
        newStatus: params.newStatus,
        responseTimeMs: params.responseTimeMs ?? null,
        httpStatus: params.httpStatus ?? null,
        isPlayableHls: params.isPlayableHls,
        details: params.details,
      })
      .returning();
    return entry;
  }

  async logFailoverEvent(params: {
    channelId: number;
    fromStreamId: number | null;
    toStreamId: number | null;
    triggerType: 'automatic' | 'player_report' | 'manual_override';
    reason: string;
    fromScore?: number | null;
    toScore?: number | null;
    affectedSessions: number;
  }) {
    const [entry] = await db
      .insert(streamFailoverEvents)
      .values({
        channelId: params.channelId,
        fromStreamId: params.fromStreamId,
        toStreamId: params.toStreamId,
        triggerType: params.triggerType,
        reason: params.reason,
        fromScore: params.fromScore ?? null,
        toScore: params.toScore ?? null,
        affectedSessions: params.affectedSessions,
      })
      .returning();
    return entry;
  }

  async logCriticalChannelOutage(channelId: number, channelName: string, streamCount: number) {
    await db
      .insert(systemErrorLogs)
      .values({
        level: 'critical',
        source: 'stream',
        message: `Live TV channel "${channelName}" (ID ${channelId}) has 0 healthy sources remaining out of ${streamCount}.`,
        detailsJson: { channelId, channelName, streamCount },
        resolved: false,
      })
      .catch(() => {});
  }
}

export const streamMonitoringLogger = new StreamMonitoringLogger();
