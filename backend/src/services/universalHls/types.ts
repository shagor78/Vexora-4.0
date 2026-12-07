export type SupportedProtocol = 'http' | 'https' | 'ftp' | 'ftps' | 'sftp';

export type ContainerFormat =
  | 'mp4'
  | 'mkv'
  | 'avi'
  | 'mov'
  | 'ts'
  | 'mpeg'
  | 'webm'
  | 'hls'
  | 'unknown';

export type SourceAuthType = 'none' | 'basic' | 'bearer' | 'headers' | 'query_token' | 'ftp_credentials';

export interface SourceAuthConfig {
  type?: SourceAuthType;
  username?: string;
  password?: string;
  token?: string;
  headers?: Record<string, string>;
  queryParamName?: string;
  queryToken?: string;
  adapterKey?: string;
}

export interface ResolvedSource {
  originalUrl: string;
  normalizedUrl: string;
  redactedUrl: string;
  protocol: SupportedProtocol;
  hostname: string;
  port: number;
  pathname: string;
  extension: string;
  container: ContainerFormat;
  isNativeHls: boolean;
  adapterType: 'http' | 'ftp' | 'sftp' | 'storage_adapter';
}

export interface ResolvedAuthContext {
  authType: SourceAuthType;
  httpHeaders: Record<string, string>;
  ffprobeHeaderString: string;
  effectiveInputUrl: string;
  redactedUrl: string;
}

export interface ValidationResult {
  valid: boolean;
  resolvedIps: string[];
  isInternalNetwork: boolean;
  supportsRange: boolean;
  contentLength: number | null;
  contentType: string;
  httpStatus: number | null;
  finalUrl: string;
  error?: string;
}

export interface MediaProbeResult {
  formatName: string;
  durationSeconds: number;
  bitrate: number;
  seekable: boolean;
  video: {
    codec: string;
    profile: string;
    width: number;
    height: number;
    fps: number;
    bitrate: number;
    pixelFormat: string;
  } | null;
  audio: {
    codec: string;
    channels: number;
    sampleRate: number;
    bitrate: number;
  } | null;
}

export interface AbrRendition {
  name: string;
  height: number;
  videoBitrateKbps: number;
  audioBitrateKbps: number;
  maxRateKbps: number;
  bufSizeKbps: number;
}

export interface CodecPlan {
  mode: 'passthrough_hls' | 'stream_copy' | 'audio_transcode' | 'video_transcode' | 'abr_transcode';
  videoAction: 'copy' | 'transcode_h264' | 'none';
  audioAction: 'copy' | 'transcode_aac' | 'none';
  reason: string;
  sourceResolution: string;
  renditions: AbrRendition[];
  preserveAspectRatio: boolean;
  supportsSeeking: boolean;
}

export type StreamingSessionStatus = 'queued' | 'processing' | 'ready' | 'failed';

export interface StreamingSessionRecord {
  sessionId: string;
  movieId: string;
  cacheKey: string;
  redactedSourceUrl: string;
  protocol: SupportedProtocol;
  status: StreamingSessionStatus;
  streamType: 'hls';
  playlistUrl: string;
  masterPlaylistPath: string;
  cacheDir: string;
  progress: number;
  codecPlan: CodecPlan | null;
  probe: MediaProbeResult | null;
  userId: number | null;
  error: string | null;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
}

export interface UniversalStreamStartInput {
  movieId: string;
  sourceUrl: string;
  userId?: number | null;
  profile?: 'auto' | 'copy' | 'abr';
  preferHevc?: boolean;
  sourceAuth?: SourceAuthConfig;
}
