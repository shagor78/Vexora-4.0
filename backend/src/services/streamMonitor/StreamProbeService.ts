import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { liveSourceValidator, SourceValidationError } from './SourceValidator.ts';
import type { StreamPlaylistInfo } from './types.ts';

const execFileAsync = promisify(execFile);

export interface RawProbeOutcome {
  isPlayable: boolean;
  healthStatus: 'healthy' | 'degraded' | 'offline';
  responseTimeMs: number;
  startupDelayMs: number | null;
  httpStatus: number | null;
  videoOk: boolean;
  audioOk: boolean;
  isFrozen: boolean;
  mediaSequenceKey: string | null;
  details: string;
  playlistInfo: StreamPlaylistInfo;
}

class ProbeSemaphore {
  private active = 0;
  private queue: Array<() => void> = [];
  private max = 8;

  setMaxConcurrency(next: number) {
    this.max = Math.max(1, Math.min(24, Math.floor(next || 8)));
  }

  async acquire(): Promise<() => void> {
    if (this.active < this.max) {
      this.active += 1;
      return () => this.release();
    }
    await new Promise<void>((resolve) => this.queue.push(resolve));
    this.active += 1;
    return () => this.release();
  }

  private release() {
    this.active = Math.max(0, this.active - 1);
    const next = this.queue.shift();
    if (next) next();
  }

  getActiveCount(): number {
    return this.active;
  }
}

export const probeSemaphore = new ProbeSemaphore();

function resolveRelativeUrl(baseUrl: string, target: string): string {
  try {
    return new URL(target, baseUrl).toString();
  } catch {
    return target;
  }
}

async function safeFetch(
  targetUrl: string,
  timeoutMs = 5000,
  method: 'GET' | 'HEAD' = 'GET',
  extraHeaders: Record<string, string> = {},
  allowLoopbackForTests?: boolean
): Promise<{ response: Response; finalUrl: string }> {
  let currentUrl = targetUrl;
  let redirects = 4;

  while (redirects >= 0) {
    await liveSourceValidator.validateStreamUrl(currentUrl, { allowLoopbackForTests });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(currentUrl, {
        method,
        signal: controller.signal,
        redirect: 'manual',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'application/vnd.apple.mpegurl, application/x-mpegURL, text/plain, video/*, */*',
          ...extraHeaders,
        },
      });
      clearTimeout(timer);

      if (response.status >= 300 && response.status < 400 && response.headers.get('location')) {
        await response.body?.cancel().catch(() => {});
        currentUrl = new URL(response.headers.get('location')!, currentUrl).toString();
        redirects -= 1;
        continue;
      }

      return { response, finalUrl: currentUrl };
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  }

  throw new Error('Too many redirects from stream server');
}

async function readBoundedBytes(response: Response, maxBytes = 65536): Promise<Uint8Array> {
  if (!response.body) return new Uint8Array(0);
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (total < maxBytes) {
      const { value, done } = await reader.read();
      if (done || !value) break;
      const needed = maxBytes - total;
      const slice = value.byteLength > needed ? value.subarray(0, needed) : value;
      chunks.push(slice);
      total += slice.byteLength;
      if (total >= maxBytes) break;
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

function isLikelyHtmlOrTextError(contentType: string, bytes: Uint8Array): boolean {
  if (
    contentType.includes('text/html') ||
    contentType.includes('application/xhtml') ||
    contentType.includes('application/json')
  ) {
    return true;
  }
  const headText = Buffer.from(bytes.slice(0, 64)).toString('utf8').trimStart().toLowerCase();
  return (
    headText.startsWith('<!doctype html') ||
    headText.startsWith('<html') ||
    headText.startsWith('<?xml') ||
    headText.startsWith('{')
  );
}

function detectBinaryContainerFormat(bytes: Uint8Array, url: string, contentType: string): string | null {
  if (bytes.length === 0) return null;
  if (bytes[0] === 0x47) return 'mpegts';
  if (bytes.length >= 8) {
    const box = Buffer.from(bytes.slice(4, 8)).toString('ascii');
    if (['ftyp', 'styp', 'moof', 'sidx', 'mdat', 'free', 'moov'].includes(box)) return 'mp4';
  }
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return 'matroska';
  }
  if (bytes.length >= 3 && bytes[0] === 0x46 && bytes[1] === 0x4c && bytes[2] === 0x56) return 'flv';
  if (bytes.length >= 4 && Buffer.from(bytes.slice(0, 4)).toString('ascii') === 'OggS') return 'ogg';
  if (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1] & 0xf0) === 0xf0) return 'aac';
  if (bytes.length >= 3 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return 'id3';
  if (
    (/\.(mp4|m4v|mkv|webm|ts|flv|mov|aac)(\?.*)?$/i.test(url) ||
      contentType.startsWith('video/') ||
      contentType.startsWith('audio/')) &&
    bytes.length >= 16
  ) {
    return contentType.split('/')[1]?.split(';')[0] || 'binary-media';
  }
  return null;
}

