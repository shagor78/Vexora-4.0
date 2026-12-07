import type { Response } from 'express';
import crypto from 'node:crypto';
import type { PlaybackSessionRecord, PublicFailoverEvent } from './types.ts';

interface SessionEntry extends PlaybackSessionRecord {
  sseClients: Set<Response>;
}

const SESSION_TTL_MS = 5 * 60 * 1000;

export class PlaybackSessionManager {
  private sessions = new Map<string, SessionEntry>();
  private cleanupTimer: NodeJS.Timeout | null = null;

  startCleanupTimer() {
    if (this.cleanupTimer) return;
    this.cleanupTimer = setInterval(() => {
      this.pruneStaleSessions();
    }, 60_000);
    this.cleanupTimer.unref();
  }

  stopCleanupTimer() {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
    for (const entry of this.sessions.values()) {
      for (const client of entry.sseClients) {
        try {
          client.end();
        } catch {
          // ignore
        }
      }
      entry.sseClients.clear();
    }
    this.sessions.clear();
  }

  createSession(params: {
    channelId: number;
    currentStreamId: number | null;
    userId?: number | null;
  }): PlaybackSessionRecord {
    const sessionId = `lps_${crypto.randomBytes(12).toString('hex')}`;
    const now = Date.now();
    const entry: SessionEntry = {
      sessionId,
      channelId: params.channelId,
      currentStreamId: params.currentStreamId,
      createdAt: now,
      lastHeartbeatAt: now,
      userId: params.userId ?? null,
      sseClients: new Set(),
    };
    this.sessions.set(sessionId, entry);
    return {
      sessionId: entry.sessionId,
      channelId: entry.channelId,
      currentStreamId: entry.currentStreamId,
      createdAt: entry.createdAt,
      lastHeartbeatAt: entry.lastHeartbeatAt,
      userId: entry.userId,
    };
  }

  getSession(sessionId: string): PlaybackSessionRecord | null {
    const entry = this.sessions.get(sessionId);
    if (!entry) return null;
    return {
      sessionId: entry.sessionId,
      channelId: entry.channelId,
      currentStreamId: entry.currentStreamId,
      createdAt: entry.createdAt,
      lastHeartbeatAt: entry.lastHeartbeatAt,
      userId: entry.userId,
    };
  }

  heartbeat(sessionId: string, currentStreamId?: number | null): boolean {
    const entry = this.sessions.get(sessionId);
    if (!entry) return false;
    entry.lastHeartbeatAt = Date.now();
    if (typeof currentStreamId === 'number' && currentStreamId > 0) {
      entry.currentStreamId = currentStreamId;
    }
    return true;
  }

  removeSession(sessionId: string): void {
    const entry = this.sessions.get(sessionId);
    if (!entry) return;
    for (const res of entry.sseClients) {
      try {
        res.end();
      } catch {
        // ignore
      }
    }
    entry.sseClients.clear();
    this.sessions.delete(sessionId);
  }

  attachSseClient(
    sessionId: string,
    res: Response,
    initialPayload: PublicFailoverEvent
  ): boolean {
    const entry = this.sessions.get(sessionId);
    if (!entry) return false;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    entry.sseClients.add(res);
    entry.lastHeartbeatAt = Date.now();

    this.writeSseFrame(res, initialPayload.type, initialPayload);

    const keepalive = setInterval(() => {
      if (res.writableEnded) {
        clearInterval(keepalive);
        return;
      }
      entry.lastHeartbeatAt = Date.now();
      res.write(`: keepalive ${Date.now()}\n\n`);
    }, 20_000);
    keepalive.unref();

    res.on('close', () => {
      clearInterval(keepalive);
      entry.sseClients.delete(res);
    });

    return true;
  }

  broadcastChannelEvent(channelId: number, event: PublicFailoverEvent): number {
    let notified = 0;
    for (const entry of this.sessions.values()) {
      if (entry.channelId !== channelId) continue;
      if (event.type === 'failover' && event.activeStreamId) {
        entry.currentStreamId = event.activeStreamId;
      }
      if (entry.sseClients.size > 0) {
        notified += 1;
        for (const res of entry.sseClients) {
          this.writeSseFrame(res, event.type, event);
        }
      } else {
        notified += 1;
      }
    }
    return notified;
  }

  private writeSseFrame(res: Response, eventName: string, data: PublicFailoverEvent) {
    try {
      if (res.writableEnded) return;
      res.write(`event: ${eventName}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    } catch {
      // ignore closed socket
    }
  }

  getActiveChannelIds(): number[] {
    this.pruneStaleSessions();
    const ids = new Set<number>();
    for (const entry of this.sessions.values()) {
      ids.add(entry.channelId);
    }
    return Array.from(ids);
  }

  getActiveSessionCount(channelId?: number): number {
    this.pruneStaleSessions();
    if (channelId === undefined) return this.sessions.size;
    let count = 0;
    for (const entry of this.sessions.values()) {
      if (entry.channelId === channelId) count += 1;
    }
    return count;
  }

  pruneStaleSessions(nowMs = Date.now()): void {
    for (const [id, entry] of this.sessions.entries()) {
      if (entry.sseClients.size === 0 && nowMs - entry.lastHeartbeatAt > SESSION_TTL_MS) {
        this.sessions.delete(id);
      }
    }
  }
}

export const playbackSessionManager = new PlaybackSessionManager();
