import type { AbrRendition, CodecPlan, MediaProbeResult } from './types.ts';

const STANDARD_LADDER: AbrRendition[] = [
  { name: '1080p', height: 1080, videoBitrateKbps: 4800, audioBitrateKbps: 160, maxRateKbps: 5300, bufSizeKbps: 7200 },
  { name: '720p', height: 720, videoBitrateKbps: 2600, audioBitrateKbps: 128, maxRateKbps: 2900, bufSizeKbps: 4000 },
  { name: '480p', height: 480, videoBitrateKbps: 1250, audioBitrateKbps: 96, maxRateKbps: 1450, bufSizeKbps: 2000 },
  { name: '360p', height: 360, videoBitrateKbps: 750, audioBitrateKbps: 96, maxRateKbps: 900, bufSizeKbps: 1200 },
];

const HLS_COMPATIBLE_AUDIO = new Set(['aac', 'mp3']);

export class CodecDetector {
  buildPlan(
    probe: MediaProbeResult,
    options?: {
      profile?: 'auto' | 'copy' | 'abr';
      preferHevc?: boolean;
      isNativeHls?: boolean;
      cpuConstrained?: boolean;
    }
  ): CodecPlan {
    const profile = options?.profile || 'auto';
    const srcHeight = probe.video?.height || 0;
    const srcWidth = probe.video?.width || 0;
    const resolutionLabel = srcWidth && srcHeight ? `${srcWidth}x${srcHeight}` : 'source';

    if (options?.isNativeHls) {
      return {
        mode: 'passthrough_hls',
        videoAction: 'copy',
        audioAction: 'copy',
        reason: 'Source is already an HLS playlist; using low-overhead HLS packaging.',
        sourceResolution: resolutionLabel,
        renditions: [],
        preserveAspectRatio: true,
        supportsSeeking: probe.seekable,
      };
    }

    const vCodec = (probe.video?.codec || '').toLowerCase();
    const aCodec = (probe.audio?.codec || '').toLowerCase();

    const isH264 = vCodec === 'h264' || vCodec === 'avc1';
    const isHevc = vCodec === 'hevc' || vCodec === 'h265';
    const videoCopySupported = isH264 || (isHevc && Boolean(options?.preferHevc));
    const audioCopySupported = !probe.audio || HLS_COMPATIBLE_AUDIO.has(aCodec);

    // Non-upscaled ABR ladder (strictly <= source height)
    const eligibleLadder = STANDARD_LADDER.filter((r) =>
      srcHeight > 0 ? r.height <= srcHeight : r.height <= 720
    );
    const abrRenditions =
      eligibleLadder.length > 0
        ? eligibleLadder
        : [
            {
              name: srcHeight > 0 ? `${srcHeight}p` : '360p',
              height: srcHeight > 0 ? srcHeight : 360,
              videoBitrateKbps: 750,
              audioBitrateKbps: 96,
              maxRateKbps: 900,
              bufSizeKbps: 1200,
            },
          ];

    // If explicitly requested ABR and CPU allows, generate multi-quality ladder without upscaling
    if (profile === 'abr' && !options?.cpuConstrained && probe.video) {
      return {
        mode: 'abr_transcode',
        videoAction: 'transcode_h264',
        audioAction: probe.audio ? 'transcode_aac' : 'none',
        reason: `Adaptive Bitrate ladder (${abrRenditions.map((r) => r.name).join(', ')}) capped at source height ${srcHeight || 'native'}p (no upscaling).`,
        sourceResolution: resolutionLabel,
        renditions: abrRenditions,
        preserveAspectRatio: true,
        supportsSeeking: probe.seekable,
      };
    }

    // Prefer fast stream copy when H.264 + AAC (or HEVC when explicitly allowed)
    if (videoCopySupported && audioCopySupported) {
      return {
        mode: 'stream_copy',
        videoAction: 'copy',
        audioAction: probe.audio ? 'copy' : 'none',
        reason: `Direct remux stream copy (${vCodec || 'none'} + ${aCodec || 'none'}) — zero video re-encoding.`,
        sourceResolution: resolutionLabel,
        renditions: [
          {
            name: srcHeight ? `${srcHeight}p` : 'original',
            height: srcHeight || 720,
            videoBitrateKbps: Math.round((probe.video?.bitrate || probe.bitrate || 2500000) / 1000) || 2500,
            audioBitrateKbps: Math.round((probe.audio?.bitrate || 128000) / 1000) || 128,
            maxRateKbps: 0,
            bufSizeKbps: 0,
          },
        ],
        preserveAspectRatio: true,
        supportsSeeking: probe.seekable,
      };
    }

    // H.264 video copy + audio-only AAC transcode (saves 90% CPU)
    if (videoCopySupported && !audioCopySupported) {
      return {
        mode: 'audio_transcode',
        videoAction: 'copy',
        audioAction: 'transcode_aac',
        reason: `Video stream copy (${vCodec}) with AAC audio transcoding from ${aCodec}.`,
        sourceResolution: resolutionLabel,
        renditions: [
          {
            name: srcHeight ? `${srcHeight}p` : 'original',
            height: srcHeight || 720,
            videoBitrateKbps: Math.round((probe.video?.bitrate || probe.bitrate || 2500000) / 1000) || 2500,
            audioBitrateKbps: 128,
            maxRateKbps: 0,
            bufSizeKbps: 0,
          },
        ],
        preserveAspectRatio: true,
        supportsSeeking: probe.seekable,
      };
    }

    // Incompatible video codec (HEVC without support, VP9, AV1, MPEG2, MPEG4/Xvid in AVI) -> transcode to H.264 + AAC
    const singleRendition = abrRenditions.slice(0, profile === 'copy' ? 1 : 2);
    return {
      mode: singleRendition.length > 1 && !options?.cpuConstrained ? 'abr_transcode' : 'video_transcode',
      videoAction: 'transcode_h264',
      audioAction: probe.audio ? (audioCopySupported ? 'copy' : 'transcode_aac') : 'none',
      reason: `Transcoding ${vCodec || 'video'} + ${aCodec || 'audio'} to universal H.264/AAC HLS preserving ${resolutionLabel} aspect ratio.`,
      sourceResolution: resolutionLabel,
      renditions: singleRendition,
      preserveAspectRatio: true,
      supportsSeeking: probe.seekable,
    };
  }
}
