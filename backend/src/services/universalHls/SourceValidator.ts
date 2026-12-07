import dns from 'node:dns/promises';
import net from 'node:net';
import type { ResolvedAuthContext, ResolvedSource, ValidationResult } from './types.ts';

const DEFAULT_ALLOWED_PORTS = new Set([80, 443, 8080, 8443, 21, 990, 22]);

function parseCsvEnv(name: string): string[] {
  return (process.env[name] || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function ipToInt(ip: string): number {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return 0;
  }
  return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
}

function cidrContainsIpv4(cidr: string, ip: string): boolean {
  const [network, prefixRaw] = cidr.split('/');
  if (!network || net.isIPv4(network) === false || net.isIPv4(ip) === false) return false;
  const prefix = prefixRaw === undefined ? 32 : Number(prefixRaw);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) return false;
  const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
  return (ipToInt(network) & mask) === (ipToInt(ip) & mask);
}

function normalizeIpv4Mapped(ip: string): string {
  const lower = ip.toLowerCase();
  if (lower.startsWith('::ffff:')) {
    const candidate = lower.slice(7);
    if (net.isIPv4(candidate)) return candidate;
  }
  return lower;
}

function isCloudMetadataIp(ip: string): boolean {
  const normalized = normalizeIpv4Mapped(ip);
  if (normalized === '169.254.169.254' || normalized.startsWith('169.254.')) return true;
  if (normalized.startsWith('fd00:ec2:') || normalized.startsWith('fe80:')) return true;
  return false;
}

function isLoopbackOrUnspecifiedIp(ip: string): boolean {
  const normalized = normalizeIpv4Mapped(ip);
  if (normalized === '::1' || normalized === '::' || normalized === '0.0.0.0') return true;
  if (net.isIPv4(normalized)) {
    return normalized.startsWith('127.') || normalized.startsWith('0.');
  }
  return false;
}

function isPrivateRfc1918OrUlaIp(ip: string): boolean {
  const normalized = normalizeIpv4Mapped(ip);
  if (net.isIPv4(normalized)) {
    return (
      normalized.startsWith('10.') ||
      normalized.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(normalized) ||
      cidrContainsIpv4('100.64.0.0/10', normalized) // CGNAT
    );
  }
  return normalized.startsWith('fc') || normalized.startsWith('fd');
}

function isHostExplicitlyAllowed(hostname: string): boolean {
  const hostLower = hostname.toLowerCase();
  const allowlist = parseCsvEnv('HLS_ALLOWED_HOSTS');
  for (const entry of allowlist) {
    const pat = entry.toLowerCase();
    if (pat === '*') return true;
    if (pat.startsWith('*.')) {
      if (hostLower === pat.slice(2) || hostLower.endsWith(pat.slice(1))) return true;
    } else if (hostLower === pat) {
      return true;
    }
  }
  return false;
}

function isIpAuthorizedInternal(ip: string): boolean {
  const normalized = normalizeIpv4Mapped(ip);
  const cidrs = parseCsvEnv('HLS_ALLOWED_INTERNAL_CIDRS');
  for (const cidr of cidrs) {
    if (net.isIPv4(normalized) && cidrContainsIpv4(cidr, normalized)) {
      return true;
    }
    if (cidr.toLowerCase() === normalized) {
      return true;
    }
  }
  if (process.env.HLS_ALLOW_PRIVATE_NETWORKS === 'true' && isPrivateRfc1918OrUlaIp(normalized)) {
    return true;
  }
  return false;
}

function checkAllowedPort(port: number): boolean {
  if (DEFAULT_ALLOWED_PORTS.has(port)) return true;
  const extraPorts = parseCsvEnv('HLS_ALLOWED_PORTS').map(Number);
  return extraPorts.includes(port);
}

export class SourceValidationError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 403) {
    super(message);
    this.statusCode = statusCode;
  }
}

const DNS_CACHE_TTL_MS = 300_000;
const DNS_CACHE_MAX_ENTRIES = 2000;

