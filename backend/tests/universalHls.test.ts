import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { universalHlsService } from '../src/services/universalHls/UniversalHLSService.ts';

const execFileAsync = promisify(execFile);

let apiServer: http.Server;
let apiBaseUrl = '';
let mediaServer: http.Server;
let mediaBaseUrl = '';
let tempFixtureDir = '';

async function createVideoFixture(
  filename: string,
  videoCodec: string,
  audioCodec: string,
  size = '640x360',
  duration = '2'
): Promise<string> {
  const outPath = path.join(tempFixtureDir, filename);
  await execFileAsync('ffmpeg', [
    '-y',
    '-f',
    'lavfi',
    '-i',
    `testsrc=size=${size}:rate=24:duration=${duration}`,
    '-f',
    'lavfi',
    '-i',
    `sine=frequency=440:duration=${duration}`,
    '-c:v',
    videoCodec,
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    audioCodec,
    '-shortest',
    outPath,
  ]);
  return outPath;
}

function serveFileWithOptionalRange(
  filePath: string,
  req: http.IncomingMessage,
  res: http.ServerResponse,
  contentType: string,
  allowRange: boolean
) {
  const stat = fs.statSync(filePath);
  const total = stat.size;
  const range = allowRange ? req.headers.range : undefined;

  if (req.method === 'HEAD') {
    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': total,
      ...(allowRange ? { 'Accept-Ranges': 'bytes' } : {}),
    });
    res.end();
    return;
  }

  if (range) {
    const match = range.match(/bytes=(\d+)-(\d*)/);
    const start = match ? Number(match[1]) : 0;
    const end = match && match[2] ? Math.min(total - 1, Number(match[2])) : total - 1;
    res.writeHead(206, {
      'Content-Type': contentType,
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': total,
    ...(allowRange ? { 'Accept-Ranges': 'bytes' } : {}),
  });
  fs.createReadStream(filePath).pipe(res);
}

