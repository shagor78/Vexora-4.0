import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { db } from '../../database/index.ts';
import {
  channels,
  channelStreams,
  streamFailoverEvents,
  streamHealthLogs,
  systemErrorLogs,
} from '../../database/schema/index.ts';
import { createApp } from '../src/app.ts';
import { intelligentStreamMonitor } from '../src/services/streamMonitor/IntelligentStreamMonitor.ts';
import { formatPublicSourceName, sanitizePublicError, stripResolutionTags } from '../src/services/streamMonitor/sourceNaming.ts';
import { streamHealthChecker } from '../src/services/streamMonitor/StreamHealthChecker.ts';

let apiServer: http.Server;
let apiBaseUrl = '';
let hlsFixtureDir = '';

// Controllable HTTP origin servers simulating real Live TV upstreams
let source1Online = true;
let source1Mode: 'healthy' | 'html' | '403' | 'missing_seg' | 'fake_ts' | 'stalled' = 'healthy';
let source2Online = true;

let source1Server: http.Server;
let source1Base = '';
let source2Server: http.Server;
let source2Base = '';
let badServer: http.Server;
let badBase = '';

let adminToken = '';
let regularUserToken = '';
const createdChannelIds: number[] = [];

function serveHlsFromFixture(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  options: { online: boolean; mode: typeof source1Mode }
) {
  if (!options.online) {
    res.writeHead(503, { 'Content-Type': 'text/plain' });
    res.end('Upstream Unavailable');
    return;
  }

  if (options.mode === 'html') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<html><body>Proxy Block Page</body></html>');
    return;
  }

  if (options.mode === '403') {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  const reqPath = (req.url || '/').split('?')[0];

  if (reqPath === '/master.m3u8') {
    res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
    res.end('#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1200000,RESOLUTION=1280x720\n/variant.m3u8\n');
    return;
  }

  if (reqPath === '/variant.m3u8') {
    if (options.mode === 'missing_seg') {
      res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
      res.end('#EXTM3U\n#EXT-X-TARGETDURATION:2\n#EXTINF:2.0,\n/does-not-exist.ts\n');
      return;
    }
    if (options.mode === 'stalled') {
      res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
      res.end(
        '#EXTM3U\n#EXT-X-TARGETDURATION:2\n#EXT-X-MEDIA-SEQUENCE:42\n#EXTINF:2.0,\n/seg_000.ts\n'
      );
      return;
    }
    const rawMedia = fs.readFileSync(path.join(hlsFixtureDir, 'variant.m3u8'), 'utf8');
    // Strip #EXT-X-ENDLIST so it simulates a live sliding playlist with valid segments
    const livePlaylist = rawMedia.replace('#EXT-X-ENDLIST', '').trim() + '\n';
    res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
    res.end(livePlaylist);
    return;
  }

  if (reqPath === '/fake_ts.ts' || (options.mode === 'fake_ts' && reqPath.endsWith('.ts'))) {
    res.writeHead(200, { 'Content-Type': 'video/mp2t' });
    res.end('<html>Not a video segment</html>');
    return;
  }

  const cleanFile = path.basename(reqPath);
  const full = path.join(hlsFixtureDir, cleanFile);
  if (cleanFile.endsWith('.ts') && fs.existsSync(full)) {
    res.writeHead(200, { 'Content-Type': 'video/mp2t' });
    fs.createReadStream(full).pipe(res);
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
}

beforeAll(async () => {
  hlsFixtureDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vexora-live-test-'));
  execFileSync('ffmpeg', [
    '-y',
    '-f',
    'lavfi',
    '-i',
    'testsrc=duration=2:size=320x180:rate=15',
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=440:duration=2',
    '-c:v',
    'libx264',
    '-preset',
    'ultrafast',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '64k',
    '-f',
    'hls',
    '-hls_time',
    '1',
    '-hls_list_size',
    '0',
    '-hls_segment_filename',
    path.join(hlsFixtureDir, 'seg_%03d.ts'),
    path.join(hlsFixtureDir, 'variant.m3u8'),
  ]);

  source1Server = http.createServer((req, res) =>
    serveHlsFromFixture(req, res, { online: source1Online, mode: source1Mode })
  );
  source2Server = http.createServer((req, res) =>
    serveHlsFromFixture(req, res, { online: source2Online, mode: 'healthy' })
  );
  badServer = http.createServer((req, res) => {
    const reqPath = (req.url || '/').split('?')[0];
    if (reqPath === '/403.m3u8') return serveHlsFromFixture(req, res, { online: true, mode: '403' });
    if (reqPath === '/html.m3u8') return serveHlsFromFixture(req, res, { online: true, mode: 'html' });
    if (reqPath === '/missing-seg.m3u8') {
      res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
      res.end('#EXTM3U\n#EXT-X-TARGETDURATION:2\n#EXTINF:2.0,\n/missing-segment-99.ts\n');
      return;
    }
    if (reqPath === '/fake-seg.m3u8') {
      res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
      res.end('#EXTM3U\n#EXT-X-TARGETDURATION:2\n#EXTINF:2.0,\n/fake_ts.ts\n');
      return;
    }
    if (reqPath === '/empty.m3u8') {
      res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
      res.end('#EXTM3U\n');
      return;
    }
    if (reqPath === '/sample.mp4') {
      res.writeHead(200, { 'Content-Type': 'video/mp4' });
      const ftyp = Buffer.from([
        0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, // ....ftyp
        0x69, 0x73, 0x6f, 0x6d, 0x00, 0x00, 0x02, 0x00, // isom....
        0x69, 0x73, 0x6f, 0x6d, 0x61, 0x76, 0x63, 0x31, // isomavc1
      ]);
      res.end(ftyp);
      return;
    }
    if (reqPath === '/sliding-live.m3u8') {
      res.writeHead(200, { 'Content-Type': 'application/vnd.apple.mpegurl' });
      res.end(
        '#EXTM3U\n#EXT-X-TARGETDURATION:2\n#EXT-X-MEDIA-SEQUENCE:100\n#EXTINF:2.0,\n/expired-seg-100.ts\n#EXTINF:2.0,\n/range-blocked.ts\n'
      );
      return;
    }
    if (reqPath === '/range-blocked.ts') {
      if (req.headers.range) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('Range not allowed');
        return;
      }
      const full = path.join(hlsFixtureDir, 'seg_000.ts');
      res.writeHead(200, { 'Content-Type': 'video/mp2t' });
      fs.createReadStream(full).pipe(res);
      return;
    }
    if (reqPath === '/fake_ts.ts') return serveHlsFromFixture(req, res, { online: true, mode: 'fake_ts' });
    res.writeHead(404);
    res.end('Not found');
  });

  await Promise.all([
    new Promise<void>((resolve) =>
      source1Server.listen(0, '127.0.0.1', () => {
        const a = source1Server.address() as any;
        source1Base = `http://127.0.0.1:${a.port}`;
        resolve();
      })
    ),
    new Promise<void>((resolve) =>
      source2Server.listen(0, '127.0.0.1', () => {
        const a = source2Server.address() as any;
        source2Base = `http://127.0.0.1:${a.port}`;
        resolve();
      })
    ),
    new Promise<void>((resolve) =>
      badServer.listen(0, '127.0.0.1', () => {
        const a = badServer.address() as any;
        badBase = `http://127.0.0.1:${a.port}`;
        resolve();
      })
    ),
  ]);

  const app = await createApp({ mountFrontend: false });
  await new Promise<void>((resolve) => {
    apiServer = app.listen(0, '127.0.0.1', () => {
      const addr = apiServer.address() as any;
      apiBaseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });

  // Authenticate seeded Admin and regular Member
  const [adminLogin, userLogin] = await Promise.all([
    fetch(`${apiBaseUrl}/api/auth/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@velostream.tv', password: 'VeloAdmin!2026' }),
    }),
    fetch(`${apiBaseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'member@velostream.tv', password: 'VeloUser!2026' }),
    }),
  ]);
  adminToken = (await adminLogin.json()).token;
  regularUserToken = (await userLogin.json()).token;
}, 30_000);

