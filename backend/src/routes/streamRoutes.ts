import fs from 'node:fs';
import { Router } from 'express';
import { and, desc, eq } from 'drizzle-orm';
import { db } from '../../../database/index.ts';
import {
  channelStreams,
  contents,
  episodes,
  subscriptions,
} from '../../../database/schema/index.ts';
import { Readable } from 'node:stream';
import { type AuthRequest, optionalAuth } from '../middleware/auth.ts';
import { appCache } from '../services/cache.ts';
import { intelligentStreamMonitor } from '../services/streamMonitor/IntelligentStreamMonitor.ts';
import { liveRelayCache } from '../services/streamMonitor/LiveRelayCache.ts';
import { SourceValidationError as LiveSourceValidationError } from '../services/streamMonitor/SourceValidator.ts';
import {
  MediaProbeError,
  SourceResolutionError,
  SourceValidationError,
  universalHlsService,
} from '../services/universalHls/UniversalHLSService.ts';
import type { StreamingSessionRecord } from '../services/universalHls/types.ts';

const router = Router();
const failureProbeCooldown = new Map<number, { firstSeenAt: number; count: number; lastTriggeredAt: number }>();

function triggerBackgroundFailureCheck(streamId: number) {
  const now = Date.now();
  const prev = failureProbeCooldown.get(streamId);
  if (!prev || now - prev.firstSeenAt > 60_000) {
    failureProbeCooldown.set(streamId, { firstSeenAt: now, count: 1, lastTriggeredAt: 0 });
    return;
  }
  prev.count += 1;
  if (prev.count < 3 || now - prev.lastTriggeredAt < 90_000) return;
  prev.lastTriggeredAt = now;
  setImmediate(() => {
    void intelligentStreamMonitor.checkSingleStream(streamId, { mode: 'failover_verify' }).catch(() => {});
  });
}

function formatSessionResponse(session: StreamingSessionRecord) {
  return {
    success: true,
    sessionId: session.sessionId,
    movieId: session.movieId,
    status: session.status,
    streamType: session.streamType,
    playlistUrl: session.status === 'ready' ? session.playlistUrl : null,
    progress: session.progress,
    codecPlan: session.codecPlan
      ? {
          mode: session.codecPlan.mode,
          videoAction: session.codecPlan.videoAction,
          audioAction: session.codecPlan.audioAction,
          sourceResolution: session.codecPlan.sourceResolution,
          renditions: session.codecPlan.renditions.map((r) => r.name),
          supportsSeeking: session.codecPlan.supportsSeeking,
          reason: session.codecPlan.reason,
        }
      : null,
    probe: session.probe
      ? {
          formatName: session.probe.formatName,
          durationSeconds: session.probe.durationSeconds,
          videoCodec: session.probe.video?.codec || null,
          audioCodec: session.probe.audio?.codec || null,
          width: session.probe.video?.width || null,
          height: session.probe.video?.height || null,
        }
      : null,
    error: session.error,
  };
}