function looksLikeValidMediaBytes(bytes: Uint8Array, url: string, contentType = ''): boolean {
  if (bytes.length === 0) return false;
  if (detectBinaryContainerFormat(bytes, url, contentType)) return true;
  if (/\.(ts|m4s|mp4|aac|cmfv|cmfa)(\?.*)?$/i.test(url) && bytes.length >= 4) return true;
  return bytes.length >= 16;
}

async function runFfprobeVerification(
  mediaUrl: string
): Promise<{
  probed: boolean;
  videoOk: boolean;
  audioOk: boolean;
  videoCodec: string | null;
  audioCodec: string | null;
  width: number | null;
  height: number | null;
  decodeVerified: boolean;
  error?: string;
}> {
  try {
    const { stdout } = await execFileAsync(
      'ffprobe',
      [
        '-v',
        'error',
        '-rw_timeout',
        '5000000',
        '-show_entries',
        'stream=codec_type,codec_name,width,height',
        '-of',
        'json',
        mediaUrl,
      ],
      { timeout: 6500 }
    );

    const parsed = JSON.parse(stdout || '{}');
    const streams: any[] = Array.isArray(parsed.streams) ? parsed.streams : [];
    const videoStream = streams.find((s) => s.codec_type === 'video');
    const audioStream = streams.find((s) => s.codec_type === 'audio');

    let decodeVerified = false;
    if (videoStream) {
      try {
        await execFileAsync(
          'ffmpeg',
          [
            '-v',
            'error',
            '-rw_timeout',
            '5000000',
            '-t',
            '1',
            '-i',
            mediaUrl,
            '-f',
            'null',
            '-',
          ],
          { timeout: 7500 }
        );
        decodeVerified = true;
      } catch {
        decodeVerified = false;
      }
    }

    return {
      probed: true,
      videoOk: Boolean(videoStream),
      audioOk: Boolean(audioStream),
      videoCodec: videoStream?.codec_name || null,
      audioCodec: audioStream?.codec_name || null,
      width: typeof videoStream?.width === 'number' ? videoStream.width : null,
      height: typeof videoStream?.height === 'number' ? videoStream.height : null,
      decodeVerified,
    };
  } catch (err: any) {
    const msg = String(err?.message || '');
    if (msg.includes('ENOENT')) {
      return {
        probed: false,
        videoOk: true,
        audioOk: true,
        videoCodec: null,
        audioCodec: null,
        width: null,
        height: null,
        decodeVerified: false,
      };
    }
    return {
      probed: true,
      videoOk: false,
      audioOk: false,
      videoCodec: null,
      audioCodec: null,
      width: null,
      height: null,
      decodeVerified: false,
      error: msg || 'FFprobe verification failed',
    };
  }
}

