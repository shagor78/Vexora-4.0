import { type ChildProcess, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { CodecPlan, ResolvedAuthContext, SupportedProtocol } from './types.ts';

export interface FFmpegJobSpec {
  sessionId: string;
  inputUrl: string;
  protocol: SupportedProtocol;
  authCtx: ResolvedAuthContext;
  codecPlan: CodecPlan;
  outputDir: string;
  onProgressiveReady: (masterPlaylistPath: string) => void;
  onProgress: (percent: number) => void;
  onComplete: () => void;
  onError: (errMsg: string) => void;
  durationSeconds: number;
}

interface QueuedJob {
  spec: FFmpegJobSpec;
}

export class FFmpegManager {
  private readonly maxConcurrentJobs: number;
  private activeJobs = new Map<string, ChildProcess>();
  private queue: QueuedJob[] = [];

  constructor(maxConcurrent?: number) {
    this.maxConcurrentJobs = Math.max(
      1,
      maxConcurrent || Number(process.env.HLS_MAX_CONCURRENT_JOBS) || 2
    );
  }

  getResourceSnapshot() {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const cpus = os.cpus().length || 1;
    const load1m = os.loadavg()[0] || 0;
    const memUsedRatio = totalMem > 0 ? (totalMem - freeMem) / totalMem : 0;

    return {
      cpuCount: cpus,
      load1m: Number(load1m.toFixed(2)),
      freeMemMb: Math.round(freeMem / (1024 * 1024)),
      totalMemMb: Math.round(totalMem / (1024 * 1024)),
      memUsedRatio: Number(memUsedRatio.toFixed(2)),
      cpuConstrained: load1m > cpus * 1.5 || memUsedRatio > 0.88,
      activeJobCount: this.activeJobs.size,
      queuedJobCount: this.queue.length,
      maxConcurrentJobs: this.maxConcurrentJobs,
    };
  }

  enqueue(spec: FFmpegJobSpec): 'started' | 'queued' {
    if (this.activeJobs.size < this.maxConcurrentJobs) {
      this.startProcess(spec);
      return 'started';
    }
    this.queue.push({ spec });
    return 'queued';
  }

  cancelSession(sessionId: string): boolean {
    const idx = this.queue.findIndex((q) => q.spec.sessionId === sessionId);
    if (idx !== -1) {
      this.queue.splice(idx, 1);
      return true;
    }
    const child = this.activeJobs.get(sessionId);
    if (child) {
      try {
        child.kill('SIGTERM');
      } catch {}
      this.activeJobs.delete(sessionId);
      this.pumpQueue();
      return true;
    }
    return false;
  }

  private pumpQueue() {
    while (this.activeJobs.size < this.maxConcurrentJobs && this.queue.length > 0) {
      const next = this.queue.shift();
      if (next) {
        this.startProcess(next.spec);
      }
    }
  }

  private buildMasterPlaylistContent(plan: CodecPlan): string {
    const lines = ['#EXTM3U', '#EXT-X-VERSION:3'];
    plan.renditions.forEach((r, idx) => {
      const bandwidth = Math.max(300000, (r.videoBitrateKbps + r.audioBitrateKbps) * 1000);
      const width = Math.round((r.height * 16) / 9);
      lines.push(
        `#EXT-X-STREAM-INF:BANDWIDTH=${bandwidth},RESOLUTION=${width}x${r.height},NAME="${r.name}"`
      );
      lines.push(`v${idx}/playlist.m3u8`);
    });
    return `${lines.join('\n')}\n`;
  }

  private startProcess(spec: FFmpegJobSpec) {
    const {
      sessionId,
      inputUrl,
      protocol,
      authCtx,
      codecPlan,
      outputDir,
      durationSeconds,
    } = spec;

    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Create sub-directories per rendition v0, v1...
    codecPlan.renditions.forEach((_r, idx) => {
      const vDir = path.join(outputDir, `v${idx}`);
      if (!fs.existsSync(vDir)) fs.mkdirSync(vDir, { recursive: true });
    });

    const masterPath = path.join(outputDir, 'master.m3u8');
    fs.writeFileSync(masterPath, this.buildMasterPlaylistContent(codecPlan), 'utf8');

    const args: string[] = ['-y', '-hide_banner', '-loglevel', 'warning'];

    if ((protocol === 'http' || protocol === 'https') && authCtx.ffprobeHeaderString) {
      args.push('-headers', authCtx.ffprobeHeaderString);
    }

    if (protocol === 'http' || protocol === 'https') {
      args.push('-rw_timeout', '15000000');
      if (codecPlan.supportsSeeking) {
        args.push('-reconnect', '1', '-reconnect_streamed', '1', '-reconnect_delay_max', '4');
      } else {
        args.push('-seekable', '0');
      }
    }

    args.push('-i', inputUrl);

    if (codecPlan.mode === 'stream_copy' || codecPlan.mode === 'audio_transcode') {
      const vDir = path.join(outputDir, 'v0');
      args.push('-map', '0:v:0?');
      if (codecPlan.audioAction !== 'none') {
        args.push(
          '-map',
          '0:a:0?',
          '-c:a',
          codecPlan.audioAction === 'transcode_aac' ? 'aac' : 'copy'
        );
        if (codecPlan.audioAction === 'transcode_aac') {
          args.push('-b:a', '128k', '-ac', '2', '-af', 'aresample=async=1');
        }
      }
      args.push('-c:v', 'copy');
      args.push(
        '-f',
        'hls',
        '-hls_time',
        '4',
        '-hls_list_size',
        '0',
        '-hls_flags',
        'independent_segments+temp_file',
        '-hls_segment_filename',
        path.join(vDir, 'seg_%05d.ts'),
        path.join(vDir, 'playlist.m3u8')
      );
    } else {
      // Single or multi-rendition H.264 + AAC transcode without upscaling, preserving aspect ratio
      codecPlan.renditions.forEach((rendition, idx) => {
        const vDir = path.join(outputDir, `v${idx}`);
        args.push('-map', '0:v:0?', '-map', '0:a:0?');
        args.push(
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-profile:v',
          'main',
          '-pix_fmt',
          'yuv420p',
          '-vf',
          `scale=-2:'min(${rendition.height},ih)'`,
          '-b:v',
          `${rendition.videoBitrateKbps}k`,
          '-maxrate',
          `${rendition.maxRateKbps}k`,
          '-bufsize',
          `${rendition.bufSizeKbps}k`,
          '-g',
          '48',
          '-keyint_min',
          '48',
          '-sc_threshold',
          '0'
        );
        if (codecPlan.audioAction !== 'none') {
          args.push('-c:a', codecPlan.audioAction === 'copy' ? 'copy' : 'aac');
          if (codecPlan.audioAction === 'transcode_aac') {
            args.push(
              '-b:a',
              `${rendition.audioBitrateKbps}k`,
              '-ac',
              '2',
              '-af',
              'aresample=async=1'
            );
          }
        }
        args.push(
          '-f',
          'hls',
          '-hls_time',
          '4',
          '-hls_list_size',
          '0',
          '-hls_flags',
          'independent_segments+temp_file',
          '-hls_segment_filename',
          path.join(vDir, 'seg_%05d.ts'),
          path.join(vDir, 'playlist.m3u8')
        );
      });
    }

    // Add machine-readable progress on stdout
    args.push('-progress', 'pipe:1', '-nostats');

    const child = spawn('ffmpeg', args, {
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    this.activeJobs.set(sessionId, child);

    let notifiedReady = false;
    let stderrTail = '';

    const checkProgressiveReady = () => {
      if (notifiedReady) return;
      const firstVariantPlaylist = path.join(outputDir, 'v0', 'playlist.m3u8');
      if (fs.existsSync(firstVariantPlaylist)) {
        const text = fs.readFileSync(firstVariantPlaylist, 'utf8');
        if (text.includes('#EXTINF')) {
          notifiedReady = true;
          spec.onProgressiveReady(masterPath);
        }
      }
    };

    const pollTimer = setInterval(checkProgressiveReady, 400);

    child.stdout?.on('data', (chunk: Buffer) => {
      const str = chunk.toString('utf8');
      const match = str.match(/out_time_ms=(\d+)/);
      if (match && durationSeconds > 0) {
        const outSec = Number(match[1]) / 1_000_000;
        const pct = Math.min(99, Math.round((outSec / durationSeconds) * 100));
        spec.onProgress(pct);
      }
      checkProgressiveReady();
    });

    child.stderr?.on('data', (chunk: Buffer) => {
      stderrTail = `${stderrTail}${chunk.toString('utf8')}`.slice(-1200);
    });

    child.on('error', (err) => {
      clearInterval(pollTimer);
      this.activeJobs.delete(sessionId);
      this.pumpQueue();
      spec.onError(`Failed to spawn FFmpeg: ${err.message}`);
    });

    child.on('close', (code) => {
      clearInterval(pollTimer);
      this.activeJobs.delete(sessionId);
      this.pumpQueue();

      if (code === 0) {
        if (!notifiedReady) {
          checkProgressiveReady();
          if (!notifiedReady && fs.existsSync(path.join(outputDir, 'v0', 'playlist.m3u8'))) {
            notifiedReady = true;
            spec.onProgressiveReady(masterPath);
          }
        }
        spec.onProgress(100);
        spec.onComplete();
      } else {
        const safeErr = stderrTail
          .replace(/https?:\/\/[^\s]+/gi, '[source]')
          .replace(/ftp:\/\/[^\s]+/gi, '[source]')
          .trim();
        spec.onError(`FFmpeg exited with code ${code}: ${safeErr || 'transcoding failed'}`);
      }
    });
  }
}