router.post('/stream/start', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const rawMovieId = req.body?.movieId ?? req.body?.contentId ?? '';
    const episodeId = req.body?.episodeId ? Number(req.body.episodeId) : null;
    const channelId = req.body?.channelId ? Number(req.body.channelId) : null;
    const profileRaw = typeof req.body?.profile === 'string' ? req.body.profile : 'auto';
    const profile = ['auto', 'copy', 'abr'].includes(profileRaw)
      ? (profileRaw as 'auto' | 'copy' | 'abr')
      : 'auto';
    const preferHevc = Boolean(req.body?.preferHevc);
    const sourceAuth =
      req.body?.sourceAuth && typeof req.body.sourceAuth === 'object' ? req.body.sourceAuth : undefined;

    let resolvedUrl = typeof req.body?.sourceUrl === 'string' ? req.body.sourceUrl.trim() : '';
    let resolvedMovieId = String(rawMovieId || '').trim() || 'custom';

    // Look up catalog/episode/channel URL on backend when movieId/episodeId/channelId is provided
    const numericContentId = Number(rawMovieId);
    if (Number.isInteger(numericContentId) && numericContentId > 0) {
      const [contentRow] = await db
        .select()
        .from(contents)
        .where(and(eq(contents.id, numericContentId), eq(contents.isPublished, true)));

      if (!contentRow) {
        return res.status(404).json({ success: false, error: 'Requested movie or content not found.' });
      }

      if (contentRow.requiresSubscription) {
        if (!req.currentUser) {
          return res.status(401).json({ success: false, error: 'Sign in required to stream this title.' });
        }
        const activeSub = await db
          .select()
          .from(subscriptions)
          .where(and(eq(subscriptions.userId, req.currentUser.id), eq(subscriptions.status, 'active')))
          .orderBy(desc(subscriptions.expiresAt))
          .limit(1);
        const validSub = activeSub.find((s) => new Date(s.expiresAt) > new Date());
        if (!validSub && req.currentUser.role === 'user') {
          return res.status(403).json({
            success: false,
            error: 'An active subscription is required to stream this title.',
          });
        }
      }

      resolvedMovieId = String(contentRow.id);
      if (episodeId && Number.isInteger(episodeId)) {
        const [epRow] = await db
          .select()
          .from(episodes)
          .where(and(eq(episodes.id, episodeId), eq(episodes.contentId, contentRow.id)));
        if (!epRow) {
          return res.status(404).json({ success: false, error: 'Requested episode not found.' });
        }
        if (!resolvedUrl) resolvedUrl = epRow.hlsUrl || '';
      } else if (!resolvedUrl) {
        resolvedUrl = contentRow.hlsUrl || '';
      }
    } else if (channelId && Number.isInteger(channelId) && !resolvedUrl) {
      const [streamRow] = await db
        .select()
        .from(channelStreams)
        .where(and(eq(channelStreams.channelId, channelId), eq(channelStreams.isActive, true)))
        .limit(1);
      if (!streamRow) {
        return res.status(404).json({ success: false, error: 'No active stream found for channel.' });
      }
      resolvedUrl = streamRow.streamUrl;
      resolvedMovieId = `channel_${channelId}`;
    }

    if (!resolvedUrl) {
      return res.status(400).json({
        success: false,
        error: 'A valid video sourceUrl or movieId is required to start HLS streaming.',
      });
    }

    const session = await universalHlsService.startStream(
      {
        movieId: resolvedMovieId,
        sourceUrl: resolvedUrl,
        userId: req.currentUser?.id ?? null,
        profile,
        preferHevc,
        sourceAuth,
      },
      {
        // Allow localhost loopback verification during automated test runs (vitest)
        allowLoopbackForTests: Boolean(process.env.VITEST || process.env.HLS_ALLOW_TEST_LOOPBACK === 'true'),
      }
    );

    return res.status(session.status === 'ready' ? 200 : 202).json(formatSessionResponse(session));
  } catch (err: any) {
    if (
      err instanceof SourceResolutionError ||
      err instanceof SourceValidationError ||
      err instanceof MediaProbeError
    ) {
      return res.status(err.statusCode).json({ success: false, error: err.message });
    }
    console.error('/api/stream/start error:', err);
    return res.status(500).json({
      success: false,
      error: 'Unable to initialize Universal HLS stream processing.',
    });
  }
});

router.get('/stream/status/:sessionId', optionalAuth, (req, res) => {
  const sessionId = String(req.params.sessionId || '').trim();
  const session = universalHlsService.getSessionStatus(sessionId);
  if (!session) {
    return res.status(404).json({
      success: false,
      error: 'Streaming session not found or expired.',
    });
  }
  return res.json(formatSessionResponse(session));
});

router.get('/hls/:sessionId/*', (req, res) => {
  try {
    const sessionId = String(req.params.sessionId || '').trim();
    const relPath = String((req.params as Record<string, string>)[0] || '').trim();
    const queryToken = typeof req.query.st === 'string' ? req.query.st.trim() : '';
    const bearerHeader = req.headers.authorization;
    const headerToken = bearerHeader?.startsWith('Bearer ') ? bearerHeader.slice(7).trim() : '';
    const token = queryToken || headerToken;

    const { filePath } = universalHlsService.authorizeAndResolveSegmentPath(
      sessionId,
      relPath,
      token
    );

    const ext = filePath.split('.').pop()?.toLowerCase() || '';
    res.setHeader('Cache-Control', ext === 'm3u8' ? 'no-store' : 'private, max-age=3600');

    if (ext === 'm3u8') {
      const playlistBody = fs.readFileSync(filePath, 'utf8');
      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
      return res.send(universalHlsService.rewriteAuthenticatedPlaylist(playlistBody, token));
    }

    if (ext === 'ts') res.setHeader('Content-Type', 'video/mp2t');
    else if (ext === 'm4s' || ext === 'mp4') res.setHeader('Content-Type', 'video/mp4');
    else if (ext === 'vtt') res.setHeader('Content-Type', 'text/vtt; charset=utf-8');

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) res.status(404).end();
    });
    return stream.pipe(res);
  } catch (err: any) {
    if (err instanceof SourceValidationError) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return res.status(404).json({ error: 'HLS media asset unavailable' });
  }
});

async function getActiveStreamUrlCached(streamId: number): Promise<string | null> {
  const cacheKey = `channels:stream:${streamId}`;
  const cached = appCache.get<string | null>(cacheKey);
  if (cached !== null) return cached;

  const [streamRow] = await db
    .select({
      streamUrl: channelStreams.streamUrl,
      isActive: channelStreams.isActive,
    })
    .from(channelStreams)
    .where(and(eq(channelStreams.id, streamId), eq(channelStreams.isActive, true)));

  if (!streamRow || !streamRow.streamUrl) {
    return null;
  }
  appCache.set(cacheKey, streamRow.streamUrl, 20);
  return streamRow.streamUrl;
}