export class StreamProbeService {
  async probeStream(
    streamUrl: string,
    options?: {
      deepProbe?: boolean;
      allowLoopbackForTests?: boolean;
      connectTimeoutMs?: number;
      validationTimeoutMs?: number;
      retries?: number;
    }
  ): Promise<RawProbeOutcome> {
    const release = await probeSemaphore.acquire();
    const maxAttempts = 1 + Math.max(0, Math.min(2, options?.retries ?? 1));
    let lastOutcome: RawProbeOutcome | null = null;

    try {
      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        lastOutcome = await this.probeStreamOnce(streamUrl, options);
        if (lastOutcome.isPlayable) {
          return lastOutcome;
        }
        const retryableStatus =
          lastOutcome.httpStatus === null ||
          lastOutcome.httpStatus >= 500 ||
          lastOutcome.httpStatus === 429;
        if (!retryableStatus || attempt >= maxAttempts) {
          return lastOutcome;
        }
        await new Promise((r) => setTimeout(r, 150));
      }
      return lastOutcome!;
    } finally {
      release();
    }
  }

  private async probeStreamOnce(
    streamUrl: string,
    options?: {
      deepProbe?: boolean;
      allowLoopbackForTests?: boolean;
      connectTimeoutMs?: number;
      validationTimeoutMs?: number;
    }
  ): Promise<RawProbeOutcome> {
    const startedAt = Date.now();
    const connectTimeoutMs = Math.max(1500, Math.min(15000, options?.connectTimeoutMs ?? 8000));
    const validationTimeoutMs = Math.max(1500, Math.min(15000, options?.validationTimeoutMs ?? 8000));

    try {
      const lowerUrl = streamUrl.trim().toLowerCase();
      if (/^(rtmp|rtsp):\/\//i.test(lowerUrl)) {
        const ffRes = await runFfprobeVerification(streamUrl);
        const totalMs = Date.now() - startedAt;
        if (ffRes.probed && !ffRes.error && ffRes.videoOk) {
          return {
            isPlayable: true,
            healthStatus: totalMs > 7000 ? 'degraded' : 'healthy',
            responseTimeMs: totalMs,
            startupDelayMs: totalMs,
            httpStatus: null,
            videoOk: ffRes.videoOk,
            audioOk: ffRes.audioOk,
            isFrozen: false,
            mediaSequenceKey: null,
            details: `Verified live ${lowerUrl.split(':')[0].toUpperCase()} stream (${ffRes.videoCodec || 'video'})`,
            playlistInfo: {
              type: 'progressive',
              format: lowerUrl.split(':')[0],
              variants: 1,
              segments: 1,
              videoCodec: ffRes.videoCodec,
              audioCodec: ffRes.audioCodec,
              width: ffRes.width,
              height: ffRes.height,
              deepProbed: true,
              decodeVerified: ffRes.decodeVerified,
            },
          };
        }
        return {
          isPlayable: false,
          healthStatus: 'offline',
          responseTimeMs: totalMs,
          startupDelayMs: null,
          httpStatus: null,
          videoOk: false,
          audioOk: false,
          isFrozen: false,
          mediaSequenceKey: null,
          details: ffRes.error || 'RTMP/RTSP stream could not be verified',
          playlistInfo: { type: 'invalid', variants: 0, segments: 0 },
        };
      }

      const isExplicitProgressive = /\.(mp4|m4v|mkv|webm|flv|mov|aac)(\?.*)?$/i.test(lowerUrl);
      let { response: manifestRes, finalUrl } = await safeFetch(
        streamUrl,
        connectTimeoutMs,
        'GET',
        isExplicitProgressive ? { Range: 'bytes=0-65535' } : {},
        options?.allowLoopbackForTests
      );
      if (
        isExplicitProgressive &&
        [403, 405, 416, 501].includes(manifestRes.status)
      ) {
        await manifestRes.body?.cancel().catch(() => {});
        const retryFull = await safeFetch(
          streamUrl,
          connectTimeoutMs,
          'GET',
          {},
          options?.allowLoopbackForTests
        );
        manifestRes = retryFull.response;
        finalUrl = retryFull.finalUrl;
      }
      const responseTimeMs = Date.now() - startedAt;

      if (!manifestRes.ok && manifestRes.status !== 206) {
        await manifestRes.body?.cancel().catch(() => {});
        return {
          isPlayable: false,
          healthStatus: 'offline',
          responseTimeMs,
          startupDelayMs: null,
          httpStatus: manifestRes.status,
          videoOk: false,
          audioOk: false,
          isFrozen: false,
          mediaSequenceKey: null,
          details: `Stream returned HTTP ${manifestRes.status} ${manifestRes.statusText || ''}`.trim(),
          playlistInfo: { type: 'invalid', variants: 0, segments: 0 },
        };
      }

      const contentType = (manifestRes.headers.get('content-type') || '').toLowerCase();
      const rawHeadBytes = await readBoundedBytes(manifestRes, 131072);
      const isBinaryNonHls =
        isExplicitProgressive ||
        contentType.startsWith('video/') ||
        contentType.startsWith('audio/') ||
        contentType === 'application/octet-stream';

      if (isBinaryNonHls && !contentType.includes('mpegurl') && !/\.m3u8(\?|$)/i.test(finalUrl)) {
        if (isLikelyHtmlOrTextError(contentType, rawHeadBytes)) {
          return {
            isPlayable: false,
            healthStatus: 'offline',
            responseTimeMs,
            startupDelayMs: null,
            httpStatus: manifestRes.status,
            videoOk: false,
            audioOk: false,
            isFrozen: false,
            mediaSequenceKey: null,
            details: 'HTTP 200 received, but stream returned HTML/error payload instead of media',
            playlistInfo: { type: 'invalid', variants: 0, segments: 0 },
          };
        }
        const detectedFormat = detectBinaryContainerFormat(rawHeadBytes, finalUrl, contentType);
        if (!detectedFormat) {
          return {
            isPlayable: false,
            healthStatus: 'offline',
            responseTimeMs,
            startupDelayMs: null,
            httpStatus: manifestRes.status,
            videoOk: false,
            audioOk: false,
            isFrozen: false,
            mediaSequenceKey: null,
            details: 'Stream payload did not match a recognized playable video/audio container',
            playlistInfo: { type: 'invalid', variants: 0, segments: 0 },
          };
        }
        const totalMs = Date.now() - startedAt;
        return {
          isPlayable: true,
          healthStatus: responseTimeMs > 5000 || totalMs > 7000 ? 'degraded' : 'healthy',
          responseTimeMs,
          startupDelayMs: totalMs,
          httpStatus: manifestRes.status,
          videoOk: true,
          audioOk: true,
          isFrozen: false,
          mediaSequenceKey: null,
          details: `Verified progressive ${detectedFormat.toUpperCase()} media stream`,
          playlistInfo: {
            type: 'progressive',
            format: detectedFormat,
            variants: 1,
            segments: 1,
            segmentVerified: true,
          },
        };
      }

      const body = Buffer.from(rawHeadBytes).toString('utf8');
      const trimmed = body.trim();

      if (contentType.includes('text/html') || !trimmed.startsWith('#EXTM3U')) {
        return {
          isPlayable: false,
          healthStatus: 'offline',
          responseTimeMs,
          startupDelayMs: null,
          httpStatus: manifestRes.status,
          videoOk: false,
          audioOk: false,
          isFrozen: false,
          mediaSequenceKey: null,
          details: 'HTTP 200 received, but payload is not a valid #EXTM3U HLS manifest',
          playlistInfo: { type: 'invalid', variants: 0, segments: 0 },
        };
      }

      const lines = trimmed
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);

      const variantUris: string[] = [];
      const segmentUris: string[] = [];
      let hasAudioRendition = false;

      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i];
        if (line.startsWith('#EXT-X-MEDIA') && line.includes('TYPE=AUDIO')) {
          hasAudioRendition = true;
        }
        if (line.startsWith('#EXT-X-STREAM-INF')) {
          const nextUri = lines.slice(i + 1).find((candidate) => !candidate.startsWith('#'));
          if (nextUri) variantUris.push(resolveRelativeUrl(finalUrl, nextUri));
        } else if (line.startsWith('#EXTINF')) {
          const nextUri = lines.slice(i + 1).find((candidate) => !candidate.startsWith('#'));
          if (nextUri) segmentUris.push(resolveRelativeUrl(finalUrl, nextUri));
        }
      }

      let targetMediaPlaylistUrl = finalUrl;
      let mediaLines = lines;
      let mediaBody = trimmed;
      let isMaster = variantUris.length > 0;
      let resolvedSegments = segmentUris;

      if (isMaster) {
        const firstVariant = variantUris[0];
        let variantRes: Response;
        let variantFinalUrl: string;
        try {
          const fetched = await safeFetch(
            firstVariant,
            validationTimeoutMs,
            'GET',
            {},
            options?.allowLoopbackForTests
          );
          variantRes = fetched.response;
          variantFinalUrl = fetched.finalUrl;
        } catch (err: any) {
          return {
            isPlayable: false,
            healthStatus: 'offline',
            responseTimeMs: Date.now() - startedAt,
            startupDelayMs: null,
            httpStatus: manifestRes.status,
            videoOk: false,
            audioOk: false,
            isFrozen: false,
            mediaSequenceKey: null,
            details: `Master variant unreachable: ${err?.message || 'Network error'}`,
            playlistInfo: {
              type: 'master',
              variants: variantUris.length,
              segments: 0,
              variantVerified: false,
            },
          };
        }

        if (!variantRes.ok) {
          await variantRes.body?.cancel().catch(() => {});
          return {
            isPlayable: false,
            healthStatus: variantRes.status >= 500 ? 'degraded' : 'offline',
            responseTimeMs: Date.now() - startedAt,
            startupDelayMs: null,
            httpStatus: variantRes.status,
            videoOk: false,
            audioOk: false,
            isFrozen: false,
            mediaSequenceKey: null,
            details: `Master playlist valid (${variantUris.length} variants), but variant returned HTTP ${variantRes.status}`,
            playlistInfo: {
              type: 'master',
              variants: variantUris.length,
              segments: 0,
              variantVerified: false,
            },
          };
        }

        mediaBody = Buffer.from(await readBoundedBytes(variantRes, 131072)).toString('utf8').trim();
        mediaLines = mediaBody
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        targetMediaPlaylistUrl = variantFinalUrl;

        const hasExtInf =
          mediaBody.includes('#EXTINF') || mediaBody.includes('#EXT-X-TARGETDURATION');
        if (!mediaBody.startsWith('#EXTM3U') || !hasExtInf) {
          return {
            isPlayable: false,
            healthStatus: 'offline',
            responseTimeMs: Date.now() - startedAt,
            startupDelayMs: null,
            httpStatus: variantRes.status,
            videoOk: false,
            audioOk: false,
            isFrozen: false,
            mediaSequenceKey: null,
            details: 'Variant playlist missing valid #EXTM3U / #EXTINF media segments',
            playlistInfo: {
              type: 'master',
              variants: variantUris.length,
              segments: 0,
              variantVerified: false,
            },
          };
        }

        resolvedSegments = [];
        for (let i = 0; i < mediaLines.length; i += 1) {
          if (mediaLines[i].startsWith('#EXTINF')) {
            const nextUri = mediaLines.slice(i + 1).find((c) => !c.startsWith('#'));
            if (nextUri) resolvedSegments.push(resolveRelativeUrl(variantFinalUrl, nextUri));
          }
        }
      }

      if (resolvedSegments.length === 0 && !mediaBody.includes('#EXT-X-TARGETDURATION')) {
        return {
          isPlayable: false,
          healthStatus: 'offline',
          responseTimeMs: Date.now() - startedAt,
          startupDelayMs: null,
          httpStatus: manifestRes.status,
          videoOk: false,
          audioOk: false,
          isFrozen: false,
          mediaSequenceKey: null,
          details: 'Manifest has #EXTM3U header but contains no playable variants or media segments',
          playlistInfo: { type: 'invalid', variants: variantUris.length, segments: 0 },
        };
      }

      const seqLine = mediaLines.find((l) => l.startsWith('#EXT-X-MEDIA-SEQUENCE:'));
      const mediaSeq = seqLine ? seqLine.split(':')[1]?.trim() || '' : '';
      const targetDurLine = mediaLines.find((l) => l.startsWith('#EXT-X-TARGETDURATION:'));
      const targetDurationSec = targetDurLine ? Number(targetDurLine.split(':')[1]) || null : null;
      const isLivePlaylist = !mediaBody.includes('#EXT-X-ENDLIST');
      const firstSeg = resolvedSegments[0] || '';
      const mediaSequenceKey =
        isLivePlaylist && (mediaSeq || firstSeg)
          ? `${mediaSeq}|${firstSeg.split('?')[0].split('/').slice(-1)[0] || ''}`
          : null;

      // Verify live-edge media segment bytes & startup delay (fallback to earlier segment if edge rotates)
      let segmentVerified = resolvedSegments.length === 0;
      let startupDelayMs: number | null = null;
      let segUrlToProbe = firstSeg;

      if (resolvedSegments.length > 0) {
        const candidateSegs = isLivePlaylist && resolvedSegments.length > 1
          ? Array.from(
              new Set([
                resolvedSegments[resolvedSegments.length - 1],
                resolvedSegments[resolvedSegments.length - 2],
                resolvedSegments[0],
              ])
            )
          : [resolvedSegments[0]];

        let lastSegError: RawProbeOutcome | null = null;

        for (let idx = 0; idx < candidateSegs.length; idx += 1) {
          const candidateSeg = candidateSegs[idx];
          try {
            let { response: segRes } = await safeFetch(
              candidateSeg,
              validationTimeoutMs,
              'GET',
              { Range: 'bytes=0-65535' },
              options?.allowLoopbackForTests
            );

            // Some live CDNs reject Range headers on .ts chunks with 403/405/416/501; retry full GET (readBoundedBytes cancels after 64KB)
            if ([403, 405, 416, 501].includes(segRes.status)) {
              await segRes.body?.cancel().catch(() => {});
              const fullSeg = await safeFetch(
                candidateSeg,
                validationTimeoutMs,
                'GET',
                {},
                options?.allowLoopbackForTests
              );
              segRes = fullSeg.response;
            }

            if (!segRes.ok && segRes.status !== 206) {
              await segRes.body?.cancel().catch(() => {});
              lastSegError = {
                isPlayable: false,
                healthStatus: 'offline',
                responseTimeMs: Date.now() - startedAt,
                startupDelayMs: null,
                httpStatus: segRes.status,
                videoOk: false,
                audioOk: false,
                isFrozen: false,
                mediaSequenceKey,
                details: `Media segment returned HTTP ${segRes.status}`,
                playlistInfo: {
                  type: isMaster ? 'master' : 'media',
                  variants: variantUris.length,
                  segments: resolvedSegments.length,
                  variantVerified: isMaster ? true : undefined,
                  segmentVerified: false,
                },
              };
              if ((segRes.status === 404 || segRes.status === 410) && idx < candidateSegs.length - 1) {
                continue;
              }
              return lastSegError;
            }

            const segCt = (segRes.headers.get('content-type') || '').toLowerCase();
            const buf = await readBoundedBytes(segRes, 131072);
            startupDelayMs = Date.now() - startedAt;

            if (isLikelyHtmlOrTextError(segCt, buf) || !looksLikeValidMediaBytes(buf, candidateSeg, segCt)) {
              lastSegError = {
                isPlayable: false,
                healthStatus: 'offline',
                responseTimeMs: Date.now() - startedAt,
                startupDelayMs,
                httpStatus: segRes.status,
                videoOk: false,
                audioOk: false,
                isFrozen: false,
                mediaSequenceKey,
                details: 'Media segment returned non-video or empty payload',
                playlistInfo: {
                  type: isMaster ? 'master' : 'media',
                  variants: variantUris.length,
                  segments: resolvedSegments.length,
                  variantVerified: isMaster ? true : undefined,
                  segmentVerified: false,
                },
              };
              return lastSegError;
            }

            segmentVerified = true;
            segUrlToProbe = candidateSeg;
            lastSegError = null;
            break;
          } catch (segErr: any) {
            lastSegError = {
              isPlayable: false,
              healthStatus: 'offline',
              responseTimeMs: Date.now() - startedAt,
              startupDelayMs: null,
              httpStatus: manifestRes.status,
              videoOk: false,
              audioOk: false,
              isFrozen: false,
              mediaSequenceKey,
              details: `Media segment unreachable: ${segErr?.message || 'Network error'}`,
              playlistInfo: {
                type: isMaster ? 'master' : 'media',
                variants: variantUris.length,
                segments: resolvedSegments.length,
                variantVerified: isMaster ? true : undefined,
                segmentVerified: false,
              },
            };
            if (idx < candidateSegs.length - 1) continue;
          }
        }

        if (!segmentVerified && lastSegError) {
          return lastSegError;
        }
      }

      // Measure network readiness BEFORE optional local FFprobe/FFmpeg decode so CPU decode time never falsely flags healthy streams as degraded
      const networkMs = Date.now() - startedAt;
      const slow =
        responseTimeMs > 6000 ||
        networkMs > 8500 ||
        (startupDelayMs !== null && startupDelayMs > 8500);

      let videoOk = segmentVerified;
      let audioOk = segmentVerified || hasAudioRendition;
      let videoCodec: string | null = null;
      let audioCodec: string | null = null;
      let width: number | null = null;
      let height: number | null = null;
      let deepProbed = false;
      let decodeVerified = false;

      if (options?.deepProbe && segmentVerified) {
        const ffRes = await runFfprobeVerification(segUrlToProbe || targetMediaPlaylistUrl);
        if (ffRes.probed) {
          deepProbed = true;
          videoCodec = ffRes.videoCodec;
          audioCodec = ffRes.audioCodec;
          width = ffRes.width;
          height = ffRes.height;
          decodeVerified = ffRes.decodeVerified;
          if (!ffRes.error) {
            videoOk = ffRes.videoOk;
            audioOk = ffRes.audioOk || hasAudioRendition;
            if (!videoOk) {
              return {
                isPlayable: false,
                healthStatus: 'offline',
                responseTimeMs: Date.now() - startedAt,
                startupDelayMs: startupDelayMs ?? networkMs,
                httpStatus: manifestRes.status,
                videoOk: false,
                audioOk,
                isFrozen: false,
                mediaSequenceKey,
                details: 'FFprobe found no decodable video stream in segment',
                playlistInfo: {
                  type: isMaster ? 'master' : 'media',
                  variants: variantUris.length,
                  segments: resolvedSegments.length,
                  variantVerified: isMaster ? true : undefined,
                  segmentVerified: true,
                  isLivePlaylist,
                  mediaSequenceKey,
                  targetDurationSec,
                  deepProbed: true,
                  decodeVerified: false,
                },
              };
            }
          }
        }
      }

      return {
        isPlayable: true,
        healthStatus: slow ? 'degraded' : 'healthy',
        responseTimeMs,
        startupDelayMs: startupDelayMs ?? networkMs,
        httpStatus: manifestRes.status,
        videoOk,
        audioOk,
        isFrozen: false,
        mediaSequenceKey,
        details: isMaster
          ? `Verified master playlist (${variantUris.length} ABR variants, ${resolvedSegments.length} segments)`
          : `Verified media playlist (${resolvedSegments.length} segments reachable)`,
        playlistInfo: {
          type: isMaster ? 'master' : 'media',
          variants: variantUris.length,
          segments: resolvedSegments.length,
          variantVerified: isMaster ? true : undefined,
          segmentVerified,
          isLivePlaylist,
          mediaSequenceKey,
          targetDurationSec,
          videoCodec,
          audioCodec,
          width,
          height,
          deepProbed,
          decodeVerified,
        },
      };
    } catch (err: any) {
      const responseTimeMs = Date.now() - startedAt;
      const msg =
        err instanceof SourceValidationError
          ? err.message
          : err?.name === 'AbortError'
          ? 'Stream probe timed out'
          : err?.message || 'Stream probe failed';
      return {
        isPlayable: false,
        healthStatus: 'offline',
        responseTimeMs,
        startupDelayMs: null,
        httpStatus: err instanceof SourceValidationError ? err.statusCode : null,
        videoOk: false,
        audioOk: false,
        isFrozen: false,
        mediaSequenceKey: null,
        details: msg,
        playlistInfo: { type: 'invalid', variants: 0, segments: 0 },
      };
    }
  }
}

export const streamProbeService = new StreamProbeService();