export class SourceValidator {
  private dnsCache = new Map<string, { resolvedIps: string[]; expiresAt: number }>();

  async validateNetworkPolicy(
    hostname: string,
    port: number,
    options?: { allowLoopbackForTests?: boolean }
  ): Promise<{ resolvedIps: string[]; isInternalNetwork: boolean }> {
    const hostLower = hostname.toLowerCase();

    if (!checkAllowedPort(port)) {
      throw new SourceValidationError(
        `Port ${port} is not permitted by the streaming network policy.`,
        403
      );
    }

    if (
      hostLower === 'metadata.google.internal' ||
      hostLower === 'metadata' ||
      hostLower.endsWith('.internal')
    ) {
      if (!isHostExplicitlyAllowed(hostLower)) {
        throw new SourceValidationError('Access to internal cloud metadata hosts is blocked.', 403);
      }
    }

    const explicitAllowlist = parseCsvEnv('HLS_ALLOWED_HOSTS');
    if (explicitAllowlist.length > 0 && !isHostExplicitlyAllowed(hostLower)) {
      throw new SourceValidationError(
        `Host "${hostname}" is not in the configured HLS_ALLOWED_HOSTS allowlist.`,
        403
      );
    }

    const ipKind = net.isIP(hostname);
    let resolvedIps: string[] = [];
    if (ipKind !== 0) {
      resolvedIps = [hostname];
    } else {
      if (hostLower === 'localhost' && !options?.allowLoopbackForTests && !isHostExplicitlyAllowed(hostLower)) {
        throw new SourceValidationError('Loopback hostname "localhost" is not permitted.', 403);
      }
      const now = Date.now();
      const cachedDns = this.dnsCache.get(hostLower);
      if (cachedDns && cachedDns.expiresAt > now) {
        resolvedIps = cachedDns.resolvedIps;
      } else {
        try {
          const records = await dns.lookup(hostname, { all: true, verbatim: true });
          resolvedIps = records.map((r) => r.address);
          if (resolvedIps.length > 0) {
            if (this.dnsCache.size >= DNS_CACHE_MAX_ENTRIES) {
              this.dnsCache.clear();
            }
            this.dnsCache.set(hostLower, {
              resolvedIps,
              expiresAt: now + DNS_CACHE_TTL_MS,
            });
          }
        } catch {
          throw new SourceValidationError(`Unable to resolve source hostname "${hostname}".`, 502);
        }
      }
    }

    if (resolvedIps.length === 0) {
      throw new SourceValidationError(`No DNS records resolved for "${hostname}".`, 502);
    }

    let isInternalNetwork = false;
    for (const ip of resolvedIps) {
      if (isCloudMetadataIp(ip)) {
        throw new SourceValidationError('Cloud metadata and link-local addresses are blocked.', 403);
      }
      if (isLoopbackOrUnspecifiedIp(ip)) {
        if (!options?.allowLoopbackForTests && !isHostExplicitlyAllowed(hostLower) && !isIpAuthorizedInternal(ip)) {
          throw new SourceValidationError(`Target IP ${ip} resolves to a restricted loopback address.`, 403);
        }
        isInternalNetwork = true;
      } else if (isPrivateRfc1918OrUlaIp(ip)) {
        if (!isHostExplicitlyAllowed(hostLower) && !isIpAuthorizedInternal(ip)) {
          throw new SourceValidationError(
            `Target host "${hostname}" resolves to a private network address (${ip}) that is not authorized.`,
            403
          );
        }
        isInternalNetwork = true;
      }
    }

    return { resolvedIps, isInternalNetwork };
  }