router.get('/live/streams/:streamId/manifest.m3u8', async (req, res) => {
  const streamId = Number(req.params.streamId);
  if (!Number.isInteger(streamId) || streamId <= 0) {
    return res.status(400).json({ error: 'Invalid live stream identifier' });
  }

  try {
    const streamUrl = await getActiveStreamUrlCached(streamId);
    if (!streamUrl) {
      return res.status(404).json({ error: 'Live stream source unavailable' });
    }

    const { body } = await liveRelayCache.getRewrittenPlaylist(streamId, streamUrl, {
      prefetchChildren: true,
      prewarmSegments: true,
    });
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
    return res.send(body);
  } catch (err: any) {
    if (err instanceof LiveSourceValidationError || err instanceof SourceValidationError) {
      return res.status(err.statusCode).json({ error: 'Live stream source blocked by policy' });
    }
    triggerBackgroundFailureCheck(streamId);
    if (err?.invalidPlaylist) {
      return res.status(502).json({ error: 'Live source did not return a playable stream playlist' });
    }
    if (err?.upstreamStatus) {
      return res.status(502).json({ error: 'Live source is currently unreachable' });
    }
    return res.status(502).json({ error: 'Live stream temporarily unavailable' });
  }
});

router.get('/live/streams/:streamId/asset/:assetKey', async (req, res) => {
  const streamId = Number(req.params.streamId);
  const assetKey = String(req.params.assetKey || '').trim();
  if (!Number.isInteger(streamId) || streamId <= 0 || !assetKey) {
    return res.status(400).json({ error: 'Invalid live media asset request' });
  }

  const targetUrl = liveRelayCache.resolveAsset(streamId, assetKey);
  if (!targetUrl) {
    return res.status(404).json({ error: 'Live media segment expired or not found' });
  }

  const clientAbortController = new AbortController();
  const onResponseClose = () => {
    if (!res.writableFinished) {
      clientAbortController.abort();
    }
  };
  res.on('close', onResponseClose);

  try {
    const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range : undefined;

    if (/\.m3u8(\?|$)/i.test(targetUrl)) {
      const { body } = await liveRelayCache.getRewrittenPlaylist(streamId, targetUrl, {
        prefetchChildren: true,
        prewarmSegments: true,
      });
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
      return res.send(body);
    }

    if (!rangeHeader) {
      const prewarmed = await liveRelayCache.getOrAwaitCachedSegment(
        streamId,
        targetUrl,
        clientAbortController.signal
      );
      if (prewarmed) {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Content-Type', prewarmed.contentType);
        res.setHeader('Content-Length', String(prewarmed.buffer.length));
        return res.status(200).send(prewarmed.buffer);
      }
    }

    const { response, finalUrl } = await liveRelayCache.fetchUpstreamValidated(
      targetUrl,
      rangeHeader,
      20000,
      clientAbortController.signal
    );

    if (!response.ok && response.status !== 206) {
      await response.body?.cancel().catch(() => {});
      return res.status(502).json({ error: 'Upstream segment unavailable' });
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    const isPlaylist =
      /\.m3u8(\?|$)/i.test(finalUrl) ||
      contentType.includes('mpegurl') ||
      contentType.includes('m3u8');

    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');

    if (isPlaylist) {
      const playlistText = await response.text();
      if (playlistText.trimStart().startsWith('#EXTM3U')) {
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl; charset=utf-8');
        return res.send(liveRelayCache.rewritePlaylist(streamId, finalUrl, playlistText));
      }
    }

    res.status(response.status);
    if (contentType) {
      res.setHeader('Content-Type', contentType);
    } else if (/\.ts(\?|$)/i.test(finalUrl)) {
      res.setHeader('Content-Type', 'video/mp2t');
    } else if (/\.(m4s|mp4)(\?|$)/i.test(finalUrl)) {
      res.setHeader('Content-Type', 'video/mp4');
    }

    for (const h of ['content-length', 'content-range', 'accept-ranges']) {
      const v = response.headers.get(h);
      if (v) res.setHeader(h, v);
    }

    if (!response.body) return res.end();
    const nodeStream = Readable.fromWeb(response.body as any);
    const cleanupStream = () => {
      if (!nodeStream.destroyed) {
        nodeStream.destroy();
      }
    };
    clientAbortController.signal.addEventListener('abort', cleanupStream, { once: true });
    nodeStream.on('error', () => {
      if (!res.writableEnded) res.end();
    });
    return nodeStream.pipe(res);
  } catch (err: any) {
    if (clientAbortController.signal.aborted) {
      return;
    }
    if (!res.headersSent) {
      if (err instanceof LiveSourceValidationError || err instanceof SourceValidationError) {
        return res.status(err.statusCode).json({ error: 'Live stream source blocked by policy' });
      }
      return res.status(502).json({ error: 'Live media segment unavailable' });
    }
  } finally {
    res.off('close', onResponseClose);
  }
});

export default router;