async function waitForReadySession(sessionId: string, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const res = await fetch(`${apiBaseUrl}/api/stream/status/${sessionId}`);
    const data = await res.json();
    if (data.status === 'ready' || data.status === 'failed') {
      return data;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for session ${sessionId}`);
}

let prevAllowedCidrs: string | undefined;
let prevAllowedPorts: string | undefined;

beforeAll(async () => {
  prevAllowedCidrs = process.env.HLS_ALLOWED_INTERNAL_CIDRS;
  prevAllowedPorts = process.env.HLS_ALLOWED_PORTS;

  tempFixtureDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vexora-uhls-fixtures-'));

  await Promise.all([
    createVideoFixture('sample_h264_aac.mp4', 'libx264', 'aac', '640x360', '2'),
    createVideoFixture('sample_vp9_opus.mkv', 'libvpx-vp9', 'libopus', '854x480', '2'),
    createVideoFixture('sample_mpeg4_mp3.avi', 'mpeg4', 'libmp3lame', '640x360', '2'),
  ]);

  mediaServer = http.createServer((req, res) => {
    const u = new URL(req.url || '/', 'http://127.0.0.1');

    // Authenticated Bearer route
    if (u.pathname === '/auth-bearer/video.mp4') {
      if (req.headers.authorization !== 'Bearer secret-stream-token-99') {
        res.writeHead(401, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Unauthorized' }));
        return;
      }
      serveFileWithOptionalRange(
        path.join(tempFixtureDir, 'sample_h264_aac.mp4'),
        req,
        res,
        'video/mp4',
        true
      );
      return;
    }

    // Authenticated Basic route
    if (u.pathname === '/auth-basic/video.mp4') {
      const expected = 'Basic ' + Buffer.from('mediauser:mediapass123').toString('base64');
      if (req.headers.authorization !== expected) {
        res.writeHead(401);
        res.end('Unauthorized');
        return;
      }
      serveFileWithOptionalRange(
        path.join(tempFixtureDir, 'sample_h264_aac.mp4'),
        req,
        res,
        'video/mp4',
        true
      );
      return;
    }

    // Query token + Custom header auth
    if (u.pathname === '/auth-query/video.mp4') {
      if (u.searchParams.get('token') !== 'qtok_777' || req.headers['x-media-key'] !== 'hdr_888') {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      serveFileWithOptionalRange(
        path.join(tempFixtureDir, 'sample_h264_aac.mp4'),
        req,
        res,
        'video/mp4',
        true
      );
      return;
    }

    // Non-seekable stream (no Range support)
    if (u.pathname === '/no-range/sample.mp4') {
      serveFileWithOptionalRange(
        path.join(tempFixtureDir, 'sample_h264_aac.mp4'),
        req,
        res,
        'video/mp4',
        false
      );
      return;
    }

    if (u.pathname === '/video.mp4') {
      serveFileWithOptionalRange(
        path.join(tempFixtureDir, 'sample_h264_aac.mp4'),
        req,
        res,
        'video/mp4',
        true
      );
      return;
    }

    if (u.pathname === '/video.mkv') {
      serveFileWithOptionalRange(
        path.join(tempFixtureDir, 'sample_vp9_opus.mkv'),
        req,
        res,
        'video/x-matroska',
        true
      );
      return;
    }

    if (u.pathname === '/video.avi') {
      serveFileWithOptionalRange(
        path.join(tempFixtureDir, 'sample_mpeg4_mp3.avi'),
        req,
        res,
        'video/x-msvideo',
        true
      );
      return;
    }

    if (u.pathname === '/not-a-video.html') {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end('<html><body>Webpage</body></html>');
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  });

  await new Promise<void>((resolve) => {
    mediaServer.listen(0, '127.0.0.1', () => {
      const addr = mediaServer.address() as any;
      mediaBaseUrl = `http://127.0.0.1:${addr.port}`;
      // Allow ONLY our local test mediaServer loopback & ephemeral port while still blocking 169.254.x & 10.16.100.x
      process.env.HLS_ALLOWED_INTERNAL_CIDRS = '127.0.0.1/32';
      process.env.HLS_ALLOWED_PORTS = String(addr.port);
      resolve();
    });
  });

  const app = await createApp({ mountFrontend: false });
  await new Promise<void>((resolve) => {
    apiServer = app.listen(0, '127.0.0.1', () => {
      const addr = apiServer.address() as any;
      apiBaseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
}, 30000);

afterAll(async () => {
  universalHlsService.cleanupService.stopScheduler();
  if (prevAllowedCidrs === undefined) delete process.env.HLS_ALLOWED_INTERNAL_CIDRS;
  else process.env.HLS_ALLOWED_INTERNAL_CIDRS = prevAllowedCidrs;
  if (prevAllowedPorts === undefined) delete process.env.HLS_ALLOWED_PORTS;
  else process.env.HLS_ALLOWED_PORTS = prevAllowedPorts;

  await new Promise<void>((resolve) => apiServer?.close(() => resolve()));
  await new Promise<void>((resolve) => mediaServer?.close(() => resolve()));
  if (tempFixtureDir && fs.existsSync(tempFixtureDir)) {
    fs.rmSync(tempFixtureDir, { recursive: true, force: true });
  }
});

describe('Universal Source-to-HLS Engine & Catalog Draft Checks', () => {
  it('keeps only requested 1st Kiss (2025) movie while other 10.16.100.x movies stay removed and Indonesian/Japanese/Korean categories stay drafted', async () => {
    const [contentsRes, homeRes, firstKissRes] = await Promise.all([
      fetch(`${apiBaseUrl}/api/contents?type=movie&q=1st%20Kiss`),
      fetch(`${apiBaseUrl}/api/home`),
      fetch(`${apiBaseUrl}/api/contents/1st-kiss-2025`),
    ]);
    expect(contentsRes.status).toBe(200);
    expect(homeRes.status).toBe(200);
    expect(firstKissRes.status).toBe(200);

    const contentsData = await contentsRes.json();
    const homeData = await homeRes.json();
    const firstKissData = await firstKissRes.json();

    expect(firstKissData.content?.slug).toBe('1st-kiss-2025');
    expect(firstKissData.content?.title).toBe('1st Kiss');
    expect(firstKissData.content?.hlsUrl).toBe(
      'http://10.16.100.212/iccftps12/iccftps12sasd9/Movies/Japanese/1st Kiss (2025) 1080p BluRay.mp4'
    );

    const allMoviesRes = await fetch(`${apiBaseUrl}/api/contents?type=movie&limit=2000`);
    const allMoviesData = await allMoviesRes.json();
    const lanItems = (allMoviesData.items || []).filter((c: any) =>
      /^http:\/\/10\.16\.100\./i.test(c.hlsUrl || '')
    );
    expect(lanItems.length).toBe(1);
    expect(lanItems[0].slug).toBe('1st-kiss-2025');

    const publicCatSlugs = new Set((contentsData.categories || []).map((c: any) => c.slug));
    expect(publicCatSlugs.has('indonesian-movies')).toBe(false);
    expect(publicCatSlugs.has('japanese-movies')).toBe(false);
    expect(publicCatSlugs.has('korean-movies')).toBe(false);

    const homeCatFilters = new Set((homeData.sections || []).map((s: any) => s.categoryFilter));
    expect(homeCatFilters.has('indonesian-movies')).toBe(false);
    expect(homeCatFilters.has('japanese-movies')).toBe(false);
    expect(homeCatFilters.has('korean-movies')).toBe(false);
  });

  it('blocks SSRF cloud metadata, unauthorized private IPs, HTML URLs, and unsupported protocols cleanly', async () => {
    const cases = [
      { url: 'http://169.254.169.254/latest/meta-data/', expectedStatus: 403 },
      { url: 'http://10.16.100.212/movie.mp4', expectedStatus: 403 },
      { url: 'gopher://example.com:70/1', expectedStatus: 400 },
      { url: `${mediaBaseUrl}/not-a-video.html`, expectedStatus: 400 },
    ];

    for (const testCase of cases) {
      const res = await fetch(`${apiBaseUrl}/api/stream/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ movieId: 'sec_test', sourceUrl: testCase.url }),
      });
      expect(res.status).toBe(testCase.expectedStatus);
      const data = await res.json();
      expect(data.success).toBe(false);
      expect(data.error).toBeTruthy();
    }
  });

  it('processes HTTP MP4 (H.264+AAC) via stream copy, serves authenticated master/variant/segments, and caches reuse', async () => {
    const startRes = await fetch(`${apiBaseUrl}/api/stream/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        movieId: 'mp4_test',
        sourceUrl: `${mediaBaseUrl}/video.mp4`,
      }),
    });
    expect([200, 202]).toContain(startRes.status);
    const startData = await startRes.json();
    expect(startData.success).toBe(true);
    expect(startData.sessionId).toBeTruthy();
    expect(startData.codecPlan.mode).toBe('stream_copy');

    const readyData =
      startData.status === 'ready'
        ? startData
        : await waitForReadySession(startData.sessionId);
    expect(readyData.status).toBe('ready');
    expect(readyData.playlistUrl).toContain(`/api/hls/${startData.sessionId}/master.m3u8`);

    // 1. Master playlist requires token
    const unauthMaster = await fetch(`${apiBaseUrl}/api/hls/${startData.sessionId}/master.m3u8`);
    expect(unauthMaster.status).toBe(401);

    // 2. Path traversal attempt is rejected
    const token = new URL(readyData.playlistUrl, 'http://localhost').searchParams.get('st') || '';
    const traversal = await fetch(
      `${apiBaseUrl}/api/hls/${startData.sessionId}/..%2f..%2fpackage.json?st=${encodeURIComponent(token)}`
    );
    expect([400, 403, 404]).toContain(traversal.status);

    // 3. Authenticated master -> variant -> segment chain works end-to-end
    const masterRes = await fetch(`${apiBaseUrl}${readyData.playlistUrl}`);
    expect(masterRes.status).toBe(200);
    const masterText = await masterRes.text();
    expect(masterText).toContain('#EXTM3U');
    const variantRel = masterText
      .split('\n')
      .find((l) => l.trim().startsWith('v0/playlist.m3u8'));
    expect(variantRel).toBeTruthy();

    const varRes = await fetch(`${apiBaseUrl}/api/hls/${startData.sessionId}/${variantRel!.trim()}`);
    expect(varRes.status).toBe(200);
    const varText = await varRes.text();
    expect(varText).toContain('#EXTINF');
    const segRel = varText.split('\n').find((l) => l.trim().includes('.ts'));
    expect(segRel).toBeTruthy();

    const segRes = await fetch(`${apiBaseUrl}/api/hls/${startData.sessionId}/v0/${segRel!.trim()}`);
    expect(segRes.status).toBe(200);
    const segBuf = Buffer.from(await segRes.arrayBuffer());
    expect(segBuf.length).toBeGreaterThan(100);
    expect(segBuf[0]).toBe(0x47); // MPEG-TS sync byte

    // 4. Subsequent request reuses cached session cleanly
    const secondStart = await fetch(`${apiBaseUrl}/api/stream/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        movieId: 'mp4_test_second',
        sourceUrl: `${mediaBaseUrl}/video.mp4`,
      }),
    });
    const secondData = await secondStart.json();
    expect(secondData.success).toBe(true);
    expect(secondData.playlistUrl).toContain('/master.m3u8');
  }, 25000);

  it('transcodes MKV (VP9+Opus) with non-upscaled ABR renditions and AVI (MPEG4+MP3) cleanly', async () => {
    const mkvStart = await fetch(`${apiBaseUrl}/api/stream/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        movieId: 'mkv_abr_test',
        sourceUrl: `${mediaBaseUrl}/video.mkv`,
        profile: 'abr',
      }),
    });
    const mkvData = await mkvStart.json();
    expect(mkvData.success).toBe(true);
    expect(mkvData.codecPlan.mode).toBe('abr_transcode');
    // Source height is 480p -> must NEVER upscale to 720p or 1080p!
    expect(mkvData.codecPlan.renditions).toEqual(['480p', '360p']);

    const mkvReady =
      mkvData.status === 'ready' ? mkvData : await waitForReadySession(mkvData.sessionId);
    expect(mkvReady.status).toBe('ready');

    const aviStart = await fetch(`${apiBaseUrl}/api/stream/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        movieId: 'avi_test',
        sourceUrl: `${mediaBaseUrl}/video.avi`,
      }),
    });
    const aviData = await aviStart.json();
    expect(aviData.success).toBe(true);
    expect(['video_transcode', 'abr_transcode']).toContain(aviData.codecPlan.mode);

    const aviReady =
      aviData.status === 'ready' ? aviData : await waitForReadySession(aviData.sessionId);
    expect(aviReady.status).toBe('ready');
  }, 30000);

  it('supports Bearer, Basic, Custom Header/Query Token auth and non-Range fallback without leaking secrets', async () => {
    const authSources = [
      {
        sourceUrl: `${mediaBaseUrl}/auth-bearer/video.mp4`,
        sourceAuth: { type: 'bearer', token: 'secret-stream-token-99' },
        secretToHide: 'secret-stream-token-99',
      },
      {
        sourceUrl: `${mediaBaseUrl}/auth-basic/video.mp4`,
        sourceAuth: { type: 'basic', username: 'mediauser', password: 'mediapass123' },
        secretToHide: 'mediapass123',
      },
      {
        sourceUrl: `${mediaBaseUrl}/auth-query/video.mp4`,
        sourceAuth: {
          type: 'query_token',
          queryParamName: 'token',
          queryToken: 'qtok_777',
          headers: { 'X-Media-Key': 'hdr_888' },
        },
        secretToHide: 'qtok_777',
      },
      {
        sourceUrl: `${mediaBaseUrl}/no-range/sample.mp4`,
        sourceAuth: undefined,
        secretToHide: '',
      },
    ];

    for (const entry of authSources) {
      const res = await fetch(`${apiBaseUrl}/api/stream/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          movieId: 'auth_or_norange_test',
          sourceUrl: entry.sourceUrl,
          sourceAuth: entry.sourceAuth,
        }),
      });
      const text = await res.text();
      expect([200, 202]).toContain(res.status);
      if (entry.secretToHide) {
        expect(text).not.toContain(entry.secretToHide);
      }
      const parsed = JSON.parse(text);
      expect(parsed.success).toBe(true);
      const ready =
        parsed.status === 'ready' ? parsed : await waitForReadySession(parsed.sessionId);
      expect(ready.status).toBe('ready');
    }
  }, 30000);
});