  async validateAndProbe(
    resolved: ResolvedSource,
    authCtx: ResolvedAuthContext,
    options?: { allowLoopbackForTests?: boolean }
  ): Promise<ValidationResult> {
    const { resolvedIps, isInternalNetwork } = await this.validateNetworkPolicy(
      resolved.hostname,
      resolved.port,
      options
    );

    if (resolved.protocol === 'ftp' || resolved.protocol === 'ftps' || resolved.protocol === 'sftp') {
      // Accessibility is verified directly via FFprobe on the backend
      return {
        valid: true,
        resolvedIps,
        isInternalNetwork,
        supportsRange: false,
        contentLength: null,
        contentType: 'application/octet-stream',
        httpStatus: null,
        finalUrl: authCtx.effectiveInputUrl,
      };
    }

    // HTTP / HTTPS accessibility & HTTP Range probing with redirect SSRF validation
    let currentUrl = authCtx.effectiveInputUrl;
    let redirectsRemaining = 5;
    let finalRes: Response | null = null;

    while (redirectsRemaining >= 0) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const res = await fetch(currentUrl, {
          method: 'HEAD',
          headers: authCtx.httpHeaders,
          redirect: 'manual',
          signal: controller.signal,
        });

        if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
          clearTimeout(timer);
          const nextUrl = new URL(res.headers.get('location')!, currentUrl);
          const nextProto = nextUrl.protocol.replace(/:$/, '');
          if (nextProto !== 'http' && nextProto !== 'https') {
            throw new SourceValidationError('Redirect to unsupported protocol blocked.', 403);
          }
          const nextPort = nextUrl.port ? Number(nextUrl.port) : nextProto === 'https' ? 443 : 80;
          await this.validateNetworkPolicy(nextUrl.hostname, nextPort, options);
          currentUrl = nextUrl.toString();
          redirectsRemaining -= 1;
          continue;
        }

        // Some media servers reject HEAD (405 / 501) -> fall back to a 0-1 byte Range GET
        if (res.status === 405 || res.status === 501) {
          clearTimeout(timer);
          const rangeController = new AbortController();
          const rangeTimer = setTimeout(() => rangeController.abort(), 8000);
          try {
            const rangeRes = await fetch(currentUrl, {
              method: 'GET',
              headers: {
                ...authCtx.httpHeaders,
                Range: 'bytes=0-1',
              },
              redirect: 'manual',
              signal: rangeController.signal,
            });
            finalRes = rangeRes;
            await rangeRes.body?.cancel().catch(() => {});
          } finally {
            clearTimeout(rangeTimer);
          }
          break;
        }

        finalRes = res;
        clearTimeout(timer);
        break;
      } catch (err: any) {
        clearTimeout(timer);
        if (err instanceof SourceValidationError) throw err;
        throw new SourceValidationError(
          err?.name === 'AbortError'
            ? 'Source server timed out during accessibility verification.'
            : `Source server unreachable (${err?.message || 'network error'}).`,
          502
        );
      }
    }

    if (!finalRes) {
      throw new SourceValidationError('Too many redirects from source server.', 502);
    }

    if (finalRes.status === 401 || finalRes.status === 403) {
      throw new SourceValidationError(
        `Source server rejected authentication (HTTP ${finalRes.status}). Check source credentials.`,
        403
      );
    }

    if (!finalRes.ok && finalRes.status !== 206) {
      throw new SourceValidationError(
        `Source server returned HTTP ${finalRes.status} (${finalRes.statusText || 'error'}).`,
        502
      );
    }

    const contentType = (finalRes.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('text/html') && !resolved.isNativeHls) {
      throw new SourceValidationError(
        'Source URL returned an HTML webpage instead of a video stream or media file.',
        400
      );
    }

    const acceptRanges = (finalRes.headers.get('accept-ranges') || '').toLowerCase();
    const supportsRange = acceptRanges.includes('bytes') || finalRes.status === 206;
    const contentLenRaw = finalRes.headers.get('content-length');
    const contentLength = contentLenRaw && Number.isFinite(Number(contentLenRaw)) ? Number(contentLenRaw) : null;

    return {
      valid: true,
      resolvedIps,
      isInternalNetwork,
      supportsRange,
      contentLength,
      contentType,
      httpStatus: finalRes.status,
      finalUrl: currentUrl,
    };
  }
}
