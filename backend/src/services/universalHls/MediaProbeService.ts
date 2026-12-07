import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { MediaProbeResult, ResolvedAuthContext, SupportedProtocol } from './types.ts';

const execFileAsync = promisify(execFile);

export class MediaProbeError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 422) {
    super(message);
    this.statusCode = statusCode;
  }
}

function parseFrameRate(raw: string | undefined): number {
  if (!raw) return 0;
  const parts = raw.split('/');
  if (parts.length === 2) {
    const num = Number(parts[0]);
    const den = Number(parts[1]);
    if (den > 0 && Number.isFinite(num / den)) return Number((num / den).toFixed(2));
  }
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

let cachedSupportedProtocols: Set<string> | null = null;

export class MediaProbeService {
  async getSupportedProtocols(): Promise<Set<string>> {
    if (cachedSupportedProtocols) return cachedSupportedProtocols;
    try {
      const { stdout } = await execFileAsync('ffmpeg', ['-hide_banner', '-protocols'], {
        timeout: 5000,
      });
      const protocols = new Set<string>();
      for (const line of stdout.split(/\r?\n/)) {
        const trimmed = line.trim().toLowerCase();
        if (!trimmed || trimmed.endsWith(':')) continue;
        protocols.add(trimmed);
      }
      cachedSupportedProtocols = protocols;
      return protocols;
    } catch {
      return new Set(['http', 'https', 'ftp', 'hls']);
    }
  }

  async ensureProtocolSupported(protocol: SupportedProtocol): Promise<void> {
    const supported = await this.getSupportedProtocols();
    if (!supported.has(protocol)) {
      throw new MediaProbeError(
        `Installed FFmpeg build does not support "${protocol}://" input streams. Configure an HTTP/HTTPS/FTP gateway or install an FFmpeg build with ${protocol} support.`,
        400
      );
    }
  }

  async probe(
    inputUrl: string,
    protocol: SupportedProtocol,
    authCtx: ResolvedAuthContext,
    supportsRange: boolean
  ): Promise<MediaProbeResult> {
    await this.ensureProtocolSupported(protocol);

    const args: string[] = [
      '-v',
      'error',
      '-print_format',
      'json',
      '-show_format',
      '-show_streams',
    ];

    if ((protocol === 'http' || protocol === 'https') && authCtx.ffprobeHeaderString) {
      args.push('-headers', authCtx.ffprobeHeaderString);
    }
    if (protocol === 'http' || protocol === 'https') {
      args.push('-rw_timeout', '12000000'); // 12s read/write timeout in microseconds
      if (!supportsRange) {
        args.push('-seekable', '0');
      }
    }

    args.push('-i', inputUrl);

    let stdout = '';
    try {
      const result = await execFileAsync('ffprobe', args, {
        timeout: 20000,
        maxBuffer: 4 * 1024 * 1024,
      });
      stdout = result.stdout;
    } catch (err: any) {
      const stderrText = String(err?.stderr || '').trim();
      const safeErr = stderrText ? stderrText.split('\n').slice(-2).join(' ') : err?.message || 'FFprobe failed';
      throw new MediaProbeError(
        `Unable to inspect media stream (${safeErr.replace(/https?:\/\/[^\s]+/gi, '[source]')}).`,
        422
      );
    }

    let parsed: any;
    try {
      parsed = JSON.parse(stdout);
    } catch {
      throw new MediaProbeError('FFprobe returned malformed metadata.', 422);
    }

    const streams: any[] = Array.isArray(parsed?.streams) ? parsed.streams : [];
    const format: any = parsed?.format || {};

    const videoStream = streams.find((s) => s.codec_type === 'video');
    const audioStream = streams.find((s) => s.codec_type === 'audio');

    if (!videoStream && !audioStream) {
      throw new MediaProbeError('No playable video or audio tracks detected in the source.', 422);
    }

    const durationSeconds = Number(format.duration) || Number(videoStream?.duration) || 0;
    const bitrate = Number(format.bit_rate) || 0;

    return {
      formatName: String(format.format_name || 'unknown'),
      durationSeconds: Number.isFinite(durationSeconds) ? durationSeconds : 0,
      bitrate: Number.isFinite(bitrate) ? bitrate : 0,
      seekable: supportsRange || protocol === 'ftp' || protocol === 'ftps',
      video: videoStream
        ? {
            codec: String(videoStream.codec_name || 'unknown').toLowerCase(),
            profile: String(videoStream.profile || ''),
            width: Number(videoStream.width) || 0,
            height: Number(videoStream.height) || 0,
            fps: parseFrameRate(videoStream.avg_frame_rate || videoStream.r_frame_rate),
            bitrate: Number(videoStream.bit_rate) || 0,
            pixelFormat: String(videoStream.pix_fmt || ''),
          }
        : null,
      audio: audioStream
        ? {
            codec: String(audioStream.codec_name || 'unknown').toLowerCase(),
            channels: Number(audioStream.channels) || 2,
            sampleRate: Number(audioStream.sample_rate) || 48000,
            bitrate: Number(audioStream.bit_rate) || 0,
          }
        : null,
    };
  }
}
