import crypto from 'node:crypto';
import { JWT_SECRET } from '../../config/env.ts';
import type { StreamingSessionRecord } from './types.ts';

const PLAYBACK_TOKEN_TTL_MS = 6 * 60 * 60 * 1000;

export class StreamingSessionManager {
  private sessions = new Map<string, StreamingSessionRecord>();
  private cacheKeyToSessionId = new Map<string, string>();

  createSessionId(): string {
    return `session_${crypto.randomBytes(10).toString('hex')}`;
  }

  signPlaybackToken(sessionId: string, userId: number | null): string {
    const exp = Date.now() + PLAYBACK_TOKEN_TTL_MS;
    const payload = `${sessionId}:${userId ?? 'anon'}:${exp}`;
    const sig = crypto
      .createHmac('sha256', String(JWT_SECRET))
      .update(payload)
      .digest('hex');
    return Buffer.from(`${payload}:${sig}`, 'utf8').toString('base64url');
  }

  verifyPlaybackToken(token: string, expectedSessionId: string): boolean {
    if (!token || !expectedSessionId) return false;
    try {
      const decoded = Buffer.from(token, 'base64url').toString('utf8');
      const parts = decoded.split(':');
      if (parts.length !== 4) return false;
      const [sid, uidPart, expRaw, sig] = parts;
      if (sid !== expectedSessionId) return false;
      const exp = Number(expRaw);
      if (!Number.isFinite(exp) || Date.now() > exp) return false;

      const expectedSig = crypto
        .createHmac('sha256', String(JWT_SECRET))
        .update(`${sid}:${uidPart}:${expRaw}`)
        .digest('hex');

      const sigBuf = Buffer.from(sig, 'hex');
      const expBuf = Buffer.from(expectedSig, 'hex');
      if (sigBuf.length !== expBuf.length) return false;
      return crypto.timingSafeEqual(sigBuf, expBuf);
    } catch {
      return false;
    }
  }

  buildAuthenticatedPlaylistUrl(sessionId: string, userId: number | null): string {
    const token = this.signPlaybackToken(sessionId, userId);
    return `/api/hls/${sessionId}/master.m3u8?st=${encodeURIComponent(token)}`;
  }

  getActiveByCacheKey(cacheKey: string): StreamingSessionRecord | null {
    const sid = this.cacheKeyToSessionId.get(cacheKey);
    if (!sid) return null;
    const session = this.sessions.get(sid);
    if (!session) {
      this.cacheKeyToSessionId.delete(cacheKey);
      return null;
    }
    if (session.status === 'failed' || Date.now() > session.expiresAt) {
      this.cacheKeyToSessionId.delete(cacheKey);
      return null;
    }
    return session;
  }

  register(session: StreamingSessionRecord): StreamingSessionRecord {
    this.sessions.set(session.sessionId, session);
    if (session.cacheKey) {
      this.cacheKeyToSessionId.set(session.cacheKey, session.sessionId);
    }
    return session;
  }

  get(sessionId: string): StreamingSessionRecord | null {
    const session = this.sessions.get(sessionId);
    if (!session) return null;
    if (Date.now() > session.expiresAt) {
      this.sessions.delete(sessionId);
      if (this.cacheKeyToSessionId.get(session.cacheKey) === sessionId) {
        this.cacheKeyToSessionId.delete(session.cacheKey);
      }
      return null;
    }
    return session;
  }

  update(sessionId: string, patch: Partial<StreamingSessionRecord>): StreamingSessionRecord | null {
    const existing = this.sessions.get(sessionId);
    if (!existing) return null;
    const updated: StreamingSessionRecord = {
      ...existing,
      ...patch,
      updatedAt: Date.now(),
    };
    this.sessions.set(sessionId, updated);
    return updated;
  }

  listAll(): StreamingSessionRecord[] {
    return Array.from(this.sessions.values()).sort((a, b) => b.createdAt - a.createdAt);
  }

  delete(sessionId: string): void {
    const s = this.sessions.get(sessionId);
    if (s && this.cacheKeyToSessionId.get(s.cacheKey) === sessionId) {
      this.cacheKeyToSessionId.delete(s.cacheKey);
    }
    this.sessions.delete(sessionId);
  }
}
