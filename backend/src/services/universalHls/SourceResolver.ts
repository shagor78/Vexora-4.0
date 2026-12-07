import path from 'node:path';
import { redactUrlCredentials } from './SourceAuthentication.ts';
import type { ContainerFormat, ResolvedSource, SupportedProtocol } from './types.ts';

const SUPPORTED_PROTOCOLS = new Set<SupportedProtocol>(['http', 'https', 'ftp', 'ftps', 'sftp']);

const DEFAULT_PORT_BY_PROTOCOL: Record<SupportedProtocol, number> = {
  http: 80,
  https: 443,
  ftp: 21,
  ftps: 990,
  sftp: 22,
};

const EXTENSION_TO_CONTAINER: Record<string, ContainerFormat> = {
  mp4: 'mp4',
  m4v: 'mp4',
  mkv: 'mkv',
  avi: 'avi',
  mov: 'mov',
  ts: 'ts',
  m2ts: 'ts',
  mts: 'ts',
  mpeg: 'mpeg',
  mpg: 'mpeg',
  webm: 'webm',
  m3u8: 'hls',
};

const UNSUPPORTED_PAGE_EXTENSIONS = new Set([
  'html',
  'htm',
  'php',
  'asp',
  'aspx',
  'jsp',
  'txt',
  'json',
  'xml',
  'pdf',
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
]);

export class SourceResolutionError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export class SourceResolver {
  resolve(rawSourceUrl: string, adapterHint?: string): ResolvedSource {
    const trimmed = String(rawSourceUrl || '').trim();
    if (!trimmed) {
      throw new SourceResolutionError('Source URL is required.', 400);
    }
    if (/[\r\n\0]/.test(trimmed)) {
      throw new SourceResolutionError('Source URL contains invalid control characters.', 400);
    }

    let normalizedUrl = trimmed;
    try {
      normalizedUrl = encodeURI(decodeURI(trimmed));
    } catch {
      normalizedUrl = trimmed.replace(/ /g, '%20');
    }

    let parsed: URL;
    try {
      parsed = new URL(normalizedUrl);
    } catch {
      throw new SourceResolutionError('Malformed video source URL.', 400);
    }

    const protocol = parsed.protocol.replace(/:$/, '').toLowerCase() as SupportedProtocol;
    if (!SUPPORTED_PROTOCOLS.has(protocol)) {
      throw new SourceResolutionError(
        `Unsupported source protocol "${protocol}". Supported protocols: http, https, ftp, ftps, sftp.`,
        400
      );
    }

    if (!parsed.hostname) {
      throw new SourceResolutionError('Source URL must specify a valid hostname.', 400);
    }

    const port = parsed.port ? Number(parsed.port) : DEFAULT_PORT_BY_PROTOCOL[protocol];
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      throw new SourceResolutionError('Invalid port number in source URL.', 400);
    }

    const cleanPathname = decodeURIComponent(parsed.pathname || '/');
    const ext = path.posix.extname(cleanPathname).replace(/^\./, '').toLowerCase();

    if (UNSUPPORTED_PAGE_EXTENSIONS.has(ext)) {
      throw new SourceResolutionError(
        `Source file extension ".${ext}" is not a supported video stream format.`,
        400
      );
    }

    const container: ContainerFormat = EXTENSION_TO_CONTAINER[ext] || 'unknown';
    const isNativeHls = container === 'hls';

    const adapterType: ResolvedSource['adapterType'] = adapterHint
      ? 'storage_adapter'
      : protocol === 'ftp' || protocol === 'ftps'
      ? 'ftp'
      : protocol === 'sftp'
      ? 'sftp'
      : 'http';

    return {
      originalUrl: trimmed,
      normalizedUrl: parsed.toString(),
      redactedUrl: redactUrlCredentials(parsed.toString()),
      protocol,
      hostname: parsed.hostname,
      port,
      pathname: parsed.pathname || '/',
      extension: ext,
      container,
      isNativeHls,
      adapterType,
    };
  }
}