afterAll(async () => {
  intelligentStreamMonitor.stop();
  for (const chId of createdChannelIds) {
    await db.delete(streamHealthLogs).where(eq(streamHealthLogs.channelId, chId));
    await db.delete(streamFailoverEvents).where(eq(streamFailoverEvents.channelId, chId));
    await db.delete(channels).where(eq(channels.id, chId));
  }
  await new Promise<void>((resolve) => apiServer?.close(() => resolve()));
  await new Promise<void>((resolve) => source1Server?.close(() => resolve()));
  await new Promise<void>((resolve) => source2Server?.close(() => resolve()));
  await new Promise<void>((resolve) => badServer?.close(() => resolve()));
  if (hlsFixtureDir && fs.existsSync(hlsFixtureDir)) {
    fs.rmSync(hlsFixtureDir, { recursive: true, force: true });
  }
});

describe('Intelligent Live TV Monitoring, Naming Privacy, Failover & Recovery', () => {
  it('1. Verifies real FFmpeg HLS with FFprobe/decode while rejecting HTTP 200 HTML, 403, missing segments, and fake TS payloads', async () => {
    const valid = await streamHealthChecker.checkSource({
      streamUrl: `${source1Base}/master.m3u8`,
      deepProbe: true,
      allowLoopbackForTests: true,
    });
    expect(valid.isPlayable).toBe(true);
    expect(valid.healthStatus).toBe('healthy');
    expect(valid.videoOk).toBe(true);
    expect(valid.audioOk).toBe(true);
    expect(valid.playlistInfo.type).toBe('master');
    expect(valid.playlistInfo.deepProbed).toBe(true);
    expect(valid.playlistInfo.decodeVerified).toBe(true);

    for (const badUrl of [
      `${badBase}/html.m3u8`,
      `${badBase}/403.m3u8`,
      `${badBase}/empty.m3u8`,
      `${badBase}/missing-seg.m3u8`,
      `${badBase}/fake-seg.m3u8`,
    ]) {
      const bad = await streamHealthChecker.checkSource({
        streamUrl: badUrl,
        deepProbe: false,
        allowLoopbackForTests: true,
      });
      expect(bad.isPlayable).toBe(false);
      expect(bad.healthStatus).toBe('offline');
      expect(bad.canonicalHealthStatus).toBe('DOWN');
    }

    const mp4Verdict = await streamHealthChecker.checkSource({
      streamUrl: `${badBase}/sample.mp4`,
      deepProbe: false,
      allowLoopbackForTests: true,
    });
    expect(mp4Verdict.isPlayable).toBe(true);
    expect(mp4Verdict.healthStatus).toBe('healthy');
    expect(mp4Verdict.canonicalHealthStatus).toBe('HEALTHY');
    expect(mp4Verdict.playlistInfo.type).toBe('progressive');
    expect(mp4Verdict.playlistInfo.format).toBe('mp4');

    const liveEdgeFallback = await streamHealthChecker.checkSource({
      streamUrl: `${badBase}/sliding-live.m3u8`,
      deepProbe: false,
      allowLoopbackForTests: true,
    });
    expect(liveEdgeFallback.isPlayable).toBe(true);
    expect(liveEdgeFallback.healthStatus).toBe('healthy');
    expect(liveEdgeFallback.playlistInfo.segmentVerified).toBe(true);
  });

  it('2. Detects stalled HLS media sequence feeds cleanly', async () => {
    source1Mode = 'stalled';
    let staleCount = 0;
    let seqKey: string | null = null;
    let lastVerdict: any = null;
    for (let i = 0; i < 7; i += 1) {
      lastVerdict = await streamHealthChecker.checkSource({
        streamUrl: `${source1Base}/variant.m3u8`,
        deepProbe: false,
        previousMediaSequence: seqKey,
        previousStaleCount: staleCount,
        allowLoopbackForTests: true,
      });
      seqKey = lastVerdict.mediaSequenceKey;
      staleCount = lastVerdict.staleSequenceCount;
    }
    source1Mode = 'healthy';
    expect(lastVerdict.isFrozen).toBe(true);
    expect(lastVerdict.healthStatus).toBe('degraded');
  });

  it('3. Sanitizes resolution/bitrate tags, masks errors, and preserves deterministic configuredOrder naming', () => {
    expect(stripResolutionTags('BBC News 1080p HD (5000 kbps) HEVC')).toBe('BBC News');
    expect(formatPublicSourceName('BBC News (720p)', 1)).toBe('BBC Source 1');
    expect(formatPublicSourceName('CNN International 4K', 2)).toBe('CNN Source 2');
    const redacted = sanitizePublicError('Failed connecting to http://192.168.1.50:8080/live/stream.m3u8');
    expect(redacted).not.toContain('192.168.1.50');
    expect(redacted).not.toContain('http://');
  });

  it('4. Handles dynamic priority, anti-flapping hysteresis, mid-stream automatic failover + SSE push, and recovery stability', async () => {
    const suffix = Date.now();
    const createRes = await fetch(`${apiBaseUrl}/api/admin/channels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: `AutoTest News ${suffix}`,
        slug: `autotest-news-${suffix}`,
        channelNumber: 901,
        logoUrl: '/uploads/test.png',
        isPublished: true,
        autoFailoverEnabled: true,
        streams: [
          { label: '720p Primary Server 1080p HD', streamUrl: `${source1Base}/master.m3u8`, priority: 1 },
          { label: '576p Backup CDN HEVC 2400kbps', streamUrl: `${source2Base}/master.m3u8`, priority: 2 },
          { label: 'Broken 4K Feed', streamUrl: `${badBase}/403.m3u8`, priority: 3 },
        ],
      }),
    });
    expect(createRes.status).toBe(201);
    const { channel } = await createRes.json();
    createdChannelIds.push(channel.id);

    const initialStreams = await db
      .select()
      .from(channelStreams)
      .where(eq(channelStreams.channelId, channel.id));
    const s1 = initialStreams.find((s) => s.streamUrl.startsWith(source1Base))!;
    const s2 = initialStreams.find((s) => s.streamUrl.startsWith(source2Base))!;
    const s3 = initialStreams.find((s) => s.streamUrl.startsWith(badBase))!;

    // First full channel check: s1 & s2 become healthy, s3 is offline & ranks lowest
    await intelligentStreamMonitor.checkChannel(channel.id, {
      mode: 'scheduled',
      deepProbe: true,
      allowLoopbackForTests: true,
    });

    const [chAfterFirst] = await db.select().from(channels).where(eq(channels.id, channel.id));
    expect(chAfterFirst.activeStreamId).toBe(s1.id);

    const afterFirstRows = await db
      .select()
      .from(channelStreams)
      .where(eq(channelStreams.channelId, channel.id));
    const r1 = afterFirstRows.find((r) => r.id === s1.id)!;
    const r2 = afterFirstRows.find((r) => r.id === s2.id)!;
    const r3 = afterFirstRows.find((r) => r.id === s3.id)!;
    expect(r1.healthStatus).toBe('healthy');
    expect(r2.healthStatus).toBe('healthy');
    expect(r3.healthStatus).toBe('offline');
    expect(r3.dynamicPriority).toBe(3);
    expect(r3.healthScore).toBeLessThanOrEqual(15);

    // Anti-flapping: running another healthy check keeps s1 active (hysteresis)
    await intelligentStreamMonitor.checkChannel(channel.id, {
      mode: 'scheduled',
      allowLoopbackForTests: true,
    });
    const [chAfterHysteresis] = await db.select().from(channels).where(eq(channels.id, channel.id));
    expect(chAfterHysteresis.activeStreamId).toBe(s1.id);

    // Start real Live Playback Session + SSE subscriber before outage
    const sessionRes = await fetch(`${apiBaseUrl}/api/live/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channelId: channel.id }),
    });
    expect(sessionRes.status).toBe(201);
    const sessionData = await sessionRes.json();
    expect(sessionData.sessionId).toMatch(/^lps_/);
    expect(sessionData.activeStreamId).toBe(s1.id);

    // Ensure zero technical tags / raw URLs leak in public session sources
    const serializedSources = JSON.stringify(sessionData.sources);
    expect(serializedSources).not.toContain('1080p');
    expect(serializedSources).not.toContain('720p');
    expect(serializedSources).not.toContain('HEVC');
    expect(serializedSources).not.toContain('2400kbps');
    expect(serializedSources).not.toContain('127.0.0.1');
    expect(sessionData.sources[0].displayName).toMatch(/Source 1$/);
    expect(sessionData.sources[1].displayName).toMatch(/Source 2$/);

    // Connect SSE listener and collect failover push
    const sseAbort = new AbortController();
    const sseRes = await fetch(`${apiBaseUrl}/api/live/sessions/${sessionData.sessionId}/events`, {
      signal: sseAbort.signal,
    });
    expect(sseRes.status).toBe(200);
    const reader = sseRes.body!.getReader();
    const decoder = new TextDecoder();
    let sseBuffer = '';

    // Take Source 1 offline and trigger monitoring check
    source1Online = false;
    await intelligentStreamMonitor.checkChannel(channel.id, {
      mode: 'scheduled',
      allowLoopbackForTests: true,
    });

    // Read SSE stream chunks until failover event arrives (max ~2s)
    const deadline = Date.now() + 2500;
    while (Date.now() < deadline && !sseBuffer.includes('event: failover')) {
      const { value, done } = await reader.read();
      if (done) break;
      sseBuffer += decoder.decode(value, { stream: true });
    }
    sseAbort.abort();

    expect(sseBuffer).toContain('event: failover');
    expect(sseBuffer).not.toContain('127.0.0.1');

    // Verify DB switched activeStreamId to healthy Source 2 and recorded failover event
    const [chAfterFailover] = await db.select().from(channels).where(eq(channels.id, channel.id));
    expect(chAfterFailover.activeStreamId).toBe(s2.id);
    expect(chAfterFailover.failoverCount).toBeGreaterThanOrEqual(1);

    // Verify deterministic source naming remained intact (Source 2 still named "... Source 2", now P1!)
    const sourcesAfterFailoverRes = await fetch(
      `${apiBaseUrl}/api/live/channels/${channel.id}/sources`
    );
    const sourcesAfterFailover = await sourcesAfterFailoverRes.json();
    const s2Public = sourcesAfterFailover.sources.find((x: any) => x.id === s2.id);
    const s1Public = sourcesAfterFailover.sources.find((x: any) => x.id === s1.id);
    expect(s2Public.displayName).toMatch(/Source 2$/);
    expect(s2Public.dynamicPriority).toBe(1);
    expect(s1Public.displayName).toMatch(/Source 1$/);
    expect(s1Public.healthStatus).toBe('offline');

    // Bring Source 1 back online: check 1 & 2 keep it offline (recoveryThreshold=3); check 3 recovers it and restores P1 via priority_update without failover interruption
    const recoverySseAbort = new AbortController();
    const recoverySseRes = await fetch(
      `${apiBaseUrl}/api/live/sessions/${sessionData.sessionId}/events`,
      { signal: recoverySseAbort.signal }
    );
    expect(recoverySseRes.status).toBe(200);
    const recoveryReader = recoverySseRes.body!.getReader();
    let recoverySseBuffer = '';

    source1Online = true;
    await intelligentStreamMonitor.checkChannel(channel.id, {
      mode: 'scheduled',
      allowLoopbackForTests: true,
    });
    const [s1Check1] = await db.select().from(channelStreams).where(eq(channelStreams.id, s1.id));
    expect(s1Check1.healthStatus).toBe('offline');
    expect(s1Check1.consecutiveSuccesses).toBe(1);

    await intelligentStreamMonitor.checkChannel(channel.id, {
      mode: 'scheduled',
      allowLoopbackForTests: true,
    });
    const [s1Check2] = await db.select().from(channelStreams).where(eq(channelStreams.id, s1.id));
    expect(s1Check2.healthStatus).toBe('offline');
    expect(s1Check2.consecutiveSuccesses).toBe(2);

    await intelligentStreamMonitor.checkChannel(channel.id, {
      mode: 'scheduled',
      allowLoopbackForTests: true,
    });

    const recoveryDeadline = Date.now() + 2500;
    while (Date.now() < recoveryDeadline && !recoverySseBuffer.includes('event: priority_update')) {
      const { value, done } = await recoveryReader.read();
      if (done) break;
      recoverySseBuffer += decoder.decode(value, { stream: true });
    }
    recoverySseAbort.abort();

    expect(recoverySseBuffer).toContain('event: priority_update');
    expect(recoverySseBuffer).not.toContain('event: failover');

    const [s1Check3] = await db.select().from(channelStreams).where(eq(channelStreams.id, s1.id));
    expect(s1Check3.healthStatus).toBe('healthy');
    expect(s1Check3.consecutiveSuccesses).toBe(3);
    expect(s1Check3.dynamicPriority).toBe(1);
    expect(s1Check3.priority).toBe(1);

    // Configured P1 is restored for new playback sessions cleanly
    const [chAfterRecovery] = await db.select().from(channels).where(eq(channels.id, channel.id));
    expect(chAfterRecovery.activeStreamId).toBe(s1.id);

    const playbackRes = await fetch(`${apiBaseUrl}/api/live/channels/${channel.id}/playback`);
    expect(playbackRes.status).toBe(200);
    const playbackData = await playbackRes.json();
    expect(playbackData.allSourcesDown).toBe(false);
    expect(playbackData.preferredSource?.id).toBe(s1.id);
    expect(playbackData.preferredSource?.configuredPriority).toBe(1);
    expect(playbackData.preferredSource?.effectivePriority).toBe(1);
    expect(playbackData.preferredSource?.canonicalHealthStatus).toBe('HEALTHY');
    expect(playbackData.fallbackSources.some((src: any) => src.id === s2.id)).toBe(true);

    // Opaque Live TV HLS relay must serve manifest with rewritten /asset/ keys and NO upstream origin URL
    const relayMasterRes = await fetch(`${apiBaseUrl}/api/live/streams/${s2.id}/manifest.m3u8`);
    expect(relayMasterRes.status).toBe(200);
    const relayMasterBody = await relayMasterRes.text();
    expect(relayMasterBody).toContain('#EXTM3U');
    expect(relayMasterBody).toContain(`/api/live/streams/${s2.id}/asset/`);
    expect(relayMasterBody).not.toContain(source2Base);

    await fetch(`${apiBaseUrl}/api/live/sessions/${sessionData.sessionId}`, { method: 'DELETE' });
  });

  it('5. Enforces Admin RBAC, Manual Set Primary Override, Auto-Failover Toggle, and Concurrent Multi-Channel Outage Logging', async () => {
    const deniedUser = await fetch(`${apiBaseUrl}/api/admin/live-monitor/dashboard`, {
      headers: { Authorization: `Bearer ${regularUserToken}` },
    });
    expect(deniedUser.status).toBe(403);

    const dashRes = await fetch(`${apiBaseUrl}/api/admin/live-monitor/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(dashRes.status).toBe(200);
    const dash = await dashRes.json();
    expect(dash.kpis.totalChannels).toBeGreaterThanOrEqual(1);
    expect(dash.config).toBeDefined();

    // Create 2 channels concurrently: 1 completely offline, 1 healthy
    const suffix = Date.now();
    const [cGoodRes, cBadRes] = await Promise.all([
      fetch(`${apiBaseUrl}/api/admin/channels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          name: `Concurrent Good ${suffix}`,
          slug: `concurrent-good-${suffix}`,
          channelNumber: 902,
          logoUrl: '/uploads/test.png',
          streams: [
            { label: 'Backup 1', streamUrl: `${source1Base}/master.m3u8`, priority: 1 },
            { label: 'Backup 2', streamUrl: `${source2Base}/master.m3u8`, priority: 2 },
          ],
        }),
      }),
      fetch(`${apiBaseUrl}/api/admin/channels`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({
          name: `Concurrent Outage ${suffix}`,
          slug: `concurrent-outage-${suffix}`,
          channelNumber: 903,
          logoUrl: '/uploads/test.png',
          streams: [{ label: 'Dead Source', streamUrl: `${badBase}/403.m3u8`, priority: 1 }],
        }),
      }),
    ]);

    const goodChannel = (await cGoodRes.json()).channel;
    const outageChannel = (await cBadRes.json()).channel;
    createdChannelIds.push(goodChannel.id, outageChannel.id);

    await Promise.all([
      intelligentStreamMonitor.checkChannel(goodChannel.id, { allowLoopbackForTests: true }),
      intelligentStreamMonitor.checkChannel(outageChannel.id, { allowLoopbackForTests: true }),
    ]);

    // Check critical outage error logged cleanly
    const errs = await db.select().from(systemErrorLogs);
    expect(errs.some((e) => e.message.includes(`Concurrent Outage ${suffix}`))).toBe(true);

    // Admin Set as Primary on goodChannel's 2nd stream
    const goodStreams = await db
      .select()
      .from(channelStreams)
      .where(eq(channelStreams.channelId, goodChannel.id));
    const targetPrimary = goodStreams[1];

    const setPriRes = await fetch(
      `${apiBaseUrl}/api/admin/channels/${goodChannel.id}/streams/${targetPrimary.id}/set-primary`,
      { method: 'POST', headers: { Authorization: `Bearer ${adminToken}` } }
    );
    expect(setPriRes.status).toBe(200);
    const setPriData = await setPriRes.json();
    expect(setPriData.activeStreamId).toBe(targetPrimary.id);

    // Toggle per-channel auto-failover
    const toggleRes = await fetch(
      `${apiBaseUrl}/api/admin/channels/${goodChannel.id}/auto-failover`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ autoFailoverEnabled: false }),
      }
    );
    expect(toggleRes.status).toBe(200);
    const toggleData = await toggleRes.json();
    expect(toggleData.channel.autoFailoverEnabled).toBe(false);

    // Update & restore monitor config via Admin API
    const cfgRes = await fetch(`${apiBaseUrl}/api/admin/live-monitor/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ cooldownSec: 75 }),
    });
    expect(cfgRes.status).toBe(200);
    expect((await cfgRes.json()).config.cooldownSec).toBe(75);
    await fetch(`${apiBaseUrl}/api/admin/live-monitor/config`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ cooldownSec: 90 }),
    });

    // Outage channel playback endpoint must indicate allSourcesDown=true
    const outagePlaybackRes = await fetch(
      `${apiBaseUrl}/api/live/channels/${outageChannel.id}/playback`
    );
    expect(outagePlaybackRes.status).toBe(200);
    const outagePlayback = await outagePlaybackRes.json();
    expect(outagePlayback.allSourcesDown).toBe(true);
    expect(outagePlayback.preferredSource?.canonicalHealthStatus).toBe('DOWN');
  });

  it('6. Skips redundant DB health logs on unchanged scheduled checks, retries failed sources, and resets cooldown on stream URL update', async () => {
    const suffix = Date.now();
    const createRes = await fetch(`${apiBaseUrl}/api/admin/channels`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: `WriteAvoidance Sports ${suffix}`,
        slug: `write-avoidance-${suffix}`,
        channelNumber: 904,
        logoUrl: '/uploads/test.png',
        isPublished: true,
        streams: [
          { label: 'Primary', streamUrl: `${source1Base}/master.m3u8`, priority: 1 },
          { label: 'Backup', streamUrl: `${source2Base}/master.m3u8`, priority: 2 },
        ],
      }),
    });
    expect(createRes.status).toBe(201);
    const ch = (await createRes.json()).channel;
    createdChannelIds.push(ch.id);

    // First scheduled check transitions unknown -> healthy and writes logs
    await intelligentStreamMonitor.checkChannel(ch.id, {
      mode: 'scheduled',
      allowLoopbackForTests: true,
    });
    const logsAfterFirst = await db
      .select()
      .from(streamHealthLogs)
      .where(eq(streamHealthLogs.channelId, ch.id));
    expect(logsAfterFirst.length).toBe(2);

    // Two subsequent unchanged scheduled polls must NOT insert redundant streamHealthLogs rows
    await intelligentStreamMonitor.checkChannel(ch.id, {
      mode: 'scheduled',
      allowLoopbackForTests: true,
    });
    await intelligentStreamMonitor.checkChannel(ch.id, {
      mode: 'scheduled',
      allowLoopbackForTests: true,
    });
    const logsAfterUnchanged = await db
      .select()
      .from(streamHealthLogs)
      .where(eq(streamHealthLogs.channelId, ch.id));
    expect(logsAfterUnchanged.length).toBe(2);

    // Take Source 1 offline so it fails and enters cooldown, then bring back online and invoke retryFailedSources
    source1Online = false;
    await intelligentStreamMonitor.checkChannel(ch.id, {
      mode: 'scheduled',
      allowLoopbackForTests: true,
    });
    const streamsAfterFail = await db
      .select()
      .from(channelStreams)
      .where(eq(channelStreams.channelId, ch.id));
    const failedS1 = streamsAfterFail.find((s) => s.streamUrl.startsWith(source1Base))!;
    expect(failedS1.healthStatus).toBe('offline');

    source1Online = true;
    const retryRes = await intelligentStreamMonitor.retryFailedSources({
      channelId: ch.id,
      allowLoopbackForTests: true,
    });
    expect(retryRes.retriedCount).toBe(1);
    expect(retryRes.recoveredCount).toBe(1);
    expect(retryRes.stillDownCount).toBe(0);

    const [recoveredS1] = await db
      .select()
      .from(channelStreams)
      .where(eq(channelStreams.id, failedS1.id));
    expect(recoveredS1.healthStatus).toBe('healthy');
    expect(recoveredS1.dynamicPriority).toBe(1);

    // Admin retry-failed endpoint RBAC check + valid execution
    const deniedRetry = await fetch(`${apiBaseUrl}/api/admin/live-monitor/retry-failed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${regularUserToken}` },
      body: JSON.stringify({ channelId: ch.id }),
    });
    expect(deniedRetry.status).toBe(403);

    const adminRetry = await fetch(`${apiBaseUrl}/api/admin/live-monitor/retry-failed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ channelId: ch.id }),
    });
    expect(adminRetry.status).toBe(200);
    const adminRetryJson = await adminRetry.json();
    expect(adminRetryJson.retriedCount).toBe(0);

    // Updating stream URL via PATCH /api/admin/streams/:id resets health state cleanly
    const patchRes = await fetch(`${apiBaseUrl}/api/admin/streams/${failedS1.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ streamUrl: `${source1Base}/variant.m3u8`, priority: 1 }),
    });
    expect(patchRes.status).toBe(200);
    const patchedStream = (await patchRes.json()).stream;
    expect(patchedStream.healthStatus).toBe('unknown');
    expect(patchedStream.consecutiveFailures).toBe(0);
    expect(patchedStream.priority).toBe(1);
  });
});

